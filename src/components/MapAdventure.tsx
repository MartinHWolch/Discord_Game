import React, { useRef, useEffect, useState } from "react";
import { synth } from "../utils/audioSynth";
import { ParodyCharacter } from "../types";
import { Play, Navigation, Sparkles, Volume2, VolumeX, RefreshCw, Key } from "lucide-react";

interface MapAdventureProps {
  coins: number;
  gems: number;
  squad: ParodyCharacter[];
  chestsCollected: number;
  onChestOpened: (lootCoins: number, lootGems: number, lootCandy: number, lootPotions: number) => void;
  onEncounterWild: () => void;
}

// Map characters
const TILE_SIZE = 40;
const MAP_COLS = 20;
const MAP_ROWS = 15;

// Legend:
// . = Normal Grass
// T = Tree (Obstacle)
// C = Chest (Loot!)
// W = Water (Obstacle)
// D = Deep Grass (Wild Fight Risk)
// R = Rock (Obstacle)
const MAP_LAYOUT = [
  ["T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T"],
  ["T", "C", ".", ".", "T", ".", ".", ".", ".", ".", ".", "R", "D", "D", "D", "R", ".", "C", "T", "T"],
  ["T", ".", ".", ".", "T", ".", "W", "W", "W", ".", ".", ".", "D", "D", "D", ".", ".", ".", ".", "T"],
  ["T", ".", "D", "D", ".", ".", "W", "W", "W", "W", ".", ".", "D", "D", "D", ".", "R", ".", ".", "T"],
  ["T", ".", "D", "D", "D", ".", "W", "W", "W", "W", ".", ".", ".", ".", ".", ".", "T", "T", ".", "T"],
  ["T", ".", ".", "D", ".", ".", ".", "W", "W", ".", ".", "R", "T", "T", "R", ".", "T", "T", ".", "T"],
  ["T", "T", ".", ".", ".", ".", ".", ".", ".", ".", ".", ".", ".", ".", ".", ".", ".", ".", ".", "T"],
  ["T", "T", "T", ".", ".", "R", "R", ".", ".", ".", "P", "P", "P", "P", "P", ".", ".", ".", "C", "T"],
  ["T", ".", ".", ".", ".", "R", "R", ".", ".", ".", "P", ".", ".", ".", "P", ".", "T", "T", "T", "T"],
  ["T", "C", "D", "D", ".", ".", ".", ".", "R", ".", "P", ".", "C", ".", "P", ".", ".", ".", "T", "T"],
  ["T", ".", "D", "D", "D", "T", ".", ".", "R", ".", "P", "P", "P", "P", "P", ".", "D", "D", ".", "T"],
  ["T", "T", ".", "D", ".", "T", "T", ".", ".", ".", ".", ".", ".", ".", ".", "D", "D", "D", ".", "T"],
  ["T", "T", "T", ".", ".", ".", "W", "W", "W", "W", ".", ".", ".", "R", ".", "D", "D", "D", ".", "T"],
  ["T", "C", ".", ".", ".", ".", "W", "W", "W", "W", ".", ".", ".", "R", ".", ".", ".", ".", "C", "T"],
  ["T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T", "T"]
];

export function MapAdventure({
  coins,
  gems,
  squad,
  chestsCollected,
  onChestOpened,
  onEncounterWild
}: MapAdventureProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Player position in grid cells
  const [playerGridX, setPlayerGridX] = useState<number>(3);
  const [playerGridY, setPlayerGridY] = useState<number>(3);
  const [direction, setDirection] = useState<"down" | "left" | "right" | "up">("down");
  const [sprint, setSprint] = useState<boolean>(false);
  const [unopenedChests, setUnopenedChests] = useState<Record<string, boolean>>({
    "1,1": true,
    "17,1": true,
    "18,7": true,
    "1,9": true,
    "12,9": true,
    "1,13": true,
    "18,13": true
  });

  // Current display coordinate for fluid transition
  const [displayX, setDisplayX] = useState<number>(3 * TILE_SIZE);
  const [displayY, setDisplayY] = useState<number>(3 * TILE_SIZE);
  const [isMuted, setIsMuted] = useState<boolean>(synth.isMuted);

  // Step feedback messages
  const [lastLootInfo, setLastLootInfo] = useState<string | null>(null);
  const [gameStartBanner, setGameStartBanner] = useState<boolean>(true);

  // Keyboard active states
  const keysPressed = useRef<Record<string, boolean>>({});

  // Audio start trigger on first gesture
  const startMusic = () => {
    synth.playBgmMap();
    setGameStartBanner(false);
  };

  const handleMuteToggle = () => {
    const nextMuted = synth.toggleMute();
    setIsMuted(nextMuted);
    synth.playSfxClick();
  };

  // Grid navigation handler
  const movePlayer = (dx: number, dy: number, dirName: "down" | "left" | "right" | "up") => {
    setDirection(dirName);
    const targetX = playerGridX + dx;
    const targetY = playerGridY + dy;

    // Boundary check
    if (targetX < 0 || targetX >= MAP_COLS || targetY < 0 || targetY >= MAP_ROWS) return;

    // Obstacle Check
    const tileType = MAP_LAYOUT[targetY][targetX];
    if (tileType === "T" || tileType === "W" || tileType === "R") {
      synth.playNote(100, 0.05, "sine", 0.05); // bump note
      return;
    }

    // Accept motion
    setPlayerGridX(targetX);
    setPlayerGridY(targetY);

    // Play single retro step sound
    synth.playNote(220, 0.04, "triangle", 0.03);

    // Event checking
    handleTileAction(targetX, targetY, tileType);
  };

  const handleTileAction = (x: number, y: number, type: string) => {
    const coordKey = `${x},${y}`;

    // Chest Interaction
    if (type === "C" && unopenedChests[coordKey]) {
      setUnopenedChests(prev => ({ ...prev, [coordKey]: false }));
      synth.playSfxChestOpen();

      // Fun randomized parodic loot
      const minCoin = 25;
      const coinLoot = Math.floor(Math.random() * 40) + minCoin;
      const gemLoot = Math.random() < 0.3 ? 5 : 0;
      const candyLoot = Math.random() < 0.5 ? 1 : 0;
      const potionLoot = Math.random() < 0.6 ? 1 : 0;

      onChestOpened(coinLoot, gemLoot, candyLoot, potionLoot);

      let lootDesc = `Found Chest! Unlocked: +${coinLoot} Coins`;
      if (gemLoot) lootDesc += `, +${gemLoot} Gems`;
      if (candyLoot) lootDesc += `, +${candyLoot} XP Candy`;
      if (potionLoot) lootDesc += `, +1 Potion`;
      setLastLootInfo(lootDesc);
      setTimeout(() => setLastLootInfo(null), 4000);
      return;
    }

    // Fight Encounter probability in deep grass zone
    if (type === "D") {
      const chance = 0.15; // 15% rate
      if (Math.random() < chance) {
        synth.playSfxCrit(); // alert note
        onEncounterWild();
      }
    }
  };

  // Keyboard binding listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current[key] = true;

      if (["arrowup", "w"].includes(key)) movePlayer(0, -1, "up");
      else if (["arrowdown", "s"].includes(key)) movePlayer(0, 1, "down");
      else if (["arrowleft", "a"].includes(key)) movePlayer(-1, 0, "left");
      else if (["arrowright", "d"].includes(key)) movePlayer(1, 0, "right");
      else if (e.key === " ") setSprint(true);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current[key] = false;
      if (e.key === " ") setSprint(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [playerGridX, playerGridY, unopenedChests]);

  // Linear interpolation for smooth player movement
  useEffect(() => {
    let animationFrameId: number;
    const targetX = playerGridX * TILE_SIZE;
    const targetY = playerGridY * TILE_SIZE;

    const lerpSpeed = sprint ? 0.25 : 0.15;

    const animateTransition = () => {
      setDisplayX(prev => {
        const diff = targetX - prev;
        if (Math.abs(diff) < 1) return targetX;
        return prev + diff * lerpSpeed;
      });

      setDisplayY(prev => {
        const diff = targetY - prev;
        if (Math.abs(diff) < 1) return targetY;
        return prev + diff * lerpSpeed;
      });

      animationFrameId = requestAnimationFrame(animateTransition);
    };

    animateTransition();
    return () => cancelAnimationFrame(animationFrameId);
  }, [playerGridX, playerGridY, sprint]);

  // Canvas drawing loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear and draw grid
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Background tiles
    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        const tileType = MAP_LAYOUT[r][c];
        const tx = c * TILE_SIZE;
        const ty = r * TILE_SIZE;

        if (tileType === "P") {
          // ==========================================
          // LPC STONE BRICKS PATH (Image 4 Slate tiles)
          // ==========================================
          ctx.fillStyle = "#3b4252"; // Dark slate base
          ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);

          // Draw staggered medieval slate brick rows
          const brickY = [0, 13, 27];
          const brickRowH = [12, 13, 13];

          for (let row = 0; row < 3; row++) {
            const y = ty + brickY[row];
            const h = brickRowH[row];

            // Mortar horizontal lines
            ctx.fillStyle = "#2e3440";
            ctx.fillRect(tx, y + h - 1, TILE_SIZE, 1);

            // Row horizontal highlight (top edge of brick row)
            ctx.fillStyle = "#4c566a";
            ctx.fillRect(tx, y, TILE_SIZE, 1);

            if (row % 2 === 0) {
              // Two brick segments
              ctx.fillStyle = "#434c5e";
              ctx.fillRect(tx + 1, y + 1, 17, h - 2);
              ctx.fillRect(tx + 20, y + 1, 19, h - 2);

              // Highlights
              ctx.fillStyle = "#d8dee9";
              ctx.fillRect(tx + 1, y + 1, 17, 1);
              ctx.fillRect(tx + 20, y + 1, 19, 1);
              ctx.fillRect(tx + 1, y + 1, 1, h - 2);
              ctx.fillRect(tx + 20, y + 1, 1, h - 2);

              // Vertical mortar joint
              ctx.fillStyle = "#1b1e23";
              ctx.fillRect(tx + 18, y, 2, h);
            } else {
              // Staggered layout bricks
              ctx.fillStyle = "#4c566a";
              ctx.fillRect(tx + 1, y + 1, 8, h - 2);
              ctx.fillRect(tx + 11, y + 1, 18, h - 2);
              ctx.fillRect(tx + 31, y + 1, 8, h - 2);

              // Highlights
              ctx.fillStyle = "#e5e9f0";
              ctx.fillRect(tx + 1, y + 1, 8, 1);
              ctx.fillRect(tx + 11, y + 1, 18, 1);
              ctx.fillRect(tx + 31, y + 1, 8, 1);

              // Vertical mortar joint
              ctx.fillStyle = "#1b1e23";
              ctx.fillRect(tx + 9, y, 2, h);
              ctx.fillRect(tx + 29, y, 2, h);
            }
          }
        } else if (tileType === "W") {
          // ==========================================
          // LPC TEAL/BLUE WATER WITH RIPPLES (Image 2)
          // ==========================================
          ctx.fillStyle = "#1d4ed8"; // Deep bottom water
          ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);

          // Animated water ripples
          const wavePeriod = Math.sin((Date.now() / 450) + (c * 1.5 + r * 2.5)) * 3;
          
          // Draw soft light-blue wavelets
          ctx.fillStyle = "#60a5fa";
          ctx.fillRect(tx + 4, ty + 10 + wavePeriod, 12, 1.5);
          ctx.fillRect(tx + 20, ty + 28 - wavePeriod, 14, 1.5);
          ctx.fillRect(tx + 12, ty + 20 + wavePeriod / 2, 8, 1.5);

          // Foam edge auto-tiling effect against dry lands
          let northDry = r > 0 && MAP_LAYOUT[r - 1][c] !== "W";
          let southDry = r < MAP_ROWS - 1 && MAP_LAYOUT[r + 1][c] !== "W";
          let westDry = c > 0 && MAP_LAYOUT[r][c - 1] !== "W";
          let eastDry = c < MAP_COLS - 1 && MAP_LAYOUT[r][c + 1] !== "W";

          ctx.fillStyle = "rgba(147, 197, 253, 0.4)"; // light foam color
          if (northDry) ctx.fillRect(tx, ty, TILE_SIZE, 3);
          if (southDry) ctx.fillRect(tx, ty + TILE_SIZE - 3, TILE_SIZE, 3);
          if (westDry) ctx.fillRect(tx, ty, 3, TILE_SIZE);
          if (eastDry) ctx.fillRect(tx + TILE_SIZE - 3, ty, 3, TILE_SIZE);
        } else if (tileType === "D") {
          // ==========================================
          // LPC LUSH DEEP FOREST UNDERGROWTH (Image 3)
          // ==========================================
          ctx.fillStyle = "#0c4a24"; // Rich dark emerald
          ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);

          // Dark soil shadows inside the forest block
          ctx.fillStyle = "#022c22";
          ctx.fillRect(tx + 2, ty + 4, 8, 4);
          ctx.fillRect(tx + 20, ty + 18, 12, 5);

          // Draw detailed dense grass blade sprays
          const drawBladeSpray = (bx: number, by: number) => {
            ctx.fillStyle = "#10b981"; // Emerald
            ctx.fillRect(tx + bx, ty + by, 2, 8);
            ctx.fillRect(tx + bx - 2, ty + by + 2, 2, 6);
            ctx.fillRect(tx + bx + 2, ty + by + 1, 2, 7);
            
            ctx.fillStyle = "#34d399"; // Lime cap highlight
            ctx.fillRect(tx + bx, ty + by, 2, 2);
            ctx.fillRect(tx + bx - 2, ty + by + 2, 2, 2);
            ctx.fillRect(tx + bx + 2, ty + by + 1, 2, 2);
          };

          drawBladeSpray(8, 6);
          drawBladeSpray(24, 12);
          drawBladeSpray(14, 25);
          drawBladeSpray(30, 20);

          // Tiny red mushrooms with white caps
          ctx.fillStyle = "#ef4444"; // Red mushroom cap
          ctx.beginPath();
          ctx.arc(tx + 18, ty + 16, 4, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = "#fef08a"; // Stem
          ctx.fillRect(tx + 17, ty + 16, 2, 4);
          ctx.fillStyle = "#ffffff"; // Dots
          ctx.fillRect(tx + 16, ty + 14, 1, 1);
          ctx.fillRect(tx + 19, ty + 14, 1, 1);
        } else {
          // ==========================================
          // LPC MEADOW LAWN (Image 4 Green pasture)
          // ==========================================
          ctx.fillStyle = "#16a34a"; // Soft meadow base green
          ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);

          // Subtle grass blade textures
          ctx.fillStyle = "#15803d";
          ctx.fillRect(tx + 5, ty + 8, 1, 3);
          ctx.fillRect(tx + 25, ty + 14, 1, 3);
          ctx.fillRect(tx + 14, ty + 24, 1, 3);
          ctx.fillRect(tx + 32, ty + 30, 1, 3);

          ctx.fillStyle = "#22c55e"; // bright grass blades
          ctx.fillRect(tx + 6, ty + 7, 1, 2);
          ctx.fillRect(tx + 26, ty + 13, 1, 2);
          ctx.fillRect(tx + 15, ty + 23, 1, 2);

          // Tiny wildflowers (Glowing red/cyan/gold flowers mimicking Image 3 crystal pads)
          const flowerVal = (c + r * 11) % 7;
          if (flowerVal === 2) {
            // Red flower
            ctx.fillStyle = "#fca5a5"; 
            ctx.fillRect(tx + 18, ty + 18, 3, 3);
            ctx.fillStyle = "#ef4444"; 
            ctx.fillRect(tx + 19, ty + 19, 1, 1);
          } else if (flowerVal === 5) {
            // Cyan forget-me-not
            ctx.fillStyle = "#a5f3fc";
            ctx.fillRect(tx + 10, ty + 26, 3, 3);
            ctx.fillStyle = "#06b6d4";
            ctx.fillRect(tx + 11, ty + 27, 1, 1);
          } else if (flowerVal === 0) {
            // Gold buttercup
            ctx.fillStyle = "#fef08a";
            ctx.fillRect(tx + 28, ty + 8, 3, 3);
            ctx.fillStyle = "#eab308";
            ctx.fillRect(tx + 29, ty + 9, 1, 1);
          }
        }

        // Draw Static Obstacles on Top
        if (tileType === "T") {
          // ==========================================
          // LPC DETAILED FOREST OAK GIANT (Image 1 Tree)
          // ==========================================
          // 1. Shadow underneath tree bases
          ctx.beginPath();
          ctx.ellipse(tx + TILE_SIZE / 2, ty + TILE_SIZE - 4, 15, 6, 0, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
          ctx.fill();

          // 2. Thick wooden split trunk
          ctx.fillStyle = "#78350f"; // Wood core
          ctx.fillRect(tx + TILE_SIZE / 2 - 5, ty + TILE_SIZE - 15, 10, 12);
          ctx.fillStyle = "#b45309"; // Left highlighted trunk
          ctx.fillRect(tx + TILE_SIZE / 2 - 5, ty + TILE_SIZE - 15, 3, 12);
          ctx.fillStyle = "#451a03"; // Crevice split line
          ctx.fillRect(tx + TILE_SIZE / 2 - 1, ty + TILE_SIZE - 15, 2, 8);

          // 3. Dense green overlapping leafy sections (LPC modular ball foliage)
          const foliage = [
            { cx: TILE_SIZE / 2 - 7, cy: 15, r: 12, shadow: true },
            { cx: TILE_SIZE / 2 + 7, cy: 15, r: 12, shadow: true },
            { cx: TILE_SIZE / 2, cy: 9, r: 11, shadow: false }
          ];

          foliage.forEach(f => {
            ctx.beginPath();
            ctx.arc(tx + f.cx, ty + f.cy, f.r, 0, Math.PI * 2);
            ctx.fillStyle = f.shadow ? "#064e43" : "#0f766e"; // emerald shades
            ctx.fill();

            // Inner volume layer highlight
            ctx.beginPath();
            ctx.arc(tx + f.cx - 2, ty + f.cy - 2, f.r - 3, 0, Math.PI * 2);
            ctx.fillStyle = "#10b981"; // brighter green
            ctx.fill();

            // Top-most sunward leaves
            ctx.beginPath();
            ctx.arc(tx + f.cx - 4, ty + f.cy - 4, f.r / 2, 0, Math.PI * 2);
            ctx.fillStyle = "#34d399"; // light lime
            ctx.fill();
          });
        } else if (tileType === "R") {
          // ==========================================
          // LPC CLIFFS/CAVE CANYON PILLAR (Image 5 Rock)
          // ==========================================
          // Vertical rock column with horizontal layers and grass cap
          ctx.fillStyle = "#4b5563"; // Deep granite gray
          ctx.fillRect(tx + 4, ty + 10, TILE_SIZE - 8, TILE_SIZE - 10);

          // Draw stacked erosion strata lines (from LPC cliffs)
          ctx.fillStyle = "#1f2937"; // Crevices
          ctx.fillRect(tx + 4, ty + 16, TILE_SIZE - 8, 2);
          ctx.fillRect(tx + 4, ty + 28, TILE_SIZE - 8, 2);

          ctx.fillStyle = "#9ca3af"; // Strata border highlights
          ctx.fillRect(tx + 4, ty + 18, TILE_SIZE - 8, 1);
          ctx.fillRect(tx + 4, ty + 30, TILE_SIZE - 8, 1);

          // Weathered side cracks
          ctx.fillRect(tx + TILE_SIZE / 2 - 4, ty + 10, 1, 6);
          ctx.fillRect(tx + TILE_SIZE / 2 + 6, ty + 18, 1, 10);

          // Grass cap on mountain column (from LPC cliffs topper block of Image 5)
          ctx.fillStyle = "#16a34a";
          ctx.fillRect(tx + 2, ty + 2, TILE_SIZE - 4, 8);
          ctx.fillStyle = "#4ade80"; // Meadow highlight on lip
          ctx.fillRect(tx + 2, ty + 2, TILE_SIZE - 4, 2.5);
          ctx.fillStyle = "#14532d"; // Foliage shadow
          ctx.fillRect(tx + 2, ty + 9, TILE_SIZE - 4, 1.5);

          // Mossy moss root footer
          ctx.fillStyle = "#15803d";
          ctx.fillRect(tx + 5, ty + TILE_SIZE - 4, 4, 4);
          ctx.fillRect(tx + TILE_SIZE - 9, ty + TILE_SIZE - 4, 4, 4);
        } else if (tileType === "C") {
          // ==========================================
          // LPC MASTERCRAFTED WOOD & IRON CHEST (Image 3)
          // ==========================================
          const coordKey = `${c},${r}`;
          const isFull = unopenedChests[coordKey];

          if (isFull) {
            // Unopened Solid Bound Chest block
            ctx.fillStyle = "#7c2d12"; // Mahogany dark redwood
            ctx.fillRect(tx + 4, ty + 10, TILE_SIZE - 8, TILE_SIZE - 16);

            // Left/Right heavy iron frame reinforcement straps
            ctx.fillStyle = "#374151"; 
            ctx.fillRect(tx + 4, ty + 10, 5, TILE_SIZE - 16);
            ctx.fillRect(tx + TILE_SIZE - 9, ty + 10, 5, TILE_SIZE - 16);

            // Iron gold lock latch
            ctx.fillStyle = "#facc15"; // Shiny golden key plate
            ctx.fillRect(tx + TILE_SIZE / 2 - 3, ty + 16, 6, 6);
            ctx.fillStyle = "#1f2937"; // Inner secure lock core keyhole
            ctx.fillRect(tx + TILE_SIZE / 2 - 1, ty + 18, 2, 3);

            // Rich brass rivet hinges on corner bounds
            ctx.fillStyle = "#fbbf24";
            ctx.fillRect(tx + 5, ty + 11, 2, 2);
            ctx.fillRect(tx + TILE_SIZE - 7, ty + 11, 2, 2);
            ctx.fillRect(tx + 5, ty + TILE_SIZE - 10, 2, 2);
            ctx.fillRect(tx + TILE_SIZE - 7, ty + TILE_SIZE - 10, 2, 2);

            // Golden highlights across lid structure
            ctx.fillStyle = "#ea580c";
            ctx.fillRect(tx + 9, ty + 10, TILE_SIZE - 18, 2);
          } else {
            // Opened Chest layout (Empty and shadows)
            ctx.fillStyle = "#451a03"; // hollow inner chest cavity
            ctx.fillRect(tx + 4, ty + 14, TILE_SIZE - 8, TILE_SIZE - 20);
            ctx.fillStyle = "#1c1917"; // darkest base shadow inside container
            ctx.fillRect(tx + 6, ty + 16, TILE_SIZE - 12, TILE_SIZE - 24);

            // Drawn open lid tilted backward behind chest
            ctx.fillStyle = "#7c2d12"; 
            ctx.fillRect(tx + 4, ty + 4, TILE_SIZE - 8, 8);
            ctx.fillStyle = "#374151"; // iron straps tilt
            ctx.fillRect(tx + 4, ty + 4, 4, 8);
            ctx.fillRect(tx + TILE_SIZE - 8, ty + 4, 4, 8);

            // Loot sparkles emission
            const sparkTime = (Date.now() / 200) % 4;
            ctx.fillStyle = "rgba(253, 224, 71, 0.7)"; // Gold sparkles
            if (sparkTime < 2) {
              ctx.fillRect(tx + TILE_SIZE / 2 - 4, ty + 8, 2, 2);
              ctx.fillRect(tx + TILE_SIZE / 2 + 3, ty + 5, 2, 2);
            } else {
              ctx.fillRect(tx + TILE_SIZE / 2 + 5, ty + 9, 2, 2);
              ctx.fillRect(tx + TILE_SIZE / 2 - 6, ty + 6, 2, 2);
            }
          }
        }
      }
    }

    // Draw active Player avatar sprite
    const activeLead = squad[0] || { emoji: "👤", color: "#3b82f6" };

    // Small shadow
    ctx.beginPath();
    ctx.ellipse(displayX + TILE_SIZE / 2, displayY + TILE_SIZE - 4, 12, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fill();

    // Player body cylinder
    ctx.fillStyle = activeLead.color;
    ctx.beginPath();
    ctx.arc(displayX + TILE_SIZE / 2, displayY + TILE_SIZE / 2 + 2, 13, 0, Math.PI * 2);
    ctx.fill();

    // Eye direction indicator coordinates based on direction state
    let eyeDX = 0;
    let eyeDY = 0;
    if (direction === "down") eyeDY = 4;
    else if (direction === "up") eyeDY = -4;
    else if (direction === "left") eyeDX = -4;
    else if (direction === "right") eyeDX = 4;

    // Draw stylized head glasses or face points
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(displayX + TILE_SIZE / 2 - 4 + eyeDX, displayY + TILE_SIZE / 2 - 2 + eyeDY, 4, 0, Math.PI * 2);
    ctx.arc(displayX + TILE_SIZE / 2 + 4 + eyeDX, displayY + TILE_SIZE / 2 - 2 + eyeDY, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(displayX + TILE_SIZE / 2 - 4 + eyeDX + (eyeDX > 0 ? 1 : eyeDX < 0 ? -1 : 0), displayY + TILE_SIZE / 2 - 2 + eyeDY + (eyeDY > 0 ? 1 : -0.5), 1.8, 0, Math.PI * 2);
    ctx.arc(displayX + TILE_SIZE / 2 + 4 + eyeDX + (eyeDX > 0 ? 1 : eyeDX < 0 ? -1 : 0), displayY + TILE_SIZE / 2 - 2 + eyeDY + (eyeDY > 0 ? 1 : -0.5), 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Draw Emoji on top of the character body
    ctx.font = "14px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(activeLead.emoji.substring(0, 2), displayX + TILE_SIZE / 2, displayY + TILE_SIZE / 2 - 12);

    // Sprint indicators
    if (sprint) {
      ctx.fillStyle = "rgba(254, 240, 138, 0.5)";
      ctx.fillRect(displayX + TILE_SIZE / 2 - 12, displayY + TILE_SIZE - 2, 24, 2);
    }
  }, [displayX, displayY, unopenedChests, squad, direction, sprint]);

  return (
    <div className="flex flex-col items-center bg-slate-900 border-4 border-slate-700 rounded-3xl p-4 shadow-2xl relative w-full overflow-hidden">
      {/* Top action status panel */}
      <div className="flex items-center justify-between w-full mb-3 pb-2 border-b border-slate-700">
        <div className="flex items-center gap-2">
          <div className="bg-emerald-500/10 text-emerald-400 text-xs px-2.5 py-1 rounded-full font-mono border border-emerald-500/30 flex items-center gap-1.5 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            ADVENTURE GRID
          </div>
          <span className="text-slate-400 text-xs italic hidden md:inline">Use W/A/S/D or Arrow keys to move</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleMuteToggle}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
            title="Toggle Sound Effects & BGM"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
        </div>
      </div>

      {lastLootInfo && (
        <div className="absolute top-16 left-1/2 transform -translate-x-1/2 bg-amber-500/90 text-slate-950 font-semibold px-4 py-2.5 rounded-full shadow-lg border border-yellow-250 animate-bounce flex items-center gap-2 text-sm z-20">
          <Sparkles className="w-4 h-4 animate-spin text-slate-950" />
          <span>{lastLootInfo}</span>
        </div>
      )}

      {/* Main Canvas view screen overlay */}
      <div className="relative border-4 border-slate-700 rounded-2xl overflow-hidden shadow-inner bg-emerald-950">
        <canvas
          id="adventure_canvas"
          ref={canvasRef}
          width={MAP_COLS * TILE_SIZE}
          height={MAP_ROWS * TILE_SIZE}
          className="block max-w-full"
        />

        {gameStartBanner && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col justify-center items-center p-6 text-center z-10">
            <div className="w-16 h-16 rounded-full bg-amber-500 flex items-center justify-center mb-4 animate-bounce border-2 border-yellow-200">
              <Sparkles className="w-8 h-8 text-slate-950" />
            </div>
            <h3 className="text-xl font-extrabold text-amber-400 uppercase tracking-widest font-mono mb-2">
              Welcome to the RPG Zone!
            </h3>
            <p className="text-slate-300 text-sm max-w-md mb-6 leading-relaxed">
              Explore the tall grass for wild parodic monster battles and loot hidden gold chests! Turn on retro audio synthesis for maximum retro style.
            </p>
            <button
              onClick={startMusic}
              className="px-6 py-3 bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 font-bold rounded-xl flex items-center gap-2.5 shadow-lg shadow-amber-500/20 transition-all font-mono"
            >
              <Play className="w-5 h-5 fill-current" />
              START ADVENTURING
            </button>
          </div>
        )}
      </div>

      {/* D-PAD, SPRINT and interactive controller buttons */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mt-4 bg-slate-800/40 p-3 rounded-2xl border border-slate-800">
        <div className="flex flex-col items-center">
          <span className="text-xs text-slate-400 font-mono mb-1.5 uppercase tracking-wider">Tactile Controls</span>
          <div className="grid grid-cols-3 gap-1.5 w-36 h-36 relative">
            <div></div>
            <button
              id="dpad_up"
              onClick={() => movePlayer(0, -1, "up")}
              className="bg-slate-700 hover:bg-slate-600 active:bg-slate-500 border-2 border-slate-600 text-white rounded-xl flex items-center justify-center font-bold p-1 transition"
            >
              ▲
            </button>
            <div></div>

            <button
              id="dpad_left"
              onClick={() => movePlayer(-1, 0, "left")}
              className="bg-slate-700 hover:bg-slate-600 active:bg-slate-500 border-2 border-slate-600 text-white rounded-xl flex items-center justify-center font-bold p-1 transition"
            >
              ◀
            </button>
            <div className="bg-slate-800 rounded-full border border-slate-700 flex items-center justify-center text-xs text-slate-500 font-mono">
              DPAD
            </div>
            <button
              id="dpad_right"
              onClick={() => movePlayer(1, 0, "right")}
              className="bg-slate-700 hover:bg-slate-600 active:bg-slate-500 border-2 border-slate-600 text-white rounded-xl flex items-center justify-center font-bold p-1 transition"
            >
              ▶
            </button>

            <div></div>
            <button
              id="dpad_down"
              onClick={() => movePlayer(0, 1, "down")}
              className="bg-slate-700 hover:bg-slate-600 active:bg-slate-500 border-2 border-slate-600 text-white rounded-xl flex items-center justify-center font-bold p-1 transition"
            >
              ▼
            </button>
            <div></div>
          </div>
        </div>

        {/* Action and stats quick overview right panel */}
        <div className="flex flex-col justify-center border-t md:border-t-0 md:border-l border-slate-700/60 pt-3 md:pt-0 md:pl-5 font-mono text-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-400">Coins stash:</span>
            <span className="text-yellow-400 font-bold">{coins} 🪙</span>
          </div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-400">Gashapon Gems:</span>
            <span className="text-indigo-400 font-bold">{gems} 💎</span>
          </div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-slate-400">Chests Looted:</span>
            <span className="text-emerald-400 font-bold">{chestsCollected} / 7 📦</span>
          </div>

          <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-700/50 flex items-center justify-between text-[11px] gap-2">
            <div className="flex items-center gap-1.5 text-slate-300">
              <span className="text-sm">🏃</span>
              <span>Hold keyboard SPACEBAR to Sprint!</span>
            </div>
            <button
              onClick={() => setSprint(s => !s)}
              className={`px-2 py-1 rounded-md text-[10px] font-bold border transition ${
                sprint ? "bg-amber-400 text-slate-950 border-amber-300" : "bg-slate-800 text-slate-400 border-slate-700"
              }`}
            >
              Toggle
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
