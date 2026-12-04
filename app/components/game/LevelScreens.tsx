"use client";

import type { CSSProperties } from "react";
import type { Difficulty, LevelCategory, LevelConfig } from "./types";

type Translate = (text: string, values?: Record<string, string | number>) => string;

export const LEVEL_CATEGORIES: Array<{ key: LevelCategory; name: string; description: string }> = [
  { key: "day", name: "Day", description: "Bright lawns and the beginning of the adventure." },
  { key: "night", name: "Night", description: "A quiet lawn with surprises waiting in the dark." },
  { key: "pool", name: "Pool", description: "Water changes the shape of the battle." },
  { key: "fog", name: "Fog", description: "Keep your eyes open through the mist." },
  { key: "roof", name: "Roof", description: "A rooftop battlefield with a different rhythm." },
  { key: "mini-game", name: "Mini-game", description: "Short challenges with their own rules." },
];

export const CATEGORY_BACKGROUND_IMAGES: Partial<Record<LevelCategory, string>> = {
  day: "/other/bg-day.webp",
  night: "/other/bg-night.webp",
  pool: "/other/bg-pool.webp",
};

export const TROPHY_IMAGES: Record<Difficulty, string> = {
  easy: "/other/trophy-easy.webp",
  normal: "/other/trophy-normal.webp",
  hard: "/other/trophy-hard.webp",
  impossible: "/other/trophy-impossible.webp",
};

interface CategorySelectScreenProps {
  categories: typeof LEVEL_CATEGORIES;
  levels: LevelConfig[];
  completedLevels: number[];
  categoryTrophies: Partial<Record<LevelCategory, Difficulty>>;
  t: Translate;
  onSelectCategory: (category: LevelCategory) => void;
  onBack: () => void;
}

export function CategorySelectScreen({
  categories,
  levels,
  completedLevels,
  categoryTrophies,
  t,
  onSelectCategory,
  onBack,
}: CategorySelectScreenProps) {
  return (
    <div className="level-select-screen category-select-screen">
      <div className="screen-heading">
        <div>
          <p className="menu-kicker">{t("Choose your chapter")}</p>
          <h2>{t("Select a Category")}</h2>
          <p>{t("Every category brings a different kind of lawn.")}</p>
        </div>
        <button type="button" onClick={onBack} className="text-button">{t("Back to menu")}</button>
      </div>
      <div className="category-card-grid">
        {categories.map((category) => {
          const categoryLevels = levels.filter((level) => level.category === category.key);
          const isCompleted = categoryLevels.length > 0
            && categoryLevels.every((level) => completedLevels.includes(level.id));
          const categoryBackground = CATEGORY_BACKGROUND_IMAGES[category.key];
          const categoryTrophy = categoryTrophies[category.key];
          return (
            <button
              key={category.key}
              type="button"
              onClick={() => onSelectCategory(category.key)}
              className={`category-card ${isCompleted ? "completed" : ""}`}
              style={categoryBackground ? {
                backgroundImage: `linear-gradient(rgb(0 0 0 / 48%), rgb(0 0 0 / 58%)), url("${categoryBackground}")`,
                backgroundPosition: "center",
                backgroundSize: "cover",
              } : undefined}
            >
              {isCompleted && <span className="level-completed-ribbon">{t("Completed")}</span>}
              <span className="category-card-number">{categoryLevels.length || "-"}</span>
              <span className="category-card-content">
                <strong>{t(category.name)}</strong>
                <small>{t(category.description)}</small>
                <em>{categoryLevels.length
                  ? `${categoryLevels.length} ${t(categoryLevels.length === 1 ? "level" : "levels")}`
                  : t("Coming soon")}</em>
              </span>
              <span className="category-card-trailing">
                {categoryTrophy && (
                  <img className="difficulty-trophy category-difficulty-trophy" src={TROPHY_IMAGES[categoryTrophy]} alt={`${categoryTrophy} category trophy`} />
                )}
                <span className="category-card-arrow">→</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface LevelSelectScreenProps {
  categoryName: string;
  levels: LevelConfig[];
  completedLevels: number[];
  levelTrophies: Record<number, Difficulty>;
  difficulty: Difficulty;
  difficulties: Array<{ key: Difficulty; label: string; color: string }>;
  selectedDifficultyIndex: number;
  selectedDifficulty: { key: Difficulty; label: string; color: string };
  t: Translate;
  onDifficultyChange: (difficulty: Difficulty) => void;
  onStartLevel: (levelId: number) => void;
  onBack: () => void;
}

export function LevelSelectScreen({
  categoryName,
  levels,
  completedLevels,
  levelTrophies,
  difficulty,
  difficulties,
  selectedDifficultyIndex,
  selectedDifficulty,
  t,
  onDifficultyChange,
  onStartLevel,
  onBack,
}: LevelSelectScreenProps) {
  return (
    <div className="level-select-screen">
      <div className="screen-heading">
        <div>
          <p className="menu-kicker">{t(categoryName)} {t("category")}</p>
          <h2>{t("Select a Level")}</h2>
          <p>{t("Each lawn brings a different layout and wave pattern.")}</p>
        </div>
        <button type="button" onClick={onBack} className="text-button">{t("Back")}</button>
      </div>
      <section
        className={`difficulty-selector difficulty-${difficulty}`}
        aria-labelledby="difficulty-title"
        style={{ "--difficulty-color": selectedDifficulty.color } as CSSProperties}
      >
        <div className="difficulty-selector-heading">
          <div><h3 id="difficulty-title">{t("Difficulty")}</h3><p>{t("Changes apply to your next level.")}</p></div>
          <output className={`difficulty-current difficulty-current-${difficulty}`} htmlFor="difficulty-slider">{t(selectedDifficulty.label)}</output>
        </div>
        <input
          id="difficulty-slider"
          type="range"
          min="0"
          max={difficulties.length - 1}
          step="1"
          value={selectedDifficultyIndex}
          aria-label={t("Difficulty")}
          aria-valuetext={t(selectedDifficulty.label)}
          onChange={(event) => onDifficultyChange(difficulties[Number(event.currentTarget.value)].key)}
        />
        <div className="difficulty-ticks" aria-hidden="true">
          {difficulties.map((option) => (
            <span key={option.key} className={`difficulty-tick difficulty-tick-${option.key} ${option.key === difficulty ? "selected" : ""}`}>
              {t(option.label)}
            </span>
          ))}
        </div>
      </section>
      <div className="level-card-grid">
        {levels.map((level) => {
          const locked = level.unlockAfterLevelId !== undefined && !completedLevels.includes(level.unlockAfterLevelId);
          const completed = completedLevels.includes(level.id);
          const trophy = levelTrophies[level.id];
          return (
            <div key={level.id} className={`level-card ${locked ? "locked" : ""}`}>
              {completed && <span className="level-completed-ribbon">{t("Completed")}</span>}
              <div className="level-card-content">
                <div>
                  <h2 className="text-2xl font-semibold text-white">{t(level.title)}</h2>
                  <p>{t(locked ? "Complete the previous level to unlock this lawn." : level.description)}</p>
                </div>
                <div className="level-card-actions">
                  <button type="button" onClick={() => onStartLevel(level.id)} disabled={locked} className="menu-primary disabled:cursor-not-allowed disabled:opacity-50">
                    {t(locked ? "Locked" : "Play Level")} <span>{locked ? "●" : "→"}</span>
                  </button>
                  {trophy && <img className="difficulty-trophy level-difficulty-trophy" src={TROPHY_IMAGES[trophy]} alt={`${trophy} difficulty trophy`} />}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
