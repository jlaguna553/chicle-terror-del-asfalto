"use client";

import {
  UPGRADE_META,
  UPGRADE_ORDER,
  upgradeCost,
} from "@/lib/game/config";
import type { SaveData, UpgradeKey } from "@/lib/game/types";
import {
  ArrowLeftIcon,
  CheckIcon,
  PegoIcon,
  UpgradeGlyph,
} from "@/components/art/Icons";

interface ShopScreenProps {
  save: SaveData;
  onBack: () => void;
  onBuy: (key: UpgradeKey) => void;
}

function formatNumber(value: number): string {
  return Math.round(value).toLocaleString("es-MX");
}

function describeUpgrade(key: UpgradeKey, level: number): string {
  switch (key) {
    case "elasticity":
      return level === 0 ? "Alcance normal" : `Alcance +${Math.round(6.5 * level)} px`;
    case "speed":
      return level === 0 ? "Velocidad base" : `Velocidad +${24 * level} px/s`;
    case "heatResistance":
      return level === 0 ? "Sin protección" : `Quemadura −${14 * level}%`;
    case "value":
      return `Valor ×${(1 + 0.2 * level).toFixed(1)}`;
  }
}

export function ShopScreen({ save, onBack, onBuy }: ShopScreenProps) {
  return (
    <section
      className="screen shop-screen"
      data-testid="shop-screen"
      aria-label="Tienda de mejoras"
    >
      <div className="shop-bg" aria-hidden="true" />
      <div className="shop-inner">
        <header className="shop-top">
          <button
            type="button"
            className="back-btn"
            data-testid="shop-back"
            onClick={onBack}
            aria-label="Volver"
          >
            <ArrowLeftIcon size={21} />
          </button>
          <div className="shop-title-wrap">
            <span className="shop-kicker">MEJORAS PERMANENTES</span>
            <h2 className="shop-title">TIENDA</h2>
          </div>
          <div
            className="balance-pill"
            aria-label={`Tienes ${save.stickiness} de Pegajosidad`}
          >
            <PegoIcon size={21} />
            <strong data-testid="shop-balance">{formatNumber(save.stickiness)}</strong>
          </div>
        </header>

        <p className="shop-intro">
          Invierte tu Pegajosidad. Las mejoras se guardan en este dispositivo.
        </p>

        <div className="shop-list">
          {UPGRADE_ORDER.map((key) => {
            const meta = UPGRADE_META[key];
            const level = save.upgrades[key];
            const isMax = level >= meta.maxLevel;
            const cost = upgradeCost(key, level);
            const canAfford = !isMax && save.stickiness >= cost;
            const missing = Math.max(0, cost - save.stickiness);

            return (
              <article
                key={key}
                className={`shop-card ${isMax ? "is-max" : ""}`}
                data-testid={`shop-card-${key}`}
                data-level={level}
              >
                <div
                  className="shop-icon"
                  style={{
                    backgroundColor: meta.accentSoft,
                    color: meta.accent,
                  }}
                >
                  <UpgradeGlyph name={meta.icon} size={40} />
                </div>
                <div className="shop-main">
                  <div className="shop-head">
                    <h3>{meta.name}</h3>
                    <div
                      className="shop-pips"
                      aria-label={`Nivel ${level} de ${meta.maxLevel}`}
                    >
                      {Array.from({ length: meta.maxLevel }).map((_, index) => (
                        <span
                          key={index}
                          className={`shop-pip ${index < level ? "is-on" : ""}`}
                          style={
                            index < level
                              ? { backgroundColor: meta.accent }
                              : undefined
                          }
                        />
                      ))}
                      <em>{level}/{meta.maxLevel}</em>
                    </div>
                  </div>
                  <p className="shop-desc">{meta.description}</p>
                  <div className="shop-foot">
                    <div className="shop-effect">
                      <span>{describeUpgrade(key, level)}</span>
                      <small>
                        {isMax
                          ? "Mejora al máximo"
                          : `Siguiente: ${describeUpgrade(key, level + 1)}`}
                      </small>
                    </div>
                    {isMax ? (
                      <span className="buy-btn is-max" aria-label="Nivel máximo">
                        <CheckIcon size={15} />
                        MÁX
                      </span>
                    ) : (
                      <button
                        type="button"
                        className={`buy-btn ${canAfford ? "is-affordable" : ""}`}
                        disabled={!canAfford}
                        onClick={() => onBuy(key)}
                        data-testid={`buy-${key}`}
                        aria-label={
                          canAfford
                            ? `Mejorar ${meta.name} por ${cost} de Pegajosidad`
                            : `Te faltan ${missing} de Pegajosidad para ${meta.name}`
                        }
                      >
                        <PegoIcon size={16} />
                        {canAfford ? (
                          <>
                            <span>{cost}</span>
                            <em>MEJORAR</em>
                          </>
                        ) : (
                          <em>FALTAN {missing}</em>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
          <p className="shop-note">
            Cada ronda suma Pegajosidad: tus puntos, tu nivel final y sobrevivir
            hasta el final cuentan.
          </p>
        </div>
      </div>
    </section>
  );
}
