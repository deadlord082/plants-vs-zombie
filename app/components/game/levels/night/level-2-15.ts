import type { LevelDefinition } from "../types";

export const LEVEL_2_15: LevelDefinition = {
  id: 2015,
  category: "night",
  unlockAfterLevelId: 2014,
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
  musicTrack: "/sound/night.mp3",
  reward: { unlockPlants: ["doomShroom"] },
  tiles: [
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "grave"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "grave"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "grave"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "grave"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "grave"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "grave"],
  ],
  waves: [
    { zombies: [{ type: "basic", count: 8 }, { type: "cone", count: 4 }] },
    { zombies: [{ type: "screenDoorZombie", count: 6 }, { type: "undyingWraith", count: 4 }] },
    { zombies: [{ type: "bucket", count: 4 }, { type: "footballZombie", count: 2 }] },
    { zombies: [{ type: "elephant", count: 1 }], bossWaves: true },
  ],
};
