import type {
  ObjectDefinition,
  ObjectLevel,
  ObjectType,
  PlayerStats,
  UpgradeKey,
  UpgradeMeta,
  Upgrades,
} from "./types";

/**
 * Lienzo lógico más amplio: aleja un poco la "cámara" para que el chicle y los
 * peligros ocupen menos proporción de la pantalla y haya más espacio para esquivar.
 */
export const WORLD_WIDTH = 500;
export const ROUND_DURATION = 75;
export const START_MASS = 12;
export const STEP = 1 / 60;
export const MAX_PARTICLES = 360;
export const MAX_ATTACHED_VISUAL = 14;
export const HUD_INTERVAL = 0.08;
export const COMBO_WINDOW = 3.0;
export const FEVER_COMBO_STEP = 8;
export const FEVER_DURATION = 6.5;
export const RUSH_HOUR_TIME = 15;

/**
 * Masa mínima para cada nivel (1 a 4). La curva es creciente: cada nivel exige
 * bastante más masa que el anterior. Inspirada en la progresión por escalones
 * de Katamari Damacy, Hole.io y Tasty Planet, comprimida a una ronda de 75 s.
 */
export const LEVEL_THRESHOLDS = [0, 56, 150, 330] as const;
export const LEVEL_NAMES = ["CHICLE", "PEGAJOSO", "MONSTRUO", "TITÁN"] as const;

/** Pérdidas de masa por golpe, suavizadas para una progresión más pausada. */
export const CRUSH_MASS_LOSS = 0.24;
export const SPATULA_MASS_LOSS = 0.1;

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

/**
 * Objetos de la banqueta. La masa y los puntos crecen ~3.3× por nivel, mientras
 * que los umbrales del chicle crecen aún más: cada nivel se siente como un
 * pequeño salto de escala y no como una avalancha instantánea.
 */
export const OBJECT_DEFS: Record<ObjectType, ObjectDefinition> = {
  pelusa: {
    type: "pelusa",
    level: 1,
    label: "Pelusa",
    radius: 11,
    mass: 3,
    points: 30,
    rare: false,
    colors: ["#b9b6b0", "#dedbd3", "#777572"],
  },
  hormiga: {
    type: "hormiga",
    level: 1,
    label: "Hormiga",
    radius: 10,
    mass: 3,
    points: 30,
    rare: false,
    colors: ["#5a3024", "#8b4f36"],
  },
  colilla: {
    type: "colilla",
    level: 1,
    label: "Colilla",
    radius: 11,
    mass: 3,
    points: 30,
    rare: false,
    colors: ["#f2e2c4", "#e7953d"],
  },
  moneda: {
    type: "moneda",
    level: 2,
    label: "Moneda",
    radius: 13,
    mass: 6,
    points: 60,
    rare: false,
    colors: ["#ffd35a", "#e89a24"],
  },
  corcholata: {
    type: "corcholata",
    level: 2,
    label: "Corcholata",
    radius: 13,
    mass: 6,
    points: 60,
    rare: false,
    colors: ["#52b9ab", "#f0a13c", "#9a66cc"],
  },
  llave: {
    type: "llave",
    level: 2,
    label: "Llave",
    radius: 14,
    mass: 6,
    points: 60,
    rare: false,
    colors: ["#d9a04a", "#f5cf7e"],
  },
  papas: {
    type: "papas",
    level: 3,
    label: "Papas fritas",
    radius: 20,
    mass: 10,
    points: 100,
    rare: true,
    colors: ["#ef5546", "#ffd458"],
  },
  zapato: {
    type: "zapato",
    level: 3,
    label: "Zapato pequeño",
    radius: 19,
    mass: 10,
    points: 100,
    rare: true,
    colors: ["#e95545", "#f6ead2"],
  },
  telefono: {
    type: "telefono",
    level: 3,
    label: "Teléfono",
    radius: 19,
    mass: 10,
    points: 100,
    rare: true,
    colors: ["#5c4c92", "#3b3359", "#75d4cf"],
  },
  patineta: {
    type: "patineta",
    level: 4,
    label: "Patineta",
    radius: 31,
    mass: 16,
    points: 160,
    rare: true,
    colors: ["#f5a53c", "#3d3b47", "#fff1d2"],
  },
  paloma: {
    type: "paloma",
    level: 4,
    label: "Paloma",
    radius: 27,
    mass: 16,
    points: 160,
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
  3: { 1: 0.22, 2: 0.35, 3: 0.43 },
  4: { 1: 0.15, 2: 0.24, 3: 0.31, 4: 0.3 },
};

/**
 * Radio visual/de colisión del chicle. Crece de forma acotada (28.5 → 45 px
 * lógicos) para que nunca tape la banqueta ni convierta los peligros en
 * inevitables, aunque sigas absorbiendo masa.
 */
const RADIUS_ANCHORS: ReadonlyArray<readonly [number, number]> = [
  [START_MASS, 28.5],
  [56, 32],
  [150, 36],
  [330, 40.5],
  [700, 45],
];

export function playerRadius(mass: number): number {
  if (mass <= RADIUS_ANCHORS[0][0]) return RADIUS_ANCHORS[0][1];
  for (let i = 1; i < RADIUS_ANCHORS.length; i += 1) {
    const [m0, r0] = RADIUS_ANCHORS[i - 1];
    const [m1, r1] = RADIUS_ANCHORS[i];
    if (mass <= m1) {
      const t = (mass - m0) / (m1 - m0);
      // Suavizado para que el crecimiento se sienta orgánico y no a saltos.
      const eased = t * t * (3 - 2 * t);
      return r0 + (r1 - r0) * eased;
    }
  }
  return RADIUS_ANCHORS[RADIUS_ANCHORS.length - 1][1];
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
    // En nivel 4 la barra sigue llenándose como "maestría" hasta 600 de masa.
    return Math.max(0, Math.min(1, (mass - LEVEL_THRESHOLDS[3]) / 270));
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
    // +20 px/s respecto a la versión anterior para compensar el lienzo más amplio.
    maxSpeed: 225 + 24 * s,
    absorbReach: 10 + 6.5 * e,
    meltRate: 6.5 * (1 - 0.14 * h),
    valueMultiplier: 1 + 0.2 * v,
    dashCooldown: 3.2 - 0.18 * s,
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
      return `${Math.round(14 * level)}% menos quemadura`;
    case "value":
      return `×${(1 + 0.2 * level).toFixed(1)} puntos y pego`;
  }
}
