import type { ReactNode, SVGProps } from "react";

type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & { size?: number };

function IconBase({
  size = 24,
  children,
  ...props
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

const INK = "#42242c";

export function PegoIcon({ size = 24, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <circle cx="12" cy="12" r="9.1" fill="#ffc744" stroke={INK} strokeWidth="2.3" />
      <circle cx="12" cy="12" r="6.35" fill="#ffdc6d" stroke="#c17d1e" strokeWidth="1.35" />
      <path
        d="M12 7.35l1.38 2.8 3.09.45-2.24 2.18.53 3.08L12 14.4l-2.76 1.46.53-3.08-2.24-2.18 3.09-.45L12 7.35z"
        fill="#fff6c9"
        stroke="#a96812"
        strokeWidth="0.85"
        strokeLinejoin="round"
      />
      <path
        d="M5.8 8.1a7.2 7.2 0 0 1 4.1-3.5"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.7"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function StarIcon({ size = 24, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path
        d="M12 2.6l2.8 5.68 6.27.91-4.54 4.42 1.07 6.25L12 16.9l-5.6 2.96 1.07-6.25L2.93 9.19l6.27-.91L12 2.6z"
        fill="#ffd05a"
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 10.4c.9-1.9 2.2-3.2 3.5-4.2"
        fill="none"
        stroke="#fff5c7"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.4V12l3 1.9" />
    </IconBase>
  );
}

export function PauseIcon(props: IconProps) {
  return (
    <IconBase {...props} fill="currentColor" stroke="none">
      <rect x="6.2" y="4.6" width="4.1" height="14.8" rx="1.6" />
      <rect x="13.7" y="4.6" width="4.1" height="14.8" rx="1.6" />
    </IconBase>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <IconBase {...props} fill="currentColor" stroke="none">
      <path d="M7.7 4.7c0-1 1.1-1.6 2-1.1l10 6.5c.8.5.8 1.8 0 2.3l-10 6.6c-.9.5-2-.1-2-1.1V4.7z" />
    </IconBase>
  );
}

export function SoundOnIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M4 9.6h3.1L11.4 6v12l-4.3-3.6H4V9.6z" fill="currentColor" stroke="none" />
      <path d="M15 9a4.4 4.4 0 0 1 0 6" />
      <path d="M17.8 6.4a8.2 8.2 0 0 1 0 11.2" />
    </IconBase>
  );
}

export function SoundOffIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M4 9.6h3.1L11.4 6v12l-4.3-3.6H4V9.6z" fill="currentColor" stroke="none" />
      <path d="M15.2 9.4l5 5.2M20.2 9.4l-5 5.2" />
    </IconBase>
  );
}

export function ShopIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M5.2 8.2h13.6l1 11.2a1.4 1.4 0 0 1-1.4 1.5H5.6a1.4 1.4 0 0 1-1.4-1.5l1-11.2z" />
      <path d="M8.6 9V7.2a3.4 3.4 0 0 1 6.8 0V9" />
      <path d="M9 13.2h6" />
    </IconBase>
  );
}

export function InfoIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="8.7" />
      <path d="M9.5 9.4a2.6 2.6 0 1 1 4.2 2.1c-.9.6-1.7 1.2-1.7 2.3" />
      <circle cx="12" cy="17" r="1" fill="currentColor" stroke="none" />
    </IconBase>
  );
}

export function InstallIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 3.8v10.4" />
      <path d="M8.2 10.6L12 14.4l3.8-3.8" />
      <path d="M4.6 16.3v2.3a1.7 1.7 0 0 0 1.7 1.7h11.4a1.7 1.7 0 0 0 1.7-1.7v-2.3" />
    </IconBase>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </IconBase>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M19 12H5.4" />
      <path d="M10.8 6.2L5 12l5.8 5.8" />
    </IconBase>
  );
}

export function BoltIcon(props: IconProps) {
  return (
    <IconBase {...props} fill="currentColor" stroke="none">
      <path d="M13.5 2.6c.5-.5 1.4-.1 1.3.6l-.9 6.2h4.2c.7 0 1.1.8.7 1.4l-8.3 10.6c-.5.5-1.4.1-1.3-.6l.9-6.2H5.9c-.7 0-1.1-.8-.7-1.4l8.3-10.6z" />
    </IconBase>
  );
}

export function TrophyIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M8 4.2h8v5.2a4 4 0 0 1-8 0V4.2z" fill="#ffd05a" />
      <path d="M8 5.8H5.2v1.9a3.1 3.1 0 0 0 3.2 3.1M16 5.8h2.8v1.9a3.1 3.1 0 0 1-3.2 3.1" />
      <path d="M12 13.5v3.2M8.2 20.2h7.6M9.3 16.7h5.4v3.5H9.3z" fill="#ffd05a" />
    </IconBase>
  );
}

export function RotateIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M19.3 8.6A8.1 8.1 0 1 0 20 14" />
      <path d="M19.8 3.9v5h-5" />
    </IconBase>
  );
}

export function HomeIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M3.8 11.4L12 4l8.2 7.4" />
      <path d="M5.8 10v9.2h12.4V10" />
      <path d="M10 19.2v-5.4h4v5.4" />
    </IconBase>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M4.6 12.6l4.6 4.5L19.4 6.8" />
    </IconBase>
  );
}

export function FlameIcon(props: IconProps) {
  return (
    <IconBase {...props} fill="currentColor" stroke="none">
      <path d="M12.6 2.3c.4 3-1.4 4.5-2.9 6.2-1.2 1.4-2.2 2.8-2.2 4.8a6.4 6.4 0 0 0 12.8.2c0-2.7-1.4-4.9-2.8-6.6-.5 1.3-1.2 2-2.1 2.4.6-2.3.2-5-2.8-7z" />
    </IconBase>
  );
}

/** Icono del botón Estirar: tentáculo elástico con chispas de velocidad. */
export function StretchIcon({ size = 44, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path
        d="M11 39c2.5-8.3 8.4-5.6 11.6-11.2 2.8-4.8 1.8-9.2 7.1-12.3 3.4-2 6.2-1.6 8.3-4.7"
        fill="none"
        stroke={INK}
        strokeWidth="12.5"
        strokeLinecap="round"
      />
      <path
        d="M11 39c2.5-8.3 8.4-5.6 11.6-11.2 2.8-4.8 1.8-9.2 7.1-12.3 3.4-2 6.2-1.6 8.3-4.7"
        fill="none"
        stroke="#ff7eb2"
        strokeWidth="7.6"
        strokeLinecap="round"
      />
      <path
        d="M11 39c2.5-8.3 8.4-5.6 11.6-11.2"
        fill="none"
        stroke="#ffc0dd"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="39" cy="9.6" r="6.8" fill="#ff7eb2" stroke={INK} strokeWidth="3.2" />
      <ellipse cx="37.2" cy="7.6" rx="2" ry="1.3" fill="#fff" fillOpacity="0.6" transform="rotate(-30 37.2 7.6)" />
      <circle cx="9.4" cy="40.6" r="5" fill="#ff7eb2" stroke={INK} strokeWidth="3" />
      <path d="M6.8 14.4l3.7 1.6M10.6 9.2l2.6 3.2M19.4 6.8l.6 4" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M38.6 31.2l1.2-4.2 1.2 4.2 4.2 1.2-4.2 1.2-1.2 4.2-1.2-4.2-4.2-1.2 4.2-1.2z" fill="#fff7de" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export type UpgradeIconName = "elasticity" | "speed" | "heat" | "value";

/** Glifos grandes para las tarjetas de la tienda. */
export function UpgradeGlyph({
  name,
  size = 46,
  ...props
}: IconProps & { name: UpgradeIconName }) {
  const common = {
    xmlns: "http://www.w3.org/2000/svg",
    width: size,
    height: size,
    viewBox: "0 0 48 48",
    "aria-hidden": true as const,
    focusable: "false" as const,
    ...props,
  };

  if (name === "elasticity") {
    return (
      <svg {...common}>
        <path d="M10 37c3-9 9-5 12-12 2.5-5.5 8.5-5.5 11-10.5 1.3-2.7 3.3-3.6 6.1-4.6" fill="none" stroke={INK} strokeWidth="8.4" strokeLinecap="round" />
        <path d="M10 37c3-9 9-5 12-12 2.5-5.5 8.5-5.5 11-10.5 1.3-2.7 3.3-3.6 6.1-4.6" fill="none" stroke="#ff7eb2" strokeWidth="4.8" strokeLinecap="round" />
        <circle cx="40.2" cy="9.4" r="4.6" fill="#ff7eb2" stroke={INK} strokeWidth="2.6" />
        <circle cx="9.2" cy="38.4" r="4.4" fill="#ff7eb2" stroke={INK} strokeWidth="2.6" />
        <path d="M7 11.8l3.4 1.6M11.2 6.4l2.3 3.2M20.2 5.2l.6 3.9M35.5 27.2l3.2 2.4M39.2 22l1.6 3.6" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "speed") {
    return (
      <svg {...common}>
        <path d="M5.5 13.5h8M3 20h8M7 27h5.5" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d="M27.3 5.4c.8-.8 2.2-.2 2.1 1l-1.5 9.7h7.1c1.1 0 1.7 1.3 1 2.1L19.8 39.2c-.8.8-2.1.2-2-1l1.4-9.8h-7c-1 0-1.7-1.2-1-2l16.1-21z" fill="#ffd05a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M27.3 9.4l-3.4 7.8" fill="none" stroke="#fff5c4" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "heat") {
    return (
      <svg {...common}>
        <path d="M24.8 5.3c1 6.4-3 9.6-5.8 13.2-2.3 3-4.2 5.8-4.2 9.8a10.2 10.2 0 0 0 20.4.2c0-4.2-2.2-7.7-4.5-10.4-.7 2.1-1.7 3.4-3.3 4.2 1-4 .3-10-2.6-17z" fill="#ff9d3f" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M24 24.5c1.7 2.3.8 3.9-.2 5.2-.8 1-1.4 1.8-1.4 3.1a4.2 4.2 0 0 0 8.4.1c0-1.7-.8-2.9-1.7-3.9-.3.7-.7 1.1-1.3 1.4.3-1.7 0-3.8-1.2-5.9h-2.6z" fill="#ffe27a" />
        <circle cx="37.5" cy="12.5" r="7.2" fill="#bfeaff" stroke={INK} strokeWidth="2.8" />
        <path d="M37.5 8.2v8.6M33.8 10.3l7.4 4.4M41.2 10.3l-7.4 4.4" fill="none" stroke="#2f7fb5" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="22" cy="27" r="14.5" fill="#ffc744" stroke={INK} strokeWidth="3" />
      <circle cx="22" cy="27" r="10.2" fill="#ffdc6d" stroke="#bf7a1c" strokeWidth="2" />
      <path d="M22 19.8l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.3-4.5 2.3.9-5-3.6-3.5 5-.7 2.2-4.5z" fill="#fff6c9" stroke="#a96812" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M33 10.2l9.6-3.4M36 14l6.6 1.8" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M37.4 6.6l1.5-2.6 1.5 2.6 2.6 1.5-2.6 1.5-1.5 2.6-1.5-2.6-2.6-1.5 2.6-1.5z" fill="#ff7eb2" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

export function HazardTrioIcon({ size = 44, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <circle cx="24" cy="26" r="19" fill="#ffe1d8" stroke="#ef4b45" strokeWidth="3.2" strokeDasharray="6 4" />
      <path d="M24 10l9.6 16.5a2.4 2.4 0 0 1-2.1 3.6H16.5a2.4 2.4 0 0 1-2.1-3.6L24 10z" fill="#ffd05a" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M24 18.8v6.2" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="24" cy="28.5" r="1.8" fill={INK} />
    </svg>
  );
}
