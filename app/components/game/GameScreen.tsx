"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import {
  INITIAL_SUN,
  PLANT_SPECS,
  PROJECTILE_SPEED_PER_TICK,
  SUNFLOWER_FIRST_BURST_MS,
  SUNFLOWER_GENERATION_MS,
  ZOMBIE_MOVE_MS,
  ZOMBIE_SPAWN_OFFSET,
  ZOMBIE_LEFT_TRIGGER_X,
  GAME_TICK_MS,
  PEASHOOTER_SHOOT_MS,
  SKY_SUN_FALL_SPEED_TILES_PER_MS,
  SKY_SUN_VALUE,
  SUN_FALL_SPEED_TILES_PER_MS,
  SUN_LIFETIME_MS,
  SUNFLOWER_ARC_DURATION_MS,
  SUNFLOWER_ARC_HEIGHT_TILES,
  ZOMBIE_SPECS,
  CHERRY_BOMB_FUSE_MS,
  ICEBERG_LETTUCE_FUSE_MS,
  CHOMPER_BITE_MS,
  CHOMPER_SLEEP_MS,
  BASE_PLANT_TYPES,
  FUSION_RECIPES,
  getPlantCost,
} from "./constants";
import { getCompiledLevel } from "./levels";
import type {
  BasePlantTypeKey,
  GamePhase,
  LevelConfig,
  PlantInstance,
  PlantSpec,
  PlantTypeKey,
  CoinInstance,
  Projectile,
  SunInstance,
  ZombieInstance,
  LevelCategory,
  LevelChallenge,
  StatueInstance,
  ZombieProjectile,
  PlayerStatistics,
  Difficulty,
} from "./types";
import { LEVELS } from "./levels";
import { getTileDefinition } from "./tiles";
import { detectBrowserLanguage, isLanguage, translate, type Language } from "./i18n";
import AlmanacScreen, { type AlmanacCategory } from "./AlmanacScreen";
import MainMenu from "./MainMenu";
import {
  CATEGORY_BACKGROUND_IMAGES,
  CategorySelectScreen,
  LEVEL_CATEGORIES,
  LevelSelectScreen,
} from "./LevelScreens";
import {
  getPlantImage,
  getZombieArmorPreviewImage,
  getZombieArmorType,
  getZombieImage,
  getZombieLabel,
} from "./assets";

const createId = () => Math.random().toString(36).slice(2, 9);
const random = () => Math.random();
const currentTime = () => Date.now();

const tileKey = (row: number, col: number) => `${row}-${col}`;

const canPlantDirectlyOnWater = (plantType: PlantTypeKey) => {
  const spec = PLANT_SPECS[plantType];
  return spec.waterOnly || spec.aquatic || spec.hovering;
};

const supportsPlantOnTop = (plantType: PlantTypeKey) => PLANT_SPECS[plantType].supportsPlantOnTop === true;

const getNutDamageImage = (plantType: PlantTypeKey, stage: number) => {
  if (stage === 0) return getPlantImage(plantType);
  const damagedImages: Partial<Record<PlantTypeKey, [string, string]>> = {
    wallNut: ["/plants/wall-nut-damaged.webp", "/plants/wall-nut-heavely-damaged.webp"],
    peanut: ["/plants/peanut-damaged.webp", "/plants/peanut-heavely-damaged.webp"],
    sunNut: ["/plants/sun-nut-damaged.webp", "/plants/sun-nut-heavenly-damaged.webp"],
    tallNut: ["/plants/tall-nut-damaged.webp", "/plants/tall-nut-heavely-damaged.webp"],
    explodeONut: ["/plants/explode-o-nut-damaged_1.webp", "/plants/explode-o-nut-heavely-damaged_1.webp"],
    frostNut: ["/plants/frost-nut-damaged.webp", "/plants/frost-nut-heavely-damaged.webp"],
    fumeNut: ["/plants/fume-nut-damaged.webp", "/plants/fume-nut-heavely-damaged.webp"],
  };
  return damagedImages[plantType]?.[stage - 1] || getPlantImage(plantType);
};

const getFusionType = (first: PlantTypeKey, second: PlantTypeKey): PlantTypeKey | null => {
  if (PLANT_SPECS[first].fusionOf || PLANT_SPECS[second].fusionOf) return null;
  return FUSION_RECIPES[[first, second].sort().join("+")] || null;
};

const getPuffFusionType = (first: PlantTypeKey, second: PlantTypeKey): PlantTypeKey | null => {
  return FUSION_RECIPES[[first, second].sort().join("+")] || null;
};
const canFusePlants = (first: PlantTypeKey, second: PlantTypeKey) =>
  getFusionType(first, second) !== null || getPuffFusionType(first, second) !== null;

const MAX_PUFF_STACK_SIZE = 4;

const getPuffStackMovePlan = (sources: PlantInstance[], destinations: PlantInstance[]) => {
  if (sources.length === 0 || destinations.length === 0
    || sources.length + destinations.length > MAX_PUFF_STACK_SIZE
    || [...sources, ...destinations].some((plant) => !PLANT_SPECS[plant.type].puffStack)) {
    return null;
  }

  const unusedDestinationIds = new Set(destinations.map((plant) => plant.id));
  const fusions: Array<{ sourceId: string; destinationId: string; type: PlantTypeKey }> = [];
  const unmatchedSourceIds: string[] = [];
  for (const source of sources) {
    const destination = destinations.find((plant) =>
      unusedDestinationIds.has(plant.id) && getPuffFusionType(source.type, plant.type) !== null);
    if (!destination) {
      unmatchedSourceIds.push(source.id);
      continue;
    }

    const type = getPuffFusionType(source.type, destination.type);
    if (type) {
      fusions.push({ sourceId: source.id, destinationId: destination.id, type });
      unusedDestinationIds.delete(destination.id);
    } else {
      unmatchedSourceIds.push(source.id);
    }
  }

  return { fusions, unmatchedSourceIds };
};

const describeChallenge = (challenge: LevelChallenge, language: Language) => {
  switch (challenge.type) {
    case "produceSun":
      return translate("Collect at least {amount} sun before the level ends.", language, { amount: challenge.amount });
    case "maxSunSpent":
      return translate("Spend no more than {amount} sun on plants.", language, { amount: challenge.amount });
    case "maxPlantsLost":
      return translate("Lose no more than {amount} plants. Shoveling a plant counts as losing it.", language, { amount: challenge.amount });
    case "maxPlantsOnLawn":
      return translate("Never have more than {amount} plants on the lawn.", language, { amount: challenge.amount });
    case "usePlant":
      return translate("Use at least one of these plants to beat the level: {plants}.", language, {
        plants: challenge.plants.map((plant) => translate(PLANT_SPECS[plant].name, language)).join(", "),
      });
    case "killZombiesWithin":
      return translate("Defeat {count} zombies within {seconds} seconds.", language, { count: challenge.count, seconds: challenge.seconds });
  }
};

const getPlantInstance = (type: PlantTypeKey, row: number, col: number, now: number): PlantInstance => {
  const spec = PLANT_SPECS[type];
  return {
    id: createId(),
    type,
    row,
    col,
    hp: spec.hp,
    plantedAt: now,
    nextSunAt: spec.generateMs ? now + (spec.firstBurstMs || SUNFLOWER_FIRST_BURST_MS)
      : spec.spawnedHypnotizedZombieMs ? now + spec.spawnedHypnotizedZombieMs : undefined,
    nextShotAt: spec.shootMs ? now + (spec.shootMs || PEASHOOTER_SHOOT_MS) : undefined,
    lastContactAt: now,
    cherryBombExplodesAt: spec.fuseOnPlant ? now + CHERRY_BOMB_FUSE_MS
      : type === "frozenCherry" ? now + ICEBERG_LETTUCE_FUSE_MS : undefined,
    sunIntervalMs: spec.generateMs ? randomizeInterval(spec.generateMs) : undefined,
    shootIntervalMs: spec.shootMs ? randomizeInterval(spec.shootMs) : undefined,
    pendingShots: 0,
    nextSunValue: type === "twinSunflower" ? 50 : undefined,
    obstacleDestroyAt: type === "graveBuster" ? now + 5000 : undefined,
    nextAnimationShotAt: spec.fumeAttack ? now + (spec.shootMs || 2000) - (spec.animationDurationMs || 500) : undefined,
  };
};

const getNutDamageStage = (hp: number) => hp <= 1000 ? 2 : hp <= 2500 ? 1 : 0;
const getPlantDamageStage = (plantType: PlantTypeKey, hp: number) =>
  plantType === "tallNut" || plantType === "fumeNut"
    ? hp <= 2000 ? 2 : hp <= 4000 ? 1 : 0
    : getNutDamageStage(hp);
const SLEEPING_PLANT_TYPES: PlantTypeKey[] = [
  "chomper", "chompNut", "sunChomper", "chompShooter", "cherryChomper", "hypnoChomper",
  "iceChomper", "chomperMaw", "gluttonShroom", "doomChomper",
];
const NUT_PLANT_TYPES: PlantTypeKey[] = [
  "wallNut", "peanut", "sunNut", "tallNut", "explodeONut", "frostNut", "fumeNut",
  "hypnoNut", "miniNutShroom",
];

const getZombieArmorImage = (zombieType: string, armor: number, armorBrokenAt?: number, now = Date.now()) => {
  const armorType = getZombieArmorType(zombieType);
  const armorSpec = armorType === "cone"
    ? { max: 360, stage: 120, damaged: "/zombie/cone-damaged.webp", heavilyDamaged: "/zombie/cone-heavely-damaged.webp" }
    : armorType === "bucket"
      ? { max: 1000, stage: 350, damaged: "/zombie/bucket-damaged.webp", heavilyDamaged: "/zombie/bucket-heavely-damaged.webp" }
      : armorType === "footballZombie"
        ? { max: 1000, stage: 350, damaged: "/zombie/football-zombie-helmet-damaged.webp", heavilyDamaged: "/zombie/football-zombie-helmet-heavely-damaged.webp" }
        : armorType === "screenDoorZombie"
          ? { max: 1000, stage: 350, damaged: "/zombie/screen-door-damaged.webp", heavilyDamaged: "/zombie/screen-door-heavely-damaged.webp" }
          : null;
  if (!armorSpec || (armor <= 0 && (!armorBrokenAt || now - armorBrokenAt >= 2000))) return null;
  if (armor <= armorSpec.stage || armorBrokenAt) return armorSpec.heavilyDamaged;
  if (armor <= armorSpec.max - armorSpec.stage) return armorSpec.damaged;
  return armorType === "cone" ? "/zombie/cone.webp"
    : armorType === "footballZombie" ? "/zombie/football-zombie-helmet.webp"
      : armorType === "screenDoorZombie" ? "/zombie/screen-door.webp"
        : "/zombie/bucket.webp";
};

const applyZombieDamage = (zombie: ZombieInstance, damage: number, now: number, bypassArmor = false): ZombieInstance => {
  const armorDamage = Math.min(zombie.armor, damage);
  const armor = bypassArmor ? 0 : zombie.armor - armorDamage;
  const hp = Math.max(0, zombie.hp - (bypassArmor ? damage : damage - armorDamage));
  return {
    ...zombie,
    armor,
    hp,
    deathStartedAt: hp === 0 ? zombie.deathStartedAt ?? now : zombie.deathStartedAt,
    armorBrokenAt: zombie.armor > 0 && armor === 0 ? now : zombie.armorBrokenAt,
  };
};

const hypnotizeZombie = (zombie: ZombieInstance, now: number, plantSpec: PlantSpec): ZombieInstance => {
  const hpMultiplier = plantSpec.hypnotizedHpMultiplier ?? 1;
  return {
    ...zombie,
    hp: Math.max(1, Math.round(zombie.hp * hpMultiplier)),
    armor: Math.round(zombie.armor * hpMultiplier),
    hypnotized: true,
    hypnotizedHpMultiplier: hpMultiplier,
    hypnotizedStatMultiplier: hpMultiplier,
    hypnotizedVisualScale: plantSpec.hypnotizedVisualScale ?? zombie.hypnotizedVisualScale,
    hypnoDeathExplosion: plantSpec.deathExplosionOnHypnotize || zombie.hypnoDeathExplosion,
    freezingAttacks: plantSpec.hypnotizeFreezes || zombie.freezingAttacks,
    frozenUntil: plantSpec.hypnotizeFreezes ? now + 5000 : zombie.frozenUntil,
    contactStartedAt: undefined,
    nextAttackTargetId: undefined,
    lastAttackAt: now,
  };
};

const getGridRows = (level: LevelConfig | null) => level?.tiles.length || 0;
const getGridCols = (level: LevelConfig | null) => level?.tiles[0]?.length || 0;
const PLANT_HITBOX_HALF_WIDTH = 0.28;
const ZOMBIE_HITBOX_HALF_WIDTH = 0.18;
const PLANT_PROJECTILE_Y_OFFSET = 0.36;
const isZombieTouchingPlant = (zombie: ZombieInstance, plant: PlantInstance) =>
  zombie.row === plant.row
  && Math.abs(zombie.x - (plant.col + 0.5)) <= PLANT_HITBOX_HALF_WIDTH + ZOMBIE_HITBOX_HALF_WIDTH;
const isZombieInChomperRange = (zombie: ZombieInstance, plant: PlantInstance) =>
  zombie.row === plant.row && zombie.x >= plant.col && zombie.x < plant.col + 2;
const INITIAL_SEED_BANK_SIZE = 5;
const SEED_SLOT_COSTS = [5000, 8000];
const COIN_LIFETIME_MS = 15000;
const INTRO_TEXT_DURATION_MS = 4000;
const PLAYER_DATA_STORAGE_KEY = "plants-vs-zombie-player";
const MUSIC_SETTINGS_STORAGE_KEY = "plants-vs-zombie-music-volume";
type RewardAnimation = "ground" | "unlocking" | "coins" | "transition";

const DEFAULT_PLAYER_STATISTICS: PlayerStatistics = {
  plantsPlanted: 0,
  plantsDug: 0,
  plantsMoved: 0,
  plantsDied: 0,
  damageDealt: 0,
  damageTaken: 0,
  sunCollected: 0,
  sunProduced: 0,
  sunSpent: 0,
  zombiesDefeated: 0,
};
const DEFAULT_PLAYER_DATA: PlayerData = {
  money: 0,
  zombieKills: {},
  statistics: DEFAULT_PLAYER_STATISTICS,
  unlockedPlants: ["peaShooter"],
  completedLevels: [],
  difficulty: "normal",
  levelTrophies: {},
  seedBankSize: INITIAL_SEED_BANK_SIZE,
  seedSlotsPurchased: 0,
  gloveUnlocked: false,
  language: "en",
  musicVolume: 0.5,
  soundVolume: 0.5,
};

const SOUND_EFFECTS = {
  cherryBombExplosion: "/sound/plant/cherry_bomb_explosion.ogg",
  chomperBite: "/sound/plant/chomper_bite.mp3",
  doomshroomExplosion: "/sound/plant/doomshroom_explosion.ogg",
  fumeShot: "/sound/plant/fume_shot.ogg",
  graveBuster: "/sound/plant/gravebuster.ogg",
  icebergLettuceExplosion: "/sound/plant/iceberglettuce_explosion.ogg",
  peaShooting: "/sound/plant/pea_shooting.ogg",
  plantGrowing: "/sound/plant/plant_growing.ogg",
  planting: "/sound/plant/planting.ogg",
  puffShot: "/sound/plant/puff_shot.ogg",
  shoveling: "/sound/plant/shoveling.ogg",
  sunPickup: "/sound/plant/sun_pickup.ogg",
  gargantuarDeath: "/sound/zombie/gargantuar_death.ogg",
  heavyHit: "/sound/zombie/heavy_hit.ogg",
  hypnotized: "/sound/zombie/hypnotized.ogg",
  metalArmorHit: "/sound/zombie/metal_armor_hit.ogg",
  poleVaulting: "/sound/zombie/pole_vaulting.ogg",
  zombieEating: "/sound/zombie/zombie_eating.ogg",
  bowlingImpact: "/sound/other/bowling_impact.ogg",
  coinPickup: "/sound/other/coin_pickup.ogg",
  gameOver: "/sound/other/game_over.ogg",
  gameOver1: "/sound/other/game_over1.ogg",
  incomingBosswave: "/sound/other/incoming_bosswave.ogg",
  openPauseMenu: "/sound/other/open_pause_menu.ogg",
  openTab: "/sound/other/open_tab.ogg",
  startText: "/sound/other/start_text.ogg",
  win: "/sound/other/win.ogg",
} as const;
type SoundEffectKey = keyof typeof SOUND_EFFECTS;

interface RewardDrop {
  kind: "plant" | "money" | "glove";
  plantKey?: PlantTypeKey;
  value?: number;
  image?: string;
  x: number;
  y: number;
}

interface ToolCursorPosition {
  x: number;
  y: number;
}

interface PickupAnimation {
  id: string;
  image: string;
  kind: "coin" | "sun";
  startX: number;
  startY: number;
  deltaX: number;
  deltaY: number;
}

interface ExplosionEffect {
  id: string;
  row: number;
  col: number;
  startedAt: number;
  expiresAt: number;
  particles: Array<{
    id: string;
    offsetX: number;
    offsetY: number;
    driftX: number;
    driftY: number;
    delayMs: number;
    rotation: number;
  }>;
}

interface ConveyorCard {
  id: string;
  type: PlantTypeKey;
  x: number;
}

interface BowlingNut {
  id: string;
  type: PlantTypeKey;
  row: number;
  x: number;
  y: number;
  verticalDirection: -1 | 0 | 1;
  hitZombieIds: string[];
  firstHit: boolean;
}

interface ChallengeRunState {
  sunProduced: number;
  sunSpent: number;
  plantsLost: number;
  zombieKillTimes: number[];
  completedTimedKillChallenges: Set<number>;
  usedPlants: Set<BasePlantTypeKey>;
}

interface PlayerData {
  money: number;
  zombieKills: Record<string, number>;
  statistics: PlayerStatistics;
  unlockedPlants: BasePlantTypeKey[];
  completedLevels: number[];
  difficulty: Difficulty;
  levelTrophies: Record<number, Difficulty>;
  seedBankSize: number;
  seedSlotsPurchased: number;
  gloveUnlocked: boolean;
  language: Language;
  musicVolume: number;
  soundVolume: number;
}

const DIFFICULTIES: Array<{ key: Difficulty; label: string; color: string }> = [
  { key: "easy", label: "Easy", color: "#58b947" },
  { key: "normal", label: "Normal", color: "#facc15" },
  { key: "hard", label: "Hard", color: "#f97316" },
  { key: "impossible", label: "Impossible", color: "#ef4444" },
];
const DIFFICULTY_RANK: Record<Difficulty, number> = { easy: 0, normal: 1, hard: 2, impossible: 3 };
const DIFFICULTY_SETTINGS: Record<Difficulty, {
  damageTakenMultiplier: number;
  moveDurationMultiplier: number;
  damageDealtMultiplier: number;
  interWaveDelayMultiplier: number;
  interWaveDelayAdjustmentMs: number;
}> = {
  easy: { damageTakenMultiplier: 1.3, moveDurationMultiplier: 1.2, damageDealtMultiplier: 1, interWaveDelayMultiplier: 2, interWaveDelayAdjustmentMs: 0 },
  normal: { damageTakenMultiplier: 1, moveDurationMultiplier: 1, damageDealtMultiplier: 1, interWaveDelayMultiplier: 1, interWaveDelayAdjustmentMs: 0 },
  hard: { damageTakenMultiplier: 0.8, moveDurationMultiplier: 1, damageDealtMultiplier: 1, interWaveDelayMultiplier: 1, interWaveDelayAdjustmentMs: -2000 },
  impossible: { damageTakenMultiplier: 0.5, moveDurationMultiplier: 0.8, damageDealtMultiplier: 1.5, interWaveDelayMultiplier: 1, interWaveDelayAdjustmentMs: -4000 },
};
const isDifficulty = (value: unknown): value is Difficulty =>
  DIFFICULTIES.some(({ key }) => key === value);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const normalizePlayerData = (
  value: Record<string, unknown>,
  fallbackLanguage: Language,
  fallbackMusicVolume: number,
  fallbackSoundVolume: number,
): PlayerData => {
  const parsed = value as Partial<PlayerData>;
  const storedMoney = parsed.money;
  const storedSeedSlotsPurchased = typeof parsed.seedSlotsPurchased === "number"
    ? parsed.seedSlotsPurchased
    : typeof parsed.seedBankSize === "number" ? parsed.seedBankSize - INITIAL_SEED_BANK_SIZE : 0;
  const seedSlotsPurchased = Math.min(2, Math.max(0, Number.isInteger(storedSeedSlotsPurchased) ? storedSeedSlotsPurchased : 0));
  const zombieKills = isRecord(parsed.zombieKills)
    ? Object.fromEntries(Object.entries(parsed.zombieKills).filter(([type, count]) =>
      type in ZOMBIE_SPECS && Number.isInteger(count) && Number(count) >= 0))
    : {};
  const storedStatistics: Record<string, unknown> = isRecord(parsed.statistics) ? parsed.statistics : {};
  const statistics = Object.fromEntries(
    Object.entries(DEFAULT_PLAYER_STATISTICS).map(([key, defaultValue]) => {
      const storedValue = storedStatistics[key];
      return [key, Number.isSafeInteger(storedValue) && Number(storedValue) >= 0 ? Number(storedValue) : defaultValue];
    }),
  ) as PlayerStatistics;
  const unlockedPlants = Array.isArray(parsed.unlockedPlants)
    ? parsed.unlockedPlants.filter((key): key is BasePlantTypeKey =>
      BASE_PLANT_TYPES.some((plantType) => plantType === key))
    : DEFAULT_PLAYER_DATA.unlockedPlants;
  const completedLevels = Array.isArray(parsed.completedLevels)
    ? parsed.completedLevels.filter((levelId): levelId is number => Number.isInteger(levelId) && levelId >= 0)
    : [];
  const storedLevelTrophies = isRecord(parsed.levelTrophies)
    ? Object.fromEntries(Object.entries(parsed.levelTrophies)
      .filter(([levelId, difficulty]) => Number.isInteger(Number(levelId)) && isDifficulty(difficulty)))
    : {};
  const levelTrophies: Record<number, Difficulty> = Object.fromEntries(completedLevels.map((levelId) => [
    levelId,
    isDifficulty(storedLevelTrophies[levelId]) ? storedLevelTrophies[levelId] : "normal",
  ]));
  const rawMusicVolume = parsed.musicVolume;
  const rawSoundVolume = parsed.soundVolume;

  return {
    money: Number.isInteger(storedMoney) && Number(storedMoney) >= 0 ? Number(storedMoney) : 0,
    zombieKills,
    statistics,
    unlockedPlants: Array.from(new Set(["peaShooter", ...unlockedPlants])) as BasePlantTypeKey[],
    completedLevels,
    difficulty: isDifficulty(parsed.difficulty) ? parsed.difficulty : "normal",
    levelTrophies,
    seedBankSize: INITIAL_SEED_BANK_SIZE + seedSlotsPurchased,
    seedSlotsPurchased,
    gloveUnlocked: parsed.gloveUnlocked === true,
    language: isLanguage(parsed.language) ? parsed.language : fallbackLanguage,
    musicVolume: typeof rawMusicVolume === "number" && Number.isFinite(rawMusicVolume) && rawMusicVolume >= 0 && rawMusicVolume <= 1
      ? rawMusicVolume
      : fallbackMusicVolume,
    soundVolume: typeof rawSoundVolume === "number" && Number.isFinite(rawSoundVolume) && rawSoundVolume >= 0 && rawSoundVolume <= 1
      ? rawSoundVolume
      : fallbackSoundVolume,
  };
};

const randomizeInterval = (interval: number): number => {
  const variance = 1 + (random() - 0.5) * 0.2;
  return interval * variance;
};

export default function GameScreen() {
  const [phase, setPhase] = useState<GamePhase>("menu");
  const [selectedPlant, setSelectedPlant] = useState<PlantTypeKey | null>(null);
  const [selectedConveyorCardId, setSelectedConveyorCardId] = useState<string | null>(null);
  const [placementPreviewTile, setPlacementPreviewTile] = useState<{ row: number; col: number } | null>(null);
  const [conveyorCards, setConveyorCards] = useState<ConveyorCard[]>([]);
  const [bowlingNuts, setBowlingNuts] = useState<BowlingNut[]>([]);
  const [isDefensePlanning, setIsDefensePlanning] = useState(false);
  const [selectedLoadout, setSelectedLoadout] = useState<BasePlantTypeKey[]>([]);
  const [lastLoadout, setLastLoadout] = useState<BasePlantTypeKey[]>([]);
  const [almanacCategory, setAlmanacCategory] = useState<AlmanacCategory>("plants");
  const [almanacPlantKey, setAlmanacPlantKey] = useState<BasePlantTypeKey | null>(null);
  const [almanacReturnPhase, setAlmanacReturnPhase] = useState<"menu" | "playing">("menu");
  const [selectedLevelCategory, setSelectedLevelCategory] = useState<LevelCategory>("day");
  const [shovelSelected, setShovelSelected] = useState(false);
  const [gloveSelected, setGloveSelected] = useState(false);
  const [movingPlantId, setMovingPlantId] = useState<string | null>(null);
  const [gloveReadyAt, setGloveReadyAt] = useState(0);
  const [toolCursorPosition, setToolCursorPosition] = useState<ToolCursorPosition | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showMenuSettings, setShowMenuSettings] = useState(false);
  const [showPlayerDataTransfer, setShowPlayerDataTransfer] = useState(false);
  const [playerDataTransferMessage, setPlayerDataTransferMessage] = useState("");
  const [musicVolume, setMusicVolume] = useState(DEFAULT_PLAYER_DATA.musicVolume);
  const [soundVolume, setSoundVolume] = useState(DEFAULT_PLAYER_DATA.soundVolume);
  const [currentLevel, setCurrentLevel] = useState<LevelConfig | null>(null);
  const [sun, setSun] = useState(INITIAL_SUN);
  const [plants, setPlants] = useState<PlantInstance[]>([]);
  const [zombies, setZombies] = useState<ZombieInstance[]>([]);
  const [projectiles, setProjectiles] = useState<Projectile[]>([]);
  const [suns, setSuns] = useState<SunInstance[]>([]);
  const [coins, setCoins] = useState<CoinInstance[]>([]);
  const [pickupAnimations, setPickupAnimations] = useState<PickupAnimation[]>([]);
  const [explosionEffects, setExplosionEffects] = useState<ExplosionEffect[]>([]);
  const [statues, setStatues] = useState<StatueInstance[]>([]);
  const [zombieProjectiles, setZombieProjectiles] = useState<ZombieProjectile[]>([]);
  const [regularSpawned, setRegularSpawned] = useState(0);
  const [wave1Spawned, setWave1Spawned] = useState(0);
  const [wave2Spawned, setWave2Spawned] = useState(0);
  const [spawnedZombieCount, setSpawnedZombieCount] = useState(0);
  const [waveActive, setWaveActive] = useState(false);
  const [showBossWaveWarning, setShowBossWaveWarning] = useState(false);
  const [plantReady, setPlantReady] = useState<Record<BasePlantTypeKey, number>>({
    sunflower: 0,
    peaShooter: 0,
    wallNut: 0,
    chomper: 0,
    cherryBomb: 0,
    icebergLettuce: 0,
    puffShroom: 0,
    fumeShroom: 0,
    hypnoShroom: 0,
    graveBuster: 0,
    doomShroom: 0,
    lilyPad: 0,
  });
  const [gameTime, setGameTime] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameOverMessage, setGameOverMessage] = useState("A zombie reached your house. Try again!");
  const [challengeBriefingOpen, setChallengeBriefingOpen] = useState(false);
  const [challengeProgress, setChallengeProgress] = useState({
    sunProduced: 0,
    sunSpent: 0,
    plantsLost: 0,
    zombieKillCounts: [] as number[],
    completedTimedKillChallenges: [] as number[],
  });
  const [introTextIndex, setIntroTextIndex] = useState<number | null>(null);
  const [readyCountdownIndex, setReadyCountdownIndex] = useState<number | null>(null);
  const [showDebugHealth, setShowDebugHealth] = useState(false);
  const [playerData, setPlayerData] = useState<PlayerData>(DEFAULT_PLAYER_DATA);
  const [playerDataLoaded, setPlayerDataLoaded] = useState(false);
  const t = (text: string, values?: Record<string, string | number>) => translate(text, playerData.language, values);
  const [rewardDrop, setRewardDrop] = useState<RewardDrop | null>(null);
  const [rewardAnimation, setRewardAnimation] = useState<RewardAnimation>("ground");
  const [rewardlessTransition, setRewardlessTransition] = useState(false);
  const [rewardlessReady, setRewardlessReady] = useState(false);

  const plantsRef = useRef<PlantInstance[]>([]);
  const zombiesRef = useRef<ZombieInstance[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const sunsRef = useRef<SunInstance[]>([]);
  const coinsRef = useRef<CoinInstance[]>([]);
  const conveyorCardsRef = useRef<ConveyorCard[]>([]);
  const bowlingNutsRef = useRef<BowlingNut[]>([]);
  const conveyorNextSpawnAtRef = useRef(0);
  const defensePlantTypesRef = useRef(new Set<BasePlantTypeKey>());
  const statuesRef = useRef<StatueInstance[]>([]);
  const zombieProjectilesRef = useRef<ZombieProjectile[]>([]);
  const sunRef = useRef(INITIAL_SUN);
  const regularSpawnedRef = useRef(0);
  const wave1SpawnedRef = useRef(0);
  const wave2SpawnedRef = useRef(0);
  const spawnedZombieCountRef = useRef(0);
  const waveActiveRef = useRef(false);
  const plantReadyRef = useRef<Record<BasePlantTypeKey, number>>({
    sunflower: 0,
    peaShooter: 0,
    wallNut: 0,
    chomper: 0,
    cherryBomb: 0,
    icebergLettuce: 0,
    puffShroom: 0,
    fumeShroom: 0,
    hypnoShroom: 0,
    graveBuster: 0,
    doomShroom: 0,
    lilyPad: 0,
  });
  const currentLevelRef = useRef<LevelConfig | null>(null);
  const compiledLevelRef = useRef<ReturnType<typeof getCompiledLevel> | null>(null);
  const gameOverRef = useRef(false);
  const spawnScheduleRef = useRef({
    nextRegularSpawn: 0,
    nextWaveStart: 0,
    nextWaveSpawn: 0,
    nextWaveNumber: 1,
    batchIndex: 0,
  });
  const zombieSpawnBlockedUntilRef = useRef(0);
  const bossWarningBatchRef = useRef(-1);
  const bossWarningUntilRef = useRef(0);
  const nextSkySunAtRef = useRef(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const playerDataRef = useRef<PlayerData>(DEFAULT_PLAYER_DATA);
  const musicVolumeRef = useRef(musicVolume);
  const soundVolumeRef = useRef(soundVolume);
  const previousPhaseRef = useRef<GamePhase>("menu");
  const completionHandledRef = useRef(false);
  const challengeRunRef = useRef<ChallengeRunState>({
    sunProduced: 0,
    sunSpent: 0,
    plantsLost: 0,
    zombieKillTimes: [],
    completedTimedKillChallenges: new Set(),
    usedPlants: new Set(),
  });
  const defeatedZombieIdsRef = useRef(new Set<string>());
  const regularBatchHealthRef = useRef<{ zombieIds: Set<string>; initialHealth: number; isBoss: boolean } | null>(null);
  const suppressNextTileClickRef = useRef(false);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const musicRestartTimerRef = useRef<number | null>(null);
  const coinBalanceRef = useRef<HTMLDivElement | null>(null);
  const sunCounterRef = useRef<HTMLDivElement | null>(null);
  const explosionEffectsRef = useRef<ExplosionEffect[]>([]);
  const cheatCodeBufferRef = useRef("");
  const playerDataFileInputRef = useRef<HTMLInputElement | null>(null);

  const playSound = useCallback((effect: SoundEffectKey) => {
    const audio = new Audio(SOUND_EFFECTS[effect]);
    audio.volume = soundVolumeRef.current;
    void audio.play().catch(() => undefined);
  }, []);

  useEffect(() => {
    const musicTrack = currentLevel?.musicTrack;
    if (!musicTrack || (phase !== "playing" && phase !== "complete")) return;

    const audio = new Audio(musicTrack);
    audio.volume = musicVolumeRef.current;
    audio.addEventListener("ended", () => {
      musicRestartTimerRef.current = window.setTimeout(() => {
        audio.currentTime = 0;
        void audio.play().catch(() => undefined);
      }, 1000);
    });
    musicAudioRef.current = audio;
    void audio.play().catch(() => undefined);

    return () => {
      if (musicRestartTimerRef.current !== null) window.clearTimeout(musicRestartTimerRef.current);
      musicRestartTimerRef.current = null;
      audio.pause();
      audio.removeAttribute("src");
      musicAudioRef.current = null;
    };
  }, [currentLevel?.musicTrack, phase]);

  useEffect(() => {
    musicVolumeRef.current = musicVolume;
    if (musicAudioRef.current) musicAudioRef.current.volume = musicVolume;
  }, [musicVolume]);

  useEffect(() => {
    soundVolumeRef.current = soundVolume;
  }, [soundVolume]);

  useEffect(() => {
    if (previousPhaseRef.current !== phase) {
      if (phase !== "playing" && phase !== "complete") playSound("openTab");
      previousPhaseRef.current = phase;
    }
  }, [phase, playSound]);

  useEffect(() => {
    const audio = musicAudioRef.current;
    if (!audio) return;
    if (isPaused) {
      audio.pause();
      if (musicRestartTimerRef.current !== null) window.clearTimeout(musicRestartTimerRef.current);
      musicRestartTimerRef.current = null;
    } else if (phase === "playing" || phase === "complete") {
      void audio.play().catch(() => undefined);
    }
  }, [isPaused, phase]);

  useEffect(() => {
    document.documentElement.lang = playerData.language;
  }, [playerData.language]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(PLAYER_DATA_STORAGE_KEY);
        const browserLanguage = detectBrowserLanguage();
        const legacyMusicValue = window.localStorage.getItem(MUSIC_SETTINGS_STORAGE_KEY);
        const legacyMusicVolume = legacyMusicValue === null ? DEFAULT_PLAYER_DATA.musicVolume : Number(legacyMusicValue);
        const fallbackMusicVolume = Number.isFinite(legacyMusicVolume)
          ? Math.min(1, Math.max(0, Math.round(legacyMusicVolume * 10) / 10))
          : DEFAULT_PLAYER_DATA.musicVolume;
        if (stored) {
          const parsed: unknown = JSON.parse(stored);
          if (!isRecord(parsed)) throw new Error("Stored player data must be an object.");
          const loadedData = normalizePlayerData(parsed, browserLanguage, fallbackMusicVolume, DEFAULT_PLAYER_DATA.soundVolume);
          playerDataRef.current = loadedData;
          musicVolumeRef.current = loadedData.musicVolume;
          soundVolumeRef.current = loadedData.soundVolume;
          setPlayerData(loadedData);
          setMusicVolume(loadedData.musicVolume);
          setSoundVolume(loadedData.soundVolume);
        } else {
          const newPlayerData = { ...DEFAULT_PLAYER_DATA, language: browserLanguage, musicVolume: fallbackMusicVolume };
          playerDataRef.current = newPlayerData;
          musicVolumeRef.current = newPlayerData.musicVolume;
          soundVolumeRef.current = newPlayerData.soundVolume;
          setPlayerData(newPlayerData);
          setMusicVolume(newPlayerData.musicVolume);
          setSoundVolume(newPlayerData.soundVolume);
        }
      } catch {
        window.localStorage.removeItem(PLAYER_DATA_STORAGE_KEY);
      }
      setPlayerDataLoaded(true);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (playerDataLoaded) {
      window.localStorage.setItem(PLAYER_DATA_STORAGE_KEY, JSON.stringify(playerData));
    }
  }, [playerData, playerDataLoaded]);

  const setPlantsState = (next: PlantInstance[]) => {
    plantsRef.current = next;
    setPlants(next);
  };

  const setZombiesState = (next: ZombieInstance[]) => {
    zombiesRef.current = next;
    setZombies(next);
  };

  const setProjectilesState = (next: Projectile[]) => {
    projectilesRef.current = next;
    setProjectiles(next);
  };

  const setSunsState = (next: SunInstance[]) => {
    sunsRef.current = next;
    setSuns(next);
  };

  const setCoinsState = (next: CoinInstance[]) => {
    coinsRef.current = next;
    setCoins(next);
  };

  const setConveyorCardsState = (next: ConveyorCard[]) => {
    conveyorCardsRef.current = next;
    setConveyorCards(next);
  };

  const setBowlingNutsState = (next: BowlingNut[]) => {
    bowlingNutsRef.current = next;
    setBowlingNuts(next);
  };

  const setSunState = (next: number) => {
    sunRef.current = next;
    setSun(next);
  };

  const updatePlayerStatistics = (increments: Partial<PlayerStatistics>) => {
    const currentData = playerDataRef.current;
    const statistics = { ...currentData.statistics };
    (Object.keys(increments) as Array<keyof PlayerStatistics>).forEach((key) => {
      statistics[key] += increments[key] || 0;
    });
    const nextData = { ...currentData, statistics };
    playerDataRef.current = nextData;
    setPlayerData(nextData);
  };

  const setPlantReadyState = (next: Record<BasePlantTypeKey, number>) => {
    plantReadyRef.current = next;
    setPlantReady(next);
  };

  const getPlayableTile = (row: number, col: number) => {
    const obstacle = statuesRef.current.find((item) => item.row === row && item.col === col);
    if (obstacle) return obstacle.type;
    const configuredTile = currentLevelRef.current?.tiles[row]?.[col] || "normal";
    return configuredTile;
  };

  const failChallenge = useCallback((message: string) => {
    if (gameOverRef.current) return;
    gameOverRef.current = true;
    setGameOverMessage(translate("Challenge failed: {message}", playerDataRef.current.language, { message }));
    playSound("gameOver");
    playSound("gameOver1");
    setGameOver(true);
  }, [playSound]);

  const refreshChallengeProgress = (now = currentTime()) => {
    const challenges = currentLevelRef.current?.challenges || [];
    setChallengeProgress({
      sunProduced: challengeRunRef.current.sunProduced,
      sunSpent: challengeRunRef.current.sunSpent,
      plantsLost: challengeRunRef.current.plantsLost,
      zombieKillCounts: challenges.map((challenge) => challenge.type === "killZombiesWithin"
        ? challengeRunRef.current.zombieKillTimes.filter((killTime) => now - killTime <= challenge.seconds * 1000).length
        : 0),
      completedTimedKillChallenges: [...challengeRunRef.current.completedTimedKillChallenges],
    });
  };

  const startChallengeCountdown = () => {
    setChallengeBriefingOpen(false);
    playSound("startText");
    setReadyCountdownIndex(0);
  };

  const resetGameState = () => {
    setSunState(INITIAL_SUN);
    setPlantsState([]);
    setZombiesState([]);
    setProjectilesState([]);
    setSunsState([]);
    setCoinsState([]);
    setConveyorCardsState([]);
    setBowlingNutsState([]);
    setSelectedConveyorCardId(null);
    conveyorNextSpawnAtRef.current = 0;
    zombieSpawnBlockedUntilRef.current = 0;
    defensePlantTypesRef.current.clear();
    setIsDefensePlanning(false);
    statuesRef.current = [];
    setStatues([]);
    zombieProjectilesRef.current = [];
    setZombieProjectiles([]);
    setRegularSpawned(0);
    regularSpawnedRef.current = 0;
    setWave1Spawned(0);
    wave1SpawnedRef.current = 0;
    setWave2Spawned(0);
    wave2SpawnedRef.current = 0;
    setSpawnedZombieCount(0);
    spawnedZombieCountRef.current = 0;
    setWaveActive(false);
    waveActiveRef.current = false;
    setShowBossWaveWarning(false);
    bossWarningBatchRef.current = -1;
    bossWarningUntilRef.current = 0;
    setPlantReadyState({
      sunflower: 0, peaShooter: 0, wallNut: 0, chomper: 0, cherryBomb: 0, icebergLettuce: 0,
      puffShroom: 0, fumeShroom: 0, hypnoShroom: 0, graveBuster: 0, doomShroom: 0, lilyPad: 0,
    });
    setShovelSelected(false);
    setGloveSelected(false);
    setSelectedPlant(null);
    setMovingPlantId(null);
    setGloveReadyAt(0);
    setToolCursorPosition(null);
    suppressNextTileClickRef.current = false;
    setIsPaused(false);
    setRewardDrop(null);
    setRewardAnimation("ground");
    setRewardlessTransition(false);
    setRewardlessReady(false);
    setGameOver(false);
    setGameOverMessage("A zombie reached your house. Try again!");
    setChallengeBriefingOpen(false);
    setIntroTextIndex(null);
    setReadyCountdownIndex(null);
    setPickupAnimations([]);
    explosionEffectsRef.current = [];
    setExplosionEffects([]);
    gameOverRef.current = false;
    completionHandledRef.current = false;
    challengeRunRef.current = {
      sunProduced: 0,
      sunSpent: 0,
      plantsLost: 0,
      zombieKillTimes: [],
      completedTimedKillChallenges: new Set(),
      usedPlants: new Set(),
    };
    setChallengeProgress({
      sunProduced: 0,
      sunSpent: 0,
      plantsLost: 0,
      zombieKillCounts: [],
      completedTimedKillChallenges: [],
    });
    defeatedZombieIdsRef.current.clear();
    regularBatchHealthRef.current = null;
  };

  const startLevel = (levelId: number) => {
    const levelToStart = LEVELS.find((level) => level.id === levelId) || LEVELS[0];
    if (levelToStart.unlockAfterLevelId !== undefined
      && !playerDataRef.current.completedLevels.includes(levelToStart.unlockAfterLevelId)) return;
    const compiledLevel = getCompiledLevel(levelId);
    const now = currentTime();

    resetGameState();
    setSunState(levelToStart.initialSun);
    setCurrentLevel(levelToStart);
    currentLevelRef.current = levelToStart;
    compiledLevelRef.current = compiledLevel;
    const levelStatues = levelToStart.tileObjects.map(({ row, col, type }): StatueInstance => ({
      id: createId(),
      row,
      col,
      type,
      ...(type === "sunflowerStatue" || type === "sunShroomStatue" ? { hp: 1000 } : {}),
      ...(type === "grave" ? { image: `/other/grave${Math.floor(random() * 3) + 1}.webp` } : {}),
    }));
    statuesRef.current = levelStatues;
    setStatues(levelStatues);
    spawnScheduleRef.current = {
      nextRegularSpawn: now,
      nextWaveStart: 0,
      nextWaveSpawn: 0,
      nextWaveNumber: 1,
      batchIndex: 0,
    };
    nextSkySunAtRef.current = 0;
    setGameTime(now);
    setIsPaused(false);
    setSelectedLoadout([]);
    if (levelToStart.mode === "conveyor" || levelToStart.mode === "wall-nut-bowling") {
      setPhase("playing");
      beginLevel();
    } else {
      setPhase("loadout");
    }
  };

  const beginLevel = () => {
    if (!currentLevelRef.current) return;
    const usesLoadout = !["conveyor", "wall-nut-bowling"].includes(currentLevelRef.current.mode);
    if (usesLoadout && selectedLoadout.length === 0) return;
    const requiredPlantSets = currentLevelRef.current.challenges
      ?.filter((challenge): challenge is Extract<LevelChallenge, { type: "usePlant" }> => challenge.type === "usePlant")
      .map((challenge) => challenge.plants) || [];
    if (usesLoadout && requiredPlantSets.some((plantSet) => !plantSet.some((plant) => selectedLoadout.includes(plant)))) return;
    if (usesLoadout) setLastLoadout(selectedLoadout);
    const now = currentTime();
    spawnScheduleRef.current = {
      nextRegularSpawn: now + currentLevelRef.current.initialDelayMs,
      nextWaveStart: 0,
      nextWaveSpawn: 0,
      nextWaveNumber: 1,
      batchIndex: 0,
    };
    nextSkySunAtRef.current = currentLevelRef.current.skySunIntervalMs ? now + currentLevelRef.current.skySunIntervalMs : 0;
    challengeRunRef.current = {
      sunProduced: 0,
      sunSpent: 0,
      plantsLost: 0,
      zombieKillTimes: [],
      completedTimedKillChallenges: new Set(),
      usedPlants: new Set(),
    };
    refreshChallengeProgress(now);
    setGameTime(now);
    setIsDefensePlanning(false);
    defensePlantTypesRef.current.clear();
    setConveyorCardsState([]);
    setBowlingNutsState([]);
    setSelectedConveyorCardId(null);
    conveyorNextSpawnAtRef.current = 0;
    setChallengeBriefingOpen(!currentLevelRef.current.introTexts?.length && Boolean(currentLevelRef.current.challenges?.length));
    setIntroTextIndex(currentLevelRef.current.introTexts?.length ? 0 : null);
    const showCountdown = !currentLevelRef.current.introTexts?.length && !currentLevelRef.current.challenges?.length;
    if (showCountdown) playSound("startText");
    setReadyCountdownIndex(showCountdown ? 0 : null);
    setPhase("playing");
  };

  const toggleLoadoutPlant = (plantKey: BasePlantTypeKey) => {
    const requiredPlants = currentLevelRef.current?.challenges
      ?.filter((challenge): challenge is Extract<LevelChallenge, { type: "usePlant" }> => challenge.type === "usePlant")
      .flatMap((challenge) => challenge.plants) || [];
    if (requiredPlants.length > 0 && !requiredPlants.includes(plantKey)) return;
    setSelectedLoadout((current) => {
      if (current.includes(plantKey)) return current.filter((key) => key !== plantKey);
      if (current.length >= playerDataRef.current.seedBankSize) return current;
      return [...current, plantKey];
    });
  };

  const restoreLastLoadout = () => {
    const level = currentLevelRef.current;
    if (!level || lastLoadout.length === 0) return;
    const requiredPlantSets = level.challenges
      ?.filter((challenge): challenge is Extract<LevelChallenge, { type: "usePlant" }> => challenge.type === "usePlant")
      .map((challenge) => challenge.plants) || [];
    const unlockedPlants = new Set(playerDataRef.current.unlockedPlants);
    const challengePlants = new Set(requiredPlantSets.flat());
    const restoredLoadout: BasePlantTypeKey[] = [];

    for (const plantSet of requiredPlantSets) {
      const requiredPlant = plantSet.find((plant) => lastLoadout.includes(plant) && unlockedPlants.has(plant))
        || plantSet.find((plant) => unlockedPlants.has(plant));
      if (requiredPlant && !restoredLoadout.includes(requiredPlant)) restoredLoadout.push(requiredPlant);
    }

    for (const plant of lastLoadout) {
      const allowedByChallenge = requiredPlantSets.length === 0 || challengePlants.has(plant);
      if (unlockedPlants.has(plant) && allowedByChallenge && !restoredLoadout.includes(plant)
        && restoredLoadout.length < playerDataRef.current.seedBankSize) {
        restoredLoadout.push(plant);
      }
    }

    setSelectedLoadout(restoredLoadout.slice(0, playerDataRef.current.seedBankSize));
  };

  const selectShovel = () => {
    setShovelSelected((selected) => !selected);
    setGloveSelected(false);
    setMovingPlantId(null);
    setToolCursorPosition(null);
  };

  const selectGlove = () => {
    if (gloveReadyAt > gameTime) return;
    setGloveSelected((selected) => !selected);
    setShovelSelected(false);
    setMovingPlantId(null);
    setToolCursorPosition(null);
  };

  const updateMusicVolume = (volume: number) => {
    const nextVolume = Math.min(1, Math.max(0, volume));
    musicVolumeRef.current = nextVolume;
    setMusicVolume(nextVolume);
    const nextPlayerData = { ...playerDataRef.current, musicVolume: nextVolume };
    playerDataRef.current = nextPlayerData;
    setPlayerData(nextPlayerData);
  };

  const updateSoundVolume = (volume: number) => {
    const nextVolume = Math.min(1, Math.max(0, volume));
    soundVolumeRef.current = nextVolume;
    setSoundVolume(nextVolume);
    const nextPlayerData = { ...playerDataRef.current, soundVolume: nextVolume };
    playerDataRef.current = nextPlayerData;
    setPlayerData(nextPlayerData);
  };

  const exportPlayerData = () => {
    const exportData = {
      format: "plants-vs-zombie-player",
      version: 1,
      playerData: {
        ...playerDataRef.current,
        musicVolume: musicVolumeRef.current,
        soundVolume: soundVolumeRef.current,
      },
    };
    const file = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const downloadLink = document.createElement("a");
    downloadLink.href = url;
    downloadLink.download = "plants-vs-zombie-player.json";
    downloadLink.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    setPlayerDataTransferMessage(t("Player data exported successfully."));
  };

  const importPlayerData = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    input.value = "";
    if (!window.confirm(t("Importing player data will replace your current progress. Continue?"))) return;

    try {
      const parsed: unknown = JSON.parse(await file.text());
      const exportedData = isRecord(parsed) && parsed.format === "plants-vs-zombie-player"
        ? parsed.version === 1 ? parsed.playerData : null
        : parsed;
      if (!isRecord(exportedData)
        || !Number.isInteger(exportedData.money)
        || Number(exportedData.money) < 0
        || !Array.isArray(exportedData.unlockedPlants)
        || !Array.isArray(exportedData.completedLevels)) {
        throw new Error("The selected file is not a supported player data export.");
      }

      const importedData = normalizePlayerData(
        exportedData,
        playerDataRef.current.language,
        musicVolumeRef.current,
        soundVolumeRef.current,
      );
      playerDataRef.current = importedData;
      setPlayerData(importedData);
      musicVolumeRef.current = importedData.musicVolume;
      setMusicVolume(importedData.musicVolume);
      soundVolumeRef.current = importedData.soundVolume;
      setSoundVolume(importedData.soundVolume);
      setPlayerDataTransferMessage(t("Player data imported successfully."));
    } catch {
      setPlayerDataTransferMessage(t("Could not import player data. Choose a valid export file."));
    }
  };

  const returnToMenu = () => {
    setPhase("menu");
    setRewardDrop(null);
    setRewardAnimation("ground");
    setRewardlessTransition(false);
    setRewardlessReady(false);
    setCurrentLevel(null);
    currentLevelRef.current = null;
    setGameOver(false);
    gameOverRef.current = false;
  };

  const returnToLevelSelect = () => {
    setPhase("level-select");
    setRewardDrop(null);
    setRewardAnimation("ground");
    setRewardlessTransition(false);
    setRewardlessReady(false);
    setCurrentLevel(null);
    currentLevelRef.current = null;
    setGameOver(false);
    gameOverRef.current = false;
  };

  const openAlmanac = (returnPhase: "menu" | "playing") => {
    setAlmanacReturnPhase(returnPhase);
    setAlmanacPlantKey(null);
    setShowSettings(false);
    setPhase("almanac");
  };

  const finishLevel = (lastDefeatedZombie: ZombieInstance | null) => {
    if (!currentLevelRef.current || completionHandledRef.current) return;
    completionHandledRef.current = true;
    setShovelSelected(false);
    setGloveSelected(false);
    setMovingPlantId(null);
    setToolCursorPosition(null);
    const levelId = currentLevelRef.current.id;
    const difficulty = playerDataRef.current.difficulty;
    const previousTrophy = playerDataRef.current.levelTrophies[levelId];
    if (!previousTrophy || DIFFICULTY_RANK[difficulty] > DIFFICULTY_RANK[previousTrophy]) {
      const nextData = {
        ...playerDataRef.current,
        levelTrophies: { ...playerDataRef.current.levelTrophies, [levelId]: difficulty },
      };
      playerDataRef.current = nextData;
      setPlayerData(nextData);
    }
    const alreadyCompleted = playerDataRef.current.completedLevels.includes(levelId);
    if (alreadyCompleted) {
      const replayReward = 20;
      const nextData = { ...playerDataRef.current, money: playerDataRef.current.money + replayReward };
      playerDataRef.current = nextData;
      setPlayerData(nextData);
      setRewardDrop({
        kind: "money",
        value: replayReward,
        image: "/other/gold-coin.webp",
        x: lastDefeatedZombie?.x ?? getGridCols(currentLevelRef.current) - 0.5,
        y: lastDefeatedZombie ? lastDefeatedZombie.row + 0.35 : getGridRows(currentLevelRef.current) / 2,
      });
      setPhase("complete");
      return;
    }
    if (!alreadyCompleted) {
      const reward = currentLevelRef.current.reward;
      const moneyReward = reward?.money || 0;
      const unlockedPlants = reward?.unlockPlants || [];
      const nextData: PlayerData = {
        ...playerDataRef.current,
        money: playerDataRef.current.money + moneyReward,
        unlockedPlants: Array.from(new Set([...playerDataRef.current.unlockedPlants, ...unlockedPlants])),
        completedLevels: [...playerDataRef.current.completedLevels, levelId],
        gloveUnlocked: playerDataRef.current.gloveUnlocked || reward?.glove === true,
      };
      playerDataRef.current = nextData;
      setPlayerData(nextData);
      if (lastDefeatedZombie && reward) {
        const rewardPlant = unlockedPlants[0];
        setRewardDrop(rewardPlant
          ? { kind: "plant", plantKey: rewardPlant, x: lastDefeatedZombie.x, y: lastDefeatedZombie.row + 0.35 }
          : reward.glove
            ? { kind: "glove", x: lastDefeatedZombie.x, y: lastDefeatedZombie.row + 0.35 }
            : moneyReward > 0
              ? { kind: "money", value: moneyReward, x: lastDefeatedZombie.x, y: lastDefeatedZombie.row + 0.35 }
              : null);
      }
    }
    setPhase("complete");
    const hasReward = Boolean(currentLevelRef.current.reward?.money
      || currentLevelRef.current.reward?.glove
      || currentLevelRef.current.reward?.unlockPlants?.length);
    if (!hasReward) {
      setRewardlessReady(true);
    }
  };

  const startRewardlessTransition = () => {
    if (!rewardlessReady || rewardlessTransition) return;
    setRewardlessReady(false);
    setRewardlessTransition(true);
    window.setTimeout(() => {
      setPhase("level-select");
      setCurrentLevel(null);
      currentLevelRef.current = null;
    }, 700);
    window.setTimeout(() => {
      setRewardlessTransition(false);
    }, 1600);
  };

  const collectReward = () => {
    if (!rewardDrop || rewardAnimation !== "ground") return;
    playSound("win");
    if (rewardDrop.kind === "money") {
      setRewardAnimation("coins");
      window.setTimeout(() => {
        setRewardAnimation("transition");
        setPhase("level-select");
        setCurrentLevel(null);
        currentLevelRef.current = null;
        setGameOver(false);
        gameOverRef.current = false;
        window.setTimeout(() => {
          setRewardDrop(null);
          setRewardAnimation("ground");
        }, 1000);
      }, 1500);
      return;
    }
    setRewardAnimation("unlocking");
    window.setTimeout(() => {
      setRewardAnimation("transition");
      setPhase("level-select");
      setCurrentLevel(null);
      currentLevelRef.current = null;
      setGameOver(false);
      gameOverRef.current = false;
      window.setTimeout(() => {
        setRewardDrop(null);
        setRewardAnimation("ground");
      }, 1000);
    }, 3800);
  };

  const buySeedSlot = () => {
    const purchaseIndex = playerDataRef.current.seedSlotsPurchased;
    const cost = SEED_SLOT_COSTS[purchaseIndex];
    if (cost === undefined || playerDataRef.current.money < cost) return;
    const nextData = {
      ...playerDataRef.current,
      money: playerDataRef.current.money - cost,
      seedBankSize: playerDataRef.current.seedBankSize + 1,
      seedSlotsPurchased: purchaseIndex + 1,
    };
    playerDataRef.current = nextData;
    setPlayerData(nextData);
  };

  const selectDifficulty = (difficulty: Difficulty) => {
    const nextData = { ...playerDataRef.current, difficulty };
    playerDataRef.current = nextData;
    setPlayerData(nextData);
  };

  const activateCheatCode = useCallback(() => {
    const completedLevels = Array.from(new Set([
      ...playerDataRef.current.completedLevels,
      ...LEVELS.map((level) => level.id),
    ]));
    const levelTrophies = {
      ...playerDataRef.current.levelTrophies,
      ...Object.fromEntries(LEVELS.map((level) => [level.id, "impossible" as const])),
    };
    const nextData: PlayerData = {
      ...playerDataRef.current,
      money: 99999,
      unlockedPlants: Array.from(new Set([...playerDataRef.current.unlockedPlants, ...BASE_PLANT_TYPES])),
      completedLevels,
      difficulty: "impossible",
      levelTrophies,
      gloveUnlocked: playerDataRef.current.gloveUnlocked || LEVELS.some((level) => level.reward?.glove),
    };
    playerDataRef.current = nextData;
    setPlayerData(nextData);
  }, []);

  useEffect(() => {
    cheatCodeBufferRef.current = "";
    if (phase !== "menu" || !playerDataLoaded) return;

    const cheatCode = "iamthelord";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      if (!/^[a-z]$/i.test(event.key)) {
        cheatCodeBufferRef.current = "";
        return;
      }

      cheatCodeBufferRef.current = `${cheatCodeBufferRef.current}${event.key.toLowerCase()}`.slice(-cheatCode.length);
      if (cheatCodeBufferRef.current === cheatCode) {
        cheatCodeBufferRef.current = "";
        activateCheatCode();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activateCheatCode, phase, playerDataLoaded]);

  const handlePlacePlant = (row: number, col: number) => {
    if (phase !== "playing") return;
    const level = currentLevelRef.current;
    if (!level) return;
    const tilePlants = plantsRef.current.filter((plant) => plant.row === row && plant.col === col);
    const obstacle = statuesRef.current.find((item) => item.row === row && item.col === col);
    if (obstacle?.type === "crater" && !shovelSelected) return;
    if (shovelSelected) {
      if (tilePlants.length > 0) {
        playSound("shoveling");
        setPlantsState(plantsRef.current.filter((plant) => plant.row !== row || plant.col !== col));
        challengeRunRef.current.plantsLost += tilePlants.length;
        updatePlayerStatistics({ plantsDug: tilePlants.length });
        const lossLimit = currentLevelRef.current?.challenges
          ?.find((challenge): challenge is Extract<LevelChallenge, { type: "maxPlantsLost" }> => challenge.type === "maxPlantsLost");
        if (lossLimit && challengeRunRef.current.plantsLost > lossLimit.amount) {
          failChallenge(describeChallenge(lossLimit, playerDataRef.current.language));
        }
        refreshChallengeProgress(gameTime);
        setShovelSelected(false);
      }
      return;
    }
    if (gloveSelected) return;
    if (!selectedPlant) return;
    const tile = getPlayableTile(row, col);
    const terrain = getTileDefinition(level.tiles[row]?.[col] || "normal");
    const isWaterTile = terrain.water === true;
    const platformPlant = tilePlants.find((plant) => supportsPlantOnTop(plant.type));
    const plantsAbovePlatform = tilePlants.filter((plant) => !supportsPlantOnTop(plant.type));
    const canPlaceOnWater = isWaterTile
      && ((tilePlants.length === 0 && canPlantDirectlyOnWater(selectedPlant))
        || (platformPlant && !supportsPlantOnTop(selectedPlant) && plantsAbovePlatform.length <= 1));
    if (level.mode === "wall-nut-bowling") {
      if (col >= 3 || obstacle || !getTileDefinition(tile).canPlant) return;
      const card = conveyorCardsRef.current.find((entry) => entry.id === selectedConveyorCardId);
      if (!card || card.type !== selectedPlant) return;
      const nextNuts = bowlingNutsRef.current.concat({
        id: createId(),
        type: selectedPlant,
        row,
        x: col + 0.5,
        y: row + 0.5,
        verticalDirection: 0,
        hitZombieIds: [],
        firstHit: true,
      });
      setBowlingNutsState(nextNuts);
      setConveyorCardsState(conveyorCardsRef.current.filter((entry) => entry.id !== card.id));
      playSound("planting");
      updatePlayerStatistics({ plantsPlanted: 1 });
      setSelectedPlant(null);
      setSelectedConveyorCardId(null);
      return;
    }
    const isGraveBuster = selectedPlant === "graveBuster";
    if (PLANT_SPECS[selectedPlant].waterOnly && !isWaterTile) return;
    if (isWaterTile && !canPlaceOnWater) return;
    if (!isWaterTile && tilePlants.some((plant) => supportsPlantOnTop(plant.type))) return;
    if (obstacle && !isGraveBuster) return;
    if (!obstacle && !getTileDefinition(tile).canPlant && !isGraveBuster && !canPlaceOnWater) return;
    if (obstacle?.type === "grave" && isGraveBuster === false) return;
    if (isGraveBuster && !obstacle) return;
    if (tilePlants.length > 0 && isGraveBuster) return;
    const now = gameTime;
    const spec = PLANT_SPECS[selectedPlant];
    const plantCost = getPlantCost(selectedPlant, level.isNight);
    const isConveyor = level.mode === "conveyor";
    const skipsSunCost = isConveyor;
    const skipsRecharge = isConveyor || isDefensePlanning;
    const selectedCard = isConveyor
      ? conveyorCardsRef.current.find((entry) => entry.id === selectedConveyorCardId)
      : undefined;
    if (isConveyor && (!selectedCard || selectedCard.type !== selectedPlant)) return;
    if (!skipsSunCost && sunRef.current < plantCost) return;
    if (!skipsRecharge && isBasePlantType(selectedPlant) && plantReadyRef.current[selectedPlant] > now) return;

    let nextPlants = plantsRef.current.slice();
    if (platformPlant) {
      if (plantsAbovePlatform.length === 0) {
        nextPlants.push(getPlantInstance(selectedPlant, row, col, now));
      } else if (plantsAbovePlatform.length === 1) {
        const existingPlant = plantsAbovePlatform[0];
        const fusionType = PLANT_SPECS[existingPlant.type].puffStack
          ? getPuffFusionType(existingPlant.type, selectedPlant)
          : getFusionType(existingPlant.type, selectedPlant);
        if (!fusionType) return;
        const newPlant = getPlantInstance(fusionType, row, col, now);
        nextPlants = nextPlants.map((plant) => plant.id === existingPlant.id ? newPlant : plant);
      } else {
        return;
      }
    } else if (plantsAbovePlatform.length === 0 || (spec.puffStack && plantsAbovePlatform.every((plant) => PLANT_SPECS[plant.type].puffStack))) {
      if (spec.puffStack && plantsAbovePlatform.length >= MAX_PUFF_STACK_SIZE) return;
      nextPlants.push(getPlantInstance(selectedPlant, row, col, now));
    } else if (plantsAbovePlatform.every((plant) => PLANT_SPECS[plant.type].puffStack)) {
      const compatiblePlants = plantsAbovePlatform
        .map((plant) => ({ plant, type: getPuffFusionType(plant.type, selectedPlant) }))
        .filter((entry): entry is { plant: PlantInstance; type: PlantTypeKey } => entry.type !== null);
      if (compatiblePlants.length === 0) return;
      const fusedIds = new Set(compatiblePlants.map(({ plant }) => plant.id));
      const fusedPlants = compatiblePlants.map(({ type }) => getPlantInstance(type, row, col, now));
      nextPlants = nextPlants.filter((plant) => !fusedIds.has(plant.id)).concat(fusedPlants);
    } else {
      if (plantsAbovePlatform.length !== 1) return;
      const existingPlant = plantsAbovePlatform[0];
      const fusionType = getFusionType(existingPlant.type, selectedPlant);
      if (!fusionType) return;
      const newPlant = getPlantInstance(fusionType, row, col, now);
      nextPlants = nextPlants.map((plant) => plant.id === existingPlant.id ? newPlant : plant);
    }
    setPlantsState(nextPlants);
    playSound("planting");
    if (selectedPlant === "graveBuster") playSound("graveBuster");
    updatePlayerStatistics({ plantsPlanted: 1 });
    if (!skipsSunCost) {
      setSunState(sunRef.current - plantCost);
      challengeRunRef.current.sunSpent += plantCost;
      updatePlayerStatistics({ sunSpent: plantCost });
    }
    if (isBasePlantType(selectedPlant)) challengeRunRef.current.usedPlants.add(selectedPlant);
    if (isDefensePlanning && isBasePlantType(selectedPlant)) defensePlantTypesRef.current.add(selectedPlant);
    if (!skipsRecharge && isBasePlantType(selectedPlant)) {
      setPlantReadyState({
        ...plantReadyRef.current,
        [selectedPlant]: now + spec.rechargeMs,
      });
    }
    if (selectedCard) {
      setConveyorCardsState(conveyorCardsRef.current.filter((entry) => entry.id !== selectedCard.id));
      setSelectedConveyorCardId(null);
    }
    setSelectedPlant(null);
    const sunSpendLimit = level.challenges
      ?.find((challenge): challenge is Extract<LevelChallenge, { type: "maxSunSpent" }> => challenge.type === "maxSunSpent");
    if (sunSpendLimit && challengeRunRef.current.sunSpent > sunSpendLimit.amount) {
      failChallenge(describeChallenge(sunSpendLimit, playerDataRef.current.language));
    }
    refreshChallengeProgress(now);
    const plantCountLimit = level.challenges
      ?.find((challenge): challenge is Extract<LevelChallenge, { type: "maxPlantsOnLawn" }> => challenge.type === "maxPlantsOnLawn");
    if (plantCountLimit && nextPlants.length > plantCountLimit.amount) {
      failChallenge(describeChallenge(plantCountLimit, playerDataRef.current.language));
    }
  };

  const isBasePlantType = (type: PlantTypeKey): type is BasePlantTypeKey =>
    BASE_PLANT_TYPES.includes(type as BasePlantTypeKey);

  const startDefense = () => {
    const level = currentLevelRef.current;
    if (!level || level.mode !== "prepare-defense" || !isDefensePlanning) return;
    const startedAt = gameTime;
    spawnScheduleRef.current.nextRegularSpawn = startedAt + level.initialDelayMs;
    nextSkySunAtRef.current = level.skySunIntervalMs ? startedAt + level.skySunIntervalMs : 0;
    setPlantReadyState({
      ...plantReadyRef.current,
      ...Object.fromEntries([...defensePlantTypesRef.current].map((type) => [type, startedAt + PLANT_SPECS[type].rechargeMs])),
    });
    defensePlantTypesRef.current.clear();
    setGameTime(startedAt);
    setIsDefensePlanning(false);
  };

  const handleGlovePointerDown = (row: number, col: number) => {
    if (!gloveSelected || gloveReadyAt > gameTime) return;
    const plant = plantsRef.current.filter((item) => item.row === row && item.col === col).slice(-1)[0];
    if (plant) setMovingPlantId(plant.id);
  };

  const handleGlovePointerUp = (row: number, col: number) => {
    if (!gloveSelected || !movingPlantId || gloveReadyAt > gameTime) return;
    const movingPlant = plantsRef.current.find((plant) => plant.id === movingPlantId);
    const sourcePlants = movingPlant && PLANT_SPECS[movingPlant.type].puffStack
      ? plantsRef.current.filter((plant) => plant.row === movingPlant.row && plant.col === movingPlant.col && PLANT_SPECS[plant.type].puffStack)
      : movingPlant ? [movingPlant] : [];
    const destinationCellPlants = plantsRef.current.filter((plant) => plant.row === row && plant.col === col
      && !sourcePlants.some((source) => source.id === plant.id));
    const destinationPlatform = destinationCellPlants.find((plant) => supportsPlantOnTop(plant.type));
    const destinationPlants = destinationCellPlants.filter((plant) => !supportsPlantOnTop(plant.type));
    const destinationPlant = destinationPlants[0];
    const obstacle = statuesRef.current.some((item) => item.row === row && item.col === col);
    const terrain = getTileDefinition(currentLevelRef.current?.tiles[row]?.[col] || "normal");
    const isWaterTile = terrain.water === true;
    const movingPlantSpec = movingPlant ? PLANT_SPECS[movingPlant.type] : undefined;
    const waterPlacementAllowed = movingPlant && isWaterTile
      && ((destinationCellPlants.length === 0 && canPlantDirectlyOnWater(movingPlant.type))
        || (destinationPlatform && !supportsPlantOnTop(movingPlant.type)
          && (destinationPlants.length <= 1 || destinationPlants.every((plant) => PLANT_SPECS[plant.type].puffStack))));
    const canMoveOntoPlatform = Boolean(destinationPlatform) && destinationPlants.length === 0
      && sourcePlants.length === 1 && movingPlant !== undefined && !supportsPlantOnTop(movingPlant.type);
    const isPuffStackRegroup = sourcePlants.length > 0 && destinationPlants.length > 0
      && [...sourcePlants, ...destinationPlants].every((plant) => PLANT_SPECS[plant.type].puffStack);
    const hasOnlyPuffDestinations = destinationPlants.length > 0
      && destinationPlants.every((plant) => PLANT_SPECS[plant.type].puffStack);
    if (!movingPlant || obstacle
      || (movingPlantSpec?.waterOnly && !isWaterTile)
      || (!isWaterTile && !terrain.canPlant && destinationCellPlants.length === 0)
      || (isWaterTile && !waterPlacementAllowed)
      || (destinationPlatform && sourcePlants.length !== 1 && !isPuffStackRegroup)
      || (destinationPlants.length > 1 && !destinationPlatform && !hasOnlyPuffDestinations)) {
      setMovingPlantId(null);
      return;
    }
    const now = gameTime;
    if (isPuffStackRegroup) {
      const movePlan = getPuffStackMovePlan(sourcePlants, destinationPlants);
      if (!movePlan) {
        setMovingPlantId(null);
        return;
      }

      const consumedIds = new Set([
        ...sourcePlants.map((plant) => plant.id),
        ...movePlan.fusions.map(({ destinationId }) => destinationId),
      ]);
      const fusedPlants = movePlan.fusions.map(({ type }) => getPlantInstance(type, row, col, now));
      const movedPlants = sourcePlants
        .filter((plant) => movePlan.unmatchedSourceIds.includes(plant.id))
        .map((plant) => ({ ...plant, row, col, lastContactAt: now }));
      setPlantsState(plantsRef.current.filter((plant) => !consumedIds.has(plant.id)).concat(fusedPlants, movedPlants));
      playSound("planting");
      setMovingPlantId(null);
      updatePlayerStatistics({ plantsMoved: sourcePlants.length });
      setGloveSelected(false);
      setGloveReadyAt(now + (currentLevelRef.current?.gloveRechargeMs || 0));
      suppressNextTileClickRef.current = true;
      return;
    }

    if (canMoveOntoPlatform) {
      const movingIds = new Set(sourcePlants.map((plant) => plant.id));
      setPlantsState(plantsRef.current.map((plant) =>
        movingIds.has(plant.id) ? { ...plant, row, col, lastContactAt: now } : plant));
      playSound("planting");
      updatePlayerStatistics({ plantsMoved: sourcePlants.length });
      setMovingPlantId(null);
      setGloveSelected(false);
      setGloveReadyAt(now + (currentLevelRef.current?.gloveRechargeMs || 0));
      suppressNextTileClickRef.current = true;
      return;
    }
    if (destinationPlatform) {
      const movingSingleNonPuff = sourcePlants.length === 1 && !PLANT_SPECS[sourcePlants[0].type].puffStack;
      const puffDestinations = destinationPlants.filter((plant) => PLANT_SPECS[plant.type].puffStack);
      if (movingSingleNonPuff && puffDestinations.length > 0) {
        const compatibleDestinations = puffDestinations
          .map((destination) => ({
            destination,
            type: getPuffFusionType(sourcePlants[0].type, destination.type),
          }))
          .filter((entry): entry is { destination: PlantInstance; type: PlantTypeKey } => entry.type !== null);
        if (compatibleDestinations.length === 0) {
          setMovingPlantId(null);
          return;
        }
        const consumedIds = new Set([
          sourcePlants[0].id,
          ...compatibleDestinations.map(({ destination }) => destination.id),
        ]);
        const fusedPlants = compatibleDestinations.map(({ type }) => getPlantInstance(type, row, col, now));
        setPlantsState(plantsRef.current.filter((plant) => !consumedIds.has(plant.id)).concat(fusedPlants));
        playSound("planting");
        setMovingPlantId(null);
        updatePlayerStatistics({ plantsMoved: sourcePlants.length });
        setGloveSelected(false);
        setGloveReadyAt(now + (currentLevelRef.current?.gloveRechargeMs || 0));
        suppressNextTileClickRef.current = true;
        return;
      }
      if (destinationPlants.length !== 1) {
        setMovingPlantId(null);
        return;
      }
      const fusionType = PLANT_SPECS[destinationPlant.type].puffStack
        ? getPuffFusionType(movingPlant.type, destinationPlant.type)
        : getFusionType(movingPlant.type, destinationPlant.type);
      if (!fusionType) {
        setMovingPlantId(null);
        return;
      }
      const fusedPlant = getPlantInstance(fusionType, row, col, now);
      const consumedIds = new Set([movingPlant.id, destinationPlant.id]);
      setPlantsState(plantsRef.current.filter((plant) => !consumedIds.has(plant.id)).concat(fusedPlant));
      playSound("planting");
      setMovingPlantId(null);
      updatePlayerStatistics({ plantsMoved: sourcePlants.length });
      setGloveSelected(false);
      setGloveReadyAt(now + (currentLevelRef.current?.gloveRechargeMs || 0));
      suppressNextTileClickRef.current = true;
      return;
    }
    const isPuffFusion = destinationPlants.some((plant) => PLANT_SPECS[plant.type].puffStack);
    if (destinationPlants.length > 0 && isPuffFusion) {
      const movingSingleNonPuff = sourcePlants.length === 1 && !PLANT_SPECS[sourcePlants[0].type].puffStack;
      if (movingSingleNonPuff) {
        const compatibleDestinations = destinationPlants
          .filter((destination) => PLANT_SPECS[destination.type].puffStack)
          .map((destination) => ({
            destination,
            type: getPuffFusionType(sourcePlants[0].type, destination.type),
          }))
          .filter((entry): entry is { destination: PlantInstance; type: PlantTypeKey } => entry.type !== null);
        if (compatibleDestinations.length === 0) {
          setMovingPlantId(null);
          return;
        }
        const consumedIds = new Set([
          sourcePlants[0].id,
          ...compatibleDestinations.map(({ destination }) => destination.id),
        ]);
        const fusedPlants = compatibleDestinations.map(({ type }) => getPlantInstance(type, row, col, now));
        setPlantsState(plantsRef.current.filter((plant) => !consumedIds.has(plant.id)).concat(fusedPlants));
      } else {
        const unusedDestinations = new Set(destinationPlants.map((plant) => plant.id));
        const compatiblePlants: Array<{ source: PlantInstance; destination: PlantInstance; type: PlantTypeKey }> = [];
        const unmatchedSources: PlantInstance[] = [];
        for (const source of sourcePlants) {
          const compatibleDestination = destinationPlants.find((destination) =>
            unusedDestinations.has(destination.id) && getPuffFusionType(source.type, destination.type) !== null);
          if (!compatibleDestination) {
            unmatchedSources.push(source);
            continue;
          }
          const type = getPuffFusionType(source.type, compatibleDestination.type);
          if (type) {
            compatiblePlants.push({ source, destination: compatibleDestination, type });
            unusedDestinations.delete(compatibleDestination.id);
          }
        }
        if (compatiblePlants.length === 0) {
          setMovingPlantId(null);
          return;
        }
        const consumedIds = new Set([
          ...compatiblePlants.map(({ source }) => source.id),
          ...compatiblePlants.map(({ destination }) => destination.id),
        ]);
        const fusedPlants = compatiblePlants.map(({ type }) => getPlantInstance(type, row, col, now));
        const movedUnmatched = unmatchedSources.map((plant) => ({ ...plant, row, col, lastContactAt: now }));
        setPlantsState(plantsRef.current.filter((plant) => !consumedIds.has(plant.id)).concat(fusedPlants, movedUnmatched));
      }
    } else if (destinationPlant && sourcePlants.length > 1) {
      const compatibleTypes = sourcePlants.map((plant) => getPuffFusionType(plant.type, destinationPlant.type));
      if (compatibleTypes.every((type) => type === null)) {
        setMovingPlantId(null);
        return;
      }
      const consumedIds = new Set([
        ...sourcePlants.filter((_, index) => compatibleTypes[index] !== null).map((plant) => plant.id),
        destinationPlant.id,
      ]);
      const fusedPlants = compatibleTypes
        .filter((type): type is PlantTypeKey => type !== null)
        .map((type) => getPlantInstance(type, row, col, now));
      const movedUnmatched = sourcePlants
        .filter((_, index) => compatibleTypes[index] === null)
        .map((plant) => ({ ...plant, row, col, lastContactAt: now }));
      setPlantsState(plantsRef.current.filter((plant) => !consumedIds.has(plant.id)).concat(fusedPlants, movedUnmatched));
    } else if (destinationPlant) {
      const fusionType = getFusionType(movingPlant.type, destinationPlant.type);
      if (!fusionType) {
        setMovingPlantId(null);
        return;
      }
      const fusedPlant = getPlantInstance(fusionType, row, col, now);
      setPlantsState(plantsRef.current.filter((plant) => plant.id !== movingPlantId && plant.id !== destinationPlant.id).concat(fusedPlant));
    } else {
      const movingIds = new Set(sourcePlants.map((plant) => plant.id));
      setPlantsState(plantsRef.current.map((plant) => movingIds.has(plant.id) ? { ...plant, row, col, lastContactAt: now } : plant));
    }
    playSound("planting");
    setMovingPlantId(null);
    updatePlayerStatistics({ plantsMoved: sourcePlants.length });
    setGloveSelected(false);
    setGloveReadyAt(now + (currentLevelRef.current?.gloveRechargeMs || 0));
    suppressNextTileClickRef.current = true;
  };

  const handleGloveBoardPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!gloveSelected || !movingPlantId) return;
    event.preventDefault();
    const tile = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-lawn-row]");
    if (!tile) {
      setMovingPlantId(null);
      return;
    }
    handleGlovePointerUp(Number(tile.dataset.lawnRow), Number(tile.dataset.lawnCol));
  };

  const animatePickup = (image: string, kind: PickupAnimation["kind"], source: HTMLElement, target: HTMLElement | null) => {
    if (!target) return;
    const sourceBounds = source.getBoundingClientRect();
    const targetBounds = target.getBoundingClientRect();
    const pickupId = createId();
    setPickupAnimations((current) => [...current, {
      id: pickupId,
      image,
      kind,
      startX: sourceBounds.left + sourceBounds.width / 2,
      startY: sourceBounds.top + sourceBounds.height / 2,
      deltaX: targetBounds.left + targetBounds.width / 2 - sourceBounds.left - sourceBounds.width / 2,
      deltaY: targetBounds.top + targetBounds.height / 2 - sourceBounds.top - sourceBounds.height / 2,
    }]);
    window.setTimeout(() => {
      setPickupAnimations((current) => current.filter((pickup) => pickup.id !== pickupId));
    }, 700);
  };

  const collectSun = (sunId: string, source: HTMLElement) => {
    if (phase !== "playing") return;
    const collectedSun = sunsRef.current.find((item) => item.id === sunId);
    if (!collectedSun) return;
    setSunsState(sunsRef.current.filter((item) => item.id !== sunId));
    playSound("sunPickup");
    setSunState(sunRef.current + collectedSun.value);
    updatePlayerStatistics({ sunCollected: collectedSun.value });
    challengeRunRef.current.sunProduced += collectedSun.value;
    refreshChallengeProgress(gameTime);
    animatePickup("/other/sun.webp", "sun", source, sunCounterRef.current);
  };

  const collectCoin = (coinId: string, source: HTMLElement) => {
    if (phase !== "playing" && phase !== "complete") return;
    const collectedCoin = coinsRef.current.find((coin) => coin.id === coinId);
    if (!collectedCoin) return;
    setCoinsState(coinsRef.current.filter((coin) => coin.id !== coinId));
    playSound("coinPickup");
    animatePickup(collectedCoin.image, "coin", source, coinBalanceRef.current);
    const nextData = {
      ...playerDataRef.current,
      money: playerDataRef.current.money + collectedCoin.value,
    };
    playerDataRef.current = nextData;
    setPlayerData(nextData);
  };

  const spawnZombie = useCallback((isWave: boolean, type: string = "basic", row?: number, col?: number, hypnotized = false) => {
    const now = gameTime;
    const spec = ZOMBIE_SPECS[type] || ZOMBIE_SPECS.basic;
    const gridCols = getGridCols(currentLevelRef.current);
    const gridRows = getGridRows(currentLevelRef.current);
    const newZombie: ZombieInstance = {
      id: createId(),
      row: row ?? Math.floor(random() * gridRows),
      col: col ?? gridCols - 1,
      x: col === undefined ? gridCols + ZOMBIE_SPAWN_OFFSET : col + 0.5,
      hp: spec.hp,
      armor: spec.armor,
      lastMoveAt: now,
      lastAttackAt: now,
      isWave,
      spawnedAt: now,
      type,
      hypnotized,
      contactStartedAt: undefined,
      nextShotAt: type === "peashooterZombie" ? now + PEASHOOTER_SHOOT_MS : undefined,
    };
    return newZombie;
  }, [gameTime]);

  useEffect(() => {
    if (phase !== "playing" || gameOver || isPaused || introTextIndex !== null || challengeBriefingOpen || readyCountdownIndex !== null || isDefensePlanning) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = setInterval(() => {
      setGameTime((time) => time + GAME_TICK_MS);
    }, GAME_TICK_MS);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [phase, gameOver, isPaused, introTextIndex, challengeBriefingOpen, readyCountdownIndex, isDefensePlanning]);

  const advanceIntroText = useCallback(() => {
    if (phase !== "playing" || isPaused || introTextIndex === null || currentLevel === null) return;
    if (currentLevel.introTexts && introTextIndex + 1 < currentLevel.introTexts.length) {
      setIntroTextIndex(introTextIndex + 1);
      return;
    }

    setIntroTextIndex(null);
    if (currentLevel.challenges?.length) {
      setChallengeBriefingOpen(true);
      setReadyCountdownIndex(null);
    } else {
      playSound("startText");
      setReadyCountdownIndex(0);
    }
  }, [phase, isPaused, introTextIndex, currentLevel, playSound]);

  useEffect(() => {
    if (phase !== "playing" || isPaused || introTextIndex === null || currentLevel === null) return;

    const timeout = window.setTimeout(advanceIntroText, INTRO_TEXT_DURATION_MS);

    return () => window.clearTimeout(timeout);
  }, [phase, isPaused, introTextIndex, currentLevel, advanceIntroText]);

  useEffect(() => {
    if (phase !== "playing" || isPaused || readyCountdownIndex === null) return;

    const timeout = window.setTimeout(() => {
      if (readyCountdownIndex >= 2) {
        const startedAt = currentTime();
        if (currentLevelRef.current) {
          if (currentLevelRef.current.mode === "prepare-defense") {
            setIsDefensePlanning(true);
            spawnScheduleRef.current.nextRegularSpawn = 0;
            nextSkySunAtRef.current = 0;
          } else {
            spawnScheduleRef.current.nextRegularSpawn = startedAt + currentLevelRef.current.initialDelayMs;
            nextSkySunAtRef.current = currentLevelRef.current.skySunIntervalMs
              ? startedAt + currentLevelRef.current.skySunIntervalMs
              : 0;
          }
          conveyorNextSpawnAtRef.current = currentLevelRef.current.conveyor
            ? startedAt + currentLevelRef.current.conveyor.spawnIntervalMs
            : 0;
        }
        setGameTime(startedAt);
        setReadyCountdownIndex(null);
      } else {
        setReadyCountdownIndex(readyCountdownIndex + 1);
      }
    }, 1000);

    return () => window.clearTimeout(timeout);
  }, [phase, isPaused, readyCountdownIndex]);

  useEffect(() => {
    const handleDebugKey = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const target = event.target;
      if (target instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;

      if (event.key.toLowerCase() === "h" && !event.repeat) {
        setShowDebugHealth((visible) => !visible);
      }
      if (phase !== "playing") return;
      if (event.key === "Escape") {
        setShowSettings(false);
        if (!isPaused) playSound("openPauseMenu");
        setIsPaused(!isPaused);
      } else if (event.key === "1") {
        setShovelSelected(!shovelSelected);
        setGloveSelected(false);
        setMovingPlantId(null);
        setToolCursorPosition(null);
      } else if (event.key === "2" && playerData.gloveUnlocked && gameTime >= gloveReadyAt) {
        setGloveSelected(!gloveSelected);
        setShovelSelected(false);
        setMovingPlantId(null);
        setToolCursorPosition(null);
      }
    };

    window.addEventListener("keydown", handleDebugKey);
    return () => window.removeEventListener("keydown", handleDebugKey);
  }, [phase, shovelSelected, gloveSelected, playerData.gloveUnlocked, gloveReadyAt, gameTime, isPaused, playSound]);

  useEffect(() => {
    if (phase !== "playing" || currentLevel === null || isPaused || introTextIndex !== null || challengeBriefingOpen || readyCountdownIndex !== null || isDefensePlanning) return;

    const now = gameTime;
    const gridCols = getGridCols(currentLevel);
    const gridRows = getGridRows(currentLevel);
    let nextPlants = plantsRef.current.slice();
    let nextZombies = zombiesRef.current.slice();
    let nextProjectiles = projectilesRef.current.slice();
    const newlyLaunchedProjectileIds = new Set<string>();
    let nextZombieProjectiles = zombieProjectilesRef.current.slice();
    const tickStatistics: PlayerStatistics = { ...DEFAULT_PLAYER_STATISTICS };
    const recordedPlantLossIds = new Set<string>();
    const trackTickStatistic = (key: keyof PlayerStatistics, amount: number) => {
      tickStatistics[key] += amount;
    };
    const commitTickStatistics = () => {
      if (!Object.values(tickStatistics).some((amount) => amount > 0)) return;
      const currentData = playerDataRef.current;
      const statistics = { ...currentData.statistics };
      (Object.keys(tickStatistics) as Array<keyof PlayerStatistics>).forEach((key) => {
        statistics[key] += tickStatistics[key];
      });
      const nextData = { ...currentData, statistics };
      playerDataRef.current = nextData;
      setPlayerData(nextData);
    };
    const nextExplosionEffects = explosionEffectsRef.current.filter((effect) => effect.expiresAt > now);
    const queuedPlantExplosions: Array<{
      row: number;
      col: number;
      damage: number;
      radius: number;
      leavesCrater?: boolean;
      targetZombieId?: string;
    }> = [];
    const recordPlantLosses = () => {
      const deadPlants = nextPlants.filter((plant) => plant.hp <= 0);
      const newDeadPlants = deadPlants.filter((plant) => !recordedPlantLossIds.has(plant.id));
      if (newDeadPlants.length === 0) return;
      newDeadPlants.forEach((plant) => recordedPlantLossIds.add(plant.id));
      challengeRunRef.current.plantsLost += newDeadPlants.length;
      trackTickStatistic("plantsDied", newDeadPlants.length);
      const lossLimit = currentLevel.challenges
        ?.find((challenge): challenge is Extract<LevelChallenge, { type: "maxPlantsLost" }> => challenge.type === "maxPlantsLost");
      if (lossLimit && challengeRunRef.current.plantsLost > lossLimit.amount) {
        failChallenge(describeChallenge(lossLimit, playerDataRef.current.language));
      }
    };
    const nextSuns = sunsRef.current
      .filter((sun) => sun.expiresAt > now)
      .map((sun) => {
        if (
          sun.launchAt !== undefined &&
          sun.velocityY !== undefined &&
          sun.gravity !== undefined &&
          sun.arcDurationMs !== undefined &&
          sun.startX !== undefined &&
          sun.targetX !== undefined &&
          sun.startY !== undefined
        ) {
          const elapsed = Math.min(sun.arcDurationMs, Math.max(0, now - sun.launchAt));
          const progress = elapsed / sun.arcDurationMs;
          return {
            ...sun,
            x: sun.startX + (sun.targetX - sun.startX) * progress,
            y: sun.startY + sun.velocityY * elapsed + 0.5 * sun.gravity * elapsed * elapsed,
          };
        }
        if (
          sun.startY !== undefined &&
          sun.startX !== undefined &&
          sun.targetX !== undefined &&
          sun.peakY !== undefined &&
          sun.targetY !== undefined &&
          sun.risingFrom !== undefined &&
          sun.risingUntil !== undefined &&
          sun.fallingUntil !== undefined
        ) {
          const fallSpeed = sun.fallSpeedTilesPerMs || SUN_FALL_SPEED_TILES_PER_MS;
          if (now < sun.risingUntil) {
            const progress = (now - sun.risingFrom) / (sun.risingUntil - sun.risingFrom);
            return {
              ...sun,
              x: sun.startX + (sun.targetX - sun.startX) * progress,
              y: sun.startY + (sun.peakY - sun.startY) * progress,
            };
          }
          if (now < sun.fallingUntil) {
            const fallDuration = (sun.targetY - sun.peakY) / fallSpeed;
            const progress = 1 - (sun.fallingUntil - now) / fallDuration;
            return {
              ...sun,
              x: sun.startX + (sun.targetX - sun.startX) * progress,
              y: sun.peakY + (sun.targetY - sun.peakY) * progress,
            };
          }
        }
        return sun.targetY === undefined || sun.targetX === undefined ? sun : { ...sun, x: sun.targetX, y: sun.targetY };
      });
    const nextCoins = coinsRef.current.filter((coin) => coin.expiresAt > now);

    const spawnState = spawnScheduleRef.current;
    const difficultySettings = DIFFICULTY_SETTINGS[playerData.difficulty];
    const regularInterval = currentLevel.regularSpawnIntervalMs;
    const waveInterval = currentLevel.waveSpawnIntervalMs;
    const betweenDelay = currentLevel.betweenWaveDelayMs;

    if (currentLevel.skySunIntervalMs && !isDefensePlanning && now >= nextSkySunAtRef.current) {
      const plantableTiles = currentLevel.tiles.flatMap((tiles, row) =>
        tiles.map((_, col) => ({ row, col })).filter(({ row, col }) => getTileDefinition(getPlayableTile(row, col)).canPlant),
      );
      const target = plantableTiles[Math.floor(random() * plantableTiles.length)];
      if (target) {
        trackTickStatistic("sunProduced", SKY_SUN_VALUE);
        const targetY = target.row + 0.25 + random() * 0.5;
        const startY = -0.5;
        const targetX = target.col + 0.25 + random() * 0.5;
        const fallDuration = (targetY - startY) / SKY_SUN_FALL_SPEED_TILES_PER_MS;
        nextSuns.push({
          id: createId(),
          row: target.row,
          x: targetX,
          y: startY,
          startX: targetX,
          targetX,
          startY,
          peakY: startY,
          targetY,
          fallSpeedTilesPerMs: SKY_SUN_FALL_SPEED_TILES_PER_MS,
          risingFrom: now,
          risingUntil: now,
          fallingUntil: now + fallDuration,
          value: SKY_SUN_VALUE,
          expiresAt: now + SUN_LIFETIME_MS,
        });
      }
      nextSkySunAtRef.current += currentLevel.skySunIntervalMs;
    }

    if (!isDefensePlanning && now >= zombieSpawnBlockedUntilRef.current) {
      const compiledLevel = compiledLevelRef.current;
      const nextWave = compiledLevel?.spawnWaves[spawnState.batchIndex];
      const previousWaveHealth = regularBatchHealthRef.current;
      const previousWaveRemainingHealth = previousWaveHealth
        ? nextZombies
          .filter((zombie) => !zombie.hypnotized && previousWaveHealth.zombieIds.has(zombie.id))
          .reduce((total, zombie) => total + zombie.hp + (previousWaveHealth.isBoss ? zombie.armor : 0), 0)
        : 0;
      const previousWaveHealthThreshold = previousWaveHealth?.isBoss ? 0.25 : 0.5;
      const previousWaveHealthThresholdReached = Boolean(previousWaveHealth
        && previousWaveRemainingHealth <= previousWaveHealth.initialHealth * previousWaveHealthThreshold);

      const canStartRegularWave = Boolean(nextWave && !nextWave.isBoss && (
        previousWaveHealth?.isBoss
          ? now >= spawnState.nextRegularSpawn && previousWaveHealthThresholdReached
          : now >= spawnState.nextRegularSpawn || previousWaveHealthThresholdReached
      ));
      const lawnCleared = !nextZombies.some((zombie) => !zombie.hypnotized && zombie.hp > 0);
      let canStartBossWave = Boolean(nextWave?.isBoss && lawnCleared);
      if (canStartBossWave && nextWave?.isBoss) {
        if (bossWarningBatchRef.current !== spawnState.batchIndex) {
          bossWarningBatchRef.current = spawnState.batchIndex;
          bossWarningUntilRef.current = now + 3000;
          setShowBossWaveWarning(true);
        }
        if (now < bossWarningUntilRef.current) {
          canStartBossWave = false;
        } else {
          setShowBossWaveWarning(false);
        }
      }
      if (!waveActiveRef.current && nextWave && (canStartRegularWave || canStartBossWave)) {
        setShowBossWaveWarning(false);
        waveActiveRef.current = true;
        setWaveActive(true);
        spawnState.nextWaveSpawn = now;
        spawnState.nextWaveNumber = 0;
        regularBatchHealthRef.current = { zombieIds: new Set<string>(), initialHealth: 0, isBoss: nextWave.isBoss };
        if (nextWave.isBoss) {
          playSound("incomingBosswave");
          for (const grave of statuesRef.current.filter((item) => item.type === "grave")) {
            const roll = random();
            const type = roll < 0.6 ? "basic" : roll < 0.9 ? "cone" : "bucket";
            nextZombies.push(spawnZombie(true, type, grave.row, grave.col));
          }
        }
      }

      if (waveActiveRef.current && nextWave && now >= spawnState.nextWaveSpawn) {
        const zombieSpawn = nextWave.zombies[spawnState.nextWaveNumber];
        const newZ = spawnZombie(nextWave.isBoss, zombieSpawn?.type || "basic");
        nextZombies.push(newZ);
        if (regularBatchHealthRef.current) {
          regularBatchHealthRef.current.zombieIds.add(newZ.id);
          regularBatchHealthRef.current.initialHealth += newZ.hp + (nextWave.isBoss ? newZ.armor : 0);
          if (!nextWave.isBoss) {
            regularSpawnedRef.current += 1;
            setRegularSpawned(regularSpawnedRef.current);
          }
        }
        spawnState.nextWaveNumber += 1;
        spawnedZombieCountRef.current += 1;
        setSpawnedZombieCount(spawnedZombieCountRef.current);
        if (spawnState.nextWaveNumber >= nextWave.zombies.length) {
          waveActiveRef.current = false;
          setWaveActive(false);
          spawnState.batchIndex += 1;
          spawnState.nextWaveSpawn = 0;
          spawnState.nextWaveStart = 0;
          if (compiledLevel?.spawnWaves[spawnState.batchIndex]) {
            const followingWave = compiledLevel.spawnWaves[spawnState.batchIndex];
            const baseWaveDelay = Math.max(regularInterval, betweenDelay);
            const nextWaveDelay = Math.max(
              0,
              baseWaveDelay * difficultySettings.interWaveDelayMultiplier + difficultySettings.interWaveDelayAdjustmentMs,
            );
            if (followingWave.isBoss) {
              spawnState.nextWaveStart = now + nextWaveDelay;
            } else {
              spawnState.nextRegularSpawn = now + nextWaveDelay;
            }
          }
        } else {
          spawnState.nextWaveSpawn = now + waveInterval;
        }
      }
    }

    const explodingCherryBombs = nextPlants.filter(
      (plant) => (PLANT_SPECS[plant.type].triggerExplosion || plant.type === "cherryBomb" || plant.type === "sunBomb")
        && plant.cherryBombExplodesAt && now >= plant.cherryBombExplodesAt,
    );
    const applyZombieDamage = (
      zombie: ZombieInstance,
      damage: number,
      now: number,
      bypassArmor = false,
      damageScreenDoorAndZombie = false,
    ): ZombieInstance => {
      const adjustedDamage = Math.max(0, Math.round(damage * difficultySettings.damageTakenMultiplier));
      trackTickStatistic("damageDealt", Math.min(adjustedDamage, zombie.hp + zombie.armor));
      const armorDamage = bypassArmor || damageScreenDoorAndZombie ? 0 : Math.min(zombie.armor, adjustedDamage);
      if (armorDamage > 0 && (zombie.type.toLowerCase().includes("bucket") || zombie.type === "screenDoorZombie")) {
        playSound("metalArmorHit");
      }
      const armor = bypassArmor ? 0 : zombie.armor - armorDamage;
      const hpDamage = bypassArmor || damageScreenDoorAndZombie ? adjustedDamage : adjustedDamage - armorDamage;
      const hp = Math.max(0, zombie.hp - hpDamage);
      const nextArmor = damageScreenDoorAndZombie
        ? Math.max(0, zombie.armor - adjustedDamage)
        : armor;
      return {
        ...zombie,
        armor: nextArmor,
        hp,
        deathStartedAt: hp === 0 ? zombie.deathStartedAt ?? now : zombie.deathStartedAt,
        armorBrokenAt: zombie.armor > 0 && nextArmor === 0 ? now : zombie.armorBrokenAt,
      };
    };
    const hypnotizeZombieWithSound = (zombie: ZombieInstance, plantSpec: PlantSpec) => {
      if (!zombie.hypnotized) playSound("hypnotized");
      return hypnotizeZombie(zombie, now, plantSpec);
    };
    const markDamage = (zombie: ZombieInstance, damage: number, sunOnKill = 0) => {
      const damaged = zombie.hypnotized ? zombie : applyZombieDamage(zombie, damage, now);
      return damaged.hp <= 0 && zombie.hp > 0 && sunOnKill > 0
        ? { ...damaged, sunOnKill }
        : damaged;
    };
    const damageStatuesInArea = (centerRow: number, centerCol: number, radius: number, damage: number) => {
      const nextStatues = statuesRef.current
        .map((statue) => statue.hp !== undefined && Math.abs(statue.row - centerRow) <= radius && Math.abs(statue.col - centerCol) <= radius
          ? { ...statue, hp: statue.hp - damage }
          : statue)
        .filter((statue) => statue.hp === undefined || statue.hp > 0);
      statuesRef.current = nextStatues;
      setStatues(nextStatues);
    };
    const createCherryExplosionEffect = (row: number, col: number) => {
      const startedAt = now;
      nextExplosionEffects.push({
        id: createId(),
        row,
        col,
        startedAt,
        expiresAt: now + 1650,
        particles: Array.from({ length: 10 }, () => {
          const angle = random() * Math.PI * 2;
          const distance = 0.15 + random() * 0.25;
          const drift = 0.3 + random() * 0.35;
          return {
            id: createId(),
            offsetX: Math.cos(angle) * distance,
            offsetY: Math.sin(angle) * distance,
            driftX: Math.cos(angle) * drift,
            driftY: Math.sin(angle) * drift,
            delayMs: random() * 120,
            rotation: Math.round(random() * 720 - 360),
          };
        }),
      });
    };
    const addCrater = (row: number, col: number) => {
      nextPlants = nextPlants.map((plant) =>
        plant.type === "lilyPad" && plant.row === row && plant.col === col && plant.hp > 0
          ? { ...plant, hp: 0 }
          : plant);
      if (statuesRef.current.some((statue) => statue.row === row && statue.col === col && statue.type === "crater")) return;
      const nextStatues = statuesRef.current.filter((statue) => statue.row !== row || statue.col !== col);
      nextStatues.push({ id: createId(), row, col, type: "crater", image: "/other/crater.webp" });
      statuesRef.current = nextStatues;
      setStatues(nextStatues);
    };
    const playPlantExplosionSound = (type: PlantTypeKey) => {
      const fusionOf: readonly PlantTypeKey[] = PLANT_SPECS[type].fusionOf || [];
      let played = false;
      if (type === "doomShroom" || fusionOf.includes("doomShroom")) {
        playSound("doomshroomExplosion");
        played = true;
      }
      if (type === "icebergLettuce" || fusionOf.includes("icebergLettuce")) {
        playSound("icebergLettuceExplosion");
        played = true;
      }
      if (type === "cherryBomb" || fusionOf.includes("cherryBomb")) {
        playSound("cherryBombExplosion");
        played = true;
      }
      if (!played) playSound("cherryBombExplosion");
    };
    const triggerAreaExplosion = (
      row: number,
      col: number,
      damage: number,
      radius: number,
      leavesCrater = false,
      targetZombieId?: string,
      sourcePlantType?: PlantTypeKey,
    ) => {
      if (sourcePlantType) playPlantExplosionSound(sourcePlantType);
      createCherryExplosionEffect(row, col + 0.5);
      if (targetZombieId) {
        nextZombies = nextZombies.map((zombie) => zombie.id === targetZombieId ? markDamage(zombie, damage) : zombie);
      } else {
        damageStatuesInArea(row, col, radius, damage);
        nextZombies = nextZombies.map((zombie) => {
          const inBlast = Math.abs(zombie.row - row) <= radius && Math.abs(Math.floor(zombie.x) - col) <= radius;
          return inBlast ? markDamage(zombie, damage) : zombie;
        });
      }
      if (leavesCrater) addCrater(row, col);
    };
    const queuePlantExplosion = (explosion: (typeof queuedPlantExplosions)[number]) => {
      queuedPlantExplosions.push(explosion);
    };
    const damagePlant = (plant: PlantInstance, damage: number, attackerZombieId?: string) => {
      const actualDamage = Math.min(Math.max(0, damage), plant.hp);
      const nextHp = Math.max(0, plant.hp - actualDamage);
      trackTickStatistic("damageTaken", actualDamage);
      const spec = PLANT_SPECS[plant.type];
      let sunNutDamageProgress = plant.sunNutDamageProgress;
      if (plant.type === "sunNut") {
        const previousProgress = sunNutDamageProgress || 0;
        sunNutDamageProgress = previousProgress + actualDamage;
        const sunDropsEarned = Math.floor(sunNutDamageProgress / 1000) - Math.floor(previousProgress / 1000);
        for (let index = 0; index < sunDropsEarned; index += 1) {
          trackTickStatistic("sunProduced", 100);
          nextSuns.push({
            id: createId(),
            row: plant.row,
            x: plant.col + 0.5,
            y: plant.row + 0.25,
            value: 100,
            expiresAt: now + SUN_LIFETIME_MS,
          });
        }
      }
      if (plant.type === "explodeONut" && getNutDamageStage(plant.hp) !== getNutDamageStage(nextHp)) {
        playSound("cherryBombExplosion");
        queuePlantExplosion({ row: plant.row, col: plant.col, damage: 1000, radius: 1 });
      }
      if (spec.explosionOnDamageStage && spec.explosionDamage) {
        const crossedSteps = spec.damageStep
          ? Math.floor(plant.hp / spec.damageStep) - Math.floor(nextHp / spec.damageStep)
          : Math.max(0, getPlantDamageStage(plant.type, nextHp) - getPlantDamageStage(plant.type, plant.hp));
        if (crossedSteps > 0) playPlantExplosionSound(plant.type);
        for (let step = 0; step < crossedSteps; step += 1) {
          queuePlantExplosion({ row: plant.row, col: plant.col, damage: spec.explosionDamage, radius: spec.explosionRadius || 0 });
        }
      }
      if (nextHp === 0 && spec.deathExplosionDamage) {
        playPlantExplosionSound(plant.type);
        queuePlantExplosion({
          row: plant.row,
          col: plant.col,
          damage: spec.deathExplosionDamage,
          radius: spec.deathExplosionRadius || 0,
          leavesCrater: spec.deathExplosionLeavesCrater,
          targetZombieId: spec.deathExplosionTargetOnly ? attackerZombieId : undefined,
        });
      }
      return { ...plant, hp: nextHp, sunNutDamageProgress };
    };
    const dropProjectileSun = (projectile: Projectile, row: number, x: number) => {
      if (!projectile.sunOnHit) return;
      trackTickStatistic("sunProduced", projectile.sunOnHit);
      nextSuns.push({
        id: createId(),
        row,
        x,
        y: row + 0.35,
        value: projectile.sunOnHit,
        expiresAt: now + SUN_LIFETIME_MS,
      });
    };
    const runQueuedPlantExplosions = () => {
      for (const explosion of queuedPlantExplosions) {
        triggerAreaExplosion(
          explosion.row,
          explosion.col,
          explosion.damage,
          explosion.radius,
          explosion.leavesCrater,
          explosion.targetZombieId,
        );
      }
      queuedPlantExplosions.length = 0;
    };
    for (const cherryBomb of explodingCherryBombs) {
      const plantSpec = PLANT_SPECS[cherryBomb.type];
      playPlantExplosionSound(cherryBomb.type);
      const blastRadius = plantSpec.explosionRadius ?? (["icebergLettuce", "iceShroom", "miniIceShroom"].includes(cherryBomb.type) ? 0 : 1);
      const blastDamage = plantSpec.explosionDamage ?? (["cherryBomb", "sunBomb", "frozenCherry"].includes(cherryBomb.type) ? 1000 : 0);
      if (blastDamage > 0) createCherryExplosionEffect(cherryBomb.row, cherryBomb.col + 0.5);
      damageStatuesInArea(cherryBomb.row, cherryBomb.col, blastRadius, blastDamage);
      nextZombies = nextZombies.map((zombie) => {
        const inBlast = plantSpec.freezeAllZombies
          || Math.abs(zombie.row - cherryBomb.row) <= blastRadius && Math.abs(Math.floor(zombie.x) - cherryBomb.col) <= blastRadius;
        const frozen = inBlast && plantSpec.freezeDurationMs
          ? { ...zombie, frozenUntil: Math.max(zombie.frozenUntil || 0, now + plantSpec.freezeDurationMs) }
          : zombie;
        return inBlast ? markDamage(frozen, blastDamage, cherryBomb.type === "sunBomb" ? 50 : 0) : zombie;
      });
      if (plantSpec.waveDelayMs) {
        zombieSpawnBlockedUntilRef.current = Math.max(zombieSpawnBlockedUntilRef.current, now + plantSpec.waveDelayMs);
      }
      if (plantSpec.explosionLeavesCrater) addCrater(cherryBomb.row, cherryBomb.col);
    }
    if (explodingCherryBombs.length > 0) {
      const explodedIds = new Set(explodingCherryBombs.map((plant) => plant.id));
      nextPlants = nextPlants.filter((plant) => !explodedIds.has(plant.id));
    }

    nextPlants = nextPlants.filter((plant) => {
      if (plant.type !== "graveBuster" || !plant.obstacleDestroyAt || now < plant.obstacleDestroyAt) return true;
      const obstacle = statuesRef.current.find((item) => item.row === plant.row && item.col === plant.col);
      if (obstacle) {
        const remaining = statuesRef.current.filter((item) => item.id !== obstacle.id);
        statuesRef.current = remaining;
        setStatues(remaining);
      }
      return false;
    });

    nextPlants = nextPlants.map((plant) => {
      const plantSpec = PLANT_SPECS[plant.type];
      if (plant.type === "sunShroom" && !plant.hasGrown
        && now - plant.plantedAt >= (plantSpec.generationGrowthMs || 100000)) {
        playSound("plantGrowing");
        return { ...plant, hasGrown: true };
      }
      if (plant.type === "empressShroom" && plant.nextSunAt && now >= plant.nextSunAt) {
        const roll = random();
        const zombieType = roll < 0.6 ? "basic" : roll < 0.9 ? "cone" : "bucket";
        const summoned = spawnZombie(false, zombieType, plant.row, plant.col);
        nextZombies.push({ ...summoned, hypnotized: true });
        return { ...plant, nextSunAt: plant.nextSunAt + (plantSpec.spawnedHypnotizedZombieMs || 30000) };
      }
      const touchingZombie = nextZombies.some((zombie) => !zombie.hypnotized
        && zombie.type !== "undyingWraith" && zombie.hp > 0 && isZombieTouchingPlant(zombie, plant));
      if (touchingZombie && plantSpec.triggerExplosion && !plant.cherryBombExplodesAt) {
        const fuseDuration = plant.type === "icebergLettuce" || plant.type === "iceShroom" || plant.type === "frozenCherry"
          ? ICEBERG_LETTUCE_FUSE_MS
          : plant.type === "miniIceShroom" ? 400 : CHERRY_BOMB_FUSE_MS;
        return { ...plant, cherryBombExplodesAt: now + fuseDuration };
      }
      if (plantSpec.generateMs && plant.nextSunAt && now >= plant.nextSunAt) {
        const startY = plant.row - 0.35;
        const startX = plant.col + 0.5;
        const targetX = plant.col + 0.1 + random() * 0.8;
        const targetY = plant.row + 0.25 + random() * 0.5;
        const arcDurationMs = SUNFLOWER_ARC_DURATION_MS;
        const peakHeight = SUNFLOWER_ARC_HEIGHT_TILES;
        const verticalDelta = targetY - startY;
        const gravity = (4 * (verticalDelta + 2 * peakHeight)) / (arcDurationMs * arcDurationMs);
        const velocityY = -(verticalDelta + 4 * peakHeight) / arcDurationMs;
        const generatedSun = plant.type === "sunShroom" && now - plant.plantedAt >= (plantSpec.generationGrowthMs || 100000)
          ? plantSpec.generationGrowthAmount || 50
          : plantSpec.generateAmount || 50;
        trackTickStatistic("sunProduced", generatedSun);
        nextSuns.push({
          id: createId(),
          row: plant.row,
          x: startX,
          y: startY,
          startX,
          targetX,
          startY,
          targetY,
          launchAt: now,
          velocityY,
          gravity,
          arcDurationMs,
          risingFrom: now,
          risingUntil: now,
          fallingUntil: now + arcDurationMs,
          value: generatedSun,
          expiresAt: now + SUN_LIFETIME_MS,
        });
        const interval = plant.type === "sunShroom"
          ? plantSpec.generateMs
          : plant.sunIntervalMs || plantSpec.generateMs || SUNFLOWER_GENERATION_MS;
        return {
          ...plant,
          nextSunAt: plant.nextSunAt + interval,
          nextSunValue: plant.nextSunValue,
        };
      }

      const canShoot = ["peaShooter", "doomPeaShooter", "peanut", "sunshooter", "repeater", "cherryBomber", "snowPeashooter", "chompShooter", "puffShroom", "peaShroom", "hypnoPea"].includes(plant.type)
        && !(plant.type === "chompShooter" && plant.sleepingUntil && now < plant.sleepingUntil);
      if (canShoot && plant.nextShotAt && now >= plant.nextShotAt) {
        const maxX = plantSpec.projectileRange === undefined ? gridCols : Math.min(gridCols, plant.col + plantSpec.projectileRange);
        const anyAhead = nextZombies.some(
          (z) => !z.hypnotized && z.row === plant.row && z.x > plant.col && z.x <= maxX && z.x >= 0 && z.hp > 0
        ) || statuesRef.current.some((statue) => statue.type !== "grave" && statue.type !== "crater" && statue.row === plant.row && statue.col > plant.col && statue.col <= maxX);
        const sunshooterShotCount = plant.type === "sunshooter" ? ((plant.sunshooterShotCount || 0) % 7) + 1 : 0;
        const isSunshooterBonusShot = plant.type === "sunshooter" && sunshooterShotCount === 7;
        if (anyAhead) {
          if (plantSpec.fusionOf?.includes("peaShooter") || plant.type === "peaShooter") playSound("peaShooting");
          else if (plantSpec.puffStack) playSound("puffShot");
          const shots = Array.from({ length: plantSpec.shotsPerBurst || 1 }, (_, index): Projectile => ({
            id: createId(), row: plant.row, x: plant.col + 0.78, visualY: plant.row + PLANT_PROJECTILE_Y_OFFSET,
            damage: (plantSpec.projectileDamage || plantSpec.damage || 20) * (isSunshooterBonusShot ? 2 : 1), pierces: plantSpec.pierces === true,
            sunOnHit: isSunshooterBonusShot ? 25 : undefined, sizePx: isSunshooterBonusShot ? 30 : undefined,
            image: isSunshooterBonusShot ? "/other/sun.webp" : plantSpec.projectileImage, blastDamage: plantSpec.projectileBlastDamage,
            blastRadius: plantSpec.projectileBlastRadius,
            impactExplosionSound: plant.type === "cherryBomber" ? "cherryBombExplosion" : undefined,
            launchAt: now + index * (plantSpec.shotDelayMs || 0),
            freezeDurationMs: plantSpec.freezeOnHit ? plantSpec.freezeDurationMs : undefined,
            maxX, hypnotizeChance: plantSpec.hypnotizeChance,
          }));
          shots.forEach((shot) => newlyLaunchedProjectileIds.add(shot.id));
          nextProjectiles = [...nextProjectiles, ...shots];
        }
        const interval = plant.shootIntervalMs || ((plantSpec.shootMs || PEASHOOTER_SHOOT_MS) * (plantSpec.fireRateMultiplier || 1));
        return {
          ...plant,
          nextShotAt: plant.nextShotAt + interval,
          sunshooterShotCount: plant.type === "sunshooter" && anyAhead ? sunshooterShotCount : plant.sunshooterShotCount,
        };
      }

      if (plantSpec.fumeAttack && plant.nextShotAt) {
        const range = plantSpec.fumeAttackRange || 5;
        const radius = plantSpec.fumeAttackRadius || 0;
        const attackInterval = plant.type === "gluttonShroom" && plant.hasEaten
          ? (plantSpec.shootMs || 2000) / 2
          : (plantSpec.shootMs || 2000) * (plantSpec.fireRateMultiplier || 1);
        const animationDuration = plantSpec.animationDurationMs || 500;
        const emitSporeTrail = () => {
          const particleCount = radius > 0 ? 8 : 4;
          for (let index = 0; index < particleCount; index += 1) {
            const direction = radius > 0 ? index * Math.PI / 4 : 0;
            const angle = direction + (random() - 0.5) * (radius > 0 ? 0.22 : 0.18);
            const speed = (radius > 0 ? 2.2 + random() * 0.6 : 9.5 + random()) * GAME_TICK_MS / 1000;
            const projectileId = createId();
            const startX = plant.col + (radius > 0 ? 0.5 : 0.78);
            const startY = plant.row + PLANT_PROJECTILE_Y_OFFSET;
            newlyLaunchedProjectileIds.add(projectileId);
            nextProjectiles.push({
              id: projectileId,
              row: plant.row,
              x: startX,
              damage: 0,
              pierces: false,
              image: plantSpec.fumeSporeImage || (random() < 0.5 ? "/plants/spore.webp" : "/plants/spore2.webp"),
              visualFilter: plantSpec.fumeSporeFilter,
              launchAt: now,
              speedXPerTick: Math.cos(angle) * speed,
              speedYPerTick: Math.sin(angle) * speed,
              visualY: startY,
              originX: startX,
              originY: startY,
              maxDistance: range,
              expiresAt: now + animationDuration,
              visualOnly: true,
            });
          }
        };
        const targetColMin = plant.col - radius;
        const targetColMax = plant.col + range;
        const hitTargets = nextZombies.filter((zombie) => !zombie.hypnotized && zombie.hp > 0
          && Math.abs(zombie.row - plant.row) <= radius
          && Math.floor(zombie.x) >= targetColMin && Math.floor(zombie.x) <= targetColMax);

        if (plant.type === "gluttonShroom" && !plant.hasEaten) {
          const eatTarget = hitTargets
            .filter((zombie) => isZombieInChomperRange(zombie, plant)
              && (ZOMBIE_SPECS[zombie.type]?.hp || zombie.hp) <= (plantSpec.eatHpLimit || 200))
            .sort((first, second) => first.x - second.x)[0];
          if (eatTarget) {
            nextZombies = nextZombies.map((zombie) => zombie.id === eatTarget.id ? { ...zombie, hp: 0 } : zombie);
            return {
              ...plant,
              hasEaten: true,
              sleepingUntil: now + CHOMPER_SLEEP_MS,
              nextShotAt: now + CHOMPER_SLEEP_MS,
              fumeAnimatingUntil: undefined,
            };
          }
        }

        if (plant.fumeAnimatingUntil && now < plant.fumeAnimatingUntil) {
          if (hitTargets.length > 0) {
            emitSporeTrail();
            return plant;
          }
          return { ...plant, fumeAnimatingUntil: undefined };
        }
        if (now < (plant.sleepingUntil || 0)) return plant;
        if (now < plant.nextShotAt || hitTargets.length === 0) {
          return hitTargets.length === 0 && now >= plant.nextShotAt
            ? { ...plant, nextShotAt: now }
            : plant;
        }

        playSound("fumeShot");
        for (const target of hitTargets) {
          nextZombies = nextZombies.map((zombie) => {
            if (zombie.id !== target.id) return zombie;
            const fumeDamage = plant.type === "gluttonShroom" && plant.hasEaten
              ? (plantSpec.damage || 30) * 2
              : plantSpec.damage || 30;
            let damaged = applyZombieDamage(
              zombie,
              fumeDamage,
              now,
              false,
              zombie.type === "screenDoorZombie",
            );
            if (plantSpec.fumeFreezeDurationMs) {
              damaged = { ...damaged, frozenUntil: Math.max(damaged.frozenUntil || 0, now + plantSpec.fumeFreezeDurationMs) };
            }
            if (damaged.hp > 0 && plantSpec.hypnotizeChance && random() < plantSpec.hypnotizeChance) {
              damaged = hypnotizeZombieWithSound(damaged, plantSpec);
            }
            return damaged;
          });
          if (plantSpec.fumeBlastDamage) {
            createCherryExplosionEffect(target.row, target.x);
            nextZombies = nextZombies.map((zombie) => !zombie.hypnotized
              && Math.abs(zombie.row - target.row) <= 1
              && Math.abs(Math.floor(zombie.x) - Math.floor(target.x)) <= 1
              ? applyZombieDamage(zombie, plantSpec.fumeBlastDamage || 0, now)
              : zombie);
          }
        }
        emitSporeTrail();
        return {
          ...plant,
          nextShotAt: now + attackInterval,
          fumeAnimatingUntil: now + animationDuration,
        };
      }

      if (plantSpec.jumpAttack && plant.jumpStartedAt && plant.jumpTargetX !== undefined) {
        const progress = Math.min(1, Math.max(0, (now - plant.jumpStartedAt) / 700));
        const startX = plant.col + 0.5;
        const endX = plant.jumpTargetX;
        const currentX = startX + (endX - startX) * progress;
        const hitIds = new Set(plant.jumpHitZombieIds || []);
        nextZombies = nextZombies.map((zombie) => {
          if (Math.abs(zombie.x - currentX) >= 0.5 || zombie.row !== plant.row || zombie.hypnotized || hitIds.has(zombie.id)) return zombie;
          hitIds.add(zombie.id);
          if (plant.type === "chomper" || plantSpec.fusionOf?.includes("chomper")) playSound("chomperBite");
          return applyZombieDamage(zombie, plantSpec.damage || 80, now);
        });
        if (progress >= 1) return {
          ...plant,
          col: Math.min(gridCols - 1, Math.floor(endX)),
          jumpStartedAt: undefined,
          jumpTargetX: undefined,
          jumpHitZombieIds: undefined,
          sleepingUntil: now + CHOMPER_SLEEP_MS,
        };
        return { ...plant, jumpHitZombieIds: [...hitIds] };
      }

      if (["chomper", "chompNut", "sunChomper", "chompShooter", "cherryChomper", "hypnoChomper", "iceChomper", "chomperMaw", "gluttonShroom", "doomChomper"].includes(plant.type)) {
        if (plant.pendingShots && plant.pendingShots > 0 && plant.nextPendingShotAt && now >= plant.nextPendingShotAt) {
          const shot: Projectile = {
            id: createId(), row: plant.row, x: plant.col + 0.5, visualY: plant.row + PLANT_PROJECTILE_Y_OFFSET,
            damage: plantSpec.eatProjectileDamage || 80, pierces: false,
            image: plantSpec.eatProjectileImage,
          };
          newlyLaunchedProjectileIds.add(shot.id);
          nextProjectiles = [...nextProjectiles, shot];
          return {
            ...plant,
            pendingShots: plant.pendingShots - 1,
            nextPendingShotAt: plant.pendingShots > 1 ? now + PEASHOOTER_SHOOT_MS : undefined,
          };
        }
        if (plant.sleepingUntil && now < plant.sleepingUntil) return plant;

        const target = nextZombies
          .filter((zombie) => !zombie.hypnotized && zombie.hp > 0 && isZombieInChomperRange(zombie, plant))
          .sort((a, b) => a.x - b.x)[0];
        if (!target) return plant;

        const targetMaxHp = ZOMBIE_SPECS[target.type]?.hp || target.hp;
        if (plantSpec.eatOnce && plant.hasEaten) return plant;
        if (plantSpec.jumpAttack && !plant.sleepingUntil) {
          const triggeringIds = nextZombies
            .filter((zombie) => !zombie.hypnotized && zombie.hp > 0 && isZombieInChomperRange(zombie, plant))
            .map((zombie) => zombie.id);
          nextZombies = nextZombies.map((zombie) => triggeringIds.includes(zombie.id)
            ? { ...zombie, ignoredPlantIds: [...(zombie.ignoredPlantIds || []), plant.id] }
            : zombie);
          return { ...plant, jumpStartedAt: now, jumpTargetX: plant.col + 1, jumpHitZombieIds: [], sleepingUntil: now + 700 + CHOMPER_SLEEP_MS };
        }
        if (targetMaxHp <= (plantSpec.eatHpLimit || 200)) {
          playSound("chomperBite");
          nextZombies = nextZombies.map((zombie) => zombie.id === target.id
            ? plantSpec.hypnotizeOnEat ? hypnotizeZombieWithSound(zombie, plantSpec) : { ...zombie, hp: 0 }
            : zombie);
          if (plantSpec.attackFreezeDurationMs) {
            nextZombies = nextZombies.map((zombie) => ({ ...zombie, frozenUntil: Math.max(zombie.frozenUntil || 0, now + plantSpec.attackFreezeDurationMs!) }));
          }
          if (plantSpec.bonusSunOnEat) {
            trackTickStatistic("sunProduced", plantSpec.bonusSunOnEat);
            nextSuns.push({ id: createId(), row: plant.row, x: plant.col + 0.5, y: plant.row + 0.25, value: plantSpec.bonusSunOnEat, expiresAt: now + SUN_LIFETIME_MS });
          }
          if (!plantSpec.hypnotizeOnEat) trackTickStatistic("damageDealt", target.hp);
          if (plantSpec.eatExplosionDamage) {
            const explosionCol = plant.col + (plantSpec.eatExplosionOffsetX || 0);
            if (plantSpec.eatExplosionRadius !== undefined || plantSpec.eatExplosionLeavesCrater) {
              if (explosionCol >= 0 && explosionCol < gridCols) {
                triggerAreaExplosion(
                  plant.row,
                  explosionCol,
                  plantSpec.eatExplosionDamage,
                  plantSpec.eatExplosionRadius || 0,
                  plantSpec.eatExplosionLeavesCrater,
                  undefined,
                  plant.type,
                );
              }
            } else {
              playPlantExplosionSound(plant.type);
              createCherryExplosionEffect(plant.row, plant.col + 0.5);
              damageStatuesInArea(plant.row, plant.col, 1, plantSpec.eatExplosionDamage);
              nextZombies = nextZombies.map((zombie) => {
                const inBlast = Math.abs(zombie.row - plant.row) <= 1 && Math.abs(Math.floor(zombie.x) - plant.col) <= 1;
                return inBlast && !zombie.hypnotized ? applyZombieDamage(zombie, plantSpec.eatExplosionDamage || 200, now) : zombie;
              });
            }
          }
          return {
            ...plant,
            hp: Math.min(plantSpec.hp, plant.hp + (plantSpec.regeneration || 0)),
            sleepingUntil: now + CHOMPER_SLEEP_MS,
            hasEaten: plantSpec.eatOnce ? true : plant.hasEaten,
            lastContactAt: now,
            nextShotAt: plant.type === "chompShooter" ? now + CHOMPER_SLEEP_MS : plant.nextShotAt,
            pendingShots: plantSpec.eatProjectileCount || plant.pendingShots,
            nextPendingShotAt: plantSpec.eatProjectileCount ? now + CHOMPER_SLEEP_MS : plant.nextPendingShotAt,
          };
        }

        if (now - (plant.lastContactAt || 0) >= CHOMPER_BITE_MS) {
          playSound("chomperBite");
          nextZombies = nextZombies.map((zombie) => {
            if (zombie.id !== target.id) return zombie;
            let damaged = applyZombieDamage(zombie, plantSpec.damage || 40, now);
            if (damaged.hp > 0 && plantSpec.hypnotizeChance && random() < plantSpec.hypnotizeChance) damaged = hypnotizeZombieWithSound(damaged, plantSpec);
            return damaged;
          });
          return { ...plant, lastContactAt: now };
        }
      }

      return plant;
    });

    recordPlantLosses();
    nextPlants = nextPlants.filter((plant) => plant.hp > 0);
    nextZombieProjectiles = nextZombieProjectiles.reduce<ZombieProjectile[]>((acc, projectile) => {
      const moved = { ...projectile, x: projectile.x + projectile.direction * PROJECTILE_SPEED_PER_TICK };
      if (projectile.hypnotized) {
        const hitZombie = nextZombies
          .filter((zombie) => !zombie.hypnotized && zombie.hp > 0 && zombie.row === moved.row
            && Math.abs(zombie.x - moved.x) <= ZOMBIE_HITBOX_HALF_WIDTH)
          .sort((first, second) => Math.abs(first.x - moved.x) - Math.abs(second.x - moved.x))[0];
        if (hitZombie) {
          nextZombies = nextZombies.map((zombie) => zombie.id === hitZombie.id
            ? applyZombieDamage(zombie, moved.damage, now)
            : zombie);
          return acc;
        }
      } else {
        const projectilePathMin = Math.min(projectile.x, moved.x);
        const projectilePathMax = Math.max(projectile.x, moved.x);
        const hitPlant = nextPlants
          .filter((plant) => plant.row === moved.row
            && projectilePathMax >= plant.col + 0.5 - PLANT_HITBOX_HALF_WIDTH
            && projectilePathMin <= plant.col + 0.5 + PLANT_HITBOX_HALF_WIDTH)
          .sort((first, second) => Math.abs(first.col + 0.5 - projectile.x) - Math.abs(second.col + 0.5 - projectile.x))[0];
        if (hitPlant) {
          nextPlants = nextPlants.map((plant) => plant.id === hitPlant.id
            ? damagePlant(plant, moved.damage)
            : plant);
          return acc;
        }
      }
      if (moved.x > -1 && moved.x < gridCols + 1) acc.push(moved);
      return acc;
    }, []);

    // Move projectiles forward but do not affect zombies (zombies don't interact with grid)
    nextProjectiles = nextProjectiles.reduce<Projectile[]>((acc, projectile) => {
      if (newlyLaunchedProjectileIds.has(projectile.id)) {
        acc.push(projectile);
        return acc;
      }
      if (projectile.visualOnly) {
        const expiresAt = projectile.expiresAt || now;
        if (now >= expiresAt) return acc;
        const speedX = projectile.speedXPerTick ?? projectile.speedPerTick ?? PROJECTILE_SPEED_PER_TICK;
        const speedY = projectile.speedYPerTick ?? 0;
        const moved = { ...projectile, x: projectile.x + speedX, visualY: (projectile.visualY ?? projectile.row + 0.3) + speedY };
        const distance = Math.hypot(
          moved.x - (projectile.originX ?? projectile.x),
          (moved.visualY ?? moved.row) - (projectile.originY ?? projectile.visualY ?? projectile.row),
        );
        if (distance > (projectile.maxDistance ?? gridCols + 1) || moved.x > gridCols + 1 || moved.x < -1) return acc;
        acc.push(moved);
        return acc;
      }
      if (projectile.launchAt && now < projectile.launchAt) {
        acc.push(projectile);
        return acc;
      }
      const launchProgress = projectile.launchAt
        ? Math.min(1, Math.max(0, (now - projectile.launchAt) / GAME_TICK_MS))
        : 1;
      const moved = { ...projectile, x: projectile.x + PROJECTILE_SPEED_PER_TICK * launchProgress };
      if (moved.maxX !== undefined && moved.x > moved.maxX) return acc;
      const blockingStatue = statuesRef.current
        .filter((statue) => statue.type !== "grave" && statue.type !== "crater" && statue.row === moved.row && statue.col + 0.8 >= projectile.x && statue.col - 0.3 <= moved.x)
        .sort((a, b) => a.col - b.col)[0];
      if (blockingStatue) {
        if (moved.impactExplosionSound) playSound(moved.impactExplosionSound);
        dropProjectileSun(moved, blockingStatue.row, blockingStatue.col + 0.5);
        const blastDamage = moved.blastDamage || moved.damage;
        const blastRadius = moved.blastRadius || 0;
        damageStatuesInArea(blockingStatue.row, blockingStatue.col, blastRadius, blastDamage);
        if (moved.blastDamage && moved.blastRadius) {
          createCherryExplosionEffect(blockingStatue.row, blockingStatue.col + 0.5);
          nextZombies = nextZombies.map((zombie) => {
            const inBlast = Math.abs(zombie.row - blockingStatue.row) <= moved.blastRadius! && Math.abs(Math.floor(zombie.x) - blockingStatue.col) <= moved.blastRadius!;
            const damaged = inBlast && !zombie.hypnotized ? applyZombieDamage(zombie, moved.blastDamage!, now) : zombie;
            return inBlast && moved.freezeDurationMs ? { ...damaged, frozenUntil: Math.max(damaged.frozenUntil || 0, now + moved.freezeDurationMs) } : damaged;
          });
        }
        return acc;
      }
      // detect hit against nearest zombie in same row
      const hitZombies = nextZombies
        .filter((z) => !z.hypnotized && z.row === moved.row && z.hp > 0
          && z.x + ZOMBIE_HITBOX_HALF_WIDTH >= projectile.x
          && z.x - ZOMBIE_HITBOX_HALF_WIDTH <= moved.x
          && !projectile.hitZombieIds?.includes(z.id))
        .sort((a, b) => a.x - b.x);

      if (hitZombies.length > 0) {
        if (moved.impactExplosionSound) playSound(moved.impactExplosionSound);
        dropProjectileSun(moved, hitZombies[0].row, hitZombies[0].x);
        if (moved.blastDamage && moved.blastRadius) {
          const blastCenter = hitZombies[0];
          createCherryExplosionEffect(blastCenter.row, blastCenter.x);
          nextZombies = nextZombies.map((z) => {
            const inBlast = Math.abs(z.row - blastCenter.row) <= moved.blastRadius! && Math.abs(Math.floor(z.x) - Math.floor(blastCenter.x)) <= moved.blastRadius!;
            const damaged = inBlast && !z.hypnotized ? applyZombieDamage(z, moved.blastDamage!, now) : z;
            return inBlast && moved.freezeDurationMs ? { ...damaged, frozenUntil: Math.max(damaged.frozenUntil || 0, now + moved.freezeDurationMs) } : damaged;
          });
        } else {
          nextZombies = nextZombies.map((z) => {
            if (!hitZombies.some((hit) => hit.id === z.id)) return z;
            const damaged = z.hypnotized ? z : applyZombieDamage(
              z,
              moved.damage,
              now,
              moved.pierces && z.type === "screenDoorZombie",
            );
            let result = moved.freezeDurationMs ? { ...damaged, frozenUntil: Math.max(damaged.frozenUntil || 0, now + moved.freezeDurationMs) } : damaged;
            if (result.hp > 0 && moved.hypnotizeChance && random() < moved.hypnotizeChance) result = hypnotizeZombieWithSound(result, PLANT_SPECS.hypnoPea);
            return result;
          });
        }
        if (!moved.pierces) return acc;
        const hitZombieIds = [...(moved.hitZombieIds || []), ...hitZombies.map((z) => z.id)];
        acc.push({ ...moved, hitZombieIds });
        return acc;
      }

      // keep projectile alive while it's roughly within screen bounds
      if (moved.x < gridCols + 5) {
        acc.push(moved);
      }
      return acc;
    }, []);

    // Move zombies smoothly leftward; do not interact with plants or projectiles
    const walkPeriodMs = 3000; // 1.5 second walking cycle
    nextZombies = nextZombies.map((zombie) => {
      if (zombie.hp <= 0) {
        return { ...zombie, deathStartedAt: zombie.deathStartedAt ?? now };
      }
      const zombieSpec = zombie.type === "poleVaulting" && zombie.poleVaulted
        ? ZOMBIE_SPECS.basic
        : ZOMBIE_SPECS[zombie.type] || ZOMBIE_SPECS.basic;
      if (zombie.poleVaultStartedAt !== undefined && zombie.poleVaultTargetX !== undefined && zombie.poleVaultingUntil) {
        const progress = Math.min(1, (now - zombie.poleVaultStartedAt) / 2000);
        if (progress >= 1) {
          return {
            ...zombie,
            x: zombie.poleVaultTargetX,
            poleVaultingUntil: undefined,
            poleVaultStartedAt: undefined,
            poleVaultStartX: undefined,
            poleVaultTargetX: undefined,
            contactStartedAt: undefined,
          };
        }
        const startX = zombie.poleVaultStartX ?? zombie.x;
        return {
          ...zombie,
          x: startX + (zombie.poleVaultTargetX - startX) * progress,
          contactStartedAt: undefined,
        };
      }
      if (zombie.type === "peashooterZombie" && zombie.nextShotAt && now >= zombie.nextShotAt) {
        playSound("peaShooting");
        nextZombieProjectiles.push({
          id: createId(),
          row: zombie.row,
          x: zombie.x,
          damage: Math.round(50 * difficultySettings.damageDealtMultiplier),
          direction: zombie.hypnotized ? 1 : -1,
          hypnotized: zombie.hypnotized,
        });
        const shotInterval = zombie.frozenUntil && zombie.frozenUntil > now ? PEASHOOTER_SHOOT_MS * 2 : PEASHOOTER_SHOOT_MS;
        zombie = { ...zombie, nextShotAt: zombie.nextShotAt + shotInterval };
      }
      const opposingZombie = nextZombies
        .filter((enemy) => enemy.id !== zombie.id && enemy.hp > 0 && Boolean(enemy.hypnotized) !== Boolean(zombie.hypnotized)
          && enemy.row === zombie.row && Math.abs(enemy.x - zombie.x) <= ZOMBIE_HITBOX_HALF_WIDTH * 2)
        .sort((first, second) => Math.abs(first.x - zombie.x) - Math.abs(second.x - zombie.x))[0];
      if (opposingZombie) {
        if (zombie.nextAttackTargetId !== opposingZombie.id) {
          return { ...zombie, nextAttackTargetId: opposingZombie.id, contactStartedAt: now };
        }
        return zombie;
      }
      const statue = statuesRef.current.find((item) => item.type !== "grave" && item.type !== "crater" && item.row === zombie.row && Math.floor(zombie.x) === item.col);
      if (statue && zombie.hp > 0) {
        const statueTargetId = `statue:${statue.id}`;
        if (zombie.nextAttackTargetId !== statueTargetId) {
          return { ...zombie, nextAttackTargetId: statueTargetId, contactStartedAt: now };
        }
        const attackInterval = zombie.frozenUntil && zombie.frozenUntil > now ? zombieSpec.attackMs * 2 : zombieSpec.attackMs;
        if (zombie.contactStartedAt === undefined) zombie = { ...zombie, contactStartedAt: now };
        else if (now - zombie.contactStartedAt >= attackInterval && now - zombie.lastAttackAt >= attackInterval) {
          const zombieDamage = Math.round(zombieSpec.damage * difficultySettings.damageDealtMultiplier);
          const nextStatues = statuesRef.current.map((item) => item.id === statue.id && item.hp !== undefined ? { ...item, hp: item.hp - zombieDamage } : item).filter((item) => item.hp === undefined || item.hp > 0);
          statuesRef.current = nextStatues;
          setStatues(nextStatues);
          zombie = { ...zombie, lastAttackAt: now };
        }
        return zombie;
      }
      const touchingPlants = nextPlants
        .map((plant, index) => ({ plant, index }))
        .filter(({ plant }) => plant.hp > 0 && isZombieTouchingPlant(zombie, plant)
          && !zombie.ignoredPlantIds?.includes(plant.id));
      const platformTopPlant = touchingPlants.find(({ plant }) => !supportsPlantOnTop(plant.type)
        && touchingPlants.some(({ plant: platform }) =>
          supportsPlantOnTop(platform.type) && platform.row === plant.row && platform.col === plant.col));
      const plantIndex = zombie.hypnotized || zombie.type === "undyingWraith"
        ? -1
        : platformTopPlant?.index ?? touchingPlants[0]?.index ?? -1;
      if (plantIndex >= 0 && zombie.hp > 0) {
        const plant = nextPlants[plantIndex];
        if (PLANT_SPECS[plant.type].fuseOnPlant && plant.cherryBombExplodesAt && now < plant.cherryBombExplodesAt) {
          return { ...zombie, contactStartedAt: undefined, nextAttackTargetId: undefined };
        }
        if (zombie.type === "elephant" && !zombie.elephantSmashedPlant) {
          playSound("heavyHit");
          nextPlants[plantIndex] = damagePlant(
            plant,
            Math.round(6000 * difficultySettings.damageDealtMultiplier),
            zombie.id,
          );
          return {
            ...zombie,
            elephantSmashedPlant: true,
            ignoredPlantIds: [...new Set([...(zombie.ignoredPlantIds || []), plant.id])],
            contactStartedAt: undefined,
            nextAttackTargetId: undefined,
            lastAttackAt: now,
          };
        }
        if (zombie.type === "poleVaulting" && !zombie.poleVaulted) {
          if (!PLANT_SPECS[plant.type].blocksPoleVault) {
            playSound("poleVaulting");
            return {
              ...zombie,
              x: zombie.x,
              poleVaulted: true,
              poleVaultingUntil: now + 2000,
              poleVaultStartedAt: now,
              poleVaultStartX: zombie.x,
              poleVaultTargetX: plant.col - 0.2,
              contactStartedAt: undefined,
              nextAttackTargetId: undefined,
            };
          }
        }
        const plantTargetId = `plant:${nextPlants[plantIndex].id}`;
        if (zombie.nextAttackTargetId !== plantTargetId) {
          return { ...zombie, nextAttackTargetId: plantTargetId, contactStartedAt: now };
        }
        // Establish contact first, then wait one attack interval before biting.
        const attackInterval = zombie.frozenUntil && zombie.frozenUntil > now ? zombieSpec.attackMs * 2 : zombieSpec.attackMs;
        if (zombie.contactStartedAt === undefined) {
          zombie = { ...zombie, contactStartedAt: now };
        } else if (now - zombie.contactStartedAt >= attackInterval && now - zombie.lastAttackAt >= attackInterval) {
          const zombieDamage = Math.round(zombieSpec.damage * difficultySettings.damageDealtMultiplier);
          if (zombie.type === "gargantuar" || zombie.type === "elephant") playSound("heavyHit");
          else playSound("zombieEating");
          const nextHp = Math.max(0, plant.hp - zombieDamage);
          const plantSpec = PLANT_SPECS[plant.type];
          const hypnotizeChance = plantSpec.hypnotizeChance;
          nextPlants[plantIndex] = damagePlant(plant, zombieDamage, zombie.id);
          const convertsOnBite = plantSpec.hypnotizeOnBite
            || (hypnotizeChance !== undefined && random() < hypnotizeChance);
          if (convertsOnBite && nextHp > 0) {
            zombie = hypnotizeZombieWithSound(zombie, plantSpec);
            if (!plantSpec.hypnotizeOnBite) zombie.ignoredPlantIds = [...(zombie.ignoredPlantIds || []), plant.id];
            nextPlants[plantIndex] = { ...plant, hp: plantSpec.hypnotizeOnBite ? 0 : nextHp };
            if (plantSpec.hypnotizeExplosionDamage) {
              queuePlantExplosion({
                row: plant.row,
                col: plant.col,
                damage: plantSpec.hypnotizeExplosionDamage,
                radius: plantSpec.hypnotizeExplosionRadius || 0,
                leavesCrater: plantSpec.hypnotizeExplosionLeavesCrater,
              });
            }
          }
          if (plantSpec.hypnotizeFreezes && zombie.hypnotized) zombie.frozenUntil = now + 5000;
          if (plantSpec.freezeOnContact) zombie = { ...zombie, frozenUntil: Math.max(zombie.frozenUntil || 0, now + (plantSpec.freezeDurationMs || 5000)) };
          zombie = { ...zombie, lastAttackAt: now };
        }

        // plant deals contact damage (e.g., pea shooter)
        const currentPlant = nextPlants[plantIndex];
        const spec = PLANT_SPECS[currentPlant.type];
        const contactInterval = spec.shootMs || PEASHOOTER_SHOOT_MS;
        if (!zombie.hypnotized && !spec.triggerExplosion && !["chomper", "chompNut", "sunChomper", "chompShooter", "cherryChomper", "hypnoChomper", "iceChomper", "chomperMaw", "doomChomper"].includes(currentPlant.type) && spec.damage && now - (currentPlant.lastContactAt || 0) >= contactInterval) {
          zombie = applyZombieDamage(zombie, spec.damage, now);
          nextPlants[plantIndex] = { ...currentPlant, lastContactAt: now };
        }

        return zombie;
      }

      zombie = { ...zombie, contactStartedAt: undefined, nextAttackTargetId: undefined };
      // Move continuously towards left with marching gait (sine wave speed variation)
      // Each zombie type has its own speed from spec
      const statMultiplier = zombie.hypnotizedStatMultiplier || 1;
      const moveMs = zombie.type === "elephant" && zombie.elephantSmashedPlant
        ? ZOMBIE_SPECS.gargantuar.moveMs
        : zombieSpec.moveMs;
      const terrainType = currentLevelRef.current?.tiles[zombie.row]?.[Math.floor(zombie.x)];
      const isInWater = terrainType !== undefined && getTileDefinition(terrainType).water === true;
      const waterMovementMultiplier = isInWater && !zombieSpec.waterSlowImmune ? 2 : 1;
      const moveInterval = (zombie.frozenUntil && zombie.frozenUntil > now ? moveMs * 2 : moveMs)
        * difficultySettings.moveDurationMultiplier * waterMovementMultiplier / statMultiplier;
      const speedPerTick = GAME_TICK_MS / moveInterval; // tiles per tick
      const elapsedMs = now - zombie.spawnedAt;
      const phase = (elapsedMs / walkPeriodMs) * Math.PI * 2;
      const speedMultiplier = 1 + 0.9 * Math.sin(phase); // varies from 0.65 to 1.35
      const newX = zombie.x + (zombie.hypnotized ? 1 : -1) * speedPerTick * speedMultiplier;
      return { ...zombie, x: newX, contactStartedAt: undefined };
    });
    runQueuedPlantExplosions();

    const nextBowlingNuts = bowlingNutsRef.current
      .map((nut) => {
        const nextX = nut.x + 0.2;
        let nextY = nut.y + nut.verticalDirection * 0.2;
        let verticalDirection = nut.verticalDirection;
        if (nextY < 0.25) {
          nextY = 0.25 + (0.25 - nextY);
          verticalDirection = 1;
        } else if (nextY > gridRows - 0.25) {
          nextY = gridRows - 0.25 - (nextY - (gridRows - 0.25));
          verticalDirection = -1;
        }
        let nextNut = { ...nut, x: nextX, y: nextY, verticalDirection };
        const hitIndex = nextZombies.findIndex((zombie) => zombie.hp > 0 && !zombie.hypnotized
          && !nut.hitZombieIds.includes(zombie.id)
          && Math.abs(zombie.x - nextX) <= ZOMBIE_HITBOX_HALF_WIDTH + 0.25
          && Math.abs(zombie.row + 0.5 - nextY) <= 0.55);
        if (hitIndex < 0) return nextNut;

        const target = nextZombies[hitIndex];
        const plantSpec = PLANT_SPECS[nut.type];
        let hitZombieIds = [target.id];
        if (nut.type === "explodeONut") {
          playSound("bowlingImpact");
          createCherryExplosionEffect(target.row, target.x);
          const blastCol = Math.floor(target.x);
          damageStatuesInArea(target.row, blastCol, 1, 1000);
          hitZombieIds = nextZombies
            .filter((zombie) => !zombie.hypnotized
              && zombie.hp > 0
              && Math.abs(zombie.row - target.row) <= 1
              && Math.abs(Math.floor(zombie.x) - blastCol) <= 1)
            .map((zombie) => zombie.id);
          nextZombies = nextZombies.map((zombie) =>
            hitZombieIds.includes(zombie.id) ? applyZombieDamage(zombie, 1000, now) : zombie);
        } else {
          playSound("bowlingImpact");
          const damage = nut.type === "tallNut" ? 800 : nut.type === "chompNut" && nut.firstHit ? 1600 : 400;
          let damagedTarget = applyZombieDamage(target, damage, now);
          if (damagedTarget.hp > 0 && nut.type === "frostNut") {
            damagedTarget = { ...damagedTarget, frozenUntil: Math.max(damagedTarget.frozenUntil || 0, now + 10000) };
          }
          if (damagedTarget.hp > 0 && nut.type === "hypnoNut" && random() < 0.5) {
            damagedTarget = hypnotizeZombieWithSound(damagedTarget, plantSpec);
          }
          nextZombies[hitIndex] = damagedTarget;
        }
        nextNut = {
          ...nextNut,
          verticalDirection: random() < 0.5 ? -1 : 1,
          hitZombieIds: [...new Set([...nut.hitZombieIds, ...hitZombieIds])],
          firstHit: false,
        };
        return nextNut;
      })
      .filter((nut) => nut.x < gridCols + 0.5);

    const nextConveyorCards = conveyorCardsRef.current
      .slice()
      .sort((first, second) => second.x - first.x)
      .map((card, index, cards) => ({
        ...card,
        x: Math.max(cards[index + 1] ? cards[index + 1].x + 1 : 0, card.x - 0.12),
      }));
    const conveyorConfig = currentLevel.conveyor;
    const conveyorCapacity = conveyorConfig?.capacity || 6;
    if (conveyorConfig && ["conveyor", "wall-nut-bowling"].includes(currentLevel.mode)
      && !isDefensePlanning && now >= conveyorNextSpawnAtRef.current
      && nextConveyorCards.length < conveyorCapacity
      && !nextConveyorCards.some((card) => card.x >= conveyorCapacity - 1)) {
      const availablePlants = conveyorConfig.plants.filter(({ type, maxCount }) => {
        const countOnLawn = nextPlants.filter((plant) => plant.type === type).length;
        const countOnBelt = nextConveyorCards.filter((card) => card.type === type).length;
        const countRolling = nextBowlingNuts.filter((nut) => nut.type === type).length;
        return countOnLawn + countOnBelt + countRolling < maxCount;
      });
      const roll = random() * 100;
      let cumulativeChance = 0;
      const selectedSpawn = availablePlants.find(({ chance }) => {
        cumulativeChance += chance;
        return roll < cumulativeChance;
      });
      if (selectedSpawn) {
        nextConveyorCards.push({
          id: createId(),
          type: selectedSpawn.type,
          x: conveyorCapacity - 1,
        });
      }
      conveyorNextSpawnAtRef.current = now + conveyorConfig.spawnIntervalMs;
    }

    for (let index = 0; index < nextZombies.length; index += 1) {
      const attacker = nextZombies[index];
      if (attacker.hp <= 0 || !attacker.nextAttackTargetId || attacker.nextAttackTargetId.startsWith("statue:")
        || attacker.nextAttackTargetId.startsWith("plant:")) continue;
      const target = nextZombies.find((zombie) => zombie.id === attacker.nextAttackTargetId
        && zombie.hp > 0 && Boolean(zombie.hypnotized) !== Boolean(attacker.hypnotized)
        && zombie.row === attacker.row && Math.abs(zombie.x - attacker.x) <= ZOMBIE_HITBOX_HALF_WIDTH * 2);
      if (!target) {
        nextZombies[index] = { ...attacker, nextAttackTargetId: undefined, contactStartedAt: undefined };
        continue;
      }
      const zombieSpec = ZOMBIE_SPECS[attacker.type] || ZOMBIE_SPECS.basic;
      const statMultiplier = attacker.hypnotizedStatMultiplier || 1;
      const attackInterval = (attacker.frozenUntil && attacker.frozenUntil > now ? zombieSpec.attackMs * 2 : zombieSpec.attackMs)
        / statMultiplier;
      if (attacker.contactStartedAt === undefined
        || now - attacker.contactStartedAt < attackInterval
        || now - attacker.lastAttackAt < attackInterval) continue;
      const damage = Math.round(zombieSpec.damage * statMultiplier * difficultySettings.damageDealtMultiplier);
      nextZombies = nextZombies.map((zombie) => zombie.id === target.id
        ? {
          ...applyZombieDamage(zombie, damage, now),
          frozenUntil: attacker.freezingAttacks ? now + 5000 : zombie.frozenUntil,
        }
        : zombie);
      nextZombies[index] = { ...attacker, lastAttackAt: now, contactStartedAt: now };
    }

    let lastDefeatedZombie: ZombieInstance | null = null;
    const deathExplosions = nextZombies.filter((zombie) =>
      zombie.hp <= 0 && zombie.hypnoDeathExplosion && !defeatedZombieIdsRef.current.has(zombie.id));
    for (const explodedZombie of deathExplosions) {
      nextZombies = nextZombies.map((target) => {
        const inBlast = target.id !== explodedZombie.id && !target.hypnotized
          && Math.abs(target.row - explodedZombie.row) <= 1
          && Math.abs(Math.floor(target.x) - Math.floor(explodedZombie.x)) <= 1;
        return inBlast ? applyZombieDamage(target, 1000, now) : target;
      });
    }

    nextZombies = nextZombies.map((zombie) => {
      if (zombie.hp > 0) return zombie;
      return {
        ...zombie,
        armor: zombie.type === "screenDoorZombie" ? 0 : zombie.armor,
        deathStartedAt: zombie.deathStartedAt ?? now,
      };
    });

    nextZombies.forEach((zombie) => {
      if (zombie.hp > 0 || defeatedZombieIdsRef.current.has(zombie.id)) return;
      defeatedZombieIdsRef.current.add(zombie.id);
      if (zombie.hypnotized) return;
      lastDefeatedZombie = zombie;
      const zombieKills = {
        ...playerDataRef.current.zombieKills,
        [zombie.type]: (playerDataRef.current.zombieKills[zombie.type] || 0) + 1,
      };
      const nextPlayerData = { ...playerDataRef.current, zombieKills };
      nextPlayerData.statistics = {
        ...nextPlayerData.statistics,
        zombiesDefeated: nextPlayerData.statistics.zombiesDefeated + 1,
      };
      playerDataRef.current = nextPlayerData;
      setPlayerData(nextPlayerData);
      if (zombie.sunOnKill) {
        trackTickStatistic("sunProduced", zombie.sunOnKill);
        nextSuns.push({
          id: createId(),
          row: zombie.row,
          x: zombie.x,
          y: zombie.row + 0.35,
          value: zombie.sunOnKill,
          expiresAt: now + SUN_LIFETIME_MS,
        });
      }
      if (zombie.type === "gargantuar") playSound("gargantuarDeath");
      challengeRunRef.current.zombieKillTimes.push(now);
      const dropChance = ZOMBIE_SPECS[zombie.type]?.coinDropChance || 0;
      if (random() >= dropChance) return;
      const isGold = random() < 0.2;
      nextCoins.push({
        id: createId(),
        row: zombie.row,
        x: zombie.x,
        y: zombie.row + 0.35,
        value: isGold ? 20 : 10,
        image: isGold ? "/other/gold-coin.webp" : "/other/silver-coin.webp",
        expiresAt: now + COIN_LIFETIME_MS,
      });
    });

    const timedKillChallenges = currentLevel.challenges
      ?.map((challenge, index) => ({ challenge, index }))
      .filter((entry): entry is { challenge: Extract<LevelChallenge, { type: "killZombiesWithin" }>; index: number } =>
        entry.challenge.type === "killZombiesWithin") || [];
    for (const { challenge, index } of timedKillChallenges) {
      const recentKillCount = challengeRunRef.current.zombieKillTimes
        .filter((killTime) => now - killTime <= challenge.seconds * 1000).length;
      if (recentKillCount >= challenge.count) {
        challengeRunRef.current.completedTimedKillChallenges.add(index);
      }
    }
    const longestKillWindowMs = Math.max(0, ...timedKillChallenges.map(({ challenge }) => challenge.seconds * 1000));
    challengeRunRef.current.zombieKillTimes = challengeRunRef.current.zombieKillTimes
      .filter((killTime) => now - killTime <= longestKillWindowMs);
    refreshChallengeProgress(now);

    recordPlantLosses();
    nextPlants = nextPlants.filter((plant) => plant.hp > 0);
    // Check for game over: any zombie that crosses the left trigger X
    const anyReachedEnd = nextZombies.some((z) => z.hp > 0 && !z.hypnotized && z.x <= ZOMBIE_LEFT_TRIGGER_X);
    if (anyReachedEnd) {
      playSound("gameOver");
      playSound("gameOver1");
      setGameOver(true);
      gameOverRef.current = true;
      // stop updating zombies and plants further for this tick
      setZombiesState(nextZombies.filter((z) => z.hp > 0 || z.deathStartedAt !== undefined));
      setPlantsState(nextPlants);
      setProjectilesState(nextProjectiles);
      zombieProjectilesRef.current = nextZombieProjectiles;
      setZombieProjectiles(nextZombieProjectiles);
      setSunsState(nextSuns);
      setCoinsState(nextCoins);
      setBowlingNutsState(nextBowlingNuts);
      setConveyorCardsState(nextConveyorCards);
      explosionEffectsRef.current = nextExplosionEffects;
      setExplosionEffects(nextExplosionEffects);
      commitTickStatistics();
      return;
    }

    nextZombies = nextZombies.filter((zombie) =>
      (zombie.hp > 0 || zombie.deathStartedAt !== undefined && now - zombie.deathStartedAt < 1500)
      && (!zombie.hypnotized || zombie.x < gridCols + 1));

    setPlantsState(nextPlants);
    setZombiesState(nextZombies);
    setProjectilesState(nextProjectiles);
    zombieProjectilesRef.current = nextZombieProjectiles;
    setZombieProjectiles(nextZombieProjectiles);
    setSunsState(nextSuns);
    setCoinsState(nextCoins);
    setBowlingNutsState(nextBowlingNuts);
    setConveyorCardsState(nextConveyorCards);
    explosionEffectsRef.current = nextExplosionEffects;
    setExplosionEffects(nextExplosionEffects);
    commitTickStatistics();

    if (
      !gameOverRef.current &&
      !isDefensePlanning &&
      compiledLevelRef.current &&
      spawnedZombieCountRef.current === compiledLevelRef.current.totalZombieCount &&
      !nextZombies.some((zombie) => !zombie.hypnotized && zombie.hp > 0) &&
      !waveActiveRef.current
    ) {
      const failedChallenge = currentLevel.challenges?.find((challenge, index) =>
        (challenge.type === "produceSun" && challengeRunRef.current.sunProduced < challenge.amount)
        || (challenge.type === "usePlant" && !challenge.plants.some((plant) => challengeRunRef.current.usedPlants.has(plant)))
        || (challenge.type === "killZombiesWithin" && !challengeRunRef.current.completedTimedKillChallenges.has(index)));
      if (failedChallenge) {
        failChallenge(describeChallenge(failedChallenge, playerDataRef.current.language));
        return;
      }
      finishLevel(lastDefeatedZombie);
    }
  }, [gameTime, phase, currentLevel, isPaused, introTextIndex, challengeBriefingOpen, readyCountdownIndex, isDefensePlanning, playerData.difficulty, failChallenge, playSound, spawnZombie]);

  const grid = useMemo(
    () =>
      Array.from({ length: getGridRows(currentLevel) }, (_, row) =>
        Array.from({ length: getGridCols(currentLevel) }, (_, col) => ({ row, col })),
      ),
    [currentLevel],
  );
  const gridRows = getGridRows(currentLevel);
  const gridCols = getGridCols(currentLevel);
  const compiledCurrentLevel = currentLevel ? getCompiledLevel(currentLevel.id) : null;
  const movingPlant = movingPlantId ? plants.find((plant) => plant.id === movingPlantId) || null : null;
  const gloveFusionSources = movingPlant
    ? PLANT_SPECS[movingPlant.type].puffStack
      ? plants.filter((plant) => plant.row === movingPlant.row && plant.col === movingPlant.col && PLANT_SPECS[plant.type].puffStack)
      : [movingPlant]
    : [];
  const getCategoryTrophy = (category: LevelCategory): Difficulty | undefined => {
    const categoryLevels = LEVELS.filter((level) => level.category === category);
    if (categoryLevels.length === 0 || categoryLevels.some((level) => !playerData.completedLevels.includes(level.id))) return undefined;
    const trophies = categoryLevels.map((level) => playerData.levelTrophies[level.id]);
    if (trophies.some((difficulty) => !difficulty)) return undefined;
    return trophies.filter(isDifficulty).reduce<Difficulty>((lowest, difficulty) =>
      DIFFICULTY_RANK[difficulty] < DIFFICULTY_RANK[lowest] ? difficulty : lowest, "impossible");
  };
  const categoryTrophies = LEVEL_CATEGORIES.reduce<Partial<Record<LevelCategory, Difficulty>>>((trophies, category) => {
    const trophy = getCategoryTrophy(category.key);
    if (trophy) trophies[category.key] = trophy;
    return trophies;
  }, {});
  const selectedDifficultyIndex = DIFFICULTIES.findIndex(({ key }) => key === playerData.difficulty);
  const selectedDifficulty = DIFFICULTIES[selectedDifficultyIndex];
  const requiredLoadoutPlants = currentLevel?.challenges
    ?.filter((challenge): challenge is Extract<LevelChallenge, { type: "usePlant" }> => challenge.type === "usePlant")
    .flatMap((challenge) => challenge.plants) || [];
  const requiredLoadoutPlantSets = currentLevel?.challenges
    ?.filter((challenge): challenge is Extract<LevelChallenge, { type: "usePlant" }> => challenge.type === "usePlant")
    .map((challenge) => challenge.plants) || [];
  const getPlacementPreviewTypes = (plantType: PlantTypeKey, row: number, col: number): PlantTypeKey[] => {
    const level = currentLevel;
    if (!level || ["conveyor", "wall-nut-bowling"].includes(level.mode)) return [];
    if (sun < getPlantCost(plantType, level.isNight)
      || (isBasePlantType(plantType) && !isDefensePlanning && plantReady[plantType] > gameTime)) return [];

    const tilePlants = plants.filter((plant) => plant.row === row && plant.col === col);
    const statue = statues.find((item) => item.row === row && item.col === col);
    const isGraveBuster = plantType === "graveBuster";
    if (statue?.type === "crater" || (statue && !isGraveBuster)
      || (isGraveBuster && (!statue || tilePlants.length > 0))) return [];

    const terrain = getTileDefinition(level.tiles[row]?.[col] || "normal");
    const isWaterTile = terrain.water === true;
    const platformPlant = tilePlants.find((plant) => supportsPlantOnTop(plant.type));
    const plantsAbovePlatform = tilePlants.filter((plant) => !supportsPlantOnTop(plant.type));
    const canPlaceOnWater = isWaterTile
      && ((tilePlants.length === 0 && canPlantDirectlyOnWater(plantType))
        || (platformPlant && !supportsPlantOnTop(plantType) && plantsAbovePlatform.length <= 1));
    if ((PLANT_SPECS[plantType].waterOnly && !isWaterTile)
      || (isWaterTile && !canPlaceOnWater)
      || (!isWaterTile && tilePlants.some((plant) => supportsPlantOnTop(plant.type)))
      || (!statue && !terrain.canPlant && !isGraveBuster && !canPlaceOnWater)
      || (isGraveBuster && !statue)) return [];

    if (platformPlant) {
      if (plantsAbovePlatform.length === 0) return [plantType];
      if (plantsAbovePlatform.length !== 1) return [];
      const partner = plantsAbovePlatform[0].type;
      const fusionType = PLANT_SPECS[partner].puffStack
        ? getPuffFusionType(partner, plantType)
        : getFusionType(partner, plantType);
      return fusionType ? [fusionType] : [];
    }

    if (plantsAbovePlatform.length === 0) return [plantType];
    const allPuffShrooms = plantsAbovePlatform.every((plant) => PLANT_SPECS[plant.type].puffStack);
    if (PLANT_SPECS[plantType].puffStack && allPuffShrooms) {
      return plantsAbovePlatform.length < MAX_PUFF_STACK_SIZE ? [plantType] : [];
    }
    if (allPuffShrooms) {
      return plantsAbovePlatform
        .map((plant) => getPuffFusionType(plant.type, plantType))
        .filter((type): type is PlantTypeKey => type !== null);
    }
    if (plantsAbovePlatform.length === 1) {
      const fusionType = getFusionType(plantsAbovePlatform[0].type, plantType);
      return fusionType ? [fusionType] : [];
    }
    return [];
  };
  const getGlovePreviewTypes = (movingPlant: PlantInstance, row: number, col: number): PlantTypeKey[] => {
    const level = currentLevel;
    if (!level || gloveReadyAt > gameTime || ["conveyor", "wall-nut-bowling"].includes(level.mode)) return [];
    const sourcePlants = PLANT_SPECS[movingPlant.type].puffStack
      ? plants.filter((plant) => plant.row === movingPlant.row && plant.col === movingPlant.col
        && PLANT_SPECS[plant.type].puffStack)
      : [movingPlant];
    const sourceIds = new Set(sourcePlants.map((plant) => plant.id));
    const destinationCellPlants = plants.filter((plant) => plant.row === row && plant.col === col && !sourceIds.has(plant.id));
    const destinationPlatform = destinationCellPlants.find((plant) => supportsPlantOnTop(plant.type));
    const destinationPlants = destinationCellPlants.filter((plant) => !supportsPlantOnTop(plant.type));
    const obstacle = statues.some((item) => item.row === row && item.col === col);
    const terrain = getTileDefinition(level.tiles[row]?.[col] || "normal");
    const isWaterTile = terrain.water === true;
    const plantsAbovePlatform = destinationPlants;
    const waterPlacementAllowed = isWaterTile
      && ((destinationCellPlants.length === 0 && canPlantDirectlyOnWater(movingPlant.type))
        || (destinationPlatform && !supportsPlantOnTop(movingPlant.type)
          && (plantsAbovePlatform.length <= 1
            || plantsAbovePlatform.every((plant) => PLANT_SPECS[plant.type].puffStack))));
    if (obstacle || (PLANT_SPECS[movingPlant.type].waterOnly && !isWaterTile)
      || (!isWaterTile && !terrain.canPlant && destinationCellPlants.length === 0)
      || (isWaterTile && !waterPlacementAllowed)) return [];

    const isPuffStackRegroup = sourcePlants.length > 0 && destinationPlants.length > 0
      && [...sourcePlants, ...destinationPlants].every((plant) => PLANT_SPECS[plant.type].puffStack);
    if (isPuffStackRegroup) {
      const movePlan = getPuffStackMovePlan(sourcePlants, destinationPlants);
      if (!movePlan) return [];
      return movePlan.fusions.map(({ type }) => type)
        .concat(sourcePlants
          .filter((plant) => movePlan.unmatchedSourceIds.includes(plant.id))
          .map((plant) => plant.type));
    }

    if (destinationPlatform) {
      if (sourcePlants.length !== 1) return [];
      if (destinationPlants.length === 0) return sourcePlants.map((plant) => plant.type);
      const puffDestinations = destinationPlants.filter((plant) => PLANT_SPECS[plant.type].puffStack);
      if (!PLANT_SPECS[movingPlant.type].puffStack && puffDestinations.length > 0) {
        return puffDestinations
          .map((plant) => getPuffFusionType(movingPlant.type, plant.type))
          .filter((type): type is PlantTypeKey => type !== null);
      }
      if (destinationPlants.length !== 1) return [];
      const partner = destinationPlants[0].type;
      const fusionType = PLANT_SPECS[partner].puffStack
        ? getPuffFusionType(movingPlant.type, partner)
        : getFusionType(movingPlant.type, partner);
      return fusionType ? [fusionType] : [];
    }

    if (destinationPlants.length === 0) return sourcePlants.map((plant) => plant.type);
    const hasPuffDestination = destinationPlants.some((plant) => PLANT_SPECS[plant.type].puffStack);
    if (hasPuffDestination && sourcePlants.length === 1 && !PLANT_SPECS[movingPlant.type].puffStack) {
      return destinationPlants
        .filter((plant) => PLANT_SPECS[plant.type].puffStack)
        .map((plant) => getPuffFusionType(movingPlant.type, plant.type))
        .filter((type): type is PlantTypeKey => type !== null);
    }
    if (hasPuffDestination) {
      const unusedDestinations = new Set(destinationPlants.map((plant) => plant.id));
      const outputTypes: PlantTypeKey[] = [];
      let fusedAny = false;
      for (const source of sourcePlants) {
        const destination = destinationPlants.find((plant) =>
          unusedDestinations.has(plant.id) && getPuffFusionType(source.type, plant.type) !== null);
        if (!destination) {
          outputTypes.push(source.type);
          continue;
        }
        const fusionType = getPuffFusionType(source.type, destination.type);
        if (fusionType) {
          outputTypes.push(fusionType);
          fusedAny = true;
          unusedDestinations.delete(destination.id);
        }
      }
      return fusedAny ? outputTypes : [];
    }
    if (destinationPlants.length === 1 && sourcePlants.length > 1) {
      const destination = destinationPlants[0];
      const compatibleTypes = sourcePlants.map((plant) => getPuffFusionType(plant.type, destination.type));
      if (compatibleTypes.every((type) => type === null)) return [];
      return compatibleTypes.filter((type): type is PlantTypeKey => type !== null)
        .concat(sourcePlants.filter((_, index) => compatibleTypes[index] === null).map((plant) => plant.type));
    }
    if (destinationPlants.length === 1) {
      const fusionType = getFusionType(movingPlant.type, destinationPlants[0].type);
      return fusionType ? [fusionType] : [];
    }
    return [];
  };

  const zombiesSent = spawnedZombieCount;
  let zombiesBeforeWave = 0;
  const waveProgressSegments = compiledCurrentLevel?.spawnWaves.map((wave) => {
    const waveZombieCount = wave.zombies.length;
    const spawnedInWave = Math.min(waveZombieCount, Math.max(0, zombiesSent - zombiesBeforeWave));
    zombiesBeforeWave += waveZombieCount;
    return {
      isBoss: wave.isBoss,
      progress: waveZombieCount ? (spawnedInWave / waveZombieCount) * 100 : 100,
    };
  }) || [];
  const completedWaveCount = waveProgressSegments.filter((segment) => segment.progress >= 100).length;
  const nextWaveProgressIndex = waveProgressSegments.findIndex((segment) => segment.progress < 100);
  const title =
    phase === "menu"
      ? t("Plants vs. Zombies")
      : phase === "category-select"
        ? t("Select a Category")
        : phase === "level-select"
          ? t("Select a Level")
          : phase === "shop"
            ? t("Shop")
            : phase === "almanac"
              ? t("Almanac")
              : phase === "credits"
                ? t("Credits")
                : phase === "language-settings"
                  ? t("Language")
                  : currentLevel
                    ? t(currentLevel.title)
                    : "Level";
  const waveStageLabel = (() => {
    if (!currentLevel) return "";
    const nextWave = nextWaveProgressIndex >= 0 ? compiledCurrentLevel?.spawnWaves[nextWaveProgressIndex] : null;
    if (!nextWave) return t("All waves have spawned. Clear the remaining zombies.");
    if (waveActive && nextWave.isBoss) return t("Boss wave in progress.");
    if (nextWave.isBoss) return t("Boss wave approaching. Clear the lawn.");
    return waveActive ? t("Regular zombies are marching.") : t("Preparing the next wave.");
  })();
  const zombieTypes = compiledCurrentLevel
    ? Array.from(
      new Set([
        ...compiledCurrentLevel.waveSpawns.flat().map((zombie) => zombie.type),
        ...compiledCurrentLevel.bossWaveSequences.flat().map((zombie) => zombie.type),
      ]),
    )
    : [];
  const activeBackgroundImage = phase === "level-select"
    ? CATEGORY_BACKGROUND_IMAGES[selectedLevelCategory]
    : currentLevel?.backgroundImage || (currentLevel ? CATEGORY_BACKGROUND_IMAGES[currentLevel.category] : undefined);
  const levelBackgroundStyle = phase !== "menu" && activeBackgroundImage
    ? {
      backgroundImage: `linear-gradient(rgb(5 12 8 / 55%), rgb(5 12 8 / 55%)), url("${activeBackgroundImage}")`,
      backgroundPosition: "center",
      backgroundSize: "cover",
      backgroundAttachment: "fixed" as const,
    }
    : undefined;

  return (
    <div
      className={`min-h-screen bg-slate-950 text-slate-100 px-4 py-8 sm:px-8 ${phase === "credits" ? "credits-mode" : ""}`}
      style={levelBackgroundStyle}
      onClick={advanceIntroText}
    >
      <div className="mx-auto max-w-7xl">
        <h1 className="text-4xl font-bold tracking-tight text-lime-300">{title}</h1>

        {phase === "menu" && (
          <MainMenu
            money={playerData.money}
            seedBankSize={playerData.seedBankSize}
            playerDataLoaded={playerDataLoaded}
            t={t}
            onStartGame={() => setPhase("category-select")}
            onOpenShop={() => setPhase("shop")}
            onOpenAlmanac={() => openAlmanac("menu")}
            onOpenLanguage={() => setPhase("language-settings")}
            onOpenSettings={() => {
              playSound("openTab");
              setShowMenuSettings(true);
            }}
            onOpenPlayerData={() => {
              setPlayerDataTransferMessage("");
              setShowPlayerDataTransfer(true);
            }}
            onOpenCredits={() => setPhase("credits")}
          />
        )}

        {phase === "language-settings" && (
          <div className="level-select-screen settings-menu-screen">
            <div className="screen-heading"><div><p className="menu-kicker">{t("Language")}</p><h2>{t("Choose a language")}</h2></div></div>
            <div className="menu-actions">
              {(["en", "fr"] as const).map((language) => (
                <button
                  key={language}
                  type="button"
                  aria-pressed={playerData.language === language}
                  className={playerData.language === language ? "menu-primary" : "menu-secondary"}
                  onClick={() => {
                    const nextData = { ...playerDataRef.current, language };
                    playerDataRef.current = nextData;
                    setPlayerData(nextData);
                  }}
                >
                  {t(language === "en" ? "English" : "French")}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setPhase("menu")} className="text-button">{t("Back to main menu")}</button>
          </div>
        )}

        {phase === "credits" && (
          <div className="credits-screen">
            <div className="credits-scroll" aria-label="Credits">
              <div className="credits-content">
                <p className="credits-kicker">{t("Plants vs. Zombies")}</p>
                <h2>{t("Credits")}</h2>
                <p>{t("This game is heavily inspired by the original Plants vs. Zombies from EA.")}</p>
                <p>{t("Everything has been made by me.")}</p>
                <p className="credits-name">Gaboriau Lukas</p>
                <p></p>
                <p className="credits-name">Beta testers</p>
                <p>Kyllian Cantin</p>
                <p>Morgane Bouvier Harel</p>
                <p></p>
                <p className="credits-name">{t("Thank you for playing.")}</p>
              </div>
            </div>
            <button type="button" onClick={() => setPhase("menu")} className="credits-back-button">{t("Back to main menu")}</button>
          </div>
        )}

        {phase === "category-select" && (
          <CategorySelectScreen
            categories={LEVEL_CATEGORIES}
            levels={LEVELS}
            completedLevels={playerData.completedLevels}
            categoryTrophies={categoryTrophies}
            t={t}
            onSelectCategory={(category) => {
              setSelectedLevelCategory(category);
              setPhase("level-select");
            }}
            onBack={() => setPhase("menu")}
          />
        )}

        {phase === "level-select" && (
          <LevelSelectScreen
            categoryName={LEVEL_CATEGORIES.find((category) => category.key === selectedLevelCategory)?.name || "Day"}
            levels={LEVELS.filter((level) => level.category === selectedLevelCategory)}
            completedLevels={playerData.completedLevels}
            levelTrophies={playerData.levelTrophies}
            difficulty={playerData.difficulty}
            difficulties={DIFFICULTIES}
            selectedDifficultyIndex={selectedDifficultyIndex}
            selectedDifficulty={selectedDifficulty}
            t={t}
            onDifficultyChange={selectDifficulty}
            onStartLevel={startLevel}
            onBack={() => setPhase("category-select")}
          />
        )}

        {phase === "shop" && (
          <div className="level-select-screen">
            <div className="screen-heading"><div><p className="menu-kicker">{t("Improve your defense")}</p><h2>{t("Shop")}</h2><p>{t("Start with five base plant slots, then spend rewards to expand your seed bank.")}</p></div><button type="button" onClick={() => setPhase("menu")} className="text-button">{t("Back to menu")}</button></div>
            <div className="level-card max-w-xl">
              <div className="level-card-number">+</div>
              <div className="level-card-content">
                <div>
                  <h2 className="text-2xl font-semibold text-white">{t("Expand your seed bank")}</h2>
                  <p>{t("Start with five base plant slots. Two one-time upgrades are available.")}</p>
                  <p className="mt-2 font-semibold text-amber-200">{t("Price: ${price} | Balance: ${balance} | Capacity: {capacity}", { price: SEED_SLOT_COSTS[playerData.seedSlotsPurchased] || "-", balance: playerData.money, capacity: playerData.seedBankSize })}</p>
                </div>
                <button type="button" onClick={buySeedSlot} disabled={playerData.seedSlotsPurchased >= SEED_SLOT_COSTS.length || playerData.money < (SEED_SLOT_COSTS[playerData.seedSlotsPurchased] || Infinity)} className="menu-primary disabled:cursor-not-allowed disabled:opacity-50">
                  {t(playerData.seedSlotsPurchased >= SEED_SLOT_COSTS.length ? "All slots purchased" : "Buy slot")}
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === "almanac" && (
          <AlmanacScreen
            playerData={playerData}
            category={almanacCategory}
            plantKey={almanacPlantKey}
            t={t}
            onCategoryChange={setAlmanacCategory}
            onPlantChange={setAlmanacPlantKey}
            onClose={() => {
              setPhase(almanacReturnPhase);
              if (almanacReturnPhase === "menu") setIsPaused(false);
            }}
            returnPhase={almanacReturnPhase}
          />
        )}

        {phase === "loadout" && currentLevel && (
          <div className="loadout-screen">
            <section className="loadout-plants">
              <div className="loadout-heading">
                <div>
                  <p className="loadout-kicker">{t("Prepare your defense")}</p>
                  <h2>{t(currentLevel.title)}</h2>
                  <p>{t(currentLevel.description)}</p>
                </div>
                <div className="loadout-heading-actions flex flex-wrap items-center gap-2">
                  <button type="button" onClick={restoreLastLoadout} disabled={lastLoadout.length === 0} className="text-button disabled:cursor-not-allowed disabled:opacity-50">{t("Reload last loadout")}</button>
                  <button type="button" onClick={() => setPhase("level-select")} className="text-button">{t("Back")}</button>
                  <div className="loadout-count">{selectedLoadout.length} / {playerData.seedBankSize}</div>
                </div>
              </div>
              <div className="plant-choice-grid">
                {playerData.unlockedPlants.map((plantKey) => {
                  const spec = PLANT_SPECS[plantKey];
                  const plantCost = getPlantCost(plantKey, currentLevel.isNight);
                  const selected = selectedLoadout.includes(plantKey);
                  const disabledByChallenge = requiredLoadoutPlants.length > 0 && !requiredLoadoutPlants.includes(plantKey);
                  return (
                    <button key={plantKey} type="button" onClick={() => toggleLoadoutPlant(plantKey)} disabled={disabledByChallenge} className={`plant-choice ${selected ? "selected" : ""} ${disabledByChallenge ? "unavailable" : ""}`} aria-pressed={selected}>
                      <div className="plant-choice-image"><img src={getPlantImage(plantKey)} alt="" /></div>
                      <div><h3>{t(spec.name)}</h3><p>{plantCost} {t("sun")}</p></div>
                      <span className="plant-choice-check">{selected ? "✓" : "+"}</span>
                    </button>
                  );
                })}
              </div>
              <div className="loadout-seed-preview" style={{ gridTemplateColumns: `repeat(${playerData.seedBankSize}, minmax(3rem, 4.5rem))` }}>
                {Array.from({ length: playerData.seedBankSize }).map((_, index) => {
                  const plantKey = selectedLoadout[index];
                  return plantKey
                    ? <button
                      key={`preview-${index}`}
                      type="button"
                      className="preview-slot filled"
                      aria-label={t("Remove {plant} from loadout", { plant: t(PLANT_SPECS[plantKey].name) })}
                      title={t("Remove {plant} from loadout", { plant: t(PLANT_SPECS[plantKey].name) })}
                      onClick={() => setSelectedLoadout((current) => current.filter((plant) => plant !== plantKey))}
                    >
                      <img src={getPlantImage(plantKey)} alt="" />
                    </button>
                    : <div key={`preview-${index}`} className="preview-slot" />;
                })}
              </div>
            </section>
            <aside className="loadout-zombies">
              <div className="loadout-heading"><div><p className="loadout-kicker">{t("Incoming threats")}</p><h2>{t("Zombies")}</h2></div><span className="zombie-count">{zombieTypes.length}</span></div>
              <div className="zombie-choice-list">
                {zombieTypes.map((zombieType) => {
                  const armorImage = getZombieArmorPreviewImage(zombieType);
                  return <div key={zombieType} className="zombie-choice"><div className="zombie-choice-art"><img src={getZombieImage(zombieType)} alt="" />{armorImage && <img src={armorImage} alt="" className={`zombie-choice-hat ${zombieType === "screenDoorZombie" ? "screen-door-choice-door" : zombieType === "footballZombie" ? "football-helmet-choice" : ""}`} />}</div><div><strong>{t(getZombieLabel(zombieType))}</strong></div></div>;
                })}
              </div>
            </aside>
            <button type="button" className="start-level-button" disabled={selectedLoadout.length === 0 || requiredLoadoutPlantSets.some((plantSet) => !plantSet.some((plant) => selectedLoadout.includes(plant)))} onClick={beginLevel}>{t("Start level")} <span>→</span></button>
          </div>
        )}

        {(phase === "playing" || phase === "complete") && (
          <div className="mt-6 space-y-4">
            <div className="game-toolbar">
              {!["conveyor", "wall-nut-bowling"].includes(currentLevel?.mode || "") && <div ref={sunCounterRef} className="sun-counter" aria-label={`${sun} ${t("sun")} ${t("available")}`}><img className="sun-token" src="/other/sun.webp" alt="" /> <strong>{sun}</strong></div>}
              {currentLevel?.conveyor && ["conveyor", "wall-nut-bowling"].includes(currentLevel.mode) ? (
                <div className={`conveyor-belt ${currentLevel.mode === "wall-nut-bowling" ? "wall-nut-bowling-conveyor" : ""}`} aria-label={t("Conveyor")}>
                  {conveyorCards.map((card) => <button
                    key={card.id}
                    type="button"
                    aria-label={t("Select {plant}", { plant: t(PLANT_SPECS[card.type].name) })}
                    aria-pressed={selectedConveyorCardId === card.id}
                    onClick={() => {
                      setSelectedPlant(card.type);
                      setSelectedConveyorCardId(card.id);
                      setShovelSelected(false);
                      setGloveSelected(false);
                      setMovingPlantId(null);
                    }}
                    className={`conveyor-card ${selectedConveyorCardId === card.id ? "selected" : ""}`}
                    style={{
                      left: `${card.x / (currentLevel.conveyor?.capacity || 6) * 100}%`,
                      width: `${100 / (currentLevel.conveyor?.capacity || 6)}%`,
                    }}
                  >
                    <img src={getPlantImage(card.type)} alt="" />
                  </button>)}
                </div>
              ) : !["conveyor", "wall-nut-bowling"].includes(currentLevel?.mode || "") ? <div className="seed-tray" aria-label={t("Seed packet selection")} style={{ gridTemplateColumns: `repeat(${playerData.seedBankSize}, minmax(3rem, 4.4rem))` }}>
                {selectedLoadout.map((plantKey) => {
                  const spec = PLANT_SPECS[plantKey];
                  const plantCost = getPlantCost(plantKey, currentLevel?.isNight ?? false);
                  const ready = plantReady[plantKey] <= gameTime;
                  const enoughSun = sun >= plantCost;
                  const disabled = !ready || !enoughSun;
                  const coolDown = Math.max(0, Math.ceil((plantReady[plantKey] - gameTime) / 1000));
                  return (
                    <button
                      key={plantKey}
                      type="button"
                      draggable={!disabled}
                      aria-label={`${t(spec.name)}, ${t("costs")} ${plantCost} ${t("sun")}`}
                      onClick={() => {
                        setSelectedPlant(plantKey);
                        setShovelSelected(false);
                        setGloveSelected(false);
                        setMovingPlantId(null);
                      }}
                      onDragStart={(event) => {
                        event.dataTransfer.effectAllowed = "copy";
                        setSelectedPlant(plantKey);
                        setShovelSelected(false);
                        setGloveSelected(false);
                        setMovingPlantId(null);
                      }}
                      className={`seed-slot ${selectedPlant === plantKey && !shovelSelected && !gloveSelected ? "selected" : ""} ${disabled ? "unavailable" : ""}`}
                    >
                      <img src={getPlantImage(spec.key)} alt="" />
                      <span>{plantCost}</span>
                      {!ready && <small>{coolDown}s</small>}
                    </button>
                  );
                })}
                {Array.from({ length: Math.max(0, playerData.seedBankSize - selectedLoadout.length) }).map((_, index) => <div key={`empty-${index}`} className="seed-slot empty" aria-hidden="true" />)}
              </div> : null}
              {!["conveyor", "wall-nut-bowling"].includes(currentLevel?.mode || "") && <button type="button" aria-label={t("Select shovel")} aria-keyshortcuts="1" onClick={selectShovel} className={`shovel-button ${shovelSelected ? "selected" : ""}`}><img src="/other/shovel.webp" alt="" /><kbd className="shortcut-hint">1</kbd></button>}
              {!["conveyor", "wall-nut-bowling"].includes(currentLevel?.mode || "") && playerData.gloveUnlocked && <button type="button" aria-label={t("Select glove")} aria-keyshortcuts="2" onClick={selectGlove} disabled={gloveReadyAt > gameTime} className={`shovel-button glove-button ${gloveSelected ? "selected" : ""} ${gloveReadyAt > gameTime ? "unavailable" : ""}`}><img src="/other/glove.webp" alt="" /><kbd className="shortcut-hint">2</kbd>{gloveReadyAt > gameTime && <small>{Math.ceil((gloveReadyAt - gameTime) / 1000)}s</small>}</button>}
              <button type="button" aria-label={t("Open pause menu")} aria-keyshortcuts="Escape" onClick={() => { playSound("openPauseMenu"); setIsPaused(true); }} className="settings-button">⚙<kbd className="shortcut-hint">Esc</kbd></button>
            </div>
            {currentLevel?.challenges && currentLevel.challenges.some((challenge) => challenge.type !== "usePlant") && (
              <div className="challenge-tags" aria-label={t("Level challenges")}>
                {currentLevel.challenges.map((challenge, index) => {
                  if (challenge.type === "usePlant") return null;
                  let label: ReactNode;
                  let valid = false;
                  if (challenge.type === "produceSun") {
                    valid = challengeProgress.sunProduced >= challenge.amount;
                    label = <>{challengeProgress.sunProduced} / {challenge.amount} <img src="/other/sun.webp" alt="" /></>;
                  } else if (challenge.type === "maxSunSpent") {
                    valid = challengeProgress.sunSpent <= challenge.amount;
                    label = <>{challengeProgress.sunSpent} / {challenge.amount} <img src="/other/sun.webp" alt="" /></>;
                  } else if (challenge.type === "maxPlantsLost") {
                    valid = challengeProgress.plantsLost <= challenge.amount;
                    const plantsLeft = Math.max(0, challenge.amount - challengeProgress.plantsLost);
                    label = <>{plantsLeft} {t("plants left")}</>;
                  } else if (challenge.type === "maxPlantsOnLawn") {
                    valid = plants.length <= challenge.amount;
                    label = <>{plants.length} / {challenge.amount} {t("plants")}</>;
                  } else {
                    const recentKills = challengeProgress.zombieKillCounts[index] || 0;
                    valid = challengeProgress.completedTimedKillChallenges.includes(index)
                      || recentKills >= challenge.count;
                    label = <>{recentKills} / {challenge.count} <img src="/zombie/basic-head.webp" alt="" /></>;
                  }
                  return <span key={`${challenge.type}-${index}`} className={`challenge-tag ${valid ? "valid" : ""}`}>{label}</span>;
                })}
              </div>
            )}

            <div className="lawn-frame rounded-3xl border border-slate-700 bg-slate-900/90 p-4 shadow-xl">
              <div
                className={`relative grid gap-0 bg-slate-950 p-1 sm:p-2 ${shovelSelected ? "shovel-cursor" : gloveSelected ? "glove-cursor" : ""}`}
                onPointerMove={(event) => setToolCursorPosition({ x: event.clientX, y: event.clientY })}
                onPointerUp={handleGloveBoardPointerUp}
                onPointerLeave={() => {
                  setToolCursorPosition(null);
                  setPlacementPreviewTile(null);
                }}
                onClick={startRewardlessTransition}
                style={{ gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))` }}
              >
                {grid.flat().map(({ row, col }) => {
                  const tilePlants = plants
                    .filter((item) => item.row === row && item.col === col)
                    .sort((first, second) => Number(!supportsPlantOnTop(first.type)) - Number(!supportsPlantOnTop(second.type)));
                  const statue = statues.find((item) => item.row === row && item.col === col);
                  const configuredTile = currentLevel?.tiles[row]?.[col] || "normal";
                  const tileType = statue?.type || configuredTile;
                  const tile = getTileDefinition(tileType);
                  const terrain = getTileDefinition(configuredTile);
                  const platformPlant = tilePlants.find((plant) => supportsPlantOnTop(plant.type));
                  const plantsAbovePlatform = tilePlants.filter((plant) => !supportsPlantOnTop(plant.type));
                  const waterPlacementAllowed = selectedPlant !== null
                    && terrain.water === true
                    && ((tilePlants.length === 0 && canPlantDirectlyOnWater(selectedPlant))
                      || (platformPlant && !supportsPlantOnTop(selectedPlant)
                        && plantsAbovePlatform.length <= 1));
                  const tileExplosionEffects = explosionEffects.filter((effect) =>
                    effect.row === row && Math.floor(effect.col) === col);
                  const isPlacementPreviewTile = placementPreviewTile?.row === row && placementPreviewTile.col === col;
                  const previewPlantTypes = isPlacementPreviewTile
                    ? gloveSelected && movingPlant
                      ? getGlovePreviewTypes(movingPlant, row, col)
                      : selectedPlant && !shovelSelected && !gloveSelected
                        ? getPlacementPreviewTypes(selectedPlant, row, col)
                        : []
                    : [];

                  return (
                    <button
                      key={tileKey(row, col)}
                      type="button"
                      onDragOver={(event) => {
                        event.preventDefault();
                        setPlacementPreviewTile({ row, col });
                      }}
                      onDragEnter={() => setPlacementPreviewTile({ row, col })}
                      onDrop={(event) => {
                        event.preventDefault();
                        handlePlacePlant(row, col);
                      }}
                      onPointerEnter={() => {
                        if ((selectedPlant && !shovelSelected && !gloveSelected) || (gloveSelected && movingPlant)) {
                          setPlacementPreviewTile({ row, col });
                        }
                      }}
                      onClick={(event) => {
                        if (gloveSelected || suppressNextTileClickRef.current) {
                          event.preventDefault();
                          suppressNextTileClickRef.current = false;
                          return;
                        }
                        handlePlacePlant(row, col);
                      }}
                      onPointerDown={(event) => {
                        if (gloveSelected) {
                          event.preventDefault();
                          handleGlovePointerDown(row, col);
                        }
                      }}
                      data-lawn-row={row}
                      data-lawn-col={col}
                      disabled={!(shovelSelected && tilePlants.length > 0) && (statue?.type === "crater" || Boolean(statue) && selectedPlant !== "graveBuster" || !terrain.water && !tile.canPlant && selectedPlant !== "graveBuster" && !waterPlacementAllowed) || currentLevel?.mode === "wall-nut-bowling" && col >= 3}
                      aria-label={t(tile.label || "Available lawn tile")}
                      className={`group relative min-h-16 overflow-visible p-2 text-left transition ${tile.className} ${currentLevel?.mode === "wall-nut-bowling" && col === 2 ? "bowling-boundary-tile" : ""}`}
                    >
                      {terrain.image && (
                        <img
                          src={terrain.image}
                          alt=""
                          aria-hidden="true"
                          draggable={false}
                          className={`pointer-events-none absolute inset-0 z-0 h-full w-full object-cover transition ${terrain.imageClassName || ""}`}
                        />
                      )}
                      {statue && (statue.type === "sunflowerStatue" || statue.type === "sunShroomStatue") && (
                        <div className="absolute inset-0 z-10 pointer-events-none">
                          <img src={statue.type === "sunShroomStatue" ? "/other/sun-shroom-statue.webp" : "/other/sunflower-statue.webp"} alt={t(statue.type === "sunShroomStatue" ? "Sun-shroom statue" : "Sunflower statue")} className="h-full w-full object-contain" />
                          {showDebugHealth && statue.hp !== undefined && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded bg-slate-950/80 px-1 text-[10px] text-white">{t("HP")}: {statue.hp}</span>}
                        </div>
                      )}
                      {statue?.type === "crater" && (
                        <div className="absolute inset-0 z-10 grid place-items-center pointer-events-none">
                          <Image src={statue.image || "/other/crater.webp"} alt={t("Crater")} width={128} height={128} className="h-[68%] w-[68%] object-contain" unoptimized />
                        </div>
                      )}
                      {statue?.type === "grave" && (
                        <div className="absolute inset-0 z-10 pointer-events-none">
                          <img src={statue.image} alt={t("Gravestone")} className="h-full w-full object-contain" />
                        </div>
                      )}
                      {tilePlants.map((tilePlant, plantIndex) => {
                        const spec = PLANT_SPECS[tilePlant.type];
                        const fusionTarget = tilePlant.id !== movingPlantId && (gloveSelected
                          ? Boolean(movingPlant && (movingPlant.row !== row || movingPlant.col !== col)
                            && gloveFusionSources.some((source) => canFusePlants(source.type, tilePlant.type)))
                          : !shovelSelected && selectedPlant !== null && canFusePlants(selectedPlant, tilePlant.type));
                        const stacked = tilePlants.length > 1 && tilePlants.every((item) => PLANT_SPECS[item.type].puffStack);
                        const offset = stacked
                          ? { left: `${(plantIndex % 2) * 50}%`, top: `${Math.floor(plantIndex / 2) * 50}%`, width: "50%", height: "50%" }
                          : spec.puffStack
                            ? { left: "25%", top: "25%", width: "50%", height: "50%" }
                            : { inset: 0, width: "100%", height: "100%" };
                        const sleeping = SLEEPING_PLANT_TYPES.includes(tilePlant.type)
                          && tilePlant.sleepingUntil && tilePlant.sleepingUntil > gameTime;
                        const nut = NUT_PLANT_TYPES.includes(tilePlant.type);
                        const stage = getPlantDamageStage(tilePlant.type, tilePlant.hp);
                        const bombFuse = tilePlant.type === "icebergLettuce" || tilePlant.type === "iceShroom" || tilePlant.type === "frozenCherry" || tilePlant.type === "miniIceShroom" ? (tilePlant.type === "miniIceShroom" ? 400 : ICEBERG_LETTUCE_FUSE_MS) : CHERRY_BOMB_FUSE_MS;
                        const growth = tilePlant.cherryBombExplodesAt
                          ? Math.min(1, Math.max(0, 1 - (tilePlant.cherryBombExplodesAt - gameTime) / bombFuse))
                          : 0;
                        const jumpProgress = tilePlant.jumpStartedAt ? Math.min(1, (gameTime - tilePlant.jumpStartedAt) / 700) : 0;
                        const graveBusterSink = tilePlant.type === "graveBuster" && tilePlant.obstacleDestroyAt
                          ? Math.min(1, Math.max(0, 1 - (tilePlant.obstacleDestroyAt - gameTime) / 5000))
                          : 0;
                        const sunShroomGrown = tilePlant.type === "sunShroom" && gameTime - tilePlant.plantedAt >= (spec.generationGrowthMs || 100000);
                        const isFumeAnimating = Boolean(spec.fumeAttack && tilePlant.fumeAnimatingUntil && tilePlant.fumeAnimatingUntil > gameTime);
                        return (
                          <div key={tilePlant.id} className={`plant-idle pointer-events-none absolute inset-0 z-10 h-full w-full text-xs text-lime-200 ${fusionTarget ? "plant-fusion-ready" : ""}`}>
                            <img
                              src={nut ? getNutDamageImage(tilePlant.type, stage) : getPlantImage(tilePlant.type)}
                              alt={t(spec.name)}
                              className={`absolute h-full w-full object-contain ${sleeping ? "plant-sprite-sleeping" : ""}`}
                              style={{
                                ...offset,
                                transform: tilePlant.type === "graveBuster"
                                  ? `translateY(${-30 + graveBusterSink * 25}%) scale(${1 - graveBusterSink * 0.1})`
                                  : sunShroomGrown ? "scale(2)"
                                    : isFumeAnimating ? "scale(0.85)" : tilePlant.jumpStartedAt
                                      ? `translate(${jumpProgress * 50}%, ${-4 * 0.25 * jumpProgress * (1 - jumpProgress) * 100}%) scale(0.85)`
                                      : tilePlant.cherryBombExplodesAt
                                        ? `scale(${0.75 + growth * 0.35})`
                                        : sleeping ? "scale(1.0, 0.72)"
                                          : stacked ? "scale(1.0)" : "scale(1.0)",
                                transition: `transform ${GAME_TICK_MS}ms ease-out, filter ${GAME_TICK_MS}ms ease-out`,
                              }}
                              onError={(event) => {
                                event.currentTarget.remove();
                                event.currentTarget.nextElementSibling?.classList.remove("hidden");
                                event.currentTarget.parentElement?.querySelector("[data-image-debug-health]")?.classList.add("hidden");
                              }}
                            />
                            {sleeping && plantIndex === 0 && <span className="plant-sleeping-indicator" aria-label={t("Sleeping")}>Zzz</span>}
                            <div className="relative z-10 hidden h-full w-full flex-col justify-between border border-lime-500/20 bg-lime-500/10 p-2">
                              <span>{t(spec.name)}</span>
                              {showDebugHealth && <span className="text-[11px] text-slate-200">{t("HP")}: {tilePlant.hp}</span>}
                            </div>
                            {showDebugHealth && <span data-image-debug-health className="absolute bottom-0 left-1/2 z-10 -translate-x-1/2 text-[11px] text-slate-200">{tilePlant.hp}</span>}
                          </div>
                        );
                      })}
                      {previewPlantTypes.map((plantType, previewIndex) => {
                        const stackedPreview = previewPlantTypes.length > 1;
                        const previewStyle: CSSProperties = stackedPreview
                          ? {
                            left: `${(previewIndex % 2) * 50}%`,
                            top: `${Math.floor(previewIndex / 2) * 50}%`,
                            width: "50%",
                            height: "50%",
                          }
                          : { inset: "5%", width: "90%", height: "90%" };
                        return (
                          <img
                            key={`placement-preview-${plantType}-${previewIndex}`}
                            src={getPlantImage(plantType)}
                            alt=""
                            aria-hidden="true"
                            draggable={false}
                            className="pointer-events-none absolute z-30 object-contain opacity-55 drop-shadow-lg"
                            style={previewStyle}
                          />
                        );
                      })}
                      {tileExplosionEffects.flatMap((effect) => effect.particles.map((particle) => (
                        <img
                          key={`${effect.id}-${particle.id}`}
                          src="/plants/cherry-explosion.webp"
                          alt=""
                          aria-hidden="true"
                          className="absolute z-20 pointer-events-none cherry-explosion-particle"
                          style={{
                            left: `${((effect.col - col) + particle.offsetX) * 100}%`,
                            top: `${50 + particle.offsetY * 100}%`,
                            width: "150%",
                            height: "150%",
                            "--explosion-drift-x": `${particle.driftX / 1.5 * 100}%`,
                            "--explosion-drift-y": `${particle.driftY / 1.5 * 100}%`,
                            "--explosion-rotation": `${particle.rotation}deg`,
                            animationDelay: `${particle.delayMs}ms`,
                          } as CSSProperties}
                        />
                      )))}
                    </button>
                  );
                })}

                {bowlingNuts.map((nut) => {
                  const xRatio = nut.x / gridCols;
                  const yRatio = nut.y / gridRows;
                  return <img
                    key={nut.id}
                    src={getPlantImage(nut.type)}
                    alt=""
                    aria-hidden="true"
                    className="bowling-nut absolute z-20 h-14 w-14 object-contain"
                    style={{
                      left: `${xRatio * 100}%`,
                      top: `${yRatio * 100}%`,
                      transition: `left ${GAME_TICK_MS}ms linear, top ${GAME_TICK_MS}ms linear`,
                    }}
                  />;
                })}

                {introTextIndex !== null && currentLevel?.introTexts?.[introTextIndex] && (
                  <div className="lawn-intro-overlay" role="status" aria-live="polite">
                    <p>{t(currentLevel?.introTexts?.[introTextIndex] || "")}</p>
                  </div>
                )}

                {readyCountdownIndex !== null && (
                  <div className="lawn-countdown-overlay" role="status" aria-live="assertive">
                    <img
                      src={`/other/${["ready", "set", "plant"][readyCountdownIndex]}.webp`}
                      alt={t(["Ready", "Set", "Plant"][readyCountdownIndex])}
                    />
                  </div>
                )}

                {isDefensePlanning && <div className="defense-planning-control"><button type="button" onClick={startDefense}>{t("Start waves")} <span>→</span></button></div>}

                {suns.map((sunDrop) => (
                  <button
                    key={sunDrop.id}
                    type="button"
                    aria-label={t("Collect {amount} sun", { amount: sunDrop.value })}
                    onMouseEnter={(event) => collectSun(sunDrop.id, event.currentTarget)}
                    onFocus={(event) => collectSun(sunDrop.id, event.currentTarget)}
                    className={`absolute z-20 -translate-x-1/2 -translate-y-1/2 transition hover:scale-110 ${sunDrop.expiresAt - gameTime > 0 && sunDrop.expiresAt - gameTime <= 5000 ? "animate-pulse" : ""}`}
                    style={{
                      left: `${(sunDrop.x / gridCols) * 100}%`,
                      top: `${(sunDrop.y / gridRows) * 100}%`,
                      transition: `left ${GAME_TICK_MS}ms linear, top ${GAME_TICK_MS}ms linear, transform 150ms ease-out`,
                    }}
                  >
                    <img
                      src="/other/sun.webp"
                      alt=""
                      className="sun-token block object-contain drop-shadow-lg"
                      style={{
                        width: `${24 + sunDrop.value * 0.36}px`,
                        height: `${24 + sunDrop.value * 0.36}px`,
                      }}
                    />
                  </button>
                ))}

                {coins.map((coin) => (
                  <button
                    key={coin.id}
                    type="button"
                    aria-label={t("Collect ${amount}", { amount: coin.value })}
                    onMouseEnter={(event) => collectCoin(coin.id, event.currentTarget)}
                    onFocus={(event) => collectCoin(coin.id, event.currentTarget)}
                    className="absolute z-20 -translate-x-1/2 -translate-y-1/2 transition hover:scale-110"
                    style={{
                      left: `${(coin.x / gridCols) * 100}%`,
                      top: `${(coin.y / gridRows) * 100}%`,
                    }}
                  >
                    <img src={coin.image} alt="" className="h-9 w-9 object-contain drop-shadow-lg" />
                  </button>
                ))}

                {rewardDrop && (
                  <button
                    type="button"
                    aria-label={rewardDrop.kind === "money" ? t("Collect ${amount}", { amount: rewardDrop.value || 0 }) : t("Collect level reward")}
                    onClick={collectReward}
                    className={`reward-drop reward-${rewardDrop.kind} reward-${rewardAnimation}`}
                    style={{
                      left: `${(rewardDrop.x / gridCols) * 100}%`,
                      top: `${(rewardDrop.y / gridRows) * 100}%`,
                    }}
                  >
                    <span className="reward-card">
                      <img
                        src={rewardDrop.kind === "money"
                          ? rewardDrop.image || "/other/money-bag.webp"
                          : rewardDrop.kind === "glove"
                            ? "/other/glove.webp"
                            : getPlantImage(rewardDrop.plantKey || "peaShooter")}
                        alt=""
                        className="reward-art"
                      />
                      {rewardDrop.kind === "money" && <strong>${rewardDrop.value}</strong>}
                    </span>
                    {rewardDrop.kind === "money" && rewardAnimation === "coins" && (
                      <span className="reward-coin-burst" aria-hidden="true">
                        {Array.from({ length: 8 }).map((_, index) => <img key={index} src="/other/gold-coin.webp" alt="" className="reward-coin" />)}
                      </span>
                    )}
                  </button>
                )}

                <div
                  className="pointer-events-none absolute inset-1 z-[5] grid gap-0 overflow-visible sm:inset-2"
                  aria-hidden="true"
                  style={{
                    gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${gridRows}, minmax(4rem, 1fr))`,
                  }}
                >
                  {projectiles.filter((projectile) => {
                    const visualY = projectile.visualY ?? projectile.row + PLANT_PROJECTILE_Y_OFFSET;
                    return (!projectile.launchAt || gameTime >= projectile.launchAt)
                      && projectile.x >= 0 && projectile.x < gridCols && visualY >= 0 && visualY < gridRows;
                  }).map((projectile) => {
                    const visualY = projectile.visualY ?? projectile.row + PLANT_PROJECTILE_Y_OFFSET;
                    const xRatio = projectile.x / gridCols;
                    const yRatio = visualY / gridRows;
                    return (
                      <img
                        key={projectile.id}
                        src={projectile.image || "/plants/projectile-pea.webp"}
                        alt=""
                        className="absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 object-contain"
                        style={{
                          left: `${xRatio * 100}%`,
                          top: `${yRatio * 100}%`,
                          width: `${projectile.sizePx || 20}px`,
                          height: `${projectile.sizePx || 20}px`,
                          filter: projectile.visualFilter,
                          transition: `left ${GAME_TICK_MS}ms linear, top ${GAME_TICK_MS}ms linear`,
                        }}
                      />
                    );
                  })}
                </div>

                {/* Zombie overlay: render zombies absolutely so they can move smoothly (fractional x) */}
                {zombies.map((z) => {
                  const isDead = z.hp <= 0;
                  const terrainType = currentLevel?.tiles[z.row]?.[Math.floor(z.x)];
                  const isInWater = terrainType !== undefined && getTileDefinition(terrainType).water === true;
                  const armorImage = isDead ? null : getZombieArmorImage(z.type, z.armor, z.armorBrokenAt, gameTime);
                  const armorIsFalling = Boolean(z.armorBrokenAt && gameTime - z.armorBrokenAt < 2000);
                  const vaultProgress = z.poleVaultStartedAt !== undefined && z.poleVaultingUntil
                    ? Math.min(1, Math.max(0, (gameTime - z.poleVaultStartedAt) / 2000))
                    : 0;
                  const vaultLift = 4 * 0.85 * vaultProgress * (1 - vaultProgress);
                  const zombieImage = z.type === "poleVaulting" && z.poleVaulted
                    ? "/zombie/pole_vaulting_zombie-2.webp"
                    : z.type === "wallNutZombie"
                      ? z.hp <= 700 ? "/zombie/wall-nut-zombie-heavely-damaged.webp" : z.hp <= 1300 ? "/zombie/wall-nut-zombie-damaged.webp" : getZombieImage(z.type)
                      : z.type === "gargantuar" && z.hp <= ZOMBIE_SPECS.gargantuar.hp / 2
                        ? "/zombie/damaged-gargantuar.webp"
                      : getZombieImage(z.type);
                  return (
                    <div
                      key={z.id}
                      className={`absolute z-10 pointer-events-none ${z.hypnotized ? "zombie-hypnotized" : ""} ${z.frozenUntil && z.frozenUntil > gameTime ? "zombie-frozen" : ""}`}
                      style={{
                        left: `${(z.x / gridCols) * 100}%`,
                        top: `${(((z.visualY ?? z.row + (z.type === "gargantuar" || z.type === "horseman" ? 0.05 : 0.5)) - vaultLift) / gridRows) * 100}%`,
                        transform: "translate(-50%, -50%)",
                        transition: `left ${GAME_TICK_MS}ms linear, top ${GAME_TICK_MS}ms linear`,
                      }}
                    >
                      <div
                        className={`relative ${z.type === "gargantuar" || z.type === "horseman" ? "h-32 w-32" : z.type === "poleVaulting" ? "h-28 w-28" : z.type === "imp" ? "h-16 w-16" : "h-20 w-20"} ${isDead ? "zombie-death" : ""}`}
                        style={isDead
                          ? { "--zombie-death-scale": z.hypnotizedVisualScale || 1 } as CSSProperties
                          : { transform: `scale(${z.hypnotizedVisualScale || 1})`, transformOrigin: "bottom center" }}
                        onAnimationEnd={(event) => {
                          if (isDead && event.target === event.currentTarget) {
                            setZombiesState(zombiesRef.current.filter((zombie) => zombie.id !== z.id));
                          }
                        }}
                      >
                        <div
                          className="absolute inset-0"
                          style={isInWater ? { clipPath: "inset(0 0 40% 0)", transform: "translateY(40%)" } : undefined}
                        >
                          <img src={zombieImage} alt={t(getZombieLabel(z.type))} className="absolute inset-0 h-full w-full origin-bottom object-contain" />
                          {armorImage && (
                            <span
                              className={`absolute origin-bottom ${z.type === "screenDoorZombie" ? "zombie-screen-door" : ""}`}
                              style={z.type === "screenDoorZombie"
                                ? {
                                  width: "62%",
                                  height: "76%",
                                  left: z.hypnotized ? "82%" : "18%",
                                  top: "16%",
                                  transform: `translateX(-50%)${z.hypnotized ? " scaleX(-1)" : ""}`,
                                }
                                : z.type === "footballZombie"
                                  ? {
                                    width: "50%",
                                    height: "50%",
                                    left: "40%",
                                    top: "-2%",
                                    transform: `translateX(-50%)${z.hypnotized ? " scaleX(-1)" : ""}`,
                                  }
                                  : {
                                    width: "45%",
                                    height: "45%",
                                    left: z.hypnotized ? "62%" : "38%",
                                    top: "-28%",
                                    transform: `translateX(-50%)${z.hypnotized ? " scaleX(-1)" : ""}`,
                                  }}
                            >
                              <img src={armorImage} alt="" className={`absolute inset-0 h-full w-full origin-bottom object-contain ${armorIsFalling ? "zombie-armor-falling" : ""}`} />
                            </span>
                          )}
                        </div>
                      </div>
                      {showDebugHealth && !isDead && <div className="mt-1 text-[10px] text-white text-center bg-rose-500/80 rounded-full px-2 py-0.5">{t("HP")}: {z.hp}{z.armor > 0 ? ` | ${t("A")}: ${z.armor}` : ""}</div>}
                    </div>
                  );
                })}

                {zombieProjectiles.map((projectile) => (
                  <div
                    key={projectile.id}
                    className="absolute pointer-events-none"
                    style={{
                      left: `${(projectile.x / gridCols) * 100}%`,
                      top: `${((projectile.row + 0.3) / gridRows) * 100}%`,
                      transform: "translate(-50%, -50%)",
                      transition: `left ${GAME_TICK_MS}ms linear`,
                    }}
                  >
                    <img src="/plants/projectile-pea.webp" alt="" className={`block h-5 w-5 object-contain ${projectile.hypnotized ? "" : "-scale-x-100"}`} />
                  </div>
                ))}

                {showBossWaveWarning && (
                  <div className="boss-wave-warning" aria-hidden="true">
                    <img src="/other/wave-text.webp" alt="" />
                  </div>
                )}
              </div>
            </div>

            <div className="wave-status-row">
              <div ref={coinBalanceRef} className="coin-balance" aria-label={t("Player money: ${amount}", { amount: playerData.money })}>
                <img src="/other/silver-coin.webp" alt="" />
                <strong>{playerData.money}</strong>
                <span>$</span>
              </div>
              <div className="wave-progress" aria-label={t("Wave progress: {completed} of {total} waves spawned", { completed: completedWaveCount, total: waveProgressSegments.length })}>
                <div className="wave-progress-label"><span>{t("Wave progress")}</span><span>{completedWaveCount} / {waveProgressSegments.length} {t("waves")}</span></div>
                <div className="wave-progress-track">
                  {waveProgressSegments.map((segment, index) => (
                    <div key={`wave-${index}`} className="wave-progress-segment" aria-label={`${segment.isBoss ? `${t("Boss")} ` : ""}${t("wave")} ${index + 1}`}>
                      <div className={`wave-progress-segment-fill ${segment.isBoss ? "boss" : ""}`} style={{ width: `${segment.progress}%` }} />
                    </div>
                  ))}
                </div>
                <p>{waveStageLabel}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {pickupAnimations.map((pickup) => (
        <img
          key={pickup.id}
          src={pickup.image}
          alt=""
          aria-hidden="true"
          className={`pickup-animation ${pickup.kind}-pickup-animation`}
          style={{
            left: pickup.startX,
            top: pickup.startY,
            "--coin-delta-x": `${pickup.deltaX}px`,
            "--coin-delta-y": `${pickup.deltaY}px`,
          } as CSSProperties}
        />
      ))}

      {challengeBriefingOpen && phase === "playing" && currentLevel?.challenges?.length && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4" role="dialog" aria-modal="true" aria-labelledby="challenge-briefing-title">
          <section className="challenge-briefing">
            <p className="loadout-kicker">{t("Mission objectives")}</p>
            <h2 id="challenge-briefing-title">{t(currentLevel.title)} {t("challenges")}</h2>
            <ul>
              {currentLevel.challenges.map((challenge, index) => <li key={`${challenge.type}-${index}`}>{describeChallenge(challenge, playerData.language)}</li>)}
            </ul>
            <button type="button" className="start-level-button" onClick={startChallengeCountdown}>{t("Start level")} <span>→</span></button>
          </section>
        </div>
      )}

      {isPaused && phase === "playing" && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4">
          <div className="pause-menu">
            <h2>{t("Paused")}</h2>
            <button type="button" onClick={() => { setShowSettings(false); setIsPaused(false); }}>{t("Resume")}</button>
            <button type="button" onClick={() => { playSound("openTab"); setShowSettings(true); }}>{t("Settings")}</button>
            <button type="button" onClick={() => openAlmanac("playing")}><img src="/other/almanac.webp" alt="" /> {t("Almanac")}</button>
            <button type="button" onClick={() => currentLevelRef.current && startLevel(currentLevelRef.current.id)}>{t("Restart level")}</button>
            <button type="button" onClick={returnToMenu}>{t("Return to main menu")}</button>
          </div>
        </div>
      )}

      {(isPaused && showSettings && phase === "playing") || showMenuSettings ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4" role="dialog" aria-modal="true" aria-labelledby="settings-title">
          <div className="pause-menu settings-menu">
            <h2 id="settings-title">{t("Settings")}</h2>
            <label className="music-volume-control">
              <span>{t("Music volume")}</span>
              <strong>{Math.round(musicVolume * 100)}%</strong>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={musicVolume}
                aria-label={t("Music volume")}
                onChange={(event) => updateMusicVolume(Number(event.currentTarget.value))}
              />
            </label>
            <label className="music-volume-control">
              <span>{t("Sound effects volume")}</span>
              <strong>{Math.round(soundVolume * 100)}%</strong>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={soundVolume}
                aria-label={t("Sound effects volume")}
                onChange={(event) => updateSoundVolume(Number(event.currentTarget.value))}
              />
            </label>
            <button
              type="button"
              onClick={() => {
                if (showMenuSettings) setShowMenuSettings(false);
                else setShowSettings(false);
              }}
            >
              {t(showMenuSettings ? "Back to main menu" : "Back to pause menu")}
            </button>
          </div>
        </div>
      ) : null}

      {showPlayerDataTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4" role="dialog" aria-modal="true" aria-labelledby="player-data-title">
          <div className="pause-menu settings-menu">
            <h2 id="player-data-title">{t("Player Data")}</h2>
            <p>{t("Export a backup of your progress or import a saved player data file.")}</p>
            <button type="button" onClick={exportPlayerData}>{t("Export Player Data")}</button>
            <button type="button" onClick={() => playerDataFileInputRef.current?.click()}>{t("Import Player Data")}</button>
            <input
              ref={playerDataFileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={importPlayerData}
            />
            <p className="min-h-6 text-sm text-amber-200" role="status" aria-live="polite">{playerDataTransferMessage}</p>
            <button type="button" onClick={() => setShowPlayerDataTransfer(false)}>{t("Back to main menu")}</button>
          </div>
        </div>
      )}

      {(rewardlessTransition || (rewardDrop && (rewardAnimation === "unlocking" || rewardAnimation === "transition"))) && (
        <div className={`reward-white-overlay reward-overlay-${rewardlessTransition ? "empty" : rewardAnimation}`} aria-hidden="true" />
      )}
      {toolCursorPosition && (shovelSelected || gloveSelected) && (
        <>
          {gloveSelected && movingPlant && (
            <img
              src={getNutDamageImage(movingPlant.type, getPlantDamageStage(movingPlant.type, movingPlant.hp))}
              alt=""
              aria-hidden="true"
              className={`tool-cursor-plant ${SLEEPING_PLANT_TYPES.includes(movingPlant.type)
                && movingPlant.sleepingUntil && movingPlant.sleepingUntil > gameTime ? "plant-sprite-sleeping" : ""}`}
              style={{
                left: toolCursorPosition.x,
                top: toolCursorPosition.y,
                transform: `translate(0, -100%)${SLEEPING_PLANT_TYPES.includes(movingPlant.type)
                  && movingPlant.sleepingUntil && movingPlant.sleepingUntil > gameTime ? " scaleY(0.72)" : ""}`,
                transformOrigin: "bottom left",
              }}
            />
          )}
          <img
            src={shovelSelected ? "/other/shovel.webp" : "/other/glove.webp"}
            alt=""
            aria-hidden="true"
            className={`tool-cursor-image ${gloveSelected ? "tool-cursor-glove" : "tool-cursor-shovel"}`}
            style={{ left: toolCursorPosition.x, top: toolCursorPosition.y }}
          />
        </>
      )}

      {gameOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8">
          <div className="w-full max-w-xl rounded-3xl border border-rose-400 bg-slate-900/95 p-8 text-center shadow-2xl">
            <h2 className="text-3xl font-semibold text-white">{t("Game Over")}</h2>
            <p className="mt-4 text-slate-300">{gameOverMessage === "A zombie reached your house. Try again!" ? t(gameOverMessage) : gameOverMessage}</p>
            <div className="mt-6 flex justify-center gap-4">
              <button
                type="button"
                onClick={() => {
                  // retry same level
                  if (currentLevelRef.current) startLevel(currentLevelRef.current.id);
                }}
                className="inline-flex rounded-full bg-rose-500 px-6 py-3 text-lg font-semibold text-slate-950 transition hover:bg-rose-400"
              >
                {t("Retry Level")}
              </button>
              <button
                type="button"
                onClick={() => returnToMenu()}
                className="inline-flex rounded-full bg-slate-700 px-6 py-3 text-lg font-semibold text-white transition hover:bg-slate-600"
              >
                {t("Main Menu")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
