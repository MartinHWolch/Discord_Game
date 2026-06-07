import React, { useState } from "react";
import { ParodyCharacter, GameState } from "./types";
import { createParodyCharacter, getRandomWildCharacter } from "./charactersData";
import { MapAdventure } from "./components/MapAdventure";
import { BattleScene } from "./components/BattleScene";
import { GachaMachine } from "./components/GachaMachine";
import { SquadEditor } from "./components/SquadEditor";
import { synth } from "./utils/audioSynth";
import { Sparkles, Trophy, Flame, Play, Volume2, VolumeX, Shield, Briefcase, Dice5, HelpCircle, Star } from "lucide-react";

export default function App() {
  // Initialize with introductory players pre-unlocked
  const pikachuloInit = createParodyCharacter("pikachulo", 1);
  const narutoInit = createParodyCharacter("naruto_pro", 1);

  const [gameState, setGameState] = useState<GameState>({
    playerX: 3,
    playerY: 3,
    playerDir: "down",
    squad: [pikachuloInit, narutoInit],
    collection: [pikachuloInit, narutoInit],
    coins: 120, // Start with some pocket change for gacha rolls!
    gems: 2,
    inventory: {
      potions: 3,
      revives: 1,
      candy: 2
    },
    gameMode: "adventure",
    chestsCollected: 0,
    battlesWon: 0,
    totalDamageDealt: 0
  });

  const [wildEnemy, setWildEnemy] = useState<ParodyCharacter | null>(null);
  const [battleReport, setBattleReport] = useState<{
    show: boolean;
    title: string;
    description: string;
    type: "success" | "fail" | "warn";
  } | null>(null);

  // Sound toggling info
  const [isMuted, setIsMuted] = useState<boolean>(synth.isMuted);

  const toggleMute = () => {
    const nextMuted = synth.toggleMute();
    setIsMuted(nextMuted);
    synth.playSfxClick();
  };

  // AI Commentary state
  const [aiCommentaryEnabled, setAiCommentaryEnabled] = useState<boolean>(() => localStorage.getItem("aiCommentaryEnabled") !== "false");

  const toggleAiCommentary = () => {
    setAiCommentaryEnabled(prev => {
      const nextVal = !prev;
      localStorage.setItem("aiCommentaryEnabled", String(nextVal));
      return nextVal;
    });
    synth.playSfxClick();
  };

  // Chest discoveries callback
  const handleChestOpened = (lootCoins: number, lootGems: number, lootCandy: number, lootPotions: number) => {
    setGameState(prev => ({
      ...prev,
      coins: prev.coins + lootCoins,
      gems: prev.gems + lootGems,
      inventory: {
        potions: prev.inventory.potions + lootPotions,
        revives: prev.inventory.revives,
        candy: prev.inventory.candy + lootCandy
      },
      chestsCollected: prev.chestsCollected + 1
    }));
  };

  // Deep grass encounter trigger
  const handleEncounterWild = () => {
    // Generate opponent based on lead squad character's level
    const leadLvl = gameState.squad[0]?.level || 1;
    const enemy = getRandomWildCharacter(leadLvl);
    setWildEnemy(enemy);
    
    // Switch to Battle Screen
    setGameState(prev => ({
      ...prev,
      gameMode: "battle"
    }));
  };

  // Modify Inventory counts after combat or sum
  const handleModifyInventory = (item: "potions" | "revives" | "candy", amount: number) => {
    setGameState(prev => ({
      ...prev,
      inventory: {
        ...prev.inventory,
        [item]: prev.inventory[item] + amount
      }
    }));
  };

  // Update deck config from editor
  const handleUpdateSquad = (newSquad: ParodyCharacter[]) => {
    setGameState(prev => ({
      ...prev,
      squad: newSquad
    }));
  };

  // Add new unlocked hero from gacha roll
  const handleUnlockCharacter = (newChar: ParodyCharacter) => {
    setGameState(prev => {
      const updatedCollection = [...prev.collection, newChar];
      let updatedSquad = [...prev.squad];
      // Automatically put in active squad if there's room
      if (updatedSquad.length < 3) {
        updatedSquad.push(newChar);
      }
      return {
        ...prev,
        collection: updatedCollection,
        squad: updatedSquad
      };
    });
  };

  // Manage currencies
  const handleModifyRewards = (coinsDelta: number, gemsDelta: number) => {
    setGameState(prev => ({
      ...prev,
      coins: Math.max(0, prev.coins + coinsDelta),
      gems: Math.max(0, prev.gems + gemsDelta)
    }));
  };

  const handleGainCandy = (amount: number) => {
    setGameState(prev => ({
      ...prev,
      inventory: {
        ...prev.inventory,
        candy: prev.inventory.candy + amount
      }
    }));
  };

  // Callback evaluation of combat outcome
  const handleBattleEnd = (outcome: {
    result: "victory" | "defeated" | "escaped" | "captured";
    xpGained?: number;
    coinsEarned?: number;
    capturedCharacter?: ParodyCharacter;
  }) => {
    synth.playBgmMap(); // Resume standard adventure map melody
    
    let reportTitle = "";
    let reportText = "";
    let reportType: "success" | "fail" | "warn" = "success";

    if (outcome.result === "victory") {
      reportTitle = "🎉 METICULOUS COMBAT VICTORY!";
      reportText = `Defeated wild character! Earned +${outcome.coinsEarned} Coins. Your active combatants earned substantial XP!`;
      reportType = "success";

      // Gain actual rewards and update squad characters experience points
      setGameState(prev => {
        const nextSquad = prev.squad.map(member => {
          if (member.hp > 0) {
            // Give XP
            const nextXp = member.xp + (outcome.xpGained || 25);
            let nextLvl = member.level;
            let maxXp = member.maxXp;
            
            if (nextXp >= maxXp) {
              nextLvl += 1;
              const scaledHp = Math.round(member.maxHp * 1.12);
              return {
                ...member,
                level: nextLvl,
                xp: nextXp - maxXp,
                maxXp: nextLvl * 100,
                maxHp: scaledHp,
                hp: scaledHp // fully heal on level up safely
              };
            }
            return {
              ...member,
              xp: nextXp
            };
          }
          return member;
        });

        return {
          ...prev,
          coins: prev.coins + (outcome.coinsEarned || 15),
          squad: nextSquad,
          battlesWon: prev.battlesWon + 1,
          gameMode: "adventure"
        };
      });
    } else if (outcome.result === "captured") {
      reportTitle = "🕸️ MONSTER CAPTURED!";
      reportText = `Unbelievable! You added parodic ${outcome.capturedCharacter?.name} to your reserves!`;
      reportType = "success";

      if (outcome.capturedCharacter) {
        handleUnlockCharacter(outcome.capturedCharacter);
        setGameState(prev => ({
          ...prev,
          gameMode: "adventure"
        }));
      }
    } else if (outcome.result === "defeated") {
      reportTitle = "💀 SQUAD WIPED OUT!";
      reportText = "All your active heroes fainted! Returning to medical basecamp. Replenishing squad to 10% health.";
      reportType = "fail";

      setGameState(prev => {
        const revivedSquad = prev.squad.map(m => ({
          ...m,
          hp: Math.round(m.maxHp * 0.15) // heal slightly so they can keep going
        }));
        return {
          ...prev,
          squad: revivedSquad,
          coins: Math.max(0, prev.coins - 25), // slight gold loss penalty
          gameMode: "adventure"
        };
      });
    } else {
      // Escaped
      reportTitle = "💨 ESCAPED GRACEFULLY!";
      reportText = "You successfully backtracked and fled the battle without taking extra damage.";
      reportType = "warn";

      setGameState(prev => ({
        ...prev,
        gameMode: "adventure"
      }));
    }

    setBattleReport({
      show: true,
      title: reportTitle,
      description: reportText,
      type: reportType
    });

    setWildEnemy(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-150 flex flex-col antialiased">
      {/* Dynamic Visual Navigation Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-30 px-4 py-3 md:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Logo brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center font-mono font-black text-slate-900 shadow-lg text-lg rotate-3 select-none">
              💥
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-100 tracking-wider">
                POP CLASH
              </h1>
              <p className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">
                Parody Battler & Gashapon RPG
              </p>
            </div>
          </div>

          {/* Quick HUD tracker */}
          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800/80 shadow-inner">
              <span className="text-slate-500 mr-1.5">Gold Coins:</span>
              <span className="text-yellow-400 font-bold">{gameState.coins} 🪙</span>
            </div>
            <div className="bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800/80 shadow-inner">
              <span className="text-slate-500 mr-1.5">Meme Gems:</span>
              <span className="text-indigo-400 font-bold">{gameState.gems} 💎</span>
            </div>
            <div className="bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800/80 shadow-inner hidden md:inline-block">
              <span className="text-slate-500 mr-1.5">Chests opened:</span>
              <span className="text-emerald-400 font-bold">{gameState.chestsCollected} / 7</span>
            </div>
          </div>

          {/* Mute and Navigation Panel */}
          <div className="flex items-center gap-1.5 font-mono text-xs">
            <button
              onClick={() => {
                setGameState(prev => ({ ...prev, gameMode: "adventure" }));
                synth.playSfxClick();
              }}
              disabled={gameState.gameMode === "battle"}
              className={`px-3 py-1.5 rounded-xl border transition ${
                gameState.gameMode === "adventure"
                  ? "bg-indigo-600 border-indigo-400 text-white font-bold"
                  : "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700 disabled:opacity-40"
              }`}
            >
              🗺️ Map
            </button>

            <button
              onClick={() => {
                setGameState(prev => ({ ...prev, gameMode: "squad" }));
                synth.playSfxClick();
              }}
              disabled={gameState.gameMode === "battle"}
              className={`px-3 py-1.5 rounded-xl border transition ${
                gameState.gameMode === "squad"
                  ? "bg-indigo-600 border-indigo-400 text-white font-bold"
                  : "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700 disabled:opacity-40"
              }`}
            >
              🛡️ Squad
            </button>

            <button
              onClick={() => {
                setGameState(prev => ({ ...prev, gameMode: "gacha" }));
                synth.playSfxClick();
              }}
              disabled={gameState.gameMode === "battle"}
              className={`px-3 py-1.5 rounded-xl border transition ${
                gameState.gameMode === "gacha"
                  ? "bg-indigo-600 border-indigo-400 text-white font-bold"
                  : "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700 disabled:opacity-40"
              }`}
            >
              🎰 Gacha
            </button>

            <button
              onClick={toggleMute}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-400 transition"
              title="Toggle retro soundtrack synth"
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
            </button>

            <button
              onClick={toggleAiCommentary}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 transition flex items-center gap-1 text-slate-400"
              title={aiCommentaryEnabled ? "Desactivar comentarios de IA" : "Activar comentarios de IA"}
            >
              <Sparkles className={`w-3.5 h-3.5 ${aiCommentaryEnabled ? "text-amber-400 fill-amber-400/20" : "text-slate-500"}`} />
              <span className="hidden sm:inline text-[10px] uppercase tracking-wider font-bold">
                {aiCommentaryEnabled ? "IA ON" : "IA OFF"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main interactive screen workspace container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 flex flex-col justify-center items-center">
        {/* Battle result or generic feedback report popups */}
        {battleReport && battleReport.show && (
          <div className="w-full max-w-3xl bg-slate-900 border-2 border-slate-700 p-4 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 mb-6 shadow-xl animate-bounce">
            <div className="flex items-center gap-3">
              <span className="text-3xl">
                {battleReport.type === "success" ? "🏆" : battleReport.type === "fail" ? "☠️" : "💬"}
              </span>
              <div>
                <h4 className="text-sm font-black text-amber-400 uppercase tracking-wide">
                  {battleReport.title}
                </h4>
                <p className="text-xs text-stone-300 font-mono mt-0.5">{battleReport.description}</p>
              </div>
            </div>
            <button
              onClick={() => setBattleReport(null)}
              className="px-4 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-350 text-xs font-mono font-bold rounded-lg border border-slate-700 hover:text-white transition"
            >
              Dismiss Report
            </button>
          </div>
        )}

        {/* View Switch Router Engine */}
        {gameState.gameMode === "adventure" && (
          <div className="w-full max-w-4xl flex flex-col gap-6">
            <MapAdventure
              coins={gameState.coins}
              gems={gameState.gems}
              squad={gameState.squad}
              chestsCollected={gameState.chestsCollected}
              onChestOpened={handleChestOpened}
              onEncounterWild={handleEncounterWild}
            />

            {/* Quick help instruction layout */}
            <div className="bg-slate-900/40 p-4 rounded-2xl border border-slate-800/80 flex items-start gap-3.5 max-w-3xl mx-auto text-xs font-mono leading-relaxed text-slate-400">
              <HelpCircle className="w-6 h-6 text-indigo-400 flex-shrink-0 animate-pulse mt-0.5" />
              <div>
                <span className="text-slate-300 font-bold uppercase tracking-wider block mb-1">PRO-TIPS FOR TRAINERS</span>
                Explore the green field map. Avoid trees, boulders, and water bodies. Take special care when traversing through <span className="text-teal-400 font-semibold underline decoration-dotted">Deep Grass tiles</span> - they hide parodic hero encounters! Lockpicks and chest loots reward you with coins to summon epic, rare, and legendary memes using the Gashapon slot machine in the Gacha shop. Keep your active fighters powered up using level candy!
              </div>
            </div>
          </div>
        )}

        {gameState.gameMode === "battle" && wildEnemy && (
          <div className="w-full max-w-3xl animate-fade-in animate-duration-300">
            <BattleScene
              playerSquad={gameState.squad}
              wildEnemy={wildEnemy}
              inventory={gameState.inventory}
              onBattleEnd={handleBattleEnd}
              onModifyInventory={handleModifyInventory}
              aiCommentaryEnabled={aiCommentaryEnabled}
            />
          </div>
        )}

        {gameState.gameMode === "squad" && (
          <div className="w-full max-w-5xl">
            <SquadEditor
              collection={gameState.collection}
              squad={gameState.squad}
              inventory={gameState.inventory}
              onModifyCandyCount={(amount) => handleModifyInventory("candy", amount)}
              onUpdateSquad={handleUpdateSquad}
            />
          </div>
        )}

        {gameState.gameMode === "gacha" && (
          <div className="w-full max-w-5xl">
            <GachaMachine
              coins={gameState.coins}
              gems={gameState.gems}
              onModifyRewards={handleModifyRewards}
              onUnlockCharacter={handleUnlockCharacter}
              onGainCandy={handleGainCandy}
              collection={gameState.collection}
            />
          </div>
        )}
      </main>

      {/* Decorative humble footer */}
      <footer className="border-t border-slate-900 p-4 text-center text-[10px] text-slate-600 font-mono uppercase tracking-widest mt-auto select-none">
        Pop Clash parody mock gaming - Built with Google AI Studio & Gemini Micro-Caster
      </footer>
    </div>
  );
}
