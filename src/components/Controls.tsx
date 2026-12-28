"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { audio } from "@/lib/game/audio";
import { StretchIcon } from "@/components/art/Icons";

interface ControlsProps {
  onJoystick: (x: number, y: number) => void;
  onDash: () => void;
  dashReady: boolean;
  dashCooldown: number;
  dashCooldownMax: number;
  disabled: boolean;
}

function Joystick({
  onJoystick,
  disabled,
}: {
  onJoystick: (x: number, y: number) => void;
  disabled: boolean;
}) {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const onJoystickRef = useRef(onJoystick);
  onJoystickRef.current = onJoystick;
  const [active, setActive] = useState(false);

  const reset = () => {
    pointerIdRef.current = null;
    setActive(false);
    if (knobRef.current) {
      knobRef.current.style.transform = "translate3d(0px, 0px, 0)";
    }
    onJoystickRef.current(0, 0);
  };

  useEffect(() => {
    if (disabled && pointerIdRef.current !== null) reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled]);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    const knob = knobRef.current;
    if (!base || !knob) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.29;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR && dist > 0) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    // Zona muerta del 5 %
    let nx = dx / maxR;
    let ny = dy / maxR;
    const mag = Math.hypot(nx, ny);
    if (mag < 0.06) {
      nx = 0;
      ny = 0;
    }
    knob.style.transform = `translate3d(${(nx * maxR).toFixed(1)}px, ${(ny * maxR).toFixed(1)}px, 0)`;
    onJoystickRef.current(nx, ny);
  };

  const handleDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || pointerIdRef.current !== null) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    audio.unlock();
    pointerIdRef.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Sin captura, el arrastre sigue funcionando mientras el dedo no salga.
    }
    setActive(true);
    updateFromPointer(event.clientX, event.clientY);
  };

  const handleMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== event.pointerId) return;
    if (disabled) return;
    updateFromPointer(event.clientX, event.clientY);
  };

  const handleUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== event.pointerId) return;
    reset();
  };

  return (
    <div className={`joystick-zone ${active ? "is-active" : ""}`}>
      <div
        ref={baseRef}
        className="joystick-base"
        role="group"
        aria-label="Joystick táctil para mover el chicle"
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        onLostPointerCapture={handleUp}
      >
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 118 118"
          aria-hidden="true"
        >
          <circle
            cx="59"
            cy="59"
            r="55"
            fill="none"
            stroke="rgba(255,244,220,0.4)"
            strokeWidth="1.6"
            strokeDasharray="2.5 6"
          />
          <g
            fill="none"
            stroke="rgba(255,244,220,0.7)"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M53 13 L59 7 L65 13" />
            <path d="M53 105 L59 111 L65 105" />
            <path d="M13 53 L7 59 L13 65" />
            <path d="M105 53 L111 59 L105 65" />
          </g>
        </svg>
        <div ref={knobRef} className="joystick-knob">
          <span className="joystick-knob-dot" />
          <span className="joystick-knob-gloss" />
        </div>
      </div>
      <span className="joystick-label">MUEVE</span>
    </div>
  );
}

function DashButton({
  onDash,
  dashReady,
  cooldown,
  cooldownMax,
  disabled,
}: {
  onDash: () => void;
  dashReady: boolean;
  cooldown: number;
  cooldownMax: number;
  disabled: boolean;
}) {
  const handledRef = useRef(false);
  const canDash = dashReady && !disabled;
  const cooling = cooldown > 0.03;
  const frac = cooldownMax > 0 ? Math.min(1, Math.max(0, cooldown / cooldownMax)) : 0;

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!canDash) return;
    event.preventDefault();
    audio.unlock();
    handledRef.current = true;
    onDash();
    window.setTimeout(() => {
      handledRef.current = false;
    }, 420);
  };

  const handleClick = () => {
    if (handledRef.current) return;
    if (!canDash) return;
    onDash();
  };

  return (
    <div className="dash-wrap">
      <button
        type="button"
        className="dash-btn"
        data-ready={canDash ? "true" : "false"}
        disabled={!canDash}
        aria-label={
          canDash
            ? "Estirar: dash elástico para pegarte a la suela del tenis"
            : cooling
              ? `Estirar recargándose, ${cooldown.toFixed(1)} segundos`
              : "Estirar no disponible"
        }
        onPointerDown={handlePointerDown}
        onClick={handleClick}
      >
        <span className="dash-btn-inner" aria-hidden="true">
          <StretchIcon className="dash-icon" size={40} />
          <span className="dash-text">ESTIRAR</span>
        </span>
        {cooling ? (
          <>
            <span
              className="dash-cool"
              aria-hidden="true"
              style={{
                background: `conic-gradient(rgba(43,26,24,0.64) ${(frac * 360).toFixed(1)}deg, rgba(43,26,24,0.14) 0deg)`,
              }}
            />
            <span className="dash-timer" aria-hidden="true">
              {cooldown < 10 ? cooldown.toFixed(1) : Math.ceil(cooldown)}
            </span>
          </>
        ) : null}
      </button>
      <span className="dash-caption">
        {cooling ? "RECARGANDO" : dashReady ? "DASH" : "ESTIRAR"}
      </span>
    </div>
  );
}

/** Controles inferiores: joystick suave a la izquierda y Estirar a la derecha. */
export function Controls({
  onJoystick,
  onDash,
  dashReady,
  dashCooldown,
  dashCooldownMax,
  disabled,
}: ControlsProps) {
  return (
    <div className="controls-layer">
      <Joystick onJoystick={onJoystick} disabled={disabled} />
      <div className="desktop-hints" aria-hidden="true">
        <span className="keycap">WASD</span> mover
        <span className="keycap">ESPACIO</span> estirar
      </div>
      <DashButton
        onDash={onDash}
        dashReady={dashReady}
        cooldown={dashCooldown}
        cooldownMax={dashCooldownMax}
        disabled={disabled}
      />
    </div>
  );
}
