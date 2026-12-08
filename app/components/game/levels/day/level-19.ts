import type { LevelDefinition } from "../types";

export const LEVEL_19: LevelDefinition = {
  isNight: false,
    id: 19,
    category: "day",
    unlockAfterLevelId: 18,
    mode: "prepare-defense",
    initialSun: 4000,
    title: "Full Arsenal",
    description: "Bring a complete five-plant loadout and test every fusion family.",
    initialDelayMs: 10000,
    regularSpawnIntervalMs: 29000,
    betweenWaveDelayMs: 5500,
    waveSpawnIntervalMs: 750,
    // skySunIntervalMs: 8000,
    challenges: [
        { type: "usePlant", plants: ["peaShooter", "wallNut", "chomper", "cherryBomb", "icebergLettuce"] },
    ],
    backgroundImage: "/other/bg-day.webp",
    musicTrack: "/sound/music/loonbloon.mp3",
    reward: { money: 150 },
    tiles: [
        ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
        ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
        ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
        ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
        ["normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark"],
        ["normalDark", "normal", "normalDark", "normal", "normalDark", "normal", "normalDark", "normal"],
    ],
    tileObjects: [
        { row: 0, col: 4, type: "sunflowerStatue" },
        { row: 2, col: 6, type: "sunflowerStatue" },
        { row: 3, col: 1, type: "sunflowerStatue" },
        { row: 5, col: 3, type: "sunflowerStatue" },
    ],
    waves: [
        { zombies: [{ type: "basic", count: 4 }] },
        { zombies: [{ type: "basic", count: 8 }, { type: "imp", count: 6 }] },
        { zombies: [{ type: "basic", count: 10 }, { type: "imp", count: 8 }, { type: "poleVaulting", count: 2 }], bossWaves: true },
        { zombies: [{ type: "cone", count: 12 }, { type: "bucket", count: 4 }] },
        { zombies: [{ type: "basic", count: 15 }, { type: "poleVaulting", count: 5 }, { type: "imp", count: 14 }, { type: "cone", count: 12 }], bossWaves: true },
        { zombies: [{ type: "bucket", count: 10 }, { type: "cone", count: 14 }, { type: "basic", count: 18 }] },
        { zombies: [{ type: "bucket", count: 14 }, { type: "poleVaulting", count: 10 }, { type: "cone", count: 20 }, { type: "basic", count: 25 }], bossWaves: true }
    ],
};
