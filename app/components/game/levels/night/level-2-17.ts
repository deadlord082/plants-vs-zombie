import type { LevelDefinition } from "../types";

export const LEVEL_2_17: LevelDefinition = {
  id: 217,
  category: "night",
  unlockAfterLevelId: 216,
  initialSun: 150,
  title: "Behind a Wall of Screens",
  description: "Huge swarms of Screen Door zombies crowd the lawn, arriving with little time between waves.",
  challenges: [
    { type: "usePlant", plants: ["wallNut", "sunflower", "fumeShroom", "cherryBomb", "graveBuster", "doomShroom"] },
  ],
  initialDelayMs: 20000,
  regularSpawnIntervalMs: 12000,
  betweenWaveDelayMs: 1500,
  waveSpawnIntervalMs: 800,
  backgroundImage: "/other/bg-night.webp",
  musicTrack: "/sound/music/night.mp3",
  reward: { money: 200 },
  tiles: [
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
  ],
  tileObjects: [
    { row: 0, col: 6, type: "grave" },
    { row: 1, col: 5, type: "grave" },
    { row: 2, col: 7, type: "grave" },
    { row: 3, col: 4, type: "grave" },
    { row: 4, col: 5, type: "grave" },
    { row: 4, col: 7, type: "grave" },
    { row: 5, col: 6, type: "grave" },
  ],
  waves: [
    { zombies: [{ type: "screenDoorZombie", count: 14 }, { type: "basic", count: 4 }] },
    { zombies: [{ type: "screenDoorZombie", count: 20 }, { type: "cone", count: 4 }] },
    { zombies: [{ type: "screenDoorZombie", count: 28 }, { type: "undyingWraith", count: 5 }], bossWaves: true },
    { zombies: [{ type: "screenDoorZombie", count: 24 }, { type: "bucket", count: 4 }, { type: "footballZombie", count: 3 }] },
    { zombies: [{ type: "screenDoorZombie", count: 36 }, { type: "chickenJockeyZombie", count: 8 }], bossWaves: true },
  ],
};
