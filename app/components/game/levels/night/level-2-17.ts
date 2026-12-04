import type { LevelDefinition } from "../types";

export const LEVEL_2_17: LevelDefinition = {
  id: 2017,
  category: "night",
  unlockAfterLevelId: 2016,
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
  musicTrack: "/sound/night.mp3",
  reward: { money: 200 },
  tiles: [
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "grave", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "grave", "normalDark", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "grave"],
    ["normalDark", "normal", "normalDark", "normal", "grave", "normal", "normalDark", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "grave", "normal", "grave"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "grave", "normal"],
  ],
  waves: [
    { zombies: [{ type: "screenDoorZombie", count: 14 }, { type: "basic", count: 4 }] },
    { zombies: [{ type: "screenDoorZombie", count: 20 }, { type: "cone", count: 4 }] },
    { zombies: [{ type: "screenDoorZombie", count: 28 }, { type: "undyingWraith", count: 5 }], bossWaves: true },
    { zombies: [{ type: "screenDoorZombie", count: 24 }, { type: "bucket", count: 4 }, { type: "footballZombie", count: 3 }] },
    { zombies: [{ type: "screenDoorZombie", count: 36 }, { type: "chickenJockeyZombie", count: 8 }], bossWaves: true },
  ],
};
