import type { LevelDefinition } from "../types";

export const LEVEL_2_19: LevelDefinition = {
  id: 219,
  category: "night",
  isNight: true,
  unlockAfterLevelId: 218,
  initialSun: 150,
  title: "Buckets and Behemoths",
  description: "Survive ten Bucketheads, then face wave after wave of Gargantuars and Elephants.",
  mode: "conveyor",
  conveyor: {
    spawnIntervalMs: 5000,
    capacity: 20,
    plants: [
      { type: "wallNut", chance: 10, maxCount: 6 },
      { type: "doomPeaShooter", chance: 50, maxCount: 20 },
      { type: "doomShroom", chance: 30, maxCount: 10 },
      { type: "peaShooter", chance: 10, maxCount: 10 },
    ],
  },
  initialDelayMs: 20000,
  regularSpawnIntervalMs: 30000,
  betweenWaveDelayMs: 6000,
  waveSpawnIntervalMs: 200,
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
    { zombies: [{ type: "bucket", count: 10 }] },
    { zombies: [{ type: "gargantuar", count: 2 }, { type: "elephant", count: 1 }] },
    { zombies: [{ type: "gargantuar", count: 3 }, { type: "elephant", count: 2 }], bossWaves: true },
    { zombies: [{ type: "elephant", count: 3 }, { type: "gargantuar", count: 3 }] },
    { zombies: [{ type: "elephant", count: 5 }, { type: "gargantuar", count: 5 }], bossWaves: true },
  ],
};
