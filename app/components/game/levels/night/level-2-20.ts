import type { LevelDefinition } from "../types";

export const LEVEL_2_20: LevelDefinition = {
  id: 220,
  category: "night",
  unlockAfterLevelId: 219,
  initialSun: 150,
  title: "The Final Night: All-Out Assault",
  description: "Face every zombie type in an escalating gauntlet, ending with a colossal Elephant and Gargantuar boss wave.",
  initialDelayMs: 20000,
  regularSpawnIntervalMs: 30000,
  betweenWaveDelayMs: 3000,
  waveSpawnIntervalMs: 800,
  backgroundImage: "/other/bg-night.webp",
  musicTrack: "/sound/music/ultimate_battle.mp3",
  reward: { money: 200, unlockPlants: ["lilyPad"] },
  tiles: [
    ["normal", "normal", "normal", "normalDark", "normalDark", "normalDark", "normal", "normal"],
    ["normal", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
    ["normal", "normal", "normalDark", "normalDark", "normal", "normalDark", "normalDark", "normal"],
    ["normal", "normal", "normal", "normalDark", "normalDark", "normalDark", "normal", "normal"],
    ["normal", "normal", "normal", "normalDark", "normal", "normalDark", "normal", "normal"],
    ["normal", "normal", "normal", "normal", "normal", "normal", "normal", "normal"],
  ],
  waves: [
    { zombies: [{ type: "basic", count: 12 }, { type: "imp", count: 8 }, { type: "cone", count: 6 }] },
    { zombies: [{ type: "bucket", count: 8 }, { type: "screenDoorZombie", count: 8 }, { type: "undyingWraith", count: 8 }] },
    { zombies: [{ type: "footballZombie", count: 8 }, { type: "chickenJockeyZombie", count: 8 }, { type: "poleVaulting", count: 8 }] },
    { zombies: [{ type: "gargantuar", count: 2 }, { type: "elephant", count: 2 }, { type: "horseman", count: 6 }], bossWaves: true },
    { zombies: [{ type: "wallNutZombie", count: 6 }, { type: "peashooterZombie", count: 6 }, { type: "imp", count: 12 }, { type: "cone", count: 10 }, { type: "bucket", count: 8 }] },
    { zombies: [{ type: "screenDoorZombie", count: 12 }, { type: "footballZombie", count: 10 }, { type: "chickenJockeyZombie", count: 10 }, { type: "undyingWraith", count: 10 }, { type: "poleVaulting", count: 10 }], bossWaves: true },
    { zombies: [{ type: "basic", count: 20 }, { type: "cone", count: 16 }, { type: "bucket", count: 14 }, { type: "wallNutZombie", count: 10 }, { type: "peashooterZombie", count: 10 }, { type: "horseman", count: 10 }, { type: "gargantuar", count: 4 }, { type: "elephant", count: 4 }], bossWaves: true },
  ],
};
