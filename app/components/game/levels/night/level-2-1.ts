import type { LevelDefinition } from "../types";

export const LEVEL_2_1: LevelDefinition = {
  id: 201,
  category: "night",
  isNight: true,
  unlockAfterLevelId: 0,
  initialSun: 150,
  title: "The First Night",
  description: "Learn to generate your own sun and defend the lawn through your first night.",
  introTexts: [
    "During the night, sun does not fall from the sky.",
    "You must rely on sunflowers to generate sun.",
  ],
  initialDelayMs: 20000,
  regularSpawnIntervalMs: 30000,
  betweenWaveDelayMs: 3000,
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
  waves: [
    { zombies: [{ type: "basic", count: 1 }] },
    { zombies: [{ type: "basic", count: 2 }] },
    { zombies: [{ type: "cone", count: 1 }] },
    { zombies: [{ type: "basic", count: 3 }] },
    { zombies: [{ type: "basic", count: 3 }, { type: "cone", count: 1 }] },
    { zombies: [{ type: "basic", count: 10 }, { type: "cone", count: 4 }, { type: "bucket", count: 2 }], bossWaves: true },
  ],
};
