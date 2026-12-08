import type { LevelDefinition } from "../types";

export const LEVEL_2_15: LevelDefinition = {
  id: 215,
  category: "night",
  isNight: true,
  unlockAfterLevelId: 214,
  mode: "prepare-defense",
  initialSun: 8000,
  title: "The Elephant in the Graveyard",
  description: "Prepare your defenses in advance, then face one enormous Elephant boss wave.",
  introTexts: [
    "Prepare yourself,",
    "A mighty foe is coming.",
  ],
  challenges: [
    { type: "usePlant", plants: ["peaShooter", "wallNut", "chomper", "cherryBomb", "icebergLettuce", "graveBuster", "puffShroom", "fumeShroom", "hypnoShroom"] },
  ],
  initialDelayMs: 20000,
  regularSpawnIntervalMs: 30000,
  betweenWaveDelayMs: 3000,
  waveSpawnIntervalMs: 800,
  backgroundImage: "/other/bg-night.webp",
  musicTrack: "/sound/music/night.mp3",
  reward: { unlockPlants: ["doomShroom"] },
  tiles: [
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
  ],
  tileObjects: [
    { row: 0, col: 7, type: "grave" },
    { row: 1, col: 7, type: "grave" },
    { row: 2, col: 7, type: "grave" },
    { row: 3, col: 7, type: "grave" },
    { row: 4, col: 7, type: "grave" },
    { row: 5, col: 7, type: "grave" },
  ],
  waves: [
    { zombies: [{ type: "basic", count: 8 }, { type: "cone", count: 4 }] },
    { zombies: [{ type: "screenDoorZombie", count: 6 }, { type: "undyingWraith", count: 4 }] },
    { zombies: [{ type: "bucket", count: 4 }, { type: "footballZombie", count: 2 }] },
    { zombies: [{ type: "elephant", count: 1 }], bossWaves: true },
  ],
};
