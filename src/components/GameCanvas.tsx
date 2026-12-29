"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { WORLD_WIDTH } from "@/lib/game/config";
import { ChicleEngine } from "@/lib/game/engine";
import type { HudState, RoundResult, Upgrades } from "@/lib/game/types";

export interface GameCanvasHandle {
  setJoystick(x: number, y: number): void;
  triggerDash(): boolean;
  unlockAudio(): void;
}

interface GameCanvasProps {
  upgrades: Upgrades;
  paused: boolean;
  onHud: (hud: HudState) => void;
  onRoundEnd: (result: RoundResult) => void;
  onPause: () => void;
  onTogglePause: () => void;
}

declare global {
  interface Window {
    __chicleEngine?: ChicleEngine;
  }
}

const MOVE_KEYS = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);

/**
 * Puente fino entre React y el motor. Todo el loop, la física y el render viven
 * en /lib/game; este componente solo mide el canvas y traduce eventos táctiles
 * y de teclado a la API del motor.
 */
export const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(
  function GameCanvas(
    { upgrades, paused, onHud, onRoundEnd, onPause, onTogglePause },
    ref,
  ) {
    const wrapRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const engineRef = useRef<ChicleEngine | null>(null);
    const dragPointerRef = useRef<number | null>(null);
    const [error, setError] = useState<string | null>(null);

    const onHudRef = useRef(onHud);
    onHudRef.current = onHud;
    const onRoundEndRef = useRef(onRoundEnd);
    onRoundEndRef.current = onRoundEnd;
    const onPauseRef = useRef(onPause);
    onPauseRef.current = onPause;
    const onTogglePauseRef = useRef(onTogglePause);
    onTogglePauseRef.current = onTogglePause;
    const pausedRef = useRef(paused);
    pausedRef.current = paused;
    const upgradesRef = useRef(upgrades);
    upgradesRef.current = upgrades;

    useImperativeHandle(
      ref,
      () => ({
        setJoystick(x: number, y: number) {
          engineRef.current?.setJoystick(x, y);
        },
        triggerDash() {
          return engineRef.current?.triggerDash() ?? false;
        },
        unlockAudio() {
          engineRef.current?.unlockAudio();
        },
      }),
      [],
    );

    // Montaje: crear motor, medir, arrancar y escuchar resize.
    useEffect(() => {
      const canvas = canvasRef.current;
      const wrap = wrapRef.current;
      if (!canvas || !wrap) return;

      const debug =
        typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).has("debug");
      let engine: ChicleEngine;
      try {
        engine = new ChicleEngine({
          canvas,
          upgrades: upgradesRef.current,
          debug,
          onHud: (hud) => onHudRef.current(hud),
          onRoundEnd: (result) => onRoundEndRef.current(result),
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo iniciar el lienzo del juego.",
        );
        return;
      }
      engineRef.current = engine;
      if (debug) window.__chicleEngine = engine;

      const resize = () => {
        const rect = wrap.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        engine.resize(rect.width, rect.height, dpr);
      };

      resize();
      engine.setPaused(pausedRef.current);
      engine.start();

      let resizeRaf = 0;
      const scheduleResize = () => {
        cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(() => {
          resize();
        });
      };
      const observer = new ResizeObserver(scheduleResize);
      observer.observe(wrap);
      window.addEventListener("orientationchange", scheduleResize);

      return () => {
        cancelAnimationFrame(resizeRaf);
        observer.disconnect();
        window.removeEventListener("orientationchange", scheduleResize);
        dragPointerRef.current = null;
        engine.destroy();
        if (engineRef.current === engine) engineRef.current = null;
        if (window.__chicleEngine === engine) delete window.__chicleEngine;
      };
    }, []);

    // Pausa / reanudación
    useEffect(() => {
      pausedRef.current = paused;
      const engine = engineRef.current;
      if (!engine) return;
      engine.setPaused(paused);
      if (paused) {
        dragPointerRef.current = null;
        engine.setDrag(false);
        engine.setKeyboard(0, 0);
      }
    }, [paused]);

    // Teclado (escritorio): WASD/flechas, Espacio/Shift = Estirar, P/Esc = pausa.
    useEffect(() => {
      const pressed = new Set<string>();
      const sync = () => {
        const x =
          (pressed.has("KeyD") || pressed.has("ArrowRight") ? 1 : 0) -
          (pressed.has("KeyA") || pressed.has("ArrowLeft") ? 1 : 0);
        const y =
          (pressed.has("KeyS") || pressed.has("ArrowDown") ? 1 : 0) -
          (pressed.has("KeyW") || pressed.has("ArrowUp") ? 1 : 0);
        engineRef.current?.setKeyboard(x, y);
      };
      const onKeyDown = (event: KeyboardEvent) => {
        const code = event.code;
        if (
          code === "Space" ||
          code === "ArrowUp" ||
          code === "ArrowDown" ||
          code === "ArrowLeft" ||
          code === "ArrowRight"
        ) {
          event.preventDefault();
        }
        if (code === "Escape" || code === "KeyP") {
          if (!event.repeat) onTogglePauseRef.current();
          return;
        }
        if (event.repeat) return;
        if (pausedRef.current) return;
        if (code === "Space" || code === "ShiftLeft" || code === "ShiftRight") {
          engineRef.current?.triggerDash();
          return;
        }
        if (MOVE_KEYS.has(code)) {
          pressed.add(code);
          sync();
        }
      };
      const onKeyUp = (event: KeyboardEvent) => {
        if (pressed.delete(event.code)) sync();
      };
      const onBlur = () => {
        pressed.clear();
        engineRef.current?.setKeyboard(0, 0);
      };
      window.addEventListener("keydown", onKeyDown, { passive: false });
      window.addEventListener("keyup", onKeyUp);
      window.addEventListener("blur", onBlur);
      return () => {
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("blur", onBlur);
      };
    }, []);

    // Auto-pausa si la pestaña/app pierde el foco o el sistema lo oculta.
    useEffect(() => {
      const onVisibility = () => {
        if (document.hidden) {
          const engine = engineRef.current;
          dragPointerRef.current = null;
          engine?.setDrag(false);
          engine?.setJoystick(0, 0);
          engine?.setKeyboard(0, 0);
          onPauseRef.current();
        }
      };
      document.addEventListener("visibilitychange", onVisibility);
      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
      };
    }, []);

    const toWorld = (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const unit = WORLD_WIDTH / rect.width;
      return {
        x: (clientX - rect.left) * unit,
        y: (clientY - rect.top) * unit,
      };
    };

    const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
      if (pausedRef.current) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (dragPointerRef.current !== null) return;
      event.preventDefault();
      const engine = engineRef.current;
      const canvas = canvasRef.current;
      if (!engine || !canvas) return;
      engine.unlockAudio();
      dragPointerRef.current = event.pointerId;
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // Algunos navegadores antiguos no soportan captura; seguimos con burbujeo.
      }
      const p = toWorld(event.clientX, event.clientY);
      engine.setJoystick(0, 0);
      engine.setDrag(true, p.x, p.y);
    };

    const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
      if (dragPointerRef.current !== event.pointerId) return;
      if (pausedRef.current) return;
      const engine = engineRef.current;
      if (!engine) return;
      const p = toWorld(event.clientX, event.clientY);
      engine.setDrag(true, p.x, p.y);
    };

    const endDrag = (event: ReactPointerEvent<HTMLCanvasElement>) => {
      if (dragPointerRef.current !== event.pointerId) return;
      dragPointerRef.current = null;
      engineRef.current?.setDrag(false);
    };

    return (
      <div ref={wrapRef} className="absolute inset-0 overflow-hidden">
        <canvas
          ref={canvasRef}
          width={500}
          height={800}
          className="canvas-play block h-full w-full cursor-crosshair touch-none select-none"
          aria-label="Campo de juego de Chicle: Terror del Asfalto. Arrastra para moverte y absorbe objetos."
          role="img"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
          onContextMenu={(event) => event.preventDefault()}
        />
        {error ? (
          <div className="absolute inset-0 grid place-items-center bg-[#2a1c1a] p-6 text-center text-[#fff4dc]">
            <div>
              <p className="font-display text-xl font-bold">No se pudo iniciar el juego</p>
              <p className="mt-2 text-sm opacity-80">{error}</p>
            </div>
          </div>
        ) : null}
      </div>
    );
  },
);
