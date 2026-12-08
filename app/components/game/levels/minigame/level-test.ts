import type { LevelDefinition } from "../types";

export const LEVEL_test: LevelDefinition = {
  isNight: false,
  id: 99999,
  category: "mini-game",
  // mode: "wall-nut-bowling",
  // conveyor: {
  //   spawnIntervalMs: 1000,
  //   capacity: 20,
  //   plants: [
  //     { type: "wallNut", chance: 33, maxCount: 4 },
  //     { type: "hypnoNut", chance: 33, maxCount: 4 },
  //     { type: "chompNut", chance: 33, maxCount: 4 },
  //   ],
  // },
  title: "test level",
  description: "a test level for dev purpose, isn't push in prod",
  initialDelayMs: 5000,
  regularSpawnIntervalMs: 30000,
  betweenWaveDelayMs: 3000,
  waveSpawnIntervalMs: 800,
  initialSun: 5000,
  skySunIntervalMs: 1000,
  backgroundImage: "/other/bg-day.webp",
  musicTrack: "/sound/music/day.mp3",
  gloveRechargeMs: 0,
  // challenges: [
  //   { type: "produceSun", amount: 50 },
  //   { type: "maxSunSpent", amount: 150 },
  //   { type: "maxPlantsLost", amount: 1 },
  //   { type: "maxPlantsOnLawn", amount: 4 },
  //   { type: "usePlant", plants: ["peaShooter", "wallNut", "sunflower"] },
  //   { type: "killZombiesWithin", count: 1, seconds: 10 },
  // ],
  tiles: [
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
    ["waterUp", "waterUp", "waterUp", "waterUp", "waterUp", "waterUp", "waterUp", "waterUp"],
    ["waterDown", "waterDown", "waterDown", "waterDown", "waterDown", "waterDown", "waterDown", "waterDown"],
    ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
    ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
  ],
  tileObjects: [
    { row: 2, col: 6, type: "grave" },
  ],
  // Each wave batch spawns together; boss waves use the boss spawn timing.
  waves: [
    { zombies: [{ type: "peashooterZombie", count: 2 }] },
    // { zombies: [{ type: "chickenJockeyZombie", count: 1 }] },
    // { zombies: [{ type: "screenDoorZombie", count: 1 }] },
    // { zombies: [{ type: "undyingWraith", count: 1 }] },
  ],
};
