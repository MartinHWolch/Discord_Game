import React, { useState } from "react";
import { ParodyCharacter } from "../types";
import { synth } from "../utils/audioSynth";
import { ArrowUpDown, Shield, Swords, Sparkles, Smile, Star, ArrowLeft } from "lucide-react";

interface SquadEditorProps {
  collection: ParodyCharacter[];
  squad: ParodyCharacter[];
  inventory: { potions: number; revives: number; candy: number };
  onModifyCandyCount: (amount: number) => void;
  onUpdateSquad: (newSquad: ParodyCharacter[]) => void;
}

export function SquadEditor({
  collection,
  squad,
  inventory,
  onModifyCandyCount,
  onUpdateSquad
}: SquadEditorProps) {
  const [selectedChar, setSelectedChar] = useState<ParodyCharacter | null>(squad[0] || null);

  const handleDeployToSquad = (char: ParodyCharacter) => {
    // Check if already in squad
    const inSquadIdx = squad.findIndex(s => s.id === char.id);
    if (inSquadIdx !== -1) {
      // Is already in squad, don't re-deploy
      synth.playNote(150, 0.1, "triangle", 0.05); // low buzzy
      return;
    }

    // Determine deployment slot: if squad has less than 3, just push.
    // Otherwise, replace the selected active squad member or slot 2/3.
    synth.playSfxClick();
    let updated: ParodyCharacter[] = [];

    if (squad.length < 3) {
      updated = [...squad, char];
    } else {
      // Swap out selected character in editor OR the last slot
      const replaceId = selectedChar ? selectedChar.id : squad[2].id;
      const replaceIdx = squad.findIndex(s => s.id === replaceId);
      updated = [...squad];
      updated[replaceIdx !== -1 ? replaceIdx : 2] = char;
    }

    onUpdateSquad(updated);
    setSelectedChar(char);
  };

  const handleRemoveFromSquad = (char: ParodyCharacter) => {
    if (squad.length <= 1) {
      synth.playNote(150, 0.1, "sine", 0.08);
      alert("Must retain at least 1 parodic hero in the active squad!");
      return;
    }
    synth.playSfxFlee();
    const filtered = squad.filter(s => s.id !== char.id);
    onUpdateSquad(filtered);
    if (selectedChar?.id === char.id) {
      setSelectedChar(filtered[0]);
    }
  };

  const handleFeedCandy = (char: ParodyCharacter) => {
    if (inventory.candy <= 0) {
      synth.playNote(150, 0.15, "triangle", 0.05);
      return;
    }

    // Spend candy
    onModifyCandyCount(-1);
    synth.playSfxHeal();

    // Grant +100 XP
    char.xp += 100;
    if (char.xp >= char.maxXp) {
      // Level Up!
      char.level += 1;
      char.xp = Math.max(0, char.xp - char.maxXp);
      char.maxXp = char.level * 100;

      // Scale stats up (+12% per level)
      char.maxHp = Math.round(char.maxHp * 1.12);
      char.hp = char.maxHp; // fully heal
      char.attack = Math.round(char.attack * 1.12);
      char.defense = Math.round(char.defense * 1.12);
      char.speed = Math.round(char.speed * 1.12);

      // Scale moves damage
      char.moves.forEach(m => {
        m.damage = Math.round(m.damage * 1.12);
      });

      synth.playSfxLevelUp();
      alert(`🎉 LEVEL UP! ${char.name} grew to level ${char.level}! HP and damage potential increased!`);
    }

    // Force selection rerender
    setSelectedChar({ ...char });
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case "Legendary": return "text-yellow-400";
      case "Epic": return "text-purple-400";
      case "Rare": return "text-blue-400";
      default: return "text-teal-400";
    }
  };

  return (
    <div className="flex flex-col items-center bg-slate-900 border-4 border-slate-700 rounded-3xl p-6 shadow-2xl relative w-full overflow-hidden text-slate-100 font-mono">
      <div className="flex justify-between items-center w-full pb-3 border-b border-slate-800 mb-6">
        <div>
          <h2 className="text-lg font-extrabold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
            🛡️ SQUAD DECK & SQUASH EDITOR
          </h2>
          <p className="text-slate-400 text-[11px] mt-0.5 font-mono">Deploy active fighters & level up their comedic metrics</p>
        </div>
        <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-xs">
          <span className="text-slate-400 mr-2">Level Candy (🍬):</span>
          <span className="text-teal-400 font-bold">{inventory.candy} Left</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full">
        {/* Left Column: List of All Unlocked characters from Reserves */}
        <div className="lg:col-span-1 bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col h-[500px]">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-2 mb-3">
            MEME RESERVES DECK (Unlocked: {collection.length})
          </h3>
          <div className="flex-1 overflow-y-auto space-y-2 pr-1.5 scrollbar-thin">
            {collection.map((char) => {
              const inSquad = squad.some(s => s.id === char.id);
              return (
                <button
                  key={char.id}
                  onClick={() => {
                    setSelectedChar(char);
                    synth.playSfxClick();
                  }}
                  className={`w-full text-left p-3 rounded-xl border flex items-center justify-between transition gap-2 cursor-pointer ${
                    selectedChar?.id === char.id
                      ? "bg-slate-900 border-indigo-500 text-indigo-300"
                      : "bg-slate-900/40 hover:bg-slate-900 border-slate-800 text-stone-300"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-3xl">{char.emoji.substring(0, 3)}</span>
                    <div>
                      <div className="font-bold text-sm leading-tight">{char.name}</div>
                      <div className="text-[10px] text-slate-500">Level {char.level}</div>
                    </div>
                  </div>
                  <div>
                    {inSquad ? (
                      <span className="text-[9px] font-bold bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-full border border-indigo-500/20 uppercase">
                        ACTIVE
                      </span>
                    ) : (
                      <span className="text-[9px] text-slate-500 font-medium">RESERVE</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Middle Column: Detailed Stat Sheet card of selected meme */}
        <div className="lg:col-span-1 bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-between h-[500px] relative">
          {selectedChar ? (
            <div className="w-full flex flex-col items-center flex-1 justify-between">
              {/* Header profile details */}
              <div className="flex flex-col items-center text-center w-full">
                <span className="text-6xl my-4 drop-shadow hover:scale-105 transition duration-200">
                  {selectedChar.emoji.substring(0, 3)}
                </span>
                <span className={`text-[10px] font-extrabold uppercase py-0.5 px-2 bg-slate-900 border border-slate-800 rounded-full mb-1 ${getRarityColor(selectedChar.rarity)}`}>
                  {selectedChar.rarity}
                </span>
                <h3 className="text-xl font-bold text-white tracking-wide">
                  {selectedChar.name}
                </h3>
                <p className="text-indigo-300 italic text-[11px] mb-3">
                  "{selectedChar.title}"
                </p>

                {/* Level metrics slider */}
                <div className="w-full bg-slate-900 px-3 py-2 rounded-xl border border-slate-800/80 mb-3 text-left">
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1 font-mono">
                    <span>Meme Progression:</span>
                    <span>{selectedChar.xp} / {selectedChar.maxXp} XP</span>
                  </div>
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-900">
                    <div
                      className="bg-indigo-400 h-full transition-all duration-300 shadow-sm shadow-indigo-400/25"
                      style={{ width: `${(selectedChar.xp / selectedChar.maxXp) * 100}%` }}
                    ></div>
                  </div>
                </div>

                <p className="text-[11px] text-stone-300 leading-relaxed bg-slate-900 p-2.5 rounded-xl border border-slate-800/40 text-left w-full h-16 overflow-y-auto scrollbar-thin mb-3">
                  {selectedChar.backStory}
                </p>
              </div>

              {/* Action operations controls */}
              <div className="w-full space-y-2 border-t border-slate-800/80 pt-4 mt-auto">
                {/* Feeds candy candy */}
                <button
                  onClick={() => handleFeedCandy(selectedChar)}
                  disabled={inventory.candy <= 0}
                  className="w-full py-2.5 px-3 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 font-bold border-2 border-teal-500 text-[11.5px] tracking-wider uppercase transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer text-white"
                >
                  <Smile className="w-4 h-4 animate-bounce" />
                  FEED LEVEL CANDY (-1 🍬)
                </button>

                {squad.some(s => s.id === selectedChar.id) ? (
                  <button
                    onClick={() => handleRemoveFromSquad(selectedChar)}
                    className="w-full py-2.5 px-3 rounded-xl bg-rose-950 hover:bg-rose-900 text-rose-300 font-bold border-2 border-rose-9 * 500 hover:border-rose-700 text-[11.5px] uppercase tracking-wider transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    WITHDRAW FROM SQUAD
                  </button>
                ) : (
                  <button
                    onClick={() => handleDeployToSquad(selectedChar)}
                    className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-bold border-2 border-indigo-500 hover:border-indigo-400 text-[11.5px] uppercase tracking-wider transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 text-white"
                  >
                    DEPLOY TO ACTIVE SQUAD
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-500 text-center h-full select-none">
              <Star className="w-12 h-12 text-slate-850 mb-2" />
              <p className="text-xs">Select any unlocked character on the left reserve grid to adjust their stats.</p>
            </div>
          )}
        </div>

        {/* Right Column: Active Active Squad (Max 3) layout */}
        <div className="lg:col-span-1 bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col h-[500px]">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-2 mb-4">
            CURRENT COMPETING SQUAD (Active: {squad.length}/3)
          </h3>

          <div className="space-y-3 flex-1 flex flex-col justify-start">
            {squad.map((member, slotIdx) => (
              <div
                key={member.id}
                onClick={() => {
                  setSelectedChar(member);
                  synth.playSfxClick();
                }}
                className={`p-3.5 rounded-2xl border flex items-center justify-between transition cursor-pointer ${
                  selectedChar?.id === member.id
                    ? "bg-slate-900 border-indigo-500 text-indigo-300 shadow-md"
                    : "bg-slate-900/60 hover:bg-slate-900 border-slate-800 text-slate-200"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] font-bold text-indigo-400">
                    SLOT {slotIdx + 1}
                  </div>
                  <span className="text-3xl">{member.emoji.substring(0, 3)}</span>
                  <div>
                    <h4 className="font-extrabold text-sm">{member.name}</h4>
                    <span className="text-[10px] text-slate-400 font-mono">Lv. {member.level} | {member.hp} / {member.maxHp} HP</span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <div className="flex gap-1.5 text-[9px] text-slate-400 bg-slate-950 py-1 px-2 rounded-md border border-slate-800">
                    <span className="flex items-center gap-0.5 text-rose-400">
                      <Swords className="w-2.5 h-2.5" /> {member.attack}
                    </span>
                    <span className="flex items-center gap-0.5 text-blue-400">
                      <Shield className="w-2.5 h-2.5" /> {member.defense}
                    </span>
                  </div>
                </div>
              </div>
            ))}

            {squad.length < 3 && (
              <div className="flex-1 border-2 border-dashed border-slate-800 rounded-3xl flex flex-col items-center justify-center text-slate-600 p-4 text-center select-none max-h-36">
                <ArrowUpDown className="w-8 h-8 opacity-20 mb-1 animate-pulse" />
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Empty Deploy Slot</h4>
                <p className="text-[10px] max-w-xs text-slate-500 mt-0.5">Click any reserve Hero and click deploy to fill up active lines!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
