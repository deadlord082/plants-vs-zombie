export type TerrainTileType = "normal" | "normalDark" | "obstructed" | "water" | "waterUp" | "waterDown";
export type TileObjectType = "sunflowerStatue" | "sunShroomStatue" | "grave" | "crater";
export type TileType = TerrainTileType | TileObjectType;

export interface TileDefinition {
  key: TileType;
  layer: "terrain" | "object";
  canPlant: boolean;
  className: string;
  description: string;
  water?: boolean;
  image?: string;
  imageClassName?: string;
  objectImage?: string;
  label?: string;
}

export const TILE_DEFINITIONS: Record<TileType, TileDefinition> = {
  normal: {
    key: "normal",
    layer: "terrain",
    canPlant: true,
    className: "",
    imageClassName: "group-hover:brightness-110",
    description: "A sunny lawn tile where plants can be placed.",
    image: "/other/tile-light.webp",
  },
  normalDark: {
    key: "normalDark",
    layer: "terrain",
    canPlant: true,
    className: "",
    imageClassName: "group-hover:brightness-110",
    description: "A darker checkerboard lawn tile that supports planting.",
    image: "/other/tile-dark.webp",
  },
  obstructed: {
    key: "obstructed",
    layer: "terrain",
    canPlant: false,
    className: "cursor-not-allowed",
    description: "An obstructed tile that cannot hold a plant.",
    image: "/other/tile-dark.webp",
    label: "Obstructed",
  },
  water: {
    key: "water",
    layer: "terrain",
    canPlant: false,
    water: true,
    className: "",
    imageClassName: "group-hover:brightness-110",
    description: "A water tile. Only aquatic or hovering plants can be planted directly on it.",
    image: "/other/water.webp",
    label: "Water",
  },
  waterUp: {
    key: "waterUp",
    layer: "terrain",
    canPlant: false,
    water: true,
    className: "",
    imageClassName: "group-hover:brightness-110",
    description: "A water tile. Only aquatic or hovering plants can be planted directly on it.",
    image: "/other/water-up.webp",
    label: "Water (upper edge)",
  },
  waterDown: {
    key: "waterDown",
    layer: "terrain",
    canPlant: false,
    water: true,
    className: "",
    imageClassName: "group-hover:brightness-110",
    description: "A water tile. Only aquatic or hovering plants can be planted directly on it.",
    image: "/other/water-down.webp",
    label: "Water (lower edge)",
  },
  sunflowerStatue: {
    key: "sunflowerStatue",
    layer: "object",
    canPlant: false,
    className: "cursor-not-allowed",
    description: "A sunflower statue blocks planting, zombies, and plant projectiles until destroyed by a Grave Buster.",
    objectImage: "/other/sunflower-statue.webp",
    label: "Sunflower statue",
  },
  sunShroomStatue: {
    key: "sunShroomStatue",
    layer: "object",
    canPlant: false,
    className: "cursor-not-allowed",
    description: "A Sun-shroom statue blocks planting, zombies, and plant projectiles until destroyed by a Grave Buster.",
    objectImage: "/other/sun-shroom-statue.webp",
    label: "Sun-shroom statue",
  },
  grave: {
    key: "grave",
    layer: "object",
    canPlant: false,
    className: "cursor-not-allowed",
    description: "A gravestone blocks planting and spawns a random zombie during each boss wave until destroyed by a Grave Buster. Plant projectiles pass through it.",
    objectImage: "/other/grave1.webp",
    label: "Gravestone",
  },
  crater: {
    key: "crater",
    layer: "object",
    canPlant: false,
    className: "cursor-not-allowed",
    description: "A permanent crater left by a Doom-shroom explosion. Plants cannot be placed here.",
    objectImage: "/other/crater.webp",
    label: "Crater",
  },
};

export const getTileDefinition = (tileType: TileType) => TILE_DEFINITIONS[tileType];