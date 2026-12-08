export type BasePlantTypeKey = "sunflower" | "peaShooter" | "wallNut" | "chomper" | "cherryBomb" | "icebergLettuce" | "puffShroom" | "fumeShroom" | "hypnoShroom" | "graveBuster" | "doomShroom" | "lilyPad";
export type FusionPlantTypeKey = "peanut" | "sunNut" | "tallNut" | "chompNut" | "explodeONut" | "twinSunflower" | "sunBomb" | "sunChomper" | "sunshooter" | "repeater" | "chompShooter" | "cherryBomber" | "cherryChomper" | "frozenCherry" | "snowPeashooter" | "frostNut" | "sunShroom" | "nibbleShroom" | "peaShroom" | "miniNutShroom" | "miniIceShroom" | "miniHypnoShroom" | "brightShroom" | "gluttonShroom" | "triggerShroom" | "rushShroom" | "fumeNut" | "frostShroom" | "perfumeShroom" | "gloomShroom" | "hypnoChomper" | "hypnoNut" | "hypnoPea" | "cryonicShroom" | "catalystShroom" | "empressShroom" | "iceChomper" | "chomperMaw" | "iceShroom" | "doomflower" | "doomPeaShooter" | "doomChomper" | "doomNut" | "blackCherryBomb" | "apocalypseShroom" | "miniDoomShroom" | "falloutShroom" | "curseShroom";
export type PlantTypeKey = BasePlantTypeKey | FusionPlantTypeKey;
export type LevelCategory = "day" | "night" | "pool" | "fog" | "roof" | "mini-game";
export type Difficulty = "easy" | "normal" | "hard" | "impossible";
export type LevelMode = "standard" | "prepare-defense" | "conveyor" | "wall-nut-bowling";
export type GamePhase = "menu" | "category-select" | "level-select" | "shop" | "almanac" | "credits" | "language-settings" | "loadout" | "playing" | "complete";
export type LevelChallenge =
  | { type: "produceSun"; amount: number }
  | { type: "maxSunSpent"; amount: number }
  | { type: "maxPlantsLost"; amount: number }
  | { type: "maxPlantsOnLawn"; amount: number }
  | { type: "usePlant"; plants: BasePlantTypeKey[] }
  | { type: "killZombiesWithin"; count: number; seconds: number };

export interface PlayerStatistics {
  plantsPlanted: number;
  plantsDug: number;
  plantsMoved: number;
  plantsDied: number;
  damageDealt: number;
  damageTaken: number;
  sunCollected: number;
  sunProduced: number;
  sunSpent: number;
  zombiesDefeated: number;
}
import type { TerrainTileType, TileObjectType } from "./tiles";

export interface TileObjectPlacement {
  row: number;
  col: number;
  type: TileObjectType;
}

export interface LevelReward {
  money?: number;
  unlockPlants?: BasePlantTypeKey[];
  glove?: boolean;
}

export interface LevelConfig {
  id: number;
  mode: LevelMode;
  conveyor?: ConveyorConfig;
  category: LevelCategory;
  isNight: boolean;
  unlockAfterLevelId?: number;
  title: string;
  description: string;
  introTexts?: string[];
  challenges?: LevelChallenge[];
  backgroundImage?: string;
  musicTrack?: string;
  preWaveCount: number;
  wave1Count: number;
  midCount: number;
  wave2Count: number;
  initialSun: number;
  initialDelayMs: number;
  regularSpawnIntervalMs: number;
  betweenWaveDelayMs: number;
  waveSpawnIntervalMs: number;
  skySunIntervalMs?: number;
  gloveRechargeMs: number;
  reward?: LevelReward;
  tiles: TerrainTileType[][];
  tileObjects: TileObjectPlacement[];
}

export interface ConveyorConfig {
  spawnIntervalMs: number;
  capacity?: number;
  plants: Array<{
    type: PlantTypeKey;
    chance: number;
    maxCount: number;
  }>;
}

export interface PlantSpec {
  key: PlantTypeKey;
  name: string;
  hp: number;
  cost: number;
  dayCost?: number;
  nightPlant?: boolean;
  rechargeMs: number;
  summary: string;
  damage?: number;
  generateAmount?: number;
  generateMs?: number;
  firstBurstMs?: number;
  shootMs?: number;
  fusionOf?: [BasePlantTypeKey, BasePlantTypeKey];
  pierces?: boolean;
  regeneration?: number;
  explosionOnDamageStage?: boolean;
  damageStep?: number;
  explosionDamage?: number;
  explosionRadius?: number;
  explosionLeavesCrater?: boolean;
  fuseOnPlant?: boolean;
  projectileImage?: string;
  projectileDamage?: number;
  projectileBlastDamage?: number;
  projectileBlastRadius?: number;
  projectileSunOnKill?: number;
  bonusSunOnEat?: number;
  shotsPerBurst?: number;
  shotDelayMs?: number;
  fireRateMultiplier?: number;
  eatProjectileCount?: number;
  eatProjectileDamage?: number;
  eatProjectileImage?: string;
  eatExplosionDamage?: number;
  eatExplosionRadius?: number;
  eatExplosionOffsetX?: number;
  eatExplosionLeavesCrater?: boolean;
  freezeDurationMs?: number;
  freezeOnContact?: boolean;
  freezeOnHit?: boolean;
  triggerExplosion?: boolean;
  blocksPoleVault?: boolean;
  plantImage?: string;
  puffStack?: boolean;
  projectileRange?: number;
  fumeAttackRange?: number;
  fumeAttackRadius?: number;
  fumeAttack?: boolean;
  fumeBlastDamage?: number;
  fumeFreezeDurationMs?: number;
  fumeSporeImage?: string;
  fumeSporeFilter?: string;
  animationDurationMs?: number;
  generationGrowthMs?: number;
  generationGrowthAmount?: number;
  hypnotizeChance?: number;
  hypnotizedHpMultiplier?: number;
  hypnotizedVisualScale?: number;
  hypnotizeOnBite?: boolean;
  hypnotizeOnEat?: boolean;
  hypnotizeFreezes?: boolean;
  deathExplosionOnHypnotize?: boolean;
  hypnotizeExplosionDamage?: number;
  hypnotizeExplosionRadius?: number;
  hypnotizeExplosionLeavesCrater?: boolean;
  spawnedHypnotizedZombieMs?: number;
  eatHpLimit?: number;
  eatOnce?: boolean;
  jumpAttack?: boolean;
  attackFreezeDurationMs?: number;
  freezeAllZombies?: boolean;
  waveDelayMs?: number;
  deathExplosionDamage?: number;
  deathExplosionRadius?: number;
  deathExplosionTargetOnly?: boolean;
  deathExplosionLeavesCrater?: boolean;
  waterOnly?: boolean;
  aquatic?: boolean;
  hovering?: boolean;
  supportsPlantOnTop?: boolean;
}

export interface PlantInstance {
  id: string;
  type: PlantTypeKey;
  row: number;
  col: number;
  hp: number;
  plantedAt: number;
  nextSunAt?: number;
  nextShotAt?: number;
  lastContactAt?: number;
  sleepingUntil?: number;
  cherryBombExplodesAt?: number;
  sunIntervalMs?: number; // randomized sun generation interval
  shootIntervalMs?: number; // randomized attack interval
  sunNutDamageProgress?: number;
  sunshooterShotCount?: number;
  hasGrown?: boolean;
  pendingShots?: number;
  nextPendingShotAt?: number;
  nextSunValue?: number;
  obstacleDestroyAt?: number;
  jumpStartedAt?: number;
  jumpTargetX?: number;
  hasEaten?: boolean;
  nextAnimationShotAt?: number;
  fumeAnimatingUntil?: number;
  jumpAttack?: boolean;
  jumpHitZombieIds?: string[];
}

export interface StatueInstance {
  id: string;
  row: number;
  col: number;
  type: "sunflowerStatue" | "sunShroomStatue" | "grave" | "crater";
  hp?: number;
  image?: string;
}

export interface ZombieInstance {
  id: string;
  row: number;
  col: number;
  x: number;
  hp: number;
  armor: number;
  lastMoveAt: number;
  lastAttackAt: number;
  isWave: boolean;
  spawnedAt: number;
  type: string;
  elephantSmashedPlant?: boolean;
  deathStartedAt?: number;
  armorBrokenAt?: number;
  contactStartedAt?: number;
  sunOnKill?: number;
  nextShotAt?: number;
  poleVaulted?: boolean;
  poleVaultingUntil?: number;
  poleVaultStartedAt?: number;
  poleVaultStartX?: number;
  poleVaultTargetX?: number;
  frozenUntil?: number;
  hypnotized?: boolean;
  hypnotizedHpMultiplier?: number;
  hypnotizedStatMultiplier?: number;
  hypnotizedVisualScale?: number;
  hypnoDeathExplosion?: boolean;
  freezingAttacks?: boolean;
  ignoredPlantIds?: string[];
  nextAttackTargetId?: string;
  visualY?: number;
}

export interface Projectile {
  id: string;
  row: number;
  x: number;
  damage: number;
  pierces: boolean;
  hitZombieIds?: string[];
  image?: string;
  blastDamage?: number;
  blastRadius?: number;
  sunOnKill?: number;
  sunOnHit?: number;
  sizePx?: number;
  impactExplosionSound?: "cherryBombExplosion" | "doomshroomExplosion" | "icebergLettuceExplosion";
  launchAt?: number;
  freezeDurationMs?: number;
  maxX?: number;
  visualOnly?: boolean;
  speedPerTick?: number;
  speedXPerTick?: number;
  speedYPerTick?: number;
  visualY?: number;
  originX?: number;
  originY?: number;
  maxDistance?: number;
  expiresAt?: number;
  hypnotizeChance?: number;
  visualFilter?: string;
}

export interface SunInstance {
  id: string;
  row: number;
  x: number;
  y: number;
  value: number;
  expiresAt: number;
  startX?: number;
  targetX?: number;
  startY?: number;
  peakY?: number;
  targetY?: number;
  fallSpeedTilesPerMs?: number;
  launchAt?: number;
  velocityY?: number;
  gravity?: number;
  arcDurationMs?: number;
  risingFrom?: number;
  risingUntil?: number;
  fallingUntil?: number;
}

export interface CoinInstance {
  id: string;
  row: number;
  x: number;
  y: number;
  value: number;
  image: string;
  expiresAt: number;
}

export interface ZombieProjectile {
  id: string;
  row: number;
  x: number;
  damage: number;
  direction: -1 | 1;
  hypnotized?: boolean;
}
