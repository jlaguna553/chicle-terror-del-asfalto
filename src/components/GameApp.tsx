"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  COMBO_WINDOW,
  FEVER_DURATION,
  LEVEL_NAMES,
  ROUND_DURATION,
  START_MASS,
  UPGRADE_META,
  getPlayerStats,
} from "@/lib/game/config";
import { audio } from "@/lib/game/audio";
import {
  buyUpgrade,
  loadSave,
  recordRound,
  setMutedFlag,
} from "@/lib/game/storage";
import type {
  HudState,
  RoundResult,
  SaveData,
  UpgradeKey,
} from "@/lib/game/types";
import { ChicleAvatar } from "@/components/art/Brand";
import { RotateIcon } from "@/components/art/Icons";
import { Controls } from "@/components/Controls";
import { GameCanvas, type GameCanvasHandle } from "@/components/GameCanvas";
import { Hud } from "@/components/Hud";
import { MenuScreen } from "@/components/MenuScreen";
import { HowToPlay, InstallHelp, PauseOverlay } from "@/components/Modals";
import { ResultScreen, type ResultWithRecord } from "@/components/ResultScreen";
import { ShopScreen } from "@/components/ShopScreen";

type Screen = "menu" | "playing" | "result" | "shop";
type Modal = "howto" | "install" | null;
type ShopReturn = "menu" | "result";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const HINT_DURATION = 6.5;

export default function GameApp() {
  const [save, setSave] = useState<SaveData | null>(null);
  const saveRef = useRef<SaveData | null>(null);
  const [screen, setScreen] = useState<Screen>("menu");
  const [modal, setModal] = useState<Modal>(null);
  const [shopReturn, setShopReturn] = useState<ShopReturn>("menu");
  const [paused, setPaused] = useState(false);
  const [runId, setRunId] = useState(0);
  const [hud, setHud] = useState<HudState | null>(null);
  const [lastResult, setLastResult] = useState<ResultWithRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const canvasRef = useRef<GameCanvasHandle>(null);

  const applySave = useCallback((next: SaveData) => {
    saveRef.current = next;
    setSave(next);
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2200);
  }, []);

  // Carga inicial de localStorage + estado de instalación/PWA.
  useEffect(() => {
    const loaded = loadSave();
    saveRef.current = loaded;
    setSave(loaded);
    audio.setMuted(loaded.muted);

    const nav = navigator as Navigator & { standalone?: boolean };
    const media =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(display-mode: standalone)")
        : null;
    const syncStandalone = () => {
      setStandalone(Boolean(media?.matches || nav.standalone === true));
    };
    syncStandalone();
    media?.addEventListener?.("change", syncStandalone);

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      setStandalone(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      media?.removeEventListener?.("change", syncStandalone);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const toggleSound = useCallback(() => {
    const current = saveRef.current;
    if (!current) return;
    audio.unlock();
    const next = setMutedFlag(current, !current.muted);
    applySave(next);
    audio.setMuted(next.muted);
    if (!next.muted) audio.uiClick();
  }, [applySave]);

  const startGame = useCallback(() => {
    if (!saveRef.current) return;
    audio.unlock();
    audio.uiClick();
    setPaused(false);
    setHud(null);
    setLastResult(null);
    setRunId((value) => value + 1);
    setScreen("playing");
  }, []);

  const handleHud = useCallback((next: HudState) => {
    setHud(next);
  }, []);

  const handleRoundEnd = useCallback(
    (result: RoundResult) => {
      const current = saveRef.current;
      if (!current) return;
      const { save: next, newBest } = recordRound(current, result);
      applySave(next);
      setLastResult({ ...result, newBest });
      setPaused(false);
      setHud(null);
      setScreen("result");
    },
    [applySave],
  );

  const handlePause = useCallback(() => {
    setPaused(true);
    audio.setSizzle(false);
  }, []);

  const handleTogglePause = useCallback(() => {
    setPaused((value) => !value);
  }, []);

  const handleResume = useCallback(() => {
    setPaused(false);
    audio.uiClick();
  }, []);

  const handleRestart = useCallback(() => {
    audio.unlock();
    audio.uiClick();
    setPaused(false);
    setHud(null);
    setRunId((value) => value + 1);
  }, []);

  const handleExitToMenu = useCallback(() => {
    setPaused(false);
    setHud(null);
    setScreen("menu");
    audio.uiBack();
  }, []);

  const handleJoystick = useCallback((x: number, y: number) => {
    canvasRef.current?.setJoystick(x, y);
  }, []);

  const handleDash = useCallback(() => {
    canvasRef.current?.triggerDash();
  }, []);

  const openShop = useCallback((from: ShopReturn) => {
    audio.unlock();
    audio.uiClick();
    setShopReturn(from);
    setScreen("shop");
  }, []);

  const closeShop = useCallback(() => {
    setScreen(shopReturn);
    audio.uiBack();
  }, [shopReturn]);

  const handleBuy = useCallback(
    (key: UpgradeKey) => {
      const current = saveRef.current;
      if (!current) return;
      const result = buyUpgrade(current, key);
      if (result.bought) {
        applySave(result.save);
        audio.purchase();
        try {
          if (typeof navigator.vibrate === "function") navigator.vibrate(15);
        } catch {
          // vibración opcional
        }
        showToast(`¡${UPGRADE_META[key].name} mejorada!`);
      } else if (result.reason === "poor") {
        audio.uiBack();
        showToast("Te falta Pegajosidad");
      }
    },
    [applySave, showToast],
  );

  const openHowTo = useCallback(() => {
    audio.unlock();
    audio.uiClick();
    setModal("howto");
  }, []);

  const closeModal = useCallback(() => {
    setModal(null);
    audio.uiBack();
  }, []);

  const handleInstall = useCallback(async () => {
    audio.unlock();
    audio.uiClick();
    if (!installEvent) {
      setModal("install");
      return;
    }
    const promptEvent = installEvent;
    setInstallEvent(null);
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === "accepted") {
        showToast("¡Chicle instalado! Ábrelo desde tu pantalla de inicio.");
      }
    } catch {
      setModal("install");
    }
  }, [installEvent, showToast]);

  const fallbackHud = useMemo<HudState | null>(() => {
    if (!save) return null;
    return {
      score: 0,
      mass: START_MASS,
      level: 1,
      levelName: LEVEL_NAMES[0],
      levelProgress: 0,
      timeLeft: ROUND_DURATION,
      duration: ROUND_DURATION,
      stickyEarned: 0,
      combo: 0,
      comboTimer: 0,
      comboMax: COMBO_WINDOW,
      feverTimer: 0,
      feverMax: FEVER_DURATION,
      activePowerUp: null,
      powerUpTimer: 0,
      powerUpMax: 1,
      rushHour: false,
      dashCooldown: 0,
      dashCooldownMax: getPlayerStats(save.upgrades).dashCooldown,
      dashReady: true,
      inPuddle: false,
      finished: false,
      absorbed: 0,
    };
  }, [save]);

  if (!save) {
    return (
      <div className="app-stage">
        <div className="game-frame loading-frame" aria-busy="true">
          <div className="loading-box">
            <div className="loading-avatar">
              <ChicleAvatar className="h-full w-full" />
            </div>
            <p className="loading-title">CHICLE</p>
            <p className="loading-sub">Preparando el asfalto…</p>
          </div>
        </div>
      </div>
    );
  }

  const currentHud = hud ?? fallbackHud;
  const timeUrgent =
    Boolean(currentHud) &&
    !currentHud!.finished &&
    currentHud!.timeLeft <= 10 &&
    screen === "playing";
  const showHint =
    screen === "playing" &&
    !paused &&
    save.totalRuns === 0 &&
    currentHud!.timeLeft > ROUND_DURATION - HINT_DURATION &&
    !currentHud!.finished;

  return (
    <div className="app-stage">
      <div
        className={`game-frame ${screen === "playing" ? "is-playing" : ""}`}
        data-screen={screen}
      >
        {screen === "menu" ? (
          <MenuScreen
            save={save}
            standalone={standalone}
            onPlay={startGame}
            onShop={() => openShop("menu")}
            onHowTo={openHowTo}
            onInstall={() => {
              void handleInstall();
            }}
            onToggleMute={toggleSound}
          />
        ) : null}

        {screen === "playing" && currentHud ? (
          <div className="play-root">
            <div className="canvas-area">
              <GameCanvas
                key={runId}
                ref={canvasRef}
                upgrades={save.upgrades}
                paused={paused}
                onHud={handleHud}
                onRoundEnd={handleRoundEnd}
                onPause={handlePause}
                onTogglePause={handleTogglePause}
              />
            </div>
            <div
              className={`play-fx ${currentHud.inPuddle ? "is-hot" : ""} ${
                timeUrgent ? "is-time" : ""
              }`}
              aria-hidden="true"
            />
            <Hud
              hud={currentHud}
              muted={save.muted}
              onToggleMute={toggleSound}
              onPause={handlePause}
              showHint={showHint}
            />
            <Controls
              onJoystick={handleJoystick}
              onDash={handleDash}
              dashReady={currentHud.dashReady}
              dashCooldown={currentHud.dashCooldown}
              dashCooldownMax={currentHud.dashCooldownMax}
              disabled={paused || currentHud.finished}
            />
            {paused ? (
              <PauseOverlay
                onResume={handleResume}
                onRestart={handleRestart}
                onExit={handleExitToMenu}
              />
            ) : null}
          </div>
        ) : null}

        {screen === "result" && lastResult ? (
          <ResultScreen
            result={lastResult}
            save={save}
            onRetry={startGame}
            onShop={() => openShop("result")}
            onMenu={() => {
              setScreen("menu");
              audio.uiBack();
            }}
          />
        ) : null}

        {screen === "shop" ? (
          <ShopScreen save={save} onBack={closeShop} onBuy={handleBuy} />
        ) : null}

        {modal === "howto" ? <HowToPlay onClose={closeModal} /> : null}
        {modal === "install" ? <InstallHelp onClose={closeModal} /> : null}

        {toast ? (
          <div className="toast" role="status" data-testid="toast">
            {toast}
          </div>
        ) : null}
      </div>
      <div className="rotate-hint" aria-hidden="true">
        <RotateIcon size={34} />
        <span>Gira tu teléfono para jugar</span>
      </div>
    </div>
  );
}
