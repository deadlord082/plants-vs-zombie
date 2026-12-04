"use client";

import type { BasePlantTypeKey, PlayerStatistics } from "./types";
import type { Language } from "./i18n";
import { BASE_PLANT_TYPES, PLANT_SPECS, ZOMBIE_SPECS } from "./constants";
import { TILE_DEFINITIONS } from "./tiles";
import { getPlantImage, getZombieArmorPreviewImage, getZombieImage } from "./assets";

export type AlmanacCategory = "plants" | "zombies" | "tiles" | "statistics";

type AlmanacPlayerData = {
  unlockedPlants: BasePlantTypeKey[];
  zombieKills: Record<string, number>;
  statistics: PlayerStatistics;
  language: Language;
};

type Translate = (text: string, values?: Record<string, string | number>) => string;

const STATISTIC_LABELS: Array<{ key: keyof PlayerStatistics; label: string }> = [
  { key: "plantsPlanted", label: "Plants planted" },
  { key: "plantsDug", label: "Plants dug up" },
  { key: "plantsMoved", label: "Plants moved" },
  { key: "plantsDied", label: "Plants lost" },
  { key: "damageDealt", label: "Damage dealt" },
  { key: "damageTaken", label: "Damage taken by plants" },
  { key: "sunCollected", label: "Sun collected" },
  { key: "sunProduced", label: "Sun produced" },
  { key: "sunSpent", label: "Sun spent" },
  { key: "zombiesDefeated", label: "Zombies defeated" },
];

const TILE_NAMES: Record<string, string> = {
  normal: "Lawn",
  normalDark: "Dark lawn",
  obstructed: "Obstructed",
  water: "Water",
  waterUp: "Water (upper edge)",
  waterDown: "Water (lower edge)",
  sunflowerStatue: "Sunflower statue",
  sunShroomStatue: "Sun-shroom statue",
  grave: "Gravestone",
  crater: "Crater",
};

interface AlmanacScreenProps {
  playerData: AlmanacPlayerData;
  category: AlmanacCategory;
  plantKey: BasePlantTypeKey | null;
  t: Translate;
  onCategoryChange: (category: AlmanacCategory) => void;
  onPlantChange: (plant: BasePlantTypeKey | null) => void;
  onClose: () => void;
  returnPhase: "menu" | "playing";
}

export default function AlmanacScreen({
  playerData,
  category,
  plantKey,
  t,
  onCategoryChange,
  onPlantChange,
  onClose,
  returnPhase,
}: AlmanacScreenProps) {
  return (
    <div className="almanac-screen">
      <div className="screen-heading">
        <div>
          <p className="menu-kicker">{t("Know your tools")}</p>
          <h2>{t("Almanac")}</h2>
          <p>{t("Everything discovered on the lawn, in one place.")}</p>
        </div>
        <button type="button" onClick={onClose} className="text-button">
          {t(returnPhase === "playing" ? "Back to pause menu" : "Back to main menu")}
        </button>
      </div>
      <div className="almanac-tabs" role="tablist" aria-label={t("Almanac categories")}>
        {(["plants", "zombies", "tiles", "statistics"] as AlmanacCategory[]).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={category === tab}
            onClick={() => onCategoryChange(tab)}
            className={category === tab ? "active" : ""}
          >
            {t(tab)}
          </button>
        ))}
      </div>
      <div className="almanac-grid">
        {category === "plants" && !plantKey && BASE_PLANT_TYPES
          .filter((key) => playerData.unlockedPlants.includes(key))
          .map((key) => {
            const spec = PLANT_SPECS[key];
            const hasUnlockedFusions = Object.values(PLANT_SPECS).some((fusion) =>
              fusion.fusionOf?.includes(key)
              && fusion.fusionOf.every((ingredient) => playerData.unlockedPlants.includes(ingredient)));
            return (
              <article key={spec.key} className="almanac-card">
                <div className="almanac-art plant-art"><img src={getPlantImage(spec.key)} alt="" /></div>
                <div>
                  <p className="almanac-type">{t("Plant")}</p>
                  <h3>{t(spec.name)}</h3>
                  <p>{t(spec.summary)}</p>
                  <dl>
                    <div><dt>{t("Cost")}</dt><dd>{spec.cost} {t("sun")}</dd></div>
                    <div><dt>{t("Health")}</dt><dd>{spec.hp} {t("HP")}</dd></div>
                    <div><dt>{t("Recharge")}</dt><dd>{spec.rechargeMs / 1000}s</dd></div>
                    {spec.damage && <div><dt>{t("Damage")}</dt><dd>{spec.damage}</dd></div>}
                  </dl>
                  {hasUnlockedFusions && (
                    <button type="button" className="almanac-fusion-button" onClick={() => onPlantChange(key)}>
                      {t("View fusions")}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        {category === "plants" && plantKey && (
          <>
            <div className="almanac-fusion-heading">
              <button type="button" className="text-button" onClick={() => onPlantChange(null)}>
                {t("Back to plants")}
              </button>
              <div>
                <p className="almanac-type">{t("Fusions")}</p>
                <h3>{t(PLANT_SPECS[plantKey].name)} {t("combinations")}</h3>
              </div>
            </div>
            {Object.values(PLANT_SPECS).filter((spec) =>
              spec.fusionOf?.includes(plantKey)
              && spec.fusionOf.every((ingredient) => playerData.unlockedPlants.includes(ingredient)))
              .map((spec) => (
                <article key={spec.key} className="almanac-card">
                  <div className="almanac-art plant-art"><img src={getPlantImage(spec.key)} alt="" /></div>
                  <div>
                    <p className="almanac-type">{t("Fusion plant")}</p>
                    <h3>{t(spec.name)}</h3>
                    <p>{t(spec.summary)}</p>
                    <p className="almanac-recipe">
                      {t("Requires {partners}", {
                        partners: spec.fusionOf?.map((key) => t(PLANT_SPECS[key].name)).join(" + ") || "",
                      })}
                    </p>
                    <dl>
                      <div><dt>{t("Health")}</dt><dd>{spec.hp} {t("HP")}</dd></div>
                      {spec.damage !== undefined && <div><dt>{t("Damage")}</dt><dd>{spec.damage}</dd></div>}
                      {spec.shootMs && <div><dt>{t("Attack interval")}</dt><dd>{Math.round(spec.shootMs * (spec.fireRateMultiplier || 1) / 100) / 10}s</dd></div>}
                      {spec.generateAmount && <div><dt>{t("Sun per burst")}</dt><dd>{spec.generateAmount}</dd></div>}
                      {spec.generateMs && <div><dt>{t("Sun interval")}</dt><dd>{spec.generateMs / 1000}s</dd></div>}
                      {spec.hypnotizeChance && <div><dt>{t("Hypnotize chance")}</dt><dd>{spec.hypnotizeChance * 100}%</dd></div>}
                      {spec.freezeDurationMs && <div><dt>{t("Freeze duration")}</dt><dd>{spec.freezeDurationMs / 1000}s</dd></div>}
                    </dl>
                  </div>
                </article>
              ))}
          </>
        )}
        {category === "zombies" && Object.values(ZOMBIE_SPECS)
          .filter((spec) => (playerData.zombieKills[spec.key] || 0) > 0)
          .map((spec) => {
            const armorImage = getZombieArmorPreviewImage(spec.key);
            return (
              <article key={spec.key} className="almanac-card">
                <div className="almanac-art zombie-art relative">
                  <img src={getZombieImage(spec.key)} alt="" />
                  {armorImage && (
                    <img
                      src={armorImage}
                      alt=""
                      className={`absolute object-contain ${spec.key === "screenDoorZombie"
                        ? "zombie-screen-door-preview"
                        : spec.key === "footballZombie" ? "football-helmet-preview" : "zombie-helmet-preview"}`}
                    />
                  )}
                </div>
                <div>
                  <p className="almanac-type">{t("Zombie")}</p>
                  <h3>{t(spec.name)}</h3>
                  <p>{t(spec.summary)}</p>
                  <dl>
                    <div><dt>{t("Defeated")}</dt><dd>{playerData.zombieKills[spec.key]}</dd></div>
                    <div><dt>{t("Health")}</dt><dd>{spec.hp} {t("HP")}</dd></div>
                    <div><dt>{t("Speed")}</dt><dd>{Math.round(spec.moveMs / 100) / 10}s / {t("tile")}</dd></div>
                    <div><dt>{t("Damage")}</dt><dd>{spec.damage}</dd></div>
                    <div><dt>{t("Attack")}</dt><dd>{spec.attackMs / 1000}s</dd></div>
                    <div><dt>{t("Armor")}</dt><dd>{spec.armor}</dd></div>
                  </dl>
                </div>
              </article>
            );
          })}
        {category === "zombies" && !Object.values(ZOMBIE_SPECS).some((spec) => (playerData.zombieKills[spec.key] || 0) > 0) && (
          <p className="almanac-empty">{t("No zombies defeated yet.")}</p>
        )}
        {category === "tiles" && Object.values(TILE_DEFINITIONS).map((tile) => (
          <article key={tile.key} className="almanac-card tile-card">
            <div
              className={`almanac-tile-swatch ${tile.layer}`}
              style={{ backgroundImage: `url("${tile.layer === "terrain" ? tile.image : "/other/tile-dark.webp"}")` }}
            >
              {tile.layer === "object" && tile.objectImage && <img src={tile.objectImage} alt="" />}
            </div>
            <div>
              <p className="almanac-type">{t("Tile")}</p>
              <h3>{t(TILE_NAMES[tile.key] || tile.key)}</h3>
              <p>{t(tile.description)}</p>
              <dl>
                <div><dt>{t("Plantable")}</dt><dd>{t(tile.canPlant ? "Yes" : "No")}</dd></div>
                <div><dt>{t("Label")}</dt><dd>{t(tile.label || "None")}</dd></div>
              </dl>
            </div>
          </article>
        ))}
        {category === "statistics" && STATISTIC_LABELS.map(({ key, label }) => (
          <article key={key} className="almanac-card almanac-statistic-card">
            <div><p className="almanac-type">{t("Lifetime statistics")}</p><h3>{t(label)}</h3></div>
            <strong>{playerData.statistics[key].toLocaleString(playerData.language === "fr" ? "fr-FR" : "en-US")}</strong>
          </article>
        ))}
      </div>
    </div>
  );
}
