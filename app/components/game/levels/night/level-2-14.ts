import type { LevelDefinition } from "../types";

export const LEVEL_2_14: LevelDefinition = {
  id: 214,
  category: "night",
  unlockAfterLevelId: 213,
  mode: "wall-nut-bowling",
  conveyor: {
    spawnIntervalMs: 5000,
    capacity: 10,
    plants: [
      { type: "wallNut", chance: 25, maxCount: 10 },
      { type: "hypnoNut", chance: 25, maxCount: 10 },
      { type: "frostNut", chance: 25, maxCount: 10 },
      { type: "explodeONut", chance: 15, maxCount: 4 },
    ],
  },
  initialSun: 150,
  title: "Nut Roll at Midnight",
  description: "Load the conveyor with bowling nuts and ricochet them through increasingly tough zombie waves.",
  initialDelayMs: 20000,
  regularSpawnIntervalMs: 30000,
  betweenWaveDelayMs: 3000,
  waveSpawnIntervalMs: 800,
  backgroundImage: "/other/bg-night.webp",
  musicTrack: "/sound/music/loonbloon.mp3",
  reward: { money: 200 },
  tiles: [
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
  ],
  waves: [
    { zombies: [{ type: "basic", count: 8 }, { type: "cone", count: 4 }] },
    { zombies: [{ type: "screenDoorZombie", count: 6 }, { type: "undyingWraith", count: 6 }] },
    { zombies: [{ type: "bucket", count: 5 }, { type: "poleVaulting", count: 5 }] },
    { zombies: [{ type: "basic", count: 12 }, { type: "screenDoorZombie", count: 12 }, { type: "footballZombie", count: 4 }], bossWaves: true },
    { zombies: [{ type: "chickenJockeyZombie", count: 8 }, { type: "undyingWraith", count: 8 }, { type: "screenDoorZombie", count: 8 }] },
    { zombies: [{ type: "bucket", count: 10 }, { type: "footballZombie", count: 8 }, { type: "poleVaulting", count: 8 }], bossWaves: true },
  ],
};
