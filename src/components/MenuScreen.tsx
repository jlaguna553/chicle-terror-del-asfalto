"use client";

import type { SaveData } from "@/lib/game/types";
import { BlobMascot, SneakerArt } from "@/components/art/Brand";
import {
  FlameIcon,
  InfoIcon,
  InstallIcon,
  PegoIcon,
  PlayIcon,
  ShopIcon,
  SoundOffIcon,
  SoundOnIcon,
  TrophyIcon,
} from "@/components/art/Icons";

interface MenuScreenProps {
  save: SaveData;
  standalone: boolean;
  onPlay: () => void;
  onShop: () => void;
  onHowTo: () => void;
  onInstall: () => void;
  onToggleMute: () => void;
}

function formatNumber(value: number): string {
  return Math.round(value).toLocaleString("es-MX");
}

export function MenuScreen({
  save,
  standalone,
  onPlay,
  onShop,
  onHowTo,
  onInstall,
  onToggleMute,
}: MenuScreenProps) {
  return (
    <section
      className="screen menu-screen"
      data-testid="menu-screen"
      aria-label="Menú principal de Chicle: Terror del Asfalto"
    >
      <div className="menu-texture" aria-hidden="true" />
      <div className="menu-inner">
        <header className="menu-top">
          <div className="menu-tag">
            <FlameIcon size={14} />
            <span>UN DEDO · CERO PIEDAD</span>
          </div>
          <div className="menu-top-actions">
            {!standalone ? (
              <button
                type="button"
                className="round-btn"
                onClick={onInstall}
                aria-label="Instalar Chicle como aplicación"
                title="Instalar app"
              >
                <InstallIcon size={19} />
              </button>
            ) : null}
            <button
              type="button"
              className="round-btn"
              onClick={onToggleMute}
              aria-label={save.muted ? "Activar sonido" : "Silenciar sonido"}
              aria-pressed={save.muted}
            >
              {save.muted ? <SoundOffIcon size={19} /> : <SoundOnIcon size={19} />}
            </button>
          </div>
        </header>

        <div className="menu-hero">
          <div className="hero-heading">
            <h1 className="logo" aria-label="Chicle: Terror del Asfalto">
              <span className="logo-main">CHICLE</span>
              <span className="logo-ribbon">
                <span>TERROR DEL ASFALTO</span>
              </span>
            </h1>
          </div>

          <div className="hero-art" aria-hidden="true">
            <div className="hero-glow" />
            <div className="hero-ring hero-ring-a" />
            <div className="hero-ring hero-ring-b" />
            <SneakerArt className="hero-sneaker" />
            <div className="hero-mascot">
              <div className="hero-mascot-bob">
                <BlobMascot className="h-full w-full" />
              </div>
            </div>
            <span className="hero-sticker hero-sticker-a">¡ÑAM!</span>
            <span className="hero-sticker hero-sticker-b">100% PEGAJOSO</span>
            <span className="hero-spark s1">✦</span>
            <span className="hero-spark s2">✦</span>
            <span className="hero-spark s3">✦</span>
          </div>
        </div>

        <div className="menu-actions">
          <button
            type="button"
            className="btn-play"
            data-testid="play-button"
            onClick={onPlay}
          >
            <span className="btn-play-icon" aria-hidden="true">
              <PlayIcon size={25} />
            </span>
            <span className="btn-play-text">JUGAR</span>
            <span className="btn-play-note">1 toque</span>
          </button>

          <div className="menu-secondary">
            <button
              type="button"
              className="btn-shop"
              data-testid="shop-button"
              onClick={onShop}
            >
              <ShopIcon size={19} />
              <span>TIENDA</span>
              {save.stickiness > 0 ? (
                <span className="btn-count">{formatNumber(save.stickiness)}</span>
              ) : null}
            </button>
            <button
              type="button"
              className="btn-ghost"
              data-testid="howto-button"
              onClick={onHowTo}
            >
              <InfoIcon size={18} />
              <span>CÓMO JUGAR</span>
            </button>
          </div>
        </div>

        <footer className="menu-footer">
          <div className="menu-stat">
            <TrophyIcon size={17} />
            <span>RÉCORD</span>
            <strong>{formatNumber(save.bestScore)}</strong>
          </div>
          <div className="menu-stat">
            <PegoIcon size={18} />
            <span>PEGO</span>
            <strong>{formatNumber(save.stickiness)}</strong>
          </div>
        </footer>
      </div>
    </section>
  );
}
