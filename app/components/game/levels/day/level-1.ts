import type { LevelDefinition } from "../types";

export const LEVEL_1: LevelDefinition = {
  isNight: false,
  id: 1,
  unlockAfterLevelId: 0,
  title: "Three-Lane Lawn",
  description: "Expand your defense across three lanes against basic zombies.",
  introTexts: [
    "The lawn has two new lanes.",
    "Sunflowers generate sun. Use it to build your defense across the new lanes.",
  ],
  initialDelayMs: 20000,
  regularSpawnIntervalMs: 30000,
  betweenWaveDelayMs: 3000,
  waveSpawnIntervalMs: 800,
  skySunIntervalMs: 10000,
  backgroundImage: "/other/bg-day.webp",
  musicTrack: "/sound/music/day.mp3",
  reward: { money: 100 },
  tiles: [
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
  ],
  // Each wave batch spawns together; boss waves use the boss spawn timing.
  waves: [
    { zombies: [{ type: "basic", count: 1 }] },
    { zombies: [{ type: "basic", count: 1 }] },
    { zombies: [{ type: "basic", count: 1 }] },
    { zombies: [{ type: "basic", count: 2 }] },
    { zombies: [{ type: "basic", count: 2 }] },
    {
      zombies: [
        { type: "basic", count: 3 },
        { type: "basic", count: 3 },
      ], bossWaves: true
    },
  ],
};
