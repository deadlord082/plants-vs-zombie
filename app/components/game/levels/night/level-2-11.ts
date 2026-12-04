import type { LevelDefinition } from "../types";

export const LEVEL_2_11: LevelDefinition = {
  id: 2011,
  category: "night",
  unlockAfterLevelId: 2010,
  initialSun: 150,
  title: "Ironclad Night",
  description: "Football zombies lead a growing armored assault, joined by wraiths and screen-door zombies.",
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
    { zombies: [{ type: "footballZombie", count: 1 }] },
    { zombies: [{ type: "footballZombie", count: 1 }] },
    { zombies: [{ type: "cone", count: 2 }] },
    { zombies: [{ type: "footballZombie", count: 2 }, { type: "bucket", count: 2 }, { type: "undyingWraith", count: 3 }], bossWaves: true },
    { zombies: [{ type: "footballZombie", count: 3 }, { type: "poleVaulting", count: 3 }, { type: "screenDoorZombie", count: 3 }] },
    { zombies: [{ type: "footballZombie", count: 6 }, { type: "bucket", count: 3 }, { type: "undyingWraith", count: 3 }, { type: "screenDoorZombie", count: 2 }], bossWaves: true },
  ],
};
