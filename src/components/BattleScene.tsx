import React, { useState, useEffect } from "react";
import { ParodyCharacter, Move } from "../types";
import { synth } from "../utils/audioSynth";
import { Flame, ShieldAlert, Sparkles, AlertTriangle, ArrowLeft, Heart, RefreshCw, Zap } from "lucide-react";

interface BattleSceneProps {
  playerSquad: ParodyCharacter[];
  wildEnemy: ParodyCharacter;
  inventory: { potions: number; revives: number; candy: number };
  onBattleEnd: (outcome: {
    result: "victory" | "defeated" | "escaped" | "captured";
    xpGained?: number;
    coinsEarned?: number;
    capturedCharacter?: ParodyCharacter;
  }) => void;
  onModifyInventory: (item: "potions" | "revives" | "candy", amount: number) => void;
  aiCommentaryEnabled: boolean;
}

export function BattleScene({
  playerSquad,
  wildEnemy,
  inventory,
  onBattleEnd,
  onModifyInventory,
  aiCommentaryEnabled
}: BattleSceneProps) {
  // Find first non-fainted squad member to lead
  const initialActiveIdx = playerSquad.findIndex(c => c.hp > 0);
  const [activeIdx, setActiveIdx] = useState<number>(initialActiveIdx !== -1 ? initialActiveIdx : 0);
  const activeHero = playerSquad[activeIdx];

  // Battle HP state trackers
  const [playerHp, setPlayerHp] = useState<number>(activeHero ? activeHero.hp : 100);
  const [enemyHp, setEnemyHp] = useState<number>(wildEnemy.hp);
  const [enemyMaxHp, setEnemyMaxHp] = useState<number>(wildEnemy.maxHp);

  // Animation states
  const [playerAnim, setPlayerAnim] = useState<"idle" | "attack" | "hit" | "faint">("idle");
  const [enemyAnim, setEnemyAnim] = useState<"idle" | "attack" | "hit" | "faint">("idle");

  // Battle system states
  const [turn, setTurn] = useState<"player" | "enemy">("player");
  const [logs, setLogs] = useState<string[]>([]);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [activeMenu, setActiveMenu] = useState<"main" | "fight" | "items" | "switch">("main");
  const [opponentIntro, setOpponentIntro] = useState<string>("");
  const [loadingDialogue, setLoadingDialogue] = useState<boolean>(false);

  // Gemini commentator states
  const [geminiComment, setGeminiComment] = useState<string>("");
  const [commentaryLoading, setCommentaryLoading] = useState<boolean>(false);

  // Initial greeting
  useEffect(() => {
    synth.playBgmBattle();
    
    // Fetch funny introduction quote from Gemini on startup
    const fetchIntro = async () => {
      setLoadingDialogue(true);

      if (!aiCommentaryEnabled) {
        const fallback = `Prepare to feel the terrible wrath of ${wildEnemy.name}!`;
        setOpponentIntro(fallback);
        setLogs(prev => [`A wild level ${wildEnemy.level} ${wildEnemy.name} appeared!`, `"${fallback}"`]);
        setLoadingDialogue(false);
        return;
      }

      try {
        const response = await fetch("/api/gemini/dialogue", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            character: wildEnemy.name,
            type: "battle intro",
            context: `Encountering the player in a GBA-style battle. The player's active hero is ${activeHero?.name}.`
          })
        });
        const data = await response.json();
        if (data.dialogue) {
          setOpponentIntro(data.dialogue);
          setLogs(prev => [`A wild level ${wildEnemy.level} ${wildEnemy.name} appeared!`, `"${data.dialogue}"`]);
        }
      } catch (err) {
        console.warn("Failed to retrieve Gemini introduction, using backup.");
        const fallback = `Prepare to feel the terrible wrath of ${wildEnemy.name}!`;
        setOpponentIntro(fallback);
        setLogs(prev => [`A wild level ${wildEnemy.level} ${wildEnemy.name} appeared!`, `"${fallback}"`]);
      } finally {
        setLoadingDialogue(false);
      }
    };

    fetchIntro();
  }, [wildEnemy.id, aiCommentaryEnabled]);

  // Handle switching characters within active battle state
  const handleSwitchCharacter = (idx: number) => {
    if (idx === activeIdx) return;
    if (playerSquad[idx].hp <= 0) {
      addLog(`Cannot select fainted ${playerSquad[idx].name}!`);
      return;
    }

    // Save current active HP back to memory if fainted helper hasn't run
    activeHero.hp = playerHp;

    setActiveIdx(idx);
    const newHero = playerSquad[idx];
    setPlayerHp(newHero.hp);
    addLog(`Go, ${newHero.name}! Send 'em packing!`);
    setActiveMenu("main");
    synth.playSfxClick();

    // Give enemy a free attack turn
    setTurn("enemy");
    setTimeout(() => {
      triggerEnemyAction(newHero, enemyHp);
    }, 1200);
  };

  const addLog = (msg: string) => {
    setLogs(prev => [...prev, msg].slice(-10)); // keep last 10 lines
  };

  // Fetch live combat remarks from Gemini
  const fetchLiveCommentary = async (actor: string, target: string, move: Move, dmg: number, isCrit: boolean) => {
    if (!aiCommentaryEnabled) return;
    setCommentaryLoading(true);
    try {
      const response = await fetch("/api/gemini/combat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actor, target, move: move.name, damage: dmg, isCritical: isCrit })
      });
      const data = await response.json();
      if (data.commentary) {
        setGeminiComment(data.commentary);
        addLog(`🎙️ [Commentator]: "${data.commentary}"`);
      }
    } catch (e) {
      console.warn("Dampened commentators error:", e);
    } finally {
      setCommentaryLoading(false);
    }
  };

  // Turn logic: Player Strike action
  const handleAttack = async (move: Move) => {
    if (turn !== "player" || isBusy || playerHp <= 0) return;
    setIsBusy(true);
    setActiveMenu("main");

    // Attack state trigger
    setPlayerAnim("attack");
    addLog(`${activeHero.name} used "${move.name}"!`);
    
    // Critical multiplier logic 12% probability
    const isCrit = Math.random() < 0.12;
    const baseDamage = move.damage;
    const dodge = Math.random() < 0.05; // 5% miss chance

    if (isCrit) {
      synth.playSfxCrit();
    } else {
      synth.playSfxAttack();
    }

    setTimeout(async () => {
      setPlayerAnim("idle");
      
      if (dodge) {
        setLogs(prev => [...prev, `But ${wildEnemy.name} agilely sidestepped the attack!`]);
        setTurn("enemy");
        setIsBusy(false);
        // Enemy rebound turn
        setTimeout(() => triggerEnemyAction(activeHero, enemyHp), 1000);
        return;
      }

      const rawDamage = Math.round(baseDamage * (isCrit ? 1.5 : 1));
      // Factor defense
      const damageDefended = Math.max(5, rawDamage - Math.round(wildEnemy.defense * 0.1));
      setEnemyAnim("hit");

      const finalEnemyHp = Math.max(0, enemyHp - damageDefended);
      setEnemyHp(finalEnemyHp);

      addLog(`${wildEnemy.name} took ${damageDefended} HP damage!${isCrit ? ' A ridiculously critical hit!' : ''}`);
      
      // Fetch dynamic commentary from Gemini
      fetchLiveCommentary(activeHero.name, wildEnemy.name, move, damageDefended, isCrit);

      setTimeout(() => {
        setEnemyAnim("idle");
        
        if (finalEnemyHp <= 0) {
          handleVictory();
        } else {
          setTurn("enemy");
          setIsBusy(false);
          // Proceed to enemy AI response loop
          setTimeout(() => triggerEnemyAction(activeHero, finalEnemyHp), 1200);
        }
      }, 800);
    }, 600);
  };

  // Turn logic: Enemy Reply Strike
  const triggerEnemyAction = (playerChar: ParodyCharacter, currentEnemyHp: number) => {
    if (currentEnemyHp <= 0 || playerHp <= 0) return;
    setIsBusy(true);

    const randomMove = wildEnemy.moves[Math.floor(Math.random() * wildEnemy.moves.length)];
    setEnemyAnim("attack");
    addLog(`Enemy ${wildEnemy.name} uses "${randomMove.name}"!`);

    setTimeout(() => {
      setEnemyAnim("idle");
      synth.playSfxAttack();

      const isCrit = Math.random() < 0.10;
      const rawDmg = Math.round(randomMove.damage * (isCrit ? 1.4 : 1));
      const finalDmg = Math.max(4, rawDmg - Math.round(playerChar.defense * 0.1));

      setPlayerAnim("hit");
      const nextPlayerHp = Math.max(0, playerHp - finalDmg);
      setPlayerHp(nextPlayerHp);
      playerChar.hp = nextPlayerHp; // save state

      addLog(`${playerChar.name} sustained ${finalDmg} damage!`);

      setTimeout(() => {
        setPlayerAnim("idle");
        setIsBusy(false);

        if (nextPlayerHp <= 0) {
          handlePlayerDefeated(playerChar);
        } else {
          setTurn("player");
        }
      }, 700);
    }, 600);
  };

  // Handle Items commands
  const handleUseItem = (type: "potions" | "revives" | "candy") => {
    if (inventory[type] <= 0) return;
    synth.playSfxHeal();

    if (type === "potions") {
      if (playerHp >= activeHero.maxHp) {
        addLog(`${activeHero.name} is already bursting with healthcare!`);
        return;
      }
      const healed = Math.min(activeHero.maxHp, playerHp + 60);
      setPlayerHp(healed);
      activeHero.hp = healed;
      addLog(`Used Potion! Healed ${activeHero.name} by 60 health lines.`);
      onModifyInventory("potions", -1);
    } else if (type === "revives") {
      // Find fainted squad character
      const faintedIdx = playerSquad.findIndex(c => c.hp <= 0);
      if (faintedIdx === -1) {
        addLog("No currently fainted squad members found to revive.");
        return;
      }
      playerSquad[faintedIdx].hp = Math.round(playerSquad[faintedIdx].maxHp * 0.5);
      addLog(`Used Revive! Resurrected ${playerSquad[faintedIdx].name} with half integrity!`);
      onModifyInventory("revives", -1);
    } else if (type === "candy") {
      // Direct battle level boost!
      activeHero.level += 1;
      activeHero.maxHp = Math.round(activeHero.maxHp * 1.1);
      activeHero.hp = activeHero.maxHp;
      setPlayerHp(activeHero.maxHp);
      addLog(`Used XP Candy! Level upgraded! ${activeHero.name} level is now ${activeHero.level}!`);
      onModifyInventory("candy", -1);
    }

    setActiveMenu("main");
    // Hand over state back to combat response
    setTurn("enemy");
    setTimeout(() => triggerEnemyAction(activeHero, enemyHp), 1000);
  };

  // Attempt to capture parodic character using network net
  const handleThrowSpaghettiNet = () => {
    if (isBusy) return;
    setIsBusy(true);
    addLog(`Throwing spaghetti net at wild ${wildEnemy.name}...`);
    synth.playSfxGachaRoll();

    setTimeout(() => {
      // Catch rate corresponds with remaining HP percentage (lower = higher capture rate)
      const hpPct = enemyHp / enemyMaxHp;
      const targetRate = 0.85 - hpPct * 0.6; // max 85%, min 25% catch rate
      const captureRoll = Math.random();

      if (captureRoll < targetRate) {
        synth.playSfxLevelUp();
        addLog(`Success! Captivated ${wildEnemy.name} with warm marinara sauce!`);
        setTimeout(() => {
          onBattleEnd({
            result: "captured",
            capturedCharacter: wildEnemy,
            coinsEarned: 15
          });
        }, 1500);
      } else {
        addLog(`Argh! The messy noodles slipped! ${wildEnemy.name} escaped the net!`);
        setIsBusy(false);
        setTurn("enemy");
        setTimeout(() => triggerEnemyAction(activeHero, enemyHp), 1000);
      }
    }, 1500);
  };

  // Escape Battle
  const handleFlee = () => {
    if (isBusy) return;
    synth.playSfxFlee();
    addLog("Tactical retreating commenced... running away!");
    setTimeout(() => {
      onBattleEnd({ result: "escaped" });
    }, 1000);
  };

  // End conditions
  const handleVictory = () => {
    setEnemyAnim("faint");
    synth.playSfxLevelUp();
    addLog(`Hooray! Defeated Wild ${wildEnemy.name}!`);

    const coinsReward = 20 + wildEnemy.level * 4;
    const combatXp = 30 + wildEnemy.level * 5;

    setTimeout(() => {
      onBattleEnd({
        result: "victory",
        xpGained: combatXp,
        coinsEarned: coinsReward
      });
    }, 1500);
  };

  const handlePlayerDefeated = (faintedHero: ParodyCharacter) => {
    faintedHero.hp = 0; // lock fainted state
    setPlayerHp(0);
    setPlayerAnim("faint");
    addLog(`Oh no! ${faintedHero.name} fainted!`);

    // Check if there are other living heroes remaining
    const remainingLiving = playerSquad.some(c => c.hp > 0);
    if (remainingLiving) {
      setTimeout(() => {
        addLog("Choose a healthy squad member to deploy!");
        setActiveMenu("switch");
      }, 1200);
    } else {
      // Entire squad wiped out
      setTimeout(() => {
        addLog("Your entire active squad has fainted! Defeated.");
        setTimeout(() => {
          onBattleEnd({ result: "defeated" });
        }, 1500);
      }, 1200);
    }
  };

  // Color determination for HP indicators
  const getHpColor = (current: number, max: number) => {
    const pct = current / max;
    if (pct > 0.5) return "bg-emerald-500 shadow-emerald-500/30";
    if (pct > 0.2) return "bg-amber-500 shadow-amber-500/30";
    return "bg-rose-600 animate-pulse shadow-rose-600/40";
  };

  return (
    <div className="flex flex-col items-center bg-slate-900 border-4 border-slate-700 rounded-3xl p-4 md:p-6 shadow-2xl relative w-full overflow-hidden text-slate-100 font-mono">
      {/* Background commentary block */}
      <div className="w-full bg-slate-950 p-3 rounded-2xl border border-slate-800 mb-4 flex items-center justify-between text-xs gap-3">
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${aiCommentaryEnabled ? "bg-rose-500 animate-ping" : "bg-slate-500"} `}></div>
          <span className={`font-bold uppercase tracking-wider text-[10px] ${aiCommentaryEnabled ? "text-rose-400" : "text-slate-400"}`}>
            {aiCommentaryEnabled ? "GEMINI CO-CASTER:" : "MOCK CO-CASTER:"}
          </span>
        </div>
        <p className="text-slate-300 italic flex-1 text-center truncate px-2">
          {commentaryLoading ? "Typing professional sports trash..." : geminiComment || (aiCommentaryEnabled ? "Waiting for absolute pure comedy to strike..." : "Commentary desactivado")}
        </p>
        {aiCommentaryEnabled && <span className="text-slate-500 text-[9px]">v3.5 Flash</span>}
      </div>

      {/* Main retro stage viewport */}
      <div className="w-full h-80 relative bg-linear-to-b from-sky-400 to-emerald-250 rounded-2xl overflow-hidden border-4 border-slate-800 shadow-inner">
        {/* Floating clouds sky elements */}
        <div className="absolute top-4 left-6 w-24 h-6 bg-white/40 rounded-full blur-xs animate-pulse"></div>
        <div className="absolute top-12 right-12 w-32 h-8 bg-white/40 rounded-full blur-xs"></div>

        {/* --- ENEMY SCREEN PLATFORM --- */}
        <div className="absolute top-8 right-8 flex flex-col items-end z-10 w-44 md:w-56">
          <div className="bg-slate-950/90 text-white rounded-xl p-2 border-2 border-slate-800 shadow-md w-full">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-[13px] text-amber-300">{wildEnemy.name}</span>
              <span className="text-[10px] text-slate-400">Lv. {wildEnemy.level}</span>
            </div>
            {/* HP bar */}
            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden mt-1.5 border border-slate-900">
              <div
                className={`h-full transition-all duration-300 ${getHpColor(enemyHp, enemyMaxHp)}`}
                style={{ width: `${(enemyHp / enemyMaxHp) * 100}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-[10px] mt-1 text-slate-300">
              <span>HP bar status:</span>
              <span className="font-extrabold">{enemyHp} / {enemyMaxHp}</span>
            </div>
            <div className="text-[9px] text-indigo-300 uppercase tracking-widest mt-0.5 text-right">{wildEnemy.rarity}</div>
          </div>
        </div>

        {/* Animated Enemy Avatar */}
        <div
          className={`absolute top-16 right-20 text-6xl md:text-7xl transition-all duration-150 transform z-5 ${
            enemyAnim === "hit" ? "animate-bounce brightness-50 contrast-200 translate-x-2" :
            enemyAnim === "attack" ? "-translate-x-14 translate-y-8 scale-110 rotate-12" :
            enemyAnim === "faint" ? "translate-y-24 opacity-0 scale-50 rotate-90" : "animate-pulse"
          }`}
        >
          {wildEnemy.emoji.substring(0, 3)}
          {enemyAnim === "hit" && <div className="absolute -inset-2 bg-red-600/30 rounded-full filter blur-md"></div>}
        </div>

        {/* --- PLAYER SCREEN PLATFORM --- */}
        <div className="absolute bottom-6 left-8 flex flex-col z-10 w-44 md:w-56">
          <div className="bg-slate-950/90 text-white rounded-xl p-2 border-2 border-slate-800 shadow-md w-full">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-[13px] text-emerald-400">{activeHero.name}</span>
              <span className="text-[10px] text-slate-400">Lv. {activeHero.level}</span>
            </div>
            {/* HP bar */}
            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden mt-1.5 border border-slate-900">
              <div
                className={`h-full transition-all duration-300 ${getHpColor(playerHp, activeHero.maxHp)}`}
                style={{ width: `${(playerHp / activeHero.maxHp) * 100}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-[10px] mt-1 text-slate-300">
              <span>Active health:</span>
              <span className="font-extrabold">{playerHp} / {activeHero.maxHp}</span>
            </div>
          </div>
        </div>

        {/* Animated Active Hero Avatar */}
        <div
          className={`absolute bottom-12 left-20 text-6xl md:text-7.5xl transition-all duration-150 transform z-5 ${
            playerAnim === "hit" ? "animate-bounce brightness-50 contrast-200 -translate-x-2" :
            playerAnim === "attack" ? "translate-x-14 -translate-y-8 scale-115 -rotate-12" :
            playerAnim === "faint" ? "translate-y-24 opacity-0 scale-50" : "animate-pulse"
          }`}
          style={{ transformOrigin: "bottom center" }}
        >
          {activeHero.emoji.substring(activeHero.emoji.length - 3)}
          {playerAnim === "hit" && <div className="absolute -inset-2 bg-red-600/30 rounded-full filter blur-md"></div>}
        </div>
      </div>

      {/* Narrative logs terminal */}
      <div className="w-full bg-slate-950/90 h-24 overflow-y-auto p-2 border-2 border-slate-800 rounded-xl my-4 text-xs font-mono scrollbar-thin text-stone-200">
        {loadingDialogue && <div className="text-amber-400 select-none animate-pulse">📡 Fetching hilarious dialogue counter...</div>}
        {logs.map((log, index) => (
          <div key={index} className="py-0.5 border-b border-slate-900 last:border-0 flex items-start gap-1.5 leading-relaxed">
            <span className="text-amber-500">▶</span>
            <span>{log}</span>
          </div>
        ))}
      </div>

      {/* Fight Action Selection controls */}
      <div className="w-full flex-1">
        {activeMenu === "main" && (
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setActiveMenu("fight")}
              disabled={isBusy || turn !== "player"}
              className="py-3 px-4 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:bg-slate-800 disabled:text-slate-500 font-bold border-2 border-orange-500 hover:border-orange-400 text-sm tracking-wider uppercase transition shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Flame className="w-4 h-4 animate-bounce" />
              FIGHT (COMEDY)
            </button>

            <button
              onClick={() => setActiveMenu("switch")}
              disabled={isBusy}
              className="py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 font-bold border-2 border-indigo-500 hover:border-indigo-400 text-sm tracking-wider uppercase transition shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              SQUAD SWAP
            </button>

            <button
              onClick={() => setActiveMenu("items")}
              disabled={isBusy || turn !== "player"}
              className="py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:bg-slate-800 disabled:text-slate-500 font-bold border-2 border-teal-500 hover:border-teal-400 text-sm tracking-wider uppercase transition shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Heart className="w-4 h-4" />
              USE DRUG / ITEM
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleThrowSpaghettiNet}
                disabled={isBusy || turn !== "player"}
                className="py-2 px-2 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-bold border-2 border-amber-300 disabled:bg-slate-800 disabled:text-slate-500 flex items-center justify-center gap-1.5 transition text-xs"
                title="Throw marinara net to capture parody character"
              >
                <span>🕸️ NET</span>
              </button>
              <button
                onClick={handleFlee}
                disabled={isBusy}
                className="py-2 px-2 rounded-xl bg-slate-700 hover:bg-slate-600 active:scale-95 text-white font-bold border-2 border-slate-600 disabled:bg-slate-800 disabled:text-slate-500 flex items-center justify-center gap-1 transition text-xs"
              >
                <span>🏃 FLEE</span>
              </button>
            </div>
          </div>
        )}

        {/* Fight menu selection */}
        {activeMenu === "fight" && (
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center pb-1.5 border-b border-slate-800">
              <span className="text-xs text-orange-400 uppercase tracking-widest font-bold">SELECT MOVES</span>
              <button
                onClick={() => setActiveMenu("main")}
                className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {activeHero.moves.map((move, idx) => (
                <button
                  key={idx}
                  onClick={() => handleAttack(move)}
                  className="p-3 bg-slate-800 hover:bg-slate-750 hover:text-amber-300 text-left rounded-xl border border-slate-700 hover:border-amber-400/50 transition cursor-pointer flex flex-col justify-between"
                >
                  <div className="font-bold text-sm tracking-wide mb-1 flex items-center justify-between w-full">
                    <span>{move.name}</span>
                    <span className="text-[10px] text-rose-400">Atk: {move.damage}</span>
                  </div>
                  <p className="text-[10.5px] text-slate-400 leading-tight">{move.description}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Items usage selection menu */}
        {activeMenu === "items" && (
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center pb-1 border-b border-slate-800">
              <span className="text-xs text-teal-400 uppercase tracking-widest font-bold">USE INVENTORY</span>
              <button
                onClick={() => setActiveMenu("main")}
                className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={() => handleUseItem("potions")}
                disabled={inventory.potions <= 0}
                className="p-3 bg-slate-800 disabled:opacity-50 hover:bg-slate-700 rounded-xl border border-slate-700 hover:border-teal-500 text-center flex flex-col items-center cursor-pointer"
              >
                <span className="text-2xl mb-1">🧪</span>
                <span className="font-bold text-xs uppercase">Health Pot</span>
                <span className="text-[11px] text-slate-400 mt-1">{inventory.potions} Left</span>
              </button>

              <button
                onClick={() => handleUseItem("revives")}
                disabled={inventory.revives <= 0}
                className="p-3 bg-slate-800 disabled:opacity-50 hover:bg-slate-700 rounded-xl border border-slate-700 hover:border-teal-500 text-center flex flex-col items-center cursor-pointer"
              >
                <span className="text-2xl mb-1">🩹</span>
                <span className="font-bold text-xs uppercase">Revival Kit</span>
                <span className="text-[11px] text-slate-400 mt-1">{inventory.revives} Left</span>
              </button>

              <button
                onClick={() => handleUseItem("candy")}
                disabled={inventory.candy <= 0}
                className="p-3 bg-slate-800 disabled:opacity-50 hover:bg-slate-700 rounded-xl border border-slate-700 hover:border-teal-500 text-center flex flex-col items-center cursor-pointer"
              >
                <span className="text-2xl mb-1">🍬</span>
                <span className="font-bold text-xs uppercase">Level Up Candy</span>
                <span className="text-[11px] text-slate-400 mt-1">{inventory.candy} Left</span>
              </button>
            </div>
          </div>
        )}

        {/* Squad Switch Selection list */}
        {activeMenu === "switch" && (
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center pb-1 border-b border-slate-800">
              <span className="text-xs text-indigo-400 uppercase tracking-widest font-bold">CHOOSE PARODY FIGHTER</span>
              <button
                onClick={() => setActiveMenu("main")}
                disabled={playerHp <= 0} // Can't go back if current lead is wiped out
                className="text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {playerSquad.map((member, i) => (
                <button
                  key={i}
                  onClick={() => handleSwitchCharacter(i)}
                  disabled={member.hp <= 0 || i === activeIdx}
                  className={`p-3 text-left rounded-xl border flex items-center justify-between gap-3 cursor-pointer ${
                    i === activeIdx ? "bg-slate-900 border-indigo-500 text-indigo-400 pointer-events-none" :
                    member.hp <= 0 ? "bg-slate-900/40 border-slate-800 text-slate-500" : "bg-slate-800 hover:bg-slate-750 border-slate-700 text-white"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{member.emoji.substring(0, 3)}</span>
                    <div>
                      <div className="font-bold text-sm">{member.name}</div>
                      <div className="text-[10px] text-slate-400">Lv. {member.level}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] font-bold">{member.hp} / {member.maxHp} HP</div>
                    <div className="text-[9px] text-slate-400">{member.hp <= 0 ? "FAINTED" : "HEALTHY"}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
