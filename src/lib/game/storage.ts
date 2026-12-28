import { UPGRADE_KEYS, UPGRADE_META, upgradeCost } from "./config";
import type {
  RoundResult,
  SaveData,
  UpgradeKey,
  Upgrades,
} from "./types";

export const SAVE_KEY = "chicle-terror-del-asfalto.save.v1";

function emptyUpgrades(): Upgrades {
  return { elasticity: 0, speed: 0, heatResistance: 0, value: 0 };
}

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    stickiness: 0,
    bestScore: 0,
    bestLevel: 1,
    totalRuns: 0,
    totalAbsorbed: 0,
    totalStickinessEarned: 0,
    upgrades: emptyUpgrades(),
    muted: false,
  };
}

function safeInt(value: unknown, fallback = 0, min = 0, max = 9_999_999): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(num)));
}

/** Normaliza cualquier objeto (incluso datos viejos o corruptos) a un SaveData válido. */
export function sanitizeSave(raw: unknown): SaveData {
  const base = createDefaultSave();
  if (!raw || typeof raw !== "object") return base;
  const data = raw as Partial<SaveData> & { upgrades?: Partial<Upgrades> };
  const upgrades = emptyUpgrades();

  for (const key of UPGRADE_KEYS) {
    upgrades[key] = safeInt(
      data.upgrades?.[key],
      0,
      0,
      UPGRADE_META[key].maxLevel,
    );
  }

  return {
    version: 1,
    stickiness: safeInt(data.stickiness, 0, 0, 9_999_999),
    bestScore: safeInt(data.bestScore, 0, 0, 99_999_999),
    bestLevel: safeInt(data.bestLevel, 1, 1, 4),
    totalRuns: safeInt(data.totalRuns, 0, 0, 9_999_999),
    totalAbsorbed: safeInt(data.totalAbsorbed, 0, 0, 99_999_999),
    totalStickinessEarned: safeInt(
      data.totalStickinessEarned,
      0,
      0,
      99_999_999,
    ),
    upgrades,
    muted: Boolean(data.muted),
  };
}

function resolveStorage(storage?: Storage | null): Storage | null {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Carga la partida persistente. Nunca lanza: si localStorage falla, devuelve una partida nueva. */
export function loadSave(storage?: Storage | null): SaveData {
  const store = resolveStorage(storage);
  if (!store) return createDefaultSave();
  try {
    const raw = store.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    return sanitizeSave(JSON.parse(raw));
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: SaveData, storage?: Storage | null): boolean {
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    store.setItem(SAVE_KEY, JSON.stringify(sanitizeSave(save)));
    return true;
  } catch {
    return false;
  }
}

export interface BuyUpgradeResult {
  save: SaveData;
  bought: boolean;
  cost: number;
  reason?: "max" | "poor";
}

/** Compra una mejora de forma atómica sobre una copia del guardado. */
export function buyUpgrade(
  save: SaveData,
  key: UpgradeKey,
  storage?: Storage | null,
): BuyUpgradeResult {
  const current = sanitizeSave(save);
  const level = current.upgrades[key];
  const meta = UPGRADE_META[key];
  const cost = upgradeCost(key, level);

  if (level >= meta.maxLevel) {
    return { save: current, bought: false, cost: 0, reason: "max" };
  }
  if (current.stickiness < cost) {
    return { save: current, bought: false, cost, reason: "poor" };
  }

  const next: SaveData = {
    ...current,
    stickiness: current.stickiness - cost,
    upgrades: { ...current.upgrades, [key]: level + 1 },
  };
  persistSave(next, storage);
  return { save: next, bought: true, cost };
}

export interface RecordRoundResult {
  save: SaveData;
  newBest: boolean;
}

/** Suma la recompensa de una ronda, actualiza récords y persiste. */
export function recordRound(
  save: SaveData,
  result: RoundResult,
  storage?: Storage | null,
): RecordRoundResult {
  const current = sanitizeSave(save);
  const reward = Math.max(0, Math.floor(result.stickyEarned));
  const newBest = result.score > current.bestScore;
  const next: SaveData = {
    ...current,
    stickiness: current.stickiness + reward,
    bestScore: Math.max(current.bestScore, Math.floor(result.score)),
    bestLevel: Math.max(current.bestLevel, Math.floor(result.level)),
    totalRuns: current.totalRuns + 1,
    totalAbsorbed: current.totalAbsorbed + Math.max(0, result.absorbed),
    totalStickinessEarned: current.totalStickinessEarned + reward,
  };
  persistSave(next, storage);
  return { save: next, newBest };
}

export function setMutedFlag(
  save: SaveData,
  muted: boolean,
  storage?: Storage | null,
): SaveData {
  const next: SaveData = { ...sanitizeSave(save), muted };
  persistSave(next, storage);
  return next;
}

export function resetSave(storage?: Storage | null): SaveData {
  const fresh = createDefaultSave();
  persistSave(fresh, storage);
  return fresh;
}
