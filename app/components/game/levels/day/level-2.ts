import type { LevelDefinition } from "../types";

export const LEVEL_2: LevelDefinition = {
  isNight: false,
  id: 2,
  unlockAfterLevelId: 1,
  title: "Five-Lane Meadow",
  description: "Hold five lanes as basic zombies arrive in larger groups.",
  introTexts: ["The lawn has gained two more lanes. Use your plants strategically."],
  initialDelayMs: 20000,
  regularSpawnIntervalMs: 30000,
  betweenWaveDelayMs: 3000,
  waveSpawnIntervalMs: 800,
  skySunIntervalMs: 10000,
  backgroundImage: "/other/bg-day.webp",
  musicTrack: "/sound/music/day_2.mp3",
  reward: { money: 100 },
  tiles: [
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
  ],
  // Each wave batch spawns together; boss waves use the boss spawn timing.
  waves: [
    { zombies: [{ type: "basic", count: 1 }] },
    { zombies: [{ type: "basic", count: 1 }] },
    { zombies: [{ type: "basic", count: 2 }] },
    { zombies: [{ type: "basic", count: 2 }] },
    { zombies: [{ type: "basic", count: 2 }] },
    {
      zombies: [
        { type: "basic", count: 5 },
        { type: "basic", count: 5 },
      ], bossWaves: true
    },
  ],
};
