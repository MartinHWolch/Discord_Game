import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = parseInt(process.env.PORT || "8000", 10);

// Initialize Gemini safely, lazy initializing client if key exists
let aiClient: GoogleGenAI | null = null;
const apiKey = process.env.GEMINI_API_KEY;

if (apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim() !== "") {
  try {
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini client successfully initialized.");
  } catch (err) {
    console.error("Failed to initialize Gemini Client with provided key:", err);
  }
} else {
  console.log("No valid GEMINI_API_KEY found. Using rich mock dialogues for offline/disconnected preview mode.");
}

// API Routes
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", geminiActive: !!aiClient });
});

// A parody dialogue endpoint
app.post("/api/gemini/dialogue", async (req, res) => {
  const { character, type, context } = req.body;
  if (!character) {
    return res.status(400).json({ error: "Missing 'character' parameter." });
  }

  if (aiClient) {
    try {
      const response = await aiClient.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Create a single short, hilarious parody line (max 120 characters) for a character named "${character}" in a retro GBA-style battle game. 
Context type: ${type || 'general interaction'}
Detailed situation: ${context || 'standing in a grassy field face-to-face with the player'}
Be sure to make fun of their original counterpart (e.g. Spoderman talking about his terrible drawings or webs, Batmano complaining about his parents or being edgy, Son Gokuh wanted to scream for 5 episodes, Naruto Pro running funny, Pikachulo having a funny attitude). Keep it extremely punchy, comic, and retro. Output ONLY the quotation, nothing else before or after. No meta-commentary, no markdown formatting.`,
      });

      const message = response.text ? response.text.trim().replace(/^"/, '').replace(/"$/, '') : "";
      if (message) {
        return res.json({ dialogue: message });
      }
    } catch (err: any) {
      console.error("Gemini call failed:", err);
      // Fallback to local below
    }
  }

  // Fallback DB
  const localFallbacks: Record<string, string[]> = {
    "Spoderman": [
      "Pls build web. Am spoderman. Net is made of actual spaghetti.",
      "I was bitten by an extremely radioactive household dust bunny. Now I am Spoder.",
      "With meh power, comes zero responsibility but maximum derpiness!"
    ],
    "Batmano": [
      "I am the night because my bedtime is literally 8 PM.",
      "I brood in dark corners so no one sees me crying about my lack of superpowers.",
      "Have you seen my dark edgy cave? It has a solid collection of gamer chairs."
    ],
    "Naruto Pro": [
      "I run with my hands behind my back to optimize aerodynamic drag. Dattebayo!",
      "I spend more time in flashbacks than actually training my techniques.",
      "I will become the next Hokage... as soon as I finish this ramen delivery speedrun."
    ],
    "Son Gokuh": [
      "I must scream for another three episodes before I can throw a light-up ball!",
      "Are you strong? Can we fight? If not, please point me to the nearest buffet.",
      "My hair gets taller and more yellow when I skip leg day."
    ],
    "Ironia Man": [
      "My suit runs entirely on sarcastic remarks and microtransactions.",
      "I bought this whole scene just to show off my titanium-plated vanity.",
      "Who needs superpowers when you have an unlimited revolving credit card."
    ],
    "El Jokeador": [
      "We live in a retro video game society, yet there is zero free-to-play content.",
      "My master plan is to slightly rearrange your supermarket shopping cart wheels.",
      "Do you want to see a magic trick? I can make your spare coins completely disappear!"
    ],
    "Pikachulo": [
      "Pika pika, bro! Your team looks like they've been bought from a bargain bin.",
      "I wear these tiny sunglasses because my futuristic thunder is too bright.",
      "Zap! That's the feeling of electricity... or static electricity from this carpet."
    ]
  };

  const characterKey = Object.keys(localFallbacks).find(k => k.toLowerCase() === character.toLowerCase()) || "Spoderman";
  const list = localFallbacks[characterKey] || localFallbacks["Spoderman"];
  const randomMsg = list[Math.floor(Math.random() * list.length)];
  return res.json({ dialogue: randomMsg });
});

// A battle action commentary generator
app.post("/api/gemini/combat", async (req, res) => {
  const { actor, target, move, damage, isCritical } = req.body;

  if (aiClient) {
    try {
      const response = await aiClient.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Write a single, highly sarcastic battle announcer comment (max 100 characters) for this action in a mock gaming tournament:
- ${actor} used the move "${move}" on ${target}.
- It did ${damage} damage.${isCritical ? ' It was an incredibly critical hit!' : ''}
Make it sound like a bored or hyperactive esport retro commentator making fun of the fighters. Output ONLY the quote, without quotes. No formatting.`,
      });

      const message = response.text ? response.text.trim().replace(/^"/, '').replace(/"$/, '') : "";
      if (message) {
        return res.json({ commentary: message });
      }
    } catch (err: any) {
      console.error("Gemini action commentary failed:", err);
    }
  }

  // Local fallbacks
  const genericAnnouncements = [
    `Unbelievable! ${actor} styled on ${target} with a mediocre ${move}!`,
    `Wow! ${actor} barely made contact, but ${target} felt the emotional damage!`,
    `Is this a professional battle or a kindergarten playground? ${actor} used ${move}!`,
    `Critically underwhelming effort by ${actor}! ${target} takes a direct hit!`,
    `The crowd goes wild... or wait, they are actually just going to get hot dogs.`
  ];
  const randomMsg = genericAnnouncements[Math.floor(Math.random() * genericAnnouncements.length)];
  return res.json({ commentary: randomMsg });
});

// Vite middleware setup
import { createServer as createViteServer } from "vite";

async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

setupServer();
