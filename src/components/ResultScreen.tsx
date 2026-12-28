"use client";

import {
  UPGRADE_META,
  UPGRADE_ORDER,
  levelName,
  upgradeCost,
} from "@/lib/game/config";
import type { RoundResult, SaveData } from "@/lib/game/types";
import { BlobMascot } from "@/components/art/Brand";
import {
  HomeIcon,
  PegoIcon,
  PlayIcon,
  ShopIcon,
  StarIcon,
} from "@/components/art/Icons";

export type ResultWithRecord = RoundResult & { newBest: boolean };

interface ResultScreenProps {
  result: ResultWithRecord;
  save: SaveData;
  onRetry: () => void;
  onShop: () => void;
  onMenu: () => void;
}

function formatNumber(value: number): string {
  return Math.round(value).toLocaleString("es-MX");
}

function getCopy(result: ResultWithRecord): {
  kicker: string;
  title: string;
  subtitle: string;
} {
  if (result.reason === "time") {
    const title =
      result.level >= 4
        ? "¡TITÁN DEL ASFALTO!"
        : result.level >= 2
          ? "¡AMO DE LA BANQUETA!"
          : "¡SOBREVIVISTE!";
    return {
      kicker: "FIN POR TIEMPO",
      title,
      subtitle:
        result.level >= 2
          ? "El reloj se rindió. Tu chicle sigue dominando la banqueta."
          : "Sobreviviste al asfalto. La próxima ronda pinta mejor.",
    };
  }
  if (result.reason === "melt") {
    return {
      kicker: "RONDA TERMINADA",
      title: "¡TE DERRITIERON!",
      subtitle: "El charco te derritió. La próxima vez, esquiva el agua caliente.",
    };
  }
  if (result.reason === "crushed") {
    return {
      kicker: "RONDA TERMINADA",
      title: "¡APLASTADO!",
      subtitle:
        "Un tenis te pisó. Toca ESTIRAR justo antes de la pisada para pegarte a la suela.",
    };
  }
  return {
    kicker: "RONDA TERMINADA",
    title: "¡BARRIDO!",
    subtitle: "La espátula te sacó del área. Muévete a otro carril cuando veas la franja roja.",
  };
}

export function ResultScreen({
  result,
  save,
  onRetry,
  onShop,
  onMenu,
}: ResultScreenProps) {
  const copy = getCopy(result);
  const canBuyAny = UPGRADE_ORDER.some((key) => {
    const level = save.upgrades[key];
    return (
      level < UPGRADE_META[key].maxLevel &&
      save.stickiness >= upgradeCost(key, level)
    );
  });
  const maxCombo = Math.max(1, result.maxCombo);

  return (
    <section
      className="screen result-screen"
      data-testid="result-screen"
      aria-label="Resultados de la ronda"
    >
      <div className="result-bg" aria-hidden="true" />
      <div className="result-inner">
        <header className="result-top">
          <span className="result-round">RONDA #{formatNumber(save.totalRuns)}</span>
          <span className={`result-record-pill ${result.newBest ? "is-new" : ""}`}>
            <StarIcon size={15} />
            {result.newBest ? "¡NUEVO RÉCORD!" : `RÉCORD ${formatNumber(save.bestScore)}`}
          </span>
        </header>

        <div className="result-headline">
          <span className="result-kicker">{copy.kicker}</span>
          <h2 className="result-title" data-testid="result-title">
            {copy.title}
          </h2>
          <p className="result-subtitle">{copy.subtitle}</p>
        </div>

        <div className="result-score-card">
          <div className="result-mascot" aria-hidden="true">
            <BlobMascot className="h-full w-full" />
          </div>
          <div className="result-score-block">
            <span className="result-label">PUNTUACIÓN</span>
            <strong data-testid="result-score">{formatNumber(result.score)}</strong>
          </div>
          {result.newBest ? (
            <span className="result-new-best">★ ¡RÉCORD!</span>
          ) : null}
        </div>

        <div className="result-stats">
          <div className="result-stat">
            <span>Masa final</span>
            <strong>{result.mass.toFixed(1)}</strong>
          </div>
          <div className="result-stat">
            <span>Nivel</span>
            <strong>
              {result.level}
              <small>{levelName(result.level)}</small>
            </strong>
          </div>
          <div className="result-stat">
            <span>Absorbidos</span>
            <strong>{result.absorbed}</strong>
          </div>
          <div className="result-stat">
            <span>Racha máx.</span>
            <strong>×{maxCombo}</strong>
          </div>
        </div>

        <div className="reward-card">
          <div className="reward-main">
            <PegoIcon size={40} />
            <div className="reward-amount">
              <span>GANASTE</span>
              <strong data-testid="result-pego">
                +{formatNumber(result.stickyEarned)}
              </strong>
              <small>Pegajosidad</small>
            </div>
          </div>
          <div className="reward-breakdown">
            <div>
              <span>Puntos de ronda</span>
              <b>+{result.baseSticky}</b>
            </div>
            <div>
              <span>Bonus de nivel</span>
              <b>+{result.levelBonus}</b>
            </div>
            <div>
              <span>Bonus de tiempo</span>
              <b>+{result.survivalBonus}</b>
            </div>
          </div>
          <div className="reward-total">
            <span>Tu Pegajosidad total</span>
            <b>{formatNumber(save.stickiness)}</b>
          </div>
        </div>

        <div className="result-actions">
          <button
            type="button"
            className="btn-play btn-play-small"
            data-testid="retry-button"
            onClick={onRetry}
          >
            <span className="btn-play-icon" aria-hidden="true">
              <PlayIcon size={21} />
            </span>
            <span className="btn-play-text">JUGAR OTRA VEZ</span>
          </button>
          <div className="result-secondary">
            <button
              type="button"
              className="btn-shop"
              data-testid="result-shop-button"
              onClick={onShop}
            >
              <ShopIcon size={18} />
              <span>TIENDA</span>
              {canBuyAny ? <span className="shop-dot" aria-label="Hay mejoras disponibles" /> : null}
            </button>
            <button
              type="button"
              className="btn-ghost"
              data-testid="result-menu-button"
              onClick={onMenu}
            >
              <HomeIcon size={17} />
              <span>MENÚ</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
