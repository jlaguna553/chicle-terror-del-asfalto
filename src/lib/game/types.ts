export type UpgradeKey = "elasticity" | "speed" | "heatResistance" | "value";

export type Upgrades = Record<UpgradeKey, number>;

export interface SaveData {
  version: 1;
  stickiness: number;
  bestScore: number;
  bestLevel: number;
  totalRuns: number;
  totalAbsorbed: number;
  totalStickinessEarned: number;
  upgrades: Upgrades;
  muted: boolean;
}

export interface PlayerStats {
  maxSpeed: number;
  absorbReach: number;
  meltRate: number;
  valueMultiplier: number;
  dashCooldown: number;
  tentacleBonus: number;
}

export type ObjectLevel = 1 | 2 | 3 | 4;

export type ObjectType =
  | "pelusa"
  | "hormiga"
  | "colilla"
  | "moneda"
  | "corcholata"
  | "llave"
  | "papas"
  | "zapato"
  | "telefono"
  | "patineta"
  | "paloma";

export interface ObjectDefinition {
  type: ObjectType;
  level: ObjectLevel;
  label: string;
  radius: number;
  mass: number;
  points: number;
  rare: boolean;
  colors: string[];
}

export type RoundEndReason = "time" | "melt" | "crushed" | "swept";

export interface RoundResult {
  score: number;
  mass: number;
  level: number;
  absorbed: number;
  rareAbsorbed: number;
  maxCombo: number;
  timeSurvived: number;
  timeLeft: number;
  reason: RoundEndReason;
  baseSticky: number;
  levelBonus: number;
  survivalBonus: number;
  stickyEarned: number;
}

export type PowerUpKind = "menta" | "iman" | "burbuja";

export interface HudState {
  score: number;
  mass: number;
  level: number;
  levelName: string;
  levelProgress: number;
  timeLeft: number;
  duration: number;
  stickyEarned: number;
  combo: number;
  comboTimer: number;
  comboMax: number;
  feverTimer: number;
  feverMax: number;
  activePowerUp: PowerUpKind | null;
  powerUpTimer: number;
  powerUpMax: number;
  rushHour: boolean;
  dashCooldown: number;
  dashCooldownMax: number;
  dashReady: boolean;
  inPuddle: boolean;
  finished: boolean;
  absorbed: number;
}

export interface UpgradeMeta {
  key: UpgradeKey;
  name: string;
  shortName: string;
  description: string;
  icon: "elasticity" | "speed" | "heat" | "value";
  accent: string;
  accentSoft: string;
  maxLevel: number;
  baseCost: number;
  costGrowth: number;
}
