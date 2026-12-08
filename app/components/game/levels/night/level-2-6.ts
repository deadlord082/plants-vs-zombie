import type { LevelDefinition } from "../types";

export const LEVEL_2_6: LevelDefinition = {
  id: 206,
  category: "night",
  isNight: true,
  unlockAfterLevelId: 205,
  initialSun: 150,
  title: "Screens of the Night",
  description: "Protect your plants from Screen Door zombies, pole vaulters, and armored night walkers.",
  initialDelayMs: 20000,
  regularSpawnIntervalMs: 30000,
  betweenWaveDelayMs: 3000,
  waveSpawnIntervalMs: 800,
  backgroundImage: "/other/bg-night.webp",
  musicTrack: "/sound/music/night.mp3",
  challenges: [
    { type: "maxPlantsLost", amount: 2 },
  ],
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
    { zombies: [{ type: "basic", count: 2 }] },
    { zombies: [{ type: "screenDoorZombie", count: 1 }] },
    { zombies: [{ type: "basic", count: 2 }, { type: "cone", count: 2 }] },
    { zombies: [{ type: "basic", count: 4 }, { type: "bucket", count: 1 }, { type: "poleVaulting", count: 2 }] },
    { zombies: [{ type: "basic", count: 5 }, { type: "cone", count: 5 }, { type: "undyingWraith", count: 5 }], bossWaves: true },
    { zombies: [{ type: "basic", count: 5 }, { type: "screenDoorZombie", count: 4 }, { type: "undyingWraith", count: 2 }] },
    { zombies: [{ type: "basic", count: 5 }, { type: "screenDoorZombie", count: 8 }, { type: "poleVaulting", count: 4 }], bossWaves: true },
  ],
};
