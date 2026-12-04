"use client";

type Translate = (text: string, values?: Record<string, string | number>) => string;

interface MainMenuProps {
  money: number;
  seedBankSize: number;
  playerDataLoaded: boolean;
  t: Translate;
  onStartGame: () => void;
  onOpenShop: () => void;
  onOpenAlmanac: () => void;
  onOpenLanguage: () => void;
  onOpenSettings: () => void;
  onOpenPlayerData: () => void;
  onOpenCredits: () => void;
}

export default function MainMenu({
  money,
  seedBankSize,
  playerDataLoaded,
  t,
  onStartGame,
  onOpenShop,
  onOpenAlmanac,
  onOpenLanguage,
  onOpenSettings,
  onOpenPlayerData,
  onOpenCredits,
}: MainMenuProps) {
  return (
    <div className="main-menu">
      <div className="menu-sunburst" aria-hidden="true"><img src="/other/sun.webp" alt="" /></div>
      <p className="menu-kicker">{t("Welcome to the lawn")}</p>
      <h2>{t("Choose your defense")}</h2>
      <p className="menu-copy">{t("Plant wisely, collect sun, and stop the zombie waves before they reach the house.")}</p>
      <div className="mb-6 flex items-center justify-center gap-5 text-lg font-semibold text-amber-200">
        <span>{t("Money: ${money}", { money })}</span>
        <span>{t("Seed slots: {count}", { count: seedBankSize })}</span>
      </div>
      <div className="menu-actions">
        <button type="button" onClick={onStartGame} className="menu-primary">{t("Start Game")} <span>→</span></button>
        <button type="button" onClick={onOpenShop} className="menu-secondary">{t("Shop")} <span>◆</span></button>
        <button type="button" onClick={onOpenAlmanac} className="menu-secondary">{t("Open Almanac")} <span className="almanac-menu-icon"><img src="/other/almanac.webp" alt="" /></span></button>
        <button type="button" onClick={onOpenLanguage} className="menu-secondary">{t("Language")} <span>文</span></button>
        <button type="button" onClick={onOpenSettings} className="menu-secondary">{t("Settings")} <span>⚙</span></button>
        <button type="button" disabled={!playerDataLoaded} onClick={onOpenPlayerData} className="menu-secondary disabled:cursor-not-allowed disabled:opacity-50">{t("Player Data")} <span>⇅</span></button>
        <button type="button" onClick={onOpenCredits} className="menu-secondary">{t("Credits")} <span>✦</span></button>
      </div>
    </div>
  );
}
