import type { LevelDefinition } from "../types";

export const LEVEL_7: LevelDefinition = {
  isNight: false,
    id: 7,
    unlockAfterLevelId: 6,
    title: "Buckethead Arrival",
    description: "Buckethead zombies join the march. Chomper can help manage the pressure.",
    introTexts: ["Chomper can eat zombies like breakfast, but it must swallow before eating again."],
    initialDelayMs: 20000,
    regularSpawnIntervalMs: 30000,
    betweenWaveDelayMs: 3000,
    waveSpawnIntervalMs: 800,
    skySunIntervalMs: 10000,
    backgroundImage: "/other/bg-day.webp",
    musicTrack: "/sound/music/day_2.mp3",
    reward: { money: 100 },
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
        { zombies: [{ type: "bucket", count: 1 }] },
        { zombies: [{ type: "cone", count: 2 }] },
        { zombies: [{ type: "basic", count: 4 }, { type: "bucket", count: 1 }] },
        { zombies: [{ type: "cone", count: 3 }] },
        { zombies: [{ type: "basic", count: 5 }, { type: "bucket", count: 2 }], bossWaves: true },
    ],
};
