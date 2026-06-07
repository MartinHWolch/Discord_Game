import React, { useState } from "react";
import { ParodyCharacter } from "../types";
import { ALL_CHARACTERS_DATA, createParodyCharacter } from "../charactersData";
import { synth } from "../utils/audioSynth";
import { Sparkles, Trophy, Award, Gift, RefreshCw, Star, Info } from "lucide-react";

interface GachaMachineProps {
  coins: number;
  gems: number;
  onModifyRewards: (coins: number, gems: number) => void;
  onUnlockCharacter: (char: ParodyCharacter) => void;
  onGainCandy: (amount: number) => void;
  collection: ParodyCharacter[];
}

export function GachaMachine({
  coins,
  gems,
  onModifyRewards,
  onUnlockCharacter,
  onGainCandy,
  collection
}: GachaMachineProps) {
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [gachaResult, setGachaResult] = useState<ParodyCharacter | null>(null);
  const [duplicateNote, setDuplicateNote] = useState<string | null>(null);
  const [activeTierLight, setActiveTierLight] = useState<string>("text-slate-500");

  const COST_COINS = 50;
  const COST_GEMS = 1;

  const pullGacha = (currency: "coins" | "gems") => {
    if (isRolling) return;
    
    if (currency === "coins" && coins < COST_COINS) {
      synth.playNote(150, 0.15, "triangle", 0.08); // Error tone
      alert("Insufficient Coins! Keep exploring and opening chest locks to earn more!");
      return;
    }
    if (currency === "gems" && gems < COST_GEMS) {
      synth.playNote(150, 0.15, "triangle", 0.08); // Error tone
      alert("Insufficient Gacha Gems! Defeat parody bosses to collect gems!");
      return;
    }

    // Spend currency
    if (currency === "coins") {
      onModifyRewards(-COST_COINS, 0);
    } else {
      onModifyRewards(0, -COST_GEMS);
    }

    // Start rolling animation
    setIsRolling(true);
    setGachaResult(null);
    setDuplicateNote(null);
    
    // Play synthesis rolling loop
    synth.playSfxGachaRoll();

    // Flash neon lights
    const interval = setInterval(() => {
      const lights = ["text-teal-400", "text-blue-400", "text-purple-400", "text-yellow-400"];
      setActiveTierLight(lights[Math.floor(Math.random() * lights.length)]);
    }, 100);

    setTimeout(() => {
      clearInterval(interval);
      setIsRolling(false);

      // Select random character based on Gacha weights
      const rand = Math.random();
      let chosenId = "pikachulo";

      if (rand < 0.06) {
        // Legendary (Son Gokuh)
        chosenId = "son_gokuh";
        setActiveTierLight("text-yellow-400 animate-bounce");
      } else if (rand < 0.35) {
        // Epic (Spoderman, Batmano, El Jokeador)
        const epics = ["spoderman", "batmano", "el_jokeador"];
        chosenId = epics[Math.floor(Math.random() * epics.length)];
        setActiveTierLight("text-purple-400 animate-pulse");
      } else if (rand < 0.70) {
        // Rare (Naruto Pro, Ironia Man)
        const rares = ["naruto_pro", "ironia_man"];
        chosenId = rares[Math.floor(Math.random() * rares.length)];
        setActiveTierLight("text-blue-400");
      } else {
        // Common (Pikachulo)
        chosenId = "pikachulo";
        setActiveTierLight("text-teal-400");
      }

      // Generate actual instance
      const isDuplicate = collection.some(c => c.id === chosenId);
      const newChar = createParodyCharacter(chosenId, 1);

      if (isDuplicate) {
        // Duplicate compensation
        synth.playSfxChestOpen();
        onGainCandy(2);
        onModifyRewards(15, 0); // Partial coin refund
        setDuplicateNote(`⚠️ DUPLICATE ROLL! Compensated with: +15 coins back & +2 XP Candies!`);
      } else {
        // Unlock new!
        synth.playSfxLevelUp();
        onUnlockCharacter(newChar);
      }

      setGachaResult(newChar);
    }, 1500);
  };

  const getRarityBadgeStyle = (rarity: string) => {
    switch (rarity) {
      case "Legendary": return "bg-yellow-500/20 text-yellow-300 border-yellow-500/50";
      case "Epic": return "bg-purple-500/20 text-purple-300 border-purple-500/50";
      case "Rare": return "bg-blue-500/20 text-blue-300 border-blue-500/50";
      default: return "bg-teal-500/20 text-teal-300 border-teal-500/50";
    }
  };

  return (
    <div className="flex flex-col items-center bg-slate-900 border-4 border-slate-700 rounded-3xl p-6 shadow-2xl relative w-full overflow-hidden text-slate-100 font-mono">
      <div className="flex justify-between items-center w-full pb-3 border-b border-slate-800 mb-6">
        <div>
          <h2 className="text-lg font-extrabold text-amber-400 uppercase tracking-wider flex items-center gap-2">
            🎰 GASHAPON CASINO
          </h2>
          <p className="text-slate-400 text-[11px] mt-0.5">Unlock parodic legends of the internet</p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 mr-1.5">Gold:</span>
            <span className="text-yellow-400 font-bold">{coins} 🪙</span>
          </div>
          <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 mr-1.5">Gems:</span>
            <span className="text-indigo-400 font-bold">{gems} 💎</span>
          </div>
        </div>
      </div>

      {/* Main Gacha Machine visual panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
        {/* Left machine representation */}
        <div className="bg-slate-950 border-4 border-slate-800 rounded-3xl p-6 flex flex-col items-center relative shadow-inner">
          <div className="absolute top-4 left-4 flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500 animate-pulse delay-100"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse delay-300"></span>
          </div>

          {/* Golden/Neon Glass box dome */}
          <div className="w-full bg-slate-900 h-44 rounded-2xl border-2 border-slate-800 flex items-center justify-center p-3 relative overflow-hidden my-4 shadow-inner">
            <div className="absolute top-0 inset-x-0 bg-linear-to-b from-white/10 to-transparent h-6"></div>
            
            {isRolling ? (
              <div className="flex flex-col items-center animate-bounce">
                <span className="text-5xl animate-spin inline-block">🔮</span>
                <span className="text-xs text-amber-400 uppercase tracking-widest font-bold mt-2 animate-pulse">
                  SUMMONING SQUAD...
                </span>
              </div>
            ) : gachaResult ? (
              <div className="flex flex-col items-center animate-fade-in">
                <span className="text-[72px] drop-shadow-lg">{gachaResult.emoji.substring(0, 3)}</span>
                <div className={`text-xs uppercase font-extrabold tracking-widest mt-2 ${activeTierLight}`}>
                  ★ {gachaResult.rarity} UNLOCKED ★
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center p-4">
                <span className="text-5xl mb-2 filter drop-shadow-md">🎰</span>
                <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                  Put cash in slot and pull the giant crank to unlock epic parodic heroes.
                </p>
              </div>
            )}
            
            {/* Soft decorative background shadow circles */}
            <div className="absolute bottom-[-20px] right-[-20px] w-40 h-40 rounded-full bg-indigo-500/5 filter blur-xl"></div>
          </div>

          <div className="text-[10px] text-slate-500 text-center mb-4 uppercase tracking-widest leading-loose">
            Rates: Common 30% | Rare 35% | Epic 29% | <span className="text-yellow-400 font-bold hover:animate-ping">Legendary 6%</span>
          </div>

          {/* Action slots controls */}
          <div className="grid grid-cols-2 gap-4 w-full">
            <button
              onClick={() => pullGacha("coins")}
              disabled={isRolling}
              className="py-3 px-2 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold font-mono transition border-2 border-amber-300 shadow-lg active:scale-95 disabled:opacity-50 cursor-pointer text-center text-xs flex flex-col items-center"
            >
              <span className="text-lg">🪙</span>
              <span className="font-bold mt-0.5">ROLL FOR COINS</span>
              <span className="text-[10px] text-slate-800 font-semibold mt-1">Cost: 50 Gold</span>
            </button>

            <button
              onClick={() => pullGacha("gems")}
              disabled={isRolling}
              className="py-3 px-2 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold font-mono transition border-2 border-indigo-400 shadow-lg active:scale-95 disabled:opacity-50 cursor-pointer text-center text-xs flex flex-col items-center"
            >
              <span className="text-lg">💎</span>
              <span className="font-bold mt-0.5">PREMIUM CRYSTAL</span>
              <span className="text-[10px] text-slate-300 font-semibold mt-1">Cost: 1 Gems</span>
            </button>
          </div>
        </div>

        {/* Right Details/Results pane */}
        <div className="flex flex-col justify-center bg-slate-950 border border-slate-800 rounded-3xl p-6 relative">
          {gachaResult ? (
            <div className="flex flex-col items-center text-center animate-fade-in animate-duration-300">
              <div className="flex items-center gap-2 mb-2">
                <span className={`px-2.5 py-0.5 text-[10px] font-extrabold uppercase border-2 rounded-full ${getRarityBadgeStyle(gachaResult.rarity)}`}>
                  {gachaResult.rarity}
                </span>
                <span className="text-[10px] text-slate-500">LEVEL 1 STATUS</span>
              </div>
              
              <h3 className="text-2xl font-black text-amber-400 uppercase tracking-wider mb-1">
                {gachaResult.name}
              </h3>
              <p className="text-indigo-300 italic text-xs mb-4">
                "{gachaResult.title}"
              </p>

              {/* Duplicate details */}
              {duplicateNote && (
                <div className="w-full bg-slate-900 border border-amber-500/20 p-2 text-center rounded-xl text-[10px] text-amber-300 font-semibold mb-4 animate-bounce">
                  {duplicateNote}
                </div>
              )}

              {/* Bio details card */}
              <p className="text-xs text-stone-300 leading-relaxed max-w-sm mb-4 bg-slate-900 p-3 rounded-xl border border-slate-800/60 shadow-inner">
                {gachaResult.backStory}
              </p>

              {/* Quick stats list */}
              <div className="w-full grid grid-cols-2 gap-2 text-[10.5px] border-t border-slate-800 pt-4">
                <div className="bg-slate-900 p-1.5 rounded-lg border border-slate-800 flex justify-between">
                  <span className="text-slate-500">HEALTH HP:</span>
                  <span className="font-bold text-emerald-400">{gachaResult.maxHp}</span>
                </div>
                <div className="bg-slate-900 p-1.5 rounded-lg border border-slate-800 flex justify-between">
                  <span className="text-slate-500">COMEDY ATTACK:</span>
                  <span className="font-bold text-rose-400">{gachaResult.attack}</span>
                </div>
                <div className="bg-slate-900 p-1.5 rounded-lg border border-slate-800 flex justify-between">
                  <span className="text-slate-500">LAUGH DEFENSE:</span>
                  <span className="font-bold text-blue-400">{gachaResult.defense}</span>
                </div>
                <div className="bg-slate-900 p-1.5 rounded-lg border border-slate-800 flex justify-between">
                  <span className="text-slate-500">SWAP SPEED:</span>
                  <span className="font-bold text-indigo-400">{gachaResult.speed}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center text-slate-500 text-center py-10 select-none">
              <Gift className="w-16 h-16 text-slate-800 mb-3 animate-pulse" />
              <h3 className="text-sm font-bold uppercase tracking-wider mb-1">
                Awaiting Roll Outcomes
              </h3>
              <p className="text-[10.5px] max-w-xs leading-relaxed text-slate-600">
                Loot containers, gather coins, and put them inside the machine to reveal detailed parodic stat sheets.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
