import type { LevelDefinition } from "../types";

export const LEVEL_TUTO: LevelDefinition = {
  isNight: false,
  id: 0,
  title: "The First Sprout",
  description: "Learn the rhythm of planting, collecting sun, and defending one lane.",
  introTexts: [
    "Welcome to Plants vs. Zombies!",
    "Collect sun and plant Peashooters to stop the zombies from reaching your home and eating your brains.",
  ],
  initialDelayMs: 20000,
  regularSpawnIntervalMs: 30000,
  betweenWaveDelayMs: 3000,
  waveSpawnIntervalMs: 800,
  skySunIntervalMs: 10000,
  backgroundImage: "/other/bg-day.webp",
  musicTrack: "/sound/music/day.mp3",
  reward: { unlockPlants: ["sunflower"] },
  tiles: [
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
  ],
  // Each wave batch spawns together; boss waves use the boss spawn timing.
  waves: [
    { zombies: [{ type: "basic", count: 1 }] },
    { zombies: [{ type: "basic", count: 1 }] },
    { zombies: [{ type: "basic", count: 1 }] },
    { zombies: [{ type: "basic", count: 1 }] },
    { zombies: [{ type: "basic", count: 2 }] },
    { zombies: [{ type: "basic", count: 1 }] },
    {
      zombies: [
        { type: "basic", count: 5 },
      ], bossWaves: true
    },
  ],
};
