import { PLANT_SPECS, ZOMBIE_SPECS } from "./constants";
import type { PlantTypeKey } from "./types";

const PLANT_IMAGES: Partial<Record<PlantTypeKey, string>> = {
  peaShooter: "/plants/plant_peashooter.webp",
  sunflower: "/plants/sunflower.webp",
  wallNut: "/plants/wall-nut.webp",
  chomper: "/plants/chomper.webp",
  cherryBomb: "/plants/cherry-bomb.webp",
  doomShroom: "/plants/doom-shroom.webp",
  icebergLettuce: "/plants/iceberg_lettuce.webp",
  peanut: "/plants/peanut.webp",
  sunNut: "/plants/sun-nut.webp",
  tallNut: "/plants/tall-nut.webp",
  chompNut: "/plants/chomp-nut.webp",
  explodeONut: "/plants/explode-o-nut_1.webp",
  twinSunflower: "/plants/twin-sunflower.webp",
  sunBomb: "/plants/sun-bomb.webp",
  sunChomper: "/plants/sun-chomper.webp",
  sunshooter: "/plants/sunshooter.webp",
  repeater: "/plants/repeater.webp",
  chompShooter: "/plants/chomp-shooter.webp",
  cherryBomber: "/plants/cherry-bomber.webp",
  cherryChomper: "/plants/cherry-chomper.webp",
  frozenCherry: "/plants/frozen-cherry.webp",
  snowPeashooter: "/plants/snow-peashooter.webp",
  frostNut: "/plants/frost-nut.webp",
  puffShroom: "/plants/puff-shroom.webp",
  fumeShroom: "/plants/fume-shroom.webp",
  hypnoShroom: "/plants/hypno-shroom.webp",
};

const ZOMBIE_IMAGES: Record<string, string> = {
  imp: "/zombie/imp.webp",
  gargantuar: "/zombie/gargantuar.webp",
  duckyTubeZombie: "/zombie/ducky-tube-zombie.webp",
  duckyTubeConeZombie: "/zombie/ducky-tube-zombie.webp",
  duckyTubeBucketZombie: "/zombie/ducky-tube-zombie.webp",
  footballZombie: "/zombie/football-zombie.webp",
  chickenJockeyZombie: "/zombie/chicken-jockey-zombie.webp",
  wallNutZombie: "/zombie/wall-nut-zombie.webp",
  peashooterZombie: "/zombie/peashooter-zombie.webp",
  horseman: "/zombie/zombie-horseman.webp",
  undyingWraith: "/zombie/undying-wraith.webp",
  poleVaulting: "/zombie/pole-vaulting-zombie.webp",
  elephant: "/zombie/elephant.webp",
};

export const getPlantImage = (plantType: PlantTypeKey) =>
  PLANT_SPECS[plantType].plantImage || PLANT_IMAGES[plantType] || "/plants/puff-shroom.webp";

export const getZombieImage = (zombieType: string) => ZOMBIE_IMAGES[zombieType] || "/zombie/zombie.webp";

export const getZombieArmorType = (zombieType: string) => ({
  duckyTubeConeZombie: "cone",
  duckyTubeBucketZombie: "bucket",
}[zombieType] || zombieType);

export const getZombieArmorPreviewImage = (zombieType: string) => ({
  cone: "/zombie/cone.webp",
  bucket: "/zombie/bucket.webp",
  footballZombie: "/zombie/football-zombie-helmet.webp",
  screenDoorZombie: "/zombie/screen-door.webp",
}[getZombieArmorType(zombieType)]);

export const getZombieLabel = (zombieType: string) => zombieType === "basic"
  ? "Basic zombie"
  : zombieType === "cone"
    ? "Conehead zombie"
    : zombieType === "bucket"
      ? "Buckethead zombie"
      : ZOMBIE_SPECS[zombieType]?.name || zombieType;
