import type { LevelDefinition } from "../types";

export const LEVEL_2_16: LevelDefinition = {
  id: 216,
  category: "night",
  isNight: true,
  unlockAfterLevelId: 215,
  initialSun: 150,
  title: "Elephantine Assault",
  description: "The Elephant and Gargantuar join forces in two punishing boss waves.",
  initialDelayMs: 20000,
  regularSpawnIntervalMs: 30000,
  betweenWaveDelayMs: 3000,
  waveSpawnIntervalMs: 800,
  backgroundImage: "/other/bg-night.webp",
  musicTrack: "/sound/music/night_2.mp3",
  reward: { money: 200 },
  tiles: [
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
  ],
  waves: [
    { zombies: [{ type: "basic", count: 8 }, { type: "cone", count: 5 }, { type: "bucket", count: 3 }] },
    { zombies: [{ type: "screenDoorZombie", count: 8 }, { type: "footballZombie", count: 4 }] },
    { zombies: [{ type: "elephant", count: 1 }, { type: "gargantuar", count: 1 }], bossWaves: true },
    { zombies: [{ type: "chickenJockeyZombie", count: 8 }, { type: "undyingWraith", count: 8 }, { type: "screenDoorZombie", count: 6 }] },
    { zombies: [{ type: "elephant", count: 2 }, { type: "gargantuar", count: 2 }], bossWaves: true },
  ],
};
