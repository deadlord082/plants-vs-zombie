import type { LevelDefinition } from "../types";

export const LEVEL_2_18: LevelDefinition = {
  id: 2018,
  category: "night",
  unlockAfterLevelId: 2017,
  initialSun: 150,
  title: "Night of the Fast Dead",
  description: "A relentless rush of Pole Vaulting, Chicken Jockey, Horseman, Football, and Elephant zombies.",
  challenges: [
    { type: "produceSun", amount: 10000 },
  ],
  initialDelayMs: 20000,
  regularSpawnIntervalMs: 30000,
  betweenWaveDelayMs: 3000,
  waveSpawnIntervalMs: 800,
  backgroundImage: "/other/bg-night.webp",
  musicTrack: "/sound/night.mp3",
  reward: { money: 200 },
  tiles: [
    ["normal", "normalDark", "normal", "normalDark", "normal", "grave", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "grave", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "grave", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "grave", "grave", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "grave", "normal", "grave", "normal"],
  ],
  waves: [
    { zombies: [{ type: "poleVaulting", count: 8 }, { type: "chickenJockeyZombie", count: 8 }] },
    { zombies: [{ type: "horseman", count: 6 }, { type: "footballZombie", count: 6 }] },
    { zombies: [{ type: "elephant", count: 2 }, { type: "poleVaulting", count: 8 }, { type: "chickenJockeyZombie", count: 8 }], bossWaves: true },
    { zombies: [{ type: "horseman", count: 10 }, { type: "footballZombie", count: 8 }, { type: "poleVaulting", count: 8 }] },
    { zombies: [{ type: "elephant", count: 3 }, { type: "horseman", count: 8 }, { type: "chickenJockeyZombie", count: 10 }], bossWaves: true },
    { zombies: [{ type: "footballZombie", count: 10 }, { type: "poleVaulting", count: 12 }, { type: "horseman", count: 8 }] },
    { zombies: [{ type: "elephant", count: 5 }, { type: "footballZombie", count: 10 }, { type: "chickenJockeyZombie", count: 12 }], bossWaves: true },
  ],
};
