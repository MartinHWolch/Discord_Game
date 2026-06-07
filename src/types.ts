export interface Move {
  name: string;
  damage: number;
  type: string; // Physical, Special, Emotional, Meme
  description: string;
}

export interface ParodyCharacter {
  id: string;
  name: string;
  title: string;
  rarity: "Common" | "Rare" | "Epic" | "Legendary";
  maxHp: number;
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  moves: Move[];
  level: number;
  xp: number;
  maxXp: number;
  color: string; // Tailwind hex color or similar
  bgColor: string; // background color
  emoji: string; // Parodic emoji representation
  backStory: string;
}

export interface GameState {
  playerX: number;
  playerY: number;
  playerDir: "down" | "left" | "right" | "up";
  squad: ParodyCharacter[]; // Active squad (max 3)
  collection: ParodyCharacter[]; // All unlocked characters
  coins: number;
  gems: number;
  inventory: {
    potions: number;
    revives: number;
    candy: number;
  };
  gameMode: "adventure" | "battle" | "gacha" | "squad" | "dialogue";
  chestsCollected: number;
  battlesWon: number;
  totalDamageDealt: number;
}

export type BattleState = {
  playerActiveIndex: number;
  enemy: ParodyCharacter;
  playerHP: number;
  enemyHP: number;
  turn: "player" | "enemy";
  logs: string[];
  isOver: boolean;
  winner?: "player" | "enemy";
  commentary?: string; // Gemini-generated live commentary
  commentaryLoading: boolean;
};
