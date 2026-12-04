import type { LevelDefinition } from "../types";

export const LEVEL_2_13: LevelDefinition = {
  id: 2013,
  category: "night",
  unlockAfterLevelId: 2012,
  initialSun: 150,
  title: "The Haunted Gauntlet",
  description: "Hold the lawn against escalating mixed waves of armored zombies, wraiths, and pole vaulters.",
  challenges: [
    { type: "maxPlantsLost", amount: 2 },
    { type: "maxPlantsOnLawn", amount: 18 },
  ],
  initialDelayMs: 20000,
  regularSpawnIntervalMs: 30000,
  betweenWaveDelayMs: 3000,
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
    { zombies: [{ type: "basic", count: 8 }, { type: "cone", count: 4 }] },
    { zombies: [{ type: "undyingWraith", count: 6 }, { type: "screenDoorZombie", count: 4 }] },
    { zombies: [{ type: "bucket", count: 4 }, { type: "poleVaulting", count: 5 }] },
    { zombies: [{ type: "basic", count: 12 }, { type: "cone", count: 8 }, { type: "screenDoorZombie", count: 8 }], bossWaves: true },
    { zombies: [{ type: "footballZombie", count: 6 }, { type: "chickenJockeyZombie", count: 8 }, { type: "undyingWraith", count: 8 }] },
    { zombies: [{ type: "bucket", count: 8 }, { type: "screenDoorZombie", count: 12 }, { type: "poleVaulting", count: 8 }], bossWaves: true },
  ],
};
