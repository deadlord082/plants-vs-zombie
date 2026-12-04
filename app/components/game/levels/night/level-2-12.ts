import type { LevelDefinition } from "../types";

export const LEVEL_2_12: LevelDefinition = {
  id: 2012,
  category: "night",
  unlockAfterLevelId: 2011,
  initialSun: 150,
  title: "Chicken Jockey Stampede",
  description: "Fast chicken jockeys race across the lawn alongside screen-door and football zombies.",
  introTexts: [
    "Beware !",
    "Here comes the ...",
    "Chicken Jockeys !",
  ],
  initialDelayMs: 20000,
  regularSpawnIntervalMs: 30000,
  betweenWaveDelayMs: 3000,
  waveSpawnIntervalMs: 800,
  backgroundImage: "/other/bg-night.webp",
  musicTrack: "/sound/night.mp3",
  reward: { money: 200 },
  tiles: [
    ["normal", "normalDark", "normal", "grave", "normal", "normalDark", "normal", "grave"],
    ["normalDark", "normal", "normalDark", "normal", "grave", "normal", "grave", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "grave", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "grave", "normalDark", "normal"],
    ["normal", "normalDark", "normal", "normalDark", "grave", "normalDark", "grave", "normalDark"],
    ["normalDark", "normal", "normalDark", "grave", "normalDark", "normal", "normalDark", "grave"],
  ],
  waves: [
    { zombies: [{ type: "chickenJockeyZombie", count: 1 }] },
    { zombies: [{ type: "basic", count: 2 }] },
    { zombies: [{ type: "cone", count: 2 }] },
    { zombies: [{ type: "chickenJockeyZombie", count: 4 }, { type: "screenDoorZombie", count: 2 }], bossWaves: true },
    { zombies: [{ type: "footballZombie", count: 2 }, { type: "chickenJockeyZombie", count: 2 }], },
    { zombies: [{ type: "chickenJockeyZombie", count: 6 }, { type: "screenDoorZombie", count: 3 }, { type: "chickenJockeyZombie", count: 12 }, { type: "screenDoorZombie", count: 6 }], bossWaves: true },
  ],
};
