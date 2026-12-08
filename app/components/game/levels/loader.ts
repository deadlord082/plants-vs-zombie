import type { LevelConfig } from "../types";
import type { CompiledLevelConfig, LevelDefinition, ZombieSpawn } from "./types";
import { INITIAL_SUN, PLANT_SPECS } from "../constants";

const validateTileMap = (tiles: LevelDefinition["tiles"], levelId: number) => {
  const width = tiles[0]?.length || 0;
  if (width === 0 || tiles.some((row) => row.length !== width)) {
    throw new Error(`Level ${levelId} must define a non-empty rectangular tile map.`);
  }
};

const validateTileObjects = (def: LevelDefinition) => {
  const rows = def.tiles.length;
  const cols = def.tiles[0]?.length || 0;
  const occupied = new Set<string>();
  for (const object of def.tileObjects || []) {
    if (!Number.isInteger(object.row) || !Number.isInteger(object.col)
      || object.row < 0 || object.row >= rows || object.col < 0 || object.col >= cols) {
      throw new Error(`Level ${def.id} tile object is outside the tile map.`);
    }
    const key = `${object.row}-${object.col}`;
    if (occupied.has(key)) {
      throw new Error(`Level ${def.id} has multiple tile objects at ${key}.`);
    }
    occupied.add(key);
  }
};

/**
 * Compiles a level definition into a game-usable format
 */
export function compileLevelDefinition(def: LevelDefinition): CompiledLevelConfig {
  validateTileMap(def.tiles, def.id);
  validateTileObjects(def);
  const mode = def.mode || "standard";
  if (def.initialSun !== undefined && (!Number.isInteger(def.initialSun) || def.initialSun < 0)) {
    throw new Error(`Level ${def.id} initialSun must be a non-negative integer.`);
  }
  if ((mode === "conveyor" || mode === "wall-nut-bowling") && !def.conveyor) {
    throw new Error(`Level ${def.id} requires conveyor configuration for ${mode} mode.`);
  }
  if (def.conveyor) {
    if (!Number.isInteger(def.conveyor.spawnIntervalMs) || def.conveyor.spawnIntervalMs <= 0) {
      throw new Error(`Level ${def.id} conveyor spawnIntervalMs must be a positive integer.`);
    }
    if (def.conveyor.capacity !== undefined && (!Number.isInteger(def.conveyor.capacity) || def.conveyor.capacity < 1)) {
      throw new Error(`Level ${def.id} conveyor capacity must be a positive integer.`);
    }
    const totalChance = def.conveyor.plants.reduce((total, plant) => total + plant.chance, 0);
    if (def.conveyor.plants.length === 0 || def.conveyor.plants.some((plant) =>
      !Number.isFinite(plant.chance) || plant.chance < 0 || plant.chance > 100
      || !Number.isInteger(plant.maxCount) || plant.maxCount < 1)) {
      throw new Error(`Level ${def.id} conveyor plants need valid chances and positive maxCount values.`);
    }
    if (totalChance > 100) throw new Error(`Level ${def.id} conveyor plant chances cannot add up to more than 100.`);
    if (mode === "wall-nut-bowling" && def.conveyor.plants.some((plant) =>
      plant.type !== "wallNut" && !PLANT_SPECS[plant.type].fusionOf?.includes("wallNut"))) {
      throw new Error(`Level ${def.id} wall-nut bowling conveyor can only contain Wall-nut plants.`);
    }
  }

  // Calculate total pre-wave zombies
  const regularWaves = def.waves.filter((wave) => !wave.bossWaves);
  const bossWaves = def.waves.filter((wave) => wave.bossWaves);
  const spawnWaves: CompiledLevelConfig["spawnWaves"] = [];
  const preWaveCount = regularWaves.reduce((sum, wave) => sum + wave.zombies.reduce((batchSum, spawn) => batchSum + spawn.count, 0), 0);

  // Build wave spawn batches; the scheduler releases each zombie at the wave interval.
  const waveSpawns: Array<Array<{ type: ZombieSpawn["type"]; index: number }>> = [];
  let zombieIndex = 0;
  for (const wave of def.waves) {
    const batchZombies: Array<{ type: ZombieSpawn["type"]; index: number }> = [];
    for (const spawn of wave.zombies) {
      for (let i = 0; i < spawn.count; i++) {
        batchZombies.push({ type: spawn.type, index: zombieIndex });
        zombieIndex++;
      }
    }
    if (wave.bossWaves) {
      spawnWaves.push({ zombies: batchZombies, isBoss: true });
    } else {
      waveSpawns.push(batchZombies);
      spawnWaves.push({ zombies: batchZombies, isBoss: false });
    }
  }

  // Calculate boss wave counts
  const wave1Count = bossWaves[0] ? bossWaves[0].zombies.reduce((sum, spawn) => sum + spawn.count, 0) : 0;
  const midCount = bossWaves[1] ? bossWaves[1].zombies.reduce((sum, spawn) => sum + spawn.count, 0) : 0;
  const wave2Count = bossWaves[2] ? bossWaves[2].zombies.reduce((sum, spawn) => sum + spawn.count, 0) : 0;

  // Build boss wave sequences
  const bossWaveSequences: Array<Array<{ type: ZombieSpawn["type"]; index: number }>> = [];
  for (const bossWave of bossWaves) {
    const waveSequence: Array<{ type: ZombieSpawn["type"]; index: number }> = [];
    zombieIndex = 0;
    for (const spawn of bossWave.zombies) {
      for (let i = 0; i < spawn.count; i++) {
        waveSequence.push({ type: spawn.type, index: zombieIndex });
        zombieIndex++;
      }
    }
    bossWaveSequences.push(waveSequence);
  }

  return {
    id: def.id,
    mode,
    conveyor: def.conveyor,
    category: def.category || "day",
    isNight: def.isNight,
    unlockAfterLevelId: def.unlockAfterLevelId,
    title: def.title,
    description: def.description,
    introTexts: def.introTexts,
    backgroundImage: def.backgroundImage,
    musicTrack: def.musicTrack,
    initialSun: def.initialSun ?? INITIAL_SUN,
    initialDelayMs: def.initialDelayMs,
    regularSpawnIntervalMs: def.regularSpawnIntervalMs,
    betweenWaveDelayMs: def.betweenWaveDelayMs,
    waveSpawnIntervalMs: def.waveSpawnIntervalMs,
    skySunIntervalMs: def.skySunIntervalMs,
    gloveRechargeMs: def.gloveRechargeMs ?? 10000,
    reward: def.reward,
    challenges: def.challenges,
    tiles: def.tiles,
    tileObjects: def.tileObjects || [],
    preWaveCount,
    wave1Count,
    midCount,
    wave2Count,
    waveSpawns,
    bossWaveSequences,
    spawnWaves,
    totalZombieCount: spawnWaves.reduce((total, wave) => total + wave.zombies.length, 0),
  };
}

/**
 * Converts a compiled level config to the standard LevelConfig format
 * (Used for backwards compatibility)
 */
export function toLevelConfig(compiled: CompiledLevelConfig): LevelConfig {
  return {
    id: compiled.id,
    mode: compiled.mode,
    conveyor: compiled.conveyor,
    category: compiled.category,
    isNight: compiled.isNight,
    unlockAfterLevelId: compiled.unlockAfterLevelId,
    title: compiled.title,
    description: compiled.description,
    introTexts: compiled.introTexts,
    backgroundImage: compiled.backgroundImage,
    musicTrack: compiled.musicTrack,
    preWaveCount: compiled.preWaveCount,
    wave1Count: compiled.wave1Count,
    midCount: compiled.midCount,
    wave2Count: compiled.wave2Count,
    initialSun: compiled.initialSun,
    initialDelayMs: compiled.initialDelayMs,
    regularSpawnIntervalMs: compiled.regularSpawnIntervalMs,
    betweenWaveDelayMs: compiled.betweenWaveDelayMs,
    waveSpawnIntervalMs: compiled.waveSpawnIntervalMs,
    skySunIntervalMs: compiled.skySunIntervalMs,
    gloveRechargeMs: compiled.gloveRechargeMs,
    reward: compiled.reward,
    challenges: compiled.challenges,
    tiles: compiled.tiles,
    tileObjects: compiled.tileObjects,
  };
}
