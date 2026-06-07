import { ParodyCharacter, Move } from "./types";

export const ALL_CHARACTERS_DATA: Omit<ParodyCharacter, "level" | "xp" | "maxXp">[] = [
  {
    id: "spoderman",
    name: "Spoderman",
    title: "Web-slinger of Spaghetti",
    rarity: "Epic",
    maxHp: 160,
    hp: 160,
    attack: 45,
    defense: 35,
    speed: 55,
    emoji: "🕸️🕷️🤪",
    color: "#f87171", // soft red
    bgColor: "bg-rose-50 border-rose-200",
    backStory: "Bitten by an extremely radioactive household dust bunny, Spoderman fights minor crime with sticky spaghetti webs and a terrible, poorly drawn smiley face.",
    moves: [
      { name: "Spaghetti Net", damage: 25, type: "Meme", description: "Fires a web made of hot, mushy instant noodles. Restricts movement and posture." },
      { name: "Screaming Derp", damage: 32, type: "Emotional", description: "Let out a completely flat tone that causes severe concentration damage." },
      { name: "Web Swing Fail", damage: 45, type: "Physical", description: "Attempts an epic swing but misses and faceplants directly on the opponent's face." }
    ]
  },
  {
    id: "batmano",
    name: "Batmano",
    title: "The Edgy Bedroom Vigilante",
    rarity: "Epic",
    maxHp: 180,
    hp: 180,
    attack: 40,
    defense: 60,
    speed: 40,
    emoji: "🦇🕶️🖤",
    color: "#475569", // slate gray
    bgColor: "bg-slate-50 border-slate-300",
    backStory: "A wealthy orphan who spent all his inheritance on comfortable gamer chairs and throwing stars shaped like bats. Edgy, brooding, and strictly in bed by 8 PM.",
    moves: [
      { name: "Sarcastic Brood", damage: 20, type: "Emotional", description: "Sighs deeply under a cloak. Causes immediate secondary embarrassment." },
      { name: "Bat-Credit Wave", damage: 35, type: "Special", description: "Hits the target directly with credit card bills from high-tech toy development." },
      { name: "Dark Cave Slam", damage: 48, type: "Physical", description: "Drags opponent into a dimly lit room and drops a server tower on them." }
    ]
  },
  {
    id: "naruto_pro",
    name: "Naruto Pro",
    title: "Ninja Warrior Speedrunner",
    rarity: "Rare",
    maxHp: 130,
    hp: 130,
    attack: 55,
    defense: 30,
    speed: 80,
    emoji: "🍜🦊💨",
    color: "#f97316", // orange
    bgColor: "bg-amber-50 border-amber-200",
    backStory: "A hyperactive orange-clad runner who claims to be the best speedrunner of the ancient delivery scroll tournament. Spends 40% of battle time in a emotional flashback.",
    moves: [
      { name: "Aerodynamic Dash", damage: 28, type: "Physical", description: "Runs forward with hands extended directly backwards to maximize speed." },
      { name: "Comic Flashback", damage: 40, type: "Emotional", description: "Forces the opponent to watch a boring, repeating story from his early childhood." },
      { name: "Ramen Heatblast", damage: 50, type: "Special", description: "Throws a superheated bowl of miso pork broth with absolute disregard for health codes." }
    ]
  },
  {
    id: "son_gokuh",
    name: "Son Gokuh",
    title: "Gold-Haired Gourmet",
    rarity: "Legendary",
    maxHp: 200,
    hp: 200,
    attack: 65,
    defense: 45,
    speed: 60,
    emoji: "☄️🐵🔥",
    color: "#eab308", // yellow/gold
    bgColor: "bg-yellow-50 border-yellow-200",
    backStory: "An unbelievably muscular alien who gets yellow hair whenever he is hungry or skips leg day. Primarily obsessed with finding beef buffets and screaming for 5 full episodes.",
    moves: [
      { name: "Scream 5 Episodes", damage: 30, type: "Meme", description: "Charges power by yelling loudly. The sheer noise of the monologue deals area damage." },
      { name: "Golden Hair Flip", damage: 42, type: "Special", description: "Glares brightly while showing off a majestic new state of spikes and sparkles." },
      { name: "Spirit Ball of Food", damage: 70, type: "Special", description: "A massive glowing energy orb made of food scrap collections. Extremely powerful." }
    ]
  },
  {
    id: "ironia_man",
    name: "Ironia Man",
    title: "Microtransaction Billionaire",
    rarity: "Rare",
    maxHp: 140,
    hp: 140,
    attack: 50,
    defense: 50,
    speed: 50,
    emoji: "🦾🪙🚀",
    color: "#ef4444", // red
    bgColor: "bg-red-50 border-red-200",
    backStory: "A brilliant, sarcastic weapons salesman who solved his mid-life crisis by encasing himself in solid gold-colored aluminum and charging microtransactions for every blast.",
    moves: [
      { name: "Sarcastic Laser", damage: 26, type: "Special", description: "A high-intensity light show accompanied by toxic chat comments." },
      { name: "Buy-to-Win Shield", damage: 35, type: "Special", description: "Throws money directly at the opponent to force their HP to decline." },
      { name: "Paywall Drop", damage: 52, type: "Meme", description: "Locks opponent behind a digital checkout screen. Deals high psychological stress." }
    ]
  },
  {
    id: "el_jokeador",
    name: "El Jokeador",
    title: "The Society Lecturer",
    rarity: "Epic",
    maxHp: 150,
    hp: 150,
    attack: 48,
    defense: 40,
    speed: 50,
    emoji: "🤡🎨🍷",
    color: "#a855f7", // purple
    bgColor: "bg-purple-50 border-purple-200",
    backStory: "A sad makeup enthusiast who wants everyone to know that they live in a digital RPG community. Possesses zero chill and a very greasy green hair styling.",
    moves: [
      { name: "Society Speech", damage: 24, type: "Emotional", description: "Recites a lengthy, unskippable speech about gamer ethics. Disorients the target." },
      { name: "Makeup Smudge", damage: 38, type: "Physical", description: "Gets disturbingly close and smears cheap clown face paint onto the opponent's face." },
      { name: "Magic Wand Trick", damage: 55, type: "Physical", description: "Makes a simple ballpoint pen disappear into the opponent's defenses. Classic combo." }
    ]
  },
  {
    id: "pikachulo",
    name: "Pikachulo",
    title: "Yellow Rodent with Attitude",
    rarity: "Common",
    maxHp: 110,
    hp: 110,
    attack: 42,
    defense: 35,
    speed: 70,
    emoji: "⚡🐹🕶️",
    color: "#fbbf24", // amber/yellow
    bgColor: "bg-amber-50 border-amber-300",
    backStory: "A slightly overweight, sassy rodent wearing pixelated sunglasses who charges double-rate electric bills and loves to show off his gangsta walk.",
    moves: [
      { name: "Thug Bolt", damage: 22, type: "Special", description: "Discharges static electricity built up from walking on polyester living room rugs." },
      { name: "Sass Sparkle", damage: 32, type: "Meme", description: "Drops sunglasses and winks mockingly, insulting the opponent's wardrobe choices." },
      { name: "Rolling Chubby", damage: 45, type: "Physical", description: "Curl up into a yellow beach ball and roll aggressively like a vintage pinball." }
    ]
  }
];

export function createParodyCharacter(id: string, level: number = 1): ParodyCharacter {
  const base = ALL_CHARACTERS_DATA.find(c => c.id === id) || ALL_CHARACTERS_DATA[0];
  
  // Scale stats based on level
  const scale = 1 + (level - 1) * 0.12;
  const maxHp = Math.round(base.maxHp * scale);
  const hp = maxHp;
  const attack = Math.round(base.attack * scale);
  const defense = Math.round(base.defense * scale);
  const speed = Math.round(base.speed * scale);
  
  // Clone moves
  const moves: Move[] = base.moves.map(m => ({
    ...m,
    damage: Math.round(m.damage * scale)
  }));
  
  return {
    ...base,
    level,
    xp: 0,
    maxXp: level * 100,
    maxHp,
    hp,
    attack,
    defense,
    speed,
    moves
  };
}

export function getRandomWildCharacter(playerLevel: number = 1): ParodyCharacter {
  // Select level within +/- 1 of playerLevel (minimum 1)
  const diffs = [-1, 0, 1];
  const levelDiff = diffs[Math.floor(Math.random() * diffs.length)];
  const enemyLevel = Math.max(1, playerLevel + levelDiff);

  // Select character based on rarity weights
  const rand = Math.random();
  let selectedBase = ALL_CHARACTERS_DATA[6]; // default Pikachulo (Common)

  if (rand < 0.05) {
    // Legendary (Son Gokuh)
    selectedBase = ALL_CHARACTERS_DATA.find(c => c.rarity === "Legendary") || ALL_CHARACTERS_DATA[3];
  } else if (rand < 0.25) {
    // Epic (Spoderman, Batmano, El Jokeador)
    const epics = ALL_CHARACTERS_DATA.filter(c => c.rarity === "Epic");
    selectedBase = epics[Math.floor(Math.random() * epics.length)];
  } else if (rand < 0.60) {
    // Rare (Naruto Pro, Ironia Man)
    const rares = ALL_CHARACTERS_DATA.filter(c => c.rarity === "Rare");
    selectedBase = rares[Math.floor(Math.random() * rares.length)];
  } else {
    // Common (Pikachulo)
    selectedBase = ALL_CHARACTERS_DATA.find(c => c.rarity === "Common") || ALL_CHARACTERS_DATA[6];
  }

  return createParodyCharacter(selectedBase.id, enemyLevel);
}
