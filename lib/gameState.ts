// 💾 GAME STATE — This is your ship's flight recorder.
// It remembers where you were, your score, and what mission you're on —
// even after you close the browser. It uses LocalStorage, which is like
// a tiny notebook built into every browser.

// 📐 TypeScript "interfaces" are like C-3PO drawing a blueprint —
// they define exactly what shape our data must have.
// If we try to put the wrong thing in, TypeScript catches it immediately.

export interface Position {
  x: number; // Left / Right
  y: number; // Up / Down
  z: number; // Forward / Backward
}

export interface GameState {
  playerPosition: Position;
  score: number;
  missionStatus: "idle" | "active" | "complete";
  walkerHealth: number;    // How many hits the Titan Walker has left
  playerShields: number;   // Player's shield count (0 = game over)
  missionComplete: boolean;
  lastSaved: string;
}

// 🏠 This is the DEFAULT state — what the game looks like brand new
const DEFAULT_STATE: GameState = {
  playerPosition: { x: 0, y: 1.5, z: 0 },
  score: 0,
  missionStatus: "active",
  walkerHealth: 5,
  playerShields: 3,         // 3 shields — each hit removes one
  missionComplete: false,
  lastSaved: new Date().toISOString(),
};

// 🔑 The "key" we use to find our save in LocalStorage
// (like a label on a locker)
const STORAGE_KEY = "orion-game-state";

// 📖 loadGameState — Open the flight recorder and read what's inside
export function loadGameState(): GameState {
  // typeof window === 'undefined' means we're on the server (no browser)
  // The server doesn't have LocalStorage, so we return the default
  if (typeof window === "undefined") return DEFAULT_STATE;

  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    // If there's nothing saved yet, use defaults
    if (!saved) return DEFAULT_STATE;

    // JSON.parse turns the saved text back into a real JavaScript object
    const parsed = JSON.parse(saved);

    // Spread (...) means: "start with defaults, then overwrite with what was saved"
    // This is safe — if we add new fields later, old saves still work
    return { ...DEFAULT_STATE, ...parsed };
  } catch {
    // If something went wrong reading the save, start fresh
    console.warn("Could not load game state — starting fresh");
    return DEFAULT_STATE;
  }
}

// ✏️ saveGameState — Write to the flight recorder
export function saveGameState(state: GameState): void {
  if (typeof window === "undefined") return;

  try {
    const stateToSave: GameState = {
      ...state,
      lastSaved: new Date().toISOString(), // Always update the timestamp
    };

    // JSON.stringify turns a JavaScript object into text so LocalStorage can store it
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
  } catch {
    console.error("Could not save game state");
  }
}

// 🗑️ resetGameState — Erase the flight recorder (start a new game)
export function resetGameState(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}
