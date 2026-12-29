"use client";

import type { HudState } from "@/lib/game/types";
import { ChicleAvatar } from "@/components/art/Brand";
import {
  BoltIcon,
  ClockIcon,
  FlameIcon,
  PauseIcon,
  PegoIcon,
  SoundOffIcon,
  SoundOnIcon,
  StarIcon,
} from "@/components/art/Icons";

interface HudProps {
  hud: HudState;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  showHint: boolean;
}

function formatNumber(value: number): string {
  return Math.round(value).toLocaleString("es-MX");
}

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds));
  const mm = Math.floor(total / 60);
  const ss = total % 60;
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

/** HUD superpuesto al canvas; se actualiza ~12 veces por segundo desde el motor. */
export function Hud({ hud, muted, onToggleMute, onPause, showHint }: HudProps) {
  const urgent = hud.timeLeft <= 10 && !hud.finished;
  const progressPct = Math.round(Math.max(0, Math.min(1, hud.levelProgress)) * 100);

  return (
    <div className="hud-layer" data-testid="game-hud">
      <div className="hud-top">
        <div className="hud-card score-card">
          <div className="hud-avatar">
            <ChicleAvatar className="h-full w-full" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="hud-eyebrow">PUNTOS</div>
            <div className="hud-score" data-testid="hud-score">
              {formatNumber(hud.score)}
            </div>
          </div>
        </div>

        <div className="hud-card level-card">
          <div className="level-row">
            <span className="hud-eyebrow">
              NIVEL {hud.level} <span className="level-name">· {hud.levelName}</span>
            </span>
          </div>
          <div className="level-bar-wrap">
            <StarIcon className="level-star" size={21} />
            <div
              className="level-bar"
              role="progressbar"
              aria-label={`Progreso al siguiente nivel: ${progressPct}%`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPct}
            >
              <span
                className="level-bar-fill"
                style={{ width: `${Math.max(5, progressPct)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="hud-chips">
        <div
          className="hud-chip pego-chip"
          aria-label={`Pegajosidad ganada en esta ronda: ${hud.stickyEarned}`}
        >
          <PegoIcon size={18} />
          <span className="chip-label">PEGO</span>
          <strong data-testid="hud-pego">+{formatNumber(hud.stickyEarned)}</strong>
        </div>
        <div
          className={`hud-chip time-chip ${urgent ? "is-urgent" : ""}`}
          aria-label={`Tiempo restante: ${Math.ceil(hud.timeLeft)} segundos`}
        >
          <ClockIcon size={17} />
          <strong data-testid="hud-time">{formatTime(hud.timeLeft)}</strong>
        </div>
        {hud.combo >= 2 ? (
          <div
            key={hud.combo}
            className="hud-chip combo-chip"
            aria-label={`Racha de absorción por ${hud.combo}`}
          >
            <BoltIcon size={15} />
            <strong data-testid="hud-combo">×{hud.combo}</strong>
            <span className="combo-bar" aria-hidden="true">
              <i
                style={{
                  width: `${Math.round(
                    Math.max(0, Math.min(1, hud.comboTimer / Math.max(0.1, hud.comboMax))) * 100,
                  )}%`,
                }}
              />
            </span>
          </div>
        ) : null}
        <div className="hud-buttons">
          <button
            type="button"
            className="hud-icon-btn"
            onClick={onToggleMute}
            aria-label={muted ? "Activar sonido" : "Silenciar sonido"}
            aria-pressed={muted}
          >
            {muted ? <SoundOffIcon size={19} /> : <SoundOnIcon size={19} />}
          </button>
          <button
            type="button"
            className="hud-icon-btn"
            onClick={onPause}
            aria-label="Pausar juego"
          >
            <PauseIcon size={18} />
          </button>
        </div>
      </div>

      {!hud.finished && (hud.feverTimer > 0 || hud.activePowerUp || hud.rushHour) ? (
        <div className="hud-status-row" role="status">
          {hud.feverTimer > 0 ? (
            <div className="status-pill is-fever">
              <strong>¡FRENESÍ ×2.5!</strong>
              <span className="status-bar" aria-hidden="true">
                <i
                  style={{
                    width: `${Math.round(
                      Math.max(0, Math.min(1, hud.feverTimer / Math.max(0.1, hud.feverMax))) * 100,
                    )}%`,
                  }}
                />
              </span>
            </div>
          ) : null}
          {hud.activePowerUp ? (
            <div className={`status-pill is-${hud.activePowerUp}`}>
              <strong>
                {hud.activePowerUp === "menta" ? "MENTA HELADA" : "IMÁN DE AZÚCAR"}
              </strong>
              <span className="status-bar" aria-hidden="true">
                <i
                  style={{
                    width: `${Math.round(
                      Math.max(0, Math.min(1, hud.powerUpTimer / Math.max(0.1, hud.powerUpMax))) * 100,
                    )}%`,
                  }}
                />
              </span>
            </div>
          ) : null}
          {hud.rushHour && hud.feverTimer <= 0 ? (
            <div className="status-pill is-rush">
              <strong>HORA PICO ×2</strong>
            </div>
          ) : null}
        </div>
      ) : null}

      {hud.inPuddle && !hud.finished ? (
        <div className="heat-warning" role="status">
          <FlameIcon size={15} />
          <strong>¡CALIENTE!</strong>
          <span>sal del charco</span>
        </div>
      ) : null}

      {showHint && !hud.finished ? (
        <div className="hint-banner" role="note">
          <span>Arrastra para moverte</span>
          <i aria-hidden="true" />
          <span>
            Toca <strong>ESTIRAR</strong> para pegarte a la suela
          </span>
        </div>
      ) : null}
    </div>
  );
}
