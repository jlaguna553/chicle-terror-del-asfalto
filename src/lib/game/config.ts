import type {
  ObjectDefinition,
  ObjectLevel,
  ObjectType,
  PlayerStats,
  UpgradeKey,
  UpgradeMeta,
  Upgrades,
} from "./types";

export const WORLD_WIDTH = 450;
export const ROUND_DURATION = 75;
export const START_MASS = 12;
export const STEP = 1 / 60;
export const MAX_PARTICLES = 320;
export const MAX_ATTACHED_VISUAL = 14;
export const HUD_INTERVAL = 0.08;

/** Masa mínima necesaria para cada nivel (1 a 4). */
export const LEVEL_THRESHOLDS = [0, 28, 70, 140] as const;
export const LEVEL_NAMES = ["CHICLE", "PEGAJOSO", "MONSTRUO", "TITÁN"] as const;

export const COLORS = {
  ink: "#42242c",
  inkSoft: "#65434a",
  cream: "#fff4dc",
  paper: "#fff9ec",
  pink: "#ff6fa5",
  pinkDeep: "#e84784",
  pinkLight: "#ffb3d0",
  yellow: "#ffd05a",
  orange: "#ff9d3f",
  red: "#ef4b45",
  blue: "#3e73b7",
  teal: "#46b9ad",
  green: "#72b85b",
  brown: "#8a5a3c",
} as const;

export const UPGRADE_KEYS: UpgradeKey[] = [
  "elasticity",
  "speed",
  "heatResistance",
  "value",
];

export const UPGRADE_META: Record<UpgradeKey, UpgradeMeta> = {
  elasticity: {
    key: "elasticity",
    name: "Elasticidad",
    shortName: "Elasticidad",
    description: "Tentáculos más largos y mayor alcance para atrapar premios.",
    icon: "elasticity",
    accent: "#ff6fa5",
    accentSoft: "#ffe0ec",
    maxLevel: 5,
    baseCost: 50,
    costGrowth: 1.65,
  },
  speed: {
    key: "speed",
    name: "Velocidad",
    shortName: "Velocidad",
    description: "Deslízate más rápido por la banqueta y esquiva a tiempo.",
    icon: "speed",
    accent: "#3e8ecf",
    accentSoft: "#dcefff",
    maxLevel: 5,
    baseCost: 50,
    costGrowth: 1.65,
  },
  heatResistance: {
    key: "heatResistance",
    name: "Resistencia al calor",
    shortName: "Resist. calor",
    description: "Aguanta más segundos dentro de los charcos de agua caliente.",
    icon: "heat",
    accent: "#ff8a3d",
    accentSoft: "#ffe8d4",
    maxLevel: 5,
    baseCost: 50,
    costGrowth: 1.65,
  },
  value: {
    key: "value",
    name: "Multiplicador de valor",
    shortName: "Valor ×",
    description: "Cada bocado vale más puntos y más Pegajosidad al terminar.",
    icon: "value",
    accent: "#e9a323",
    accentSoft: "#fff0c2",
    maxLevel: 5,
    baseCost: 50,
    costGrowth: 1.65,
  },
};

export const UPGRADE_ORDER: UpgradeKey[] = [
  "elasticity",
  "speed",
  "heatResistance",
  "value",
];

export const OBJECT_DEFS: Record<ObjectType, ObjectDefinition> = {
  pelusa: {
    type: "pelusa",
    level: 1,
    label: "Pelusa",
    radius: 11,
    mass: 6,
    points: 60,
    rare: false,
    colors: ["#b9b6b0", "#dedbd3", "#777572"],
  },
  hormiga: {
    type: "hormiga",
    level: 1,
    label: "Hormiga",
    radius: 10,
    mass: 6,
    points: 60,
    rare: false,
    colors: ["#5a3024", "#8b4f36"],
  },
  colilla: {
    type: "colilla",
    level: 1,
    label: "Colilla",
    radius: 11,
    mass: 6,
    points: 60,
    rare: false,
    colors: ["#f2e2c4", "#e7953d"],
  },
  moneda: {
    type: "moneda",
    level: 2,
    label: "Moneda",
    radius: 13,
    mass: 11,
    points: 110,
    rare: false,
    colors: ["#ffd35a", "#e89a24"],
  },
  corcholata: {
    type: "corcholata",
    level: 2,
    label: "Corcholata",
    radius: 13,
    mass: 11,
    points: 110,
    rare: false,
    colors: ["#52b9ab", "#f0a13c", "#9a66cc"],
  },
  llave: {
    type: "llave",
    level: 2,
    label: "Llave",
    radius: 14,
    mass: 12,
    points: 120,
    rare: false,
    colors: ["#d9a04a", "#f5cf7e"],
  },
  papas: {
    type: "papas",
    level: 3,
    label: "Papas fritas",
    radius: 20,
    mass: 18,
    points: 180,
    rare: true,
    colors: ["#ef5546", "#ffd458"],
  },
  zapato: {
    type: "zapato",
    level: 3,
    label: "Zapato pequeño",
    radius: 19,
    mass: 17,
    points: 170,
    rare: true,
    colors: ["#e95545", "#f6ead2"],
  },
  telefono: {
    type: "telefono",
    level: 3,
    label: "Teléfono",
    radius: 19,
    mass: 18,
    points: 180,
    rare: true,
    colors: ["#5c4c92", "#3b3359", "#75d4cf"],
  },
  patineta: {
    type: "patineta",
    level: 4,
    label: "Patineta",
    radius: 31,
    mass: 28,
    points: 280,
    rare: true,
    colors: ["#f5a53c", "#3d3b47", "#fff1d2"],
  },
  paloma: {
    type: "paloma",
    level: 4,
    label: "Paloma",
    radius: 27,
    mass: 26,
    points: 260,
    rare: true,
    colors: ["#8e9fb4", "#6c7b92", "#7fc5ad"],
  },
};

export const OBJECT_TYPES_BY_LEVEL: Record<ObjectLevel, ObjectType[]> = {
  1: ["pelusa", "hormiga", "colilla"],
  2: ["moneda", "corcholata", "llave"],
  3: ["papas", "zapato", "telefono"],
  4: ["patineta", "paloma"],
};

/** Pesos de objetos que el chicle SÍ puede absorber en cada nivel. */
export const ELIGIBLE_LEVEL_WEIGHTS: Record<
  ObjectLevel,
  Partial<Record<ObjectLevel, number>>
> = {
  1: { 1: 1 },
  2: { 1: 0.42, 2: 0.58 },
  3: { 1: 0.24, 2: 0.36, 3: 0.4 },
  4: { 1: 0.16, 2: 0.26, 3: 0.3, 4: 0.28 },
};

/** Radio visual y de colisión del chicle según su masa. */
export function playerRadius(mass: number): number {
  return 22 + 3.6 * Math.sqrt(Math.max(0, mass - 6));
}

export function levelForMass(mass: number): ObjectLevel {
  if (mass >= LEVEL_THRESHOLDS[3]) return 4;
  if (mass >= LEVEL_THRESHOLDS[2]) return 3;
  if (mass >= LEVEL_THRESHOLDS[1]) return 2;
  return 1;
}

export function levelName(level: number): string {
  return LEVEL_NAMES[Math.max(0, Math.min(3, level - 1))];
}

export function levelProgress(mass: number): number {
  if (mass >= LEVEL_THRESHOLDS[3]) {
    return Math.max(0, Math.min(1, (mass - LEVEL_THRESHOLDS[3]) / 160));
  }
  const level = Math.min(3, levelForMass(mass));
  const low = LEVEL_THRESHOLDS[level - 1];
  const high = LEVEL_THRESHOLDS[level];
  return Math.max(0, Math.min(1, (mass - low) / (high - low)));
}

export function upgradeCost(key: UpgradeKey, currentLevel: number): number {
  const meta = UPGRADE_META[key];
  if (currentLevel >= meta.maxLevel) return 0;
  return Math.round(meta.baseCost * Math.pow(meta.costGrowth, currentLevel));
}

export function getPlayerStats(upgrades: Upgrades): PlayerStats {
  const e = upgrades.elasticity;
  const s = upgrades.speed;
  const h = upgrades.heatResistance;
  const v = upgrades.value;
  return {
    maxSpeed: 205 + 24 * s,
    absorbReach: 10 + 6.5 * e,
    meltRate: 7.5 * (1 - 0.14 * h),
    valueMultiplier: 1 + 0.2 * v,
    dashCooldown: 4.2 - 0.15 * s,
    tentacleBonus: 5 * e,
  };
}

export function upgradeEffectLabel(key: UpgradeKey, level: number): string {
  switch (key) {
    case "elasticity":
      return `+${Math.round(6.5 * level)} px de alcance`;
    case "speed":
      return `+${24 * level} px/s`;
    case "heatResistance":
      return `${Math.round((1 - (1 - 0.14 * level)) * 100)}% menos quemadura`;
    case "value":
      return `×${(1 + 0.2 * level).toFixed(1)} puntos y pego`;
  }
}
