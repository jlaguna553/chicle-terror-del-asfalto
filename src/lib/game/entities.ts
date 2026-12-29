import { OBJECT_DEFS, STEP, WORLD_WIDTH } from "./config";
import type {
  ObjectLevel,
  ObjectType,
  PlayerStats,
  PowerUpKind,
  RoundEndReason,
} from "./types";

export interface GameField {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

export interface AmbientMote {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
  alpha: number;
}

export interface TentaclePoint {
  x: number;
  y: number;
  px: number;
  py: number;
}

export interface TentacleChain {
  angle: number;
  phase: number;
  lengthFactor: number;
  widthFactor: number;
  arm: boolean;
  points: TentaclePoint[];
}

export interface AttachedItem {
  type: ObjectType;
  variant: number;
  radius: number;
  orbitAngle: number;
  orbitDist: number;
  tilt: number;
  spinOffset: number;
}

export type PlayerExpression =
  | "idle"
  | "happy"
  | "dash"
  | "hurt"
  | "hot"
  | "latched"
  | "scared"
  | "fever";

export interface LatchState {
  shoe: SneakerEntity;
  timer: number;
  duration: number;
  anchorX: number;
  anchorY: number;
  flung: boolean;
  bonusTextShown: boolean;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  mass: number;
  level: ObjectLevel;
  spin: number;
  rotation: number;
  stretchAmount: number;
  stretchAngle: number;
  stretchX: number;
  stretchY: number;
  absorbPulse: number;
  breathe: number;
  dashTime: number;
  dashCooldown: number;
  dashDirX: number;
  dashDirY: number;
  latchGrace: number;
  launchTime: number;
  launchVx: number;
  launchVy: number;
  invuln: number;
  heatFlash: number;
  expression: PlayerExpression;
  expressionTimer: number;
  blinkTimer: number;
  lookX: number;
  lookY: number;
  lastDirX: number;
  lastDirY: number;
  attached: AttachedItem[];
  attachedCount: number;
  tentacles: TentacleChain[];
  latch: LatchState | null;
  inPuddle: boolean;
  squashX: number;
  squashY: number;
  squashVelX: number;
  squashVelY: number;
}

export interface WorldObject {
  id: number;
  type: ObjectType;
  level: ObjectLevel;
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  variant: number;
  rotation: number;
  spin: number;
  bobPhase: number;
  age: number;
  life: number;
  spawnAge: number;
  dead: boolean;
  notifyCooldown: number;
  wanderAngle: number;
  wanderTimer: number;
  /** Succión elástica: cuando > 0 el objeto es jalado por un hilo de chicle. */
  pulling: boolean;
  pullProgress: number;
  pullDuration: number;
  pullStartX: number;
  pullStartY: number;
}

export interface PowerUpEntity {
  id: number;
  kind: PowerUpKind;
  x: number;
  y: number;
  r: number;
  age: number;
  life: number;
  bobPhase: number;
  dead: boolean;
}

export interface GumTrailMark {
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface Afterimage {
  x: number;
  y: number;
  r: number;
  stretchAngle: number;
  stretchX: number;
  stretchY: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface CenterBanner {
  text: string;
  subtext: string;
  color: string;
  life: number;
  maxLife: number;
}

export type SneakerPhase = "warn" | "stomp" | "lift";

export interface SneakerEntity {
  id: number;
  x: number;
  y: number;
  radius: number;
  angle: number;
  variant: number;
  phase: SneakerPhase;
  timer: number;
  duration: number;
  hitDone: boolean;
  latched: boolean;
  dashLatch: boolean;
  landed: boolean;
  nearMissDone: boolean;
  seed: number;
}

export interface PuddleEntity {
  id: number;
  x: number;
  y: number;
  r: number;
  age: number;
  life: number;
  warmup: number;
  fadeOut: number;
  seed: number;
  phase: "forming" | "active" | "evaporating";
  phaseT: number;
  wasInside: boolean;
}

export type SpatulaAxis = "h" | "v";

export interface SpatulaEntity {
  id: number;
  axis: SpatulaAxis;
  x: number;
  y: number;
  lane: number;
  dir: 1 | -1;
  speed: number;
  phase: "warn" | "sweep";
  timer: number;
  warnDuration: number;
  length: number;
  thickness: number;
  hitCooldown: number;
  trailTimer: number;
  nearMissDone: boolean;
  variant: number;
}

export type ParticleKind =
  | "goo"
  | "star"
  | "ring"
  | "steam"
  | "crumb"
  | "text"
  | "splash"
  | "sparkle"
  | "speedline"
  | "bubble";

export interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  drag: number;
  rot: number;
  vr: number;
  text?: string;
  fontSize?: number;
  alpha?: number;
  stroke?: string;
}

export interface GameState {
  worldW: number;
  worldH: number;
  elapsed: number;
  duration: number;
  timeLeft: number;
  time: number;
  player: PlayerState;
  objects: WorldObject[];
  powerups: PowerUpEntity[];
  sneakers: SneakerEntity[];
  puddles: PuddleEntity[];
  spatulas: SpatulaEntity[];
  particles: Particle[];
  trails: GumTrailMark[];
  afterimages: Afterimage[];
  banner: CenterBanner | null;
  field: GameField;
  motes: AmbientMote[];
  stats: PlayerStats;
  score: number;
  absorbed: number;
  rareAbsorbed: number;
  combo: number;
  comboTimer: number;
  maxCombo: number;
  feverTimer: number;
  mintTimer: number;
  magnetTimer: number;
  rushHour: boolean;
  cameraZoom: number;
  shake: number;
  shakeX: number;
  shakeY: number;
  damageFlash: number;
  heatFlash: number;
  feverFlash: number;
  pointerActive: boolean;
  pointerX: number;
  pointerY: number;
  roundOver: boolean;
  outroTimer: number;
  outroReason: RoundEndReason | null;
  roundLabel: string;
}

export type Rng = () => number;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function randRange(rng: Rng, min: number, max: number): number {
  return min + (max - min) * rng();
}

export function pickOne<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

export function shortestAngle(from: number, to: number): number {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

const TENTACLE_LAYOUT = [
  { angle: -2.76, lengthFactor: 1.02, widthFactor: 0.43, arm: true, points: 6 },
  { angle: -2.06, lengthFactor: 0.69, widthFactor: 0.33, arm: false, points: 5 },
  { angle: -1.42, lengthFactor: 1.13, widthFactor: 0.46, arm: true, points: 7 },
  { angle: -0.78, lengthFactor: 0.75, widthFactor: 0.35, arm: false, points: 5 },
  { angle: -0.12, lengthFactor: 1.04, widthFactor: 0.43, arm: true, points: 6 },
  { angle: 0.58, lengthFactor: 0.74, widthFactor: 0.34, arm: false, points: 5 },
  { angle: 1.26, lengthFactor: 1.1, widthFactor: 0.45, arm: true, points: 7 },
  { angle: 1.96, lengthFactor: 0.71, widthFactor: 0.34, arm: false, points: 5 },
  { angle: 2.64, lengthFactor: 1.0, widthFactor: 0.42, arm: true, points: 6 },
] as const;

export function createPlayer(
  x: number,
  y: number,
  mass: number,
  radius: number,
  rng: Rng,
): PlayerState {
  const player: PlayerState = {
    x,
    y,
    vx: 0,
    vy: 0,
    r: radius,
    mass,
    level: 1,
    spin: 0,
    rotation: 0,
    stretchAmount: 0,
    stretchAngle: 0,
    stretchX: 1,
    stretchY: 1,
    absorbPulse: 0,
    breathe: 0,
    dashTime: 0,
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: -1,
    latchGrace: 0,
    launchTime: 0,
    launchVx: 0,
    launchVy: 0,
    invuln: 0,
    heatFlash: 0,
    expression: "idle",
    expressionTimer: 0,
    blinkTimer: 1.5 + rng() * 2,
    lookX: 0,
    lookY: 0,
    lastDirX: 0,
    lastDirY: -1,
    attached: [],
    attachedCount: 0,
    tentacles: [],
    latch: null,
    inPuddle: false,
    squashX: 1,
    squashY: 1,
    squashVelX: 0,
    squashVelY: 0,
  };

  player.tentacles = TENTACLE_LAYOUT.map((layout) => {
    const root = radius * 0.8;
    const total = (radius * 0.62 * layout.lengthFactor + 6) / (layout.points - 1);
    const points: TentaclePoint[] = [];
    for (let i = 0; i < layout.points; i += 1) {
      const dist = root + total * i;
      const px = x + Math.cos(layout.angle) * dist;
      const py = y + Math.sin(layout.angle) * dist;
      points.push({ x: px, y: py, px, py });
    }
    return {
      angle: layout.angle,
      phase: rng() * Math.PI * 2,
      lengthFactor: layout.lengthFactor,
      widthFactor: layout.widthFactor,
      arm: layout.arm,
      points,
    };
  });
  return player;
}

export interface TentacleOptions {
  time: number;
  maxSpeed: number;
  tentacleBonus: number;
  pointerActive: boolean;
  pointerX: number;
  pointerY: number;
}

/**
 * Física Verlet de tentáculos: cada cadena está anclada al cuerpo, persigue una
 * dirección de reposo ondulante y se estira hacia el dedo o el dash. El largo
 * máximo por segmento evita que se rompa y produce el tirón elástico.
 */
export function updateTentacles(player: PlayerState, options: TentacleOptions): void {
  const { time, pointerActive, pointerX, pointerY } = options;
  const dash = player.dashTime > 0;
  const speed = Math.hypot(player.vx, player.vy);
  const speedNorm = clamp(speed / options.maxSpeed, 0, 1);
  const pointerAngle = Math.atan2(pointerY - player.y, pointerX - player.x);
  const dashAngle = Math.atan2(player.dashDirY, player.dashDirX);
  const biasAngle = dash ? dashAngle : pointerActive ? pointerAngle : player.stretchAngle;
  const biasStrength = dash ? 1 : pointerActive ? clamp(0.72 + player.absorbPulse * 0.12, 0, 0.95) : 0;
  const bodyRot = player.spin * 0.55;
  const segDamp = 0.9;

  for (const chain of player.tentacles) {
    const n = chain.points.length;
    const rootX = player.x + Math.cos(chain.angle + bodyRot) * player.r * 0.78;
    const rootY = player.y + Math.sin(chain.angle + bodyRot) * player.r * 0.78;
    chain.points[0].x = rootX;
    chain.points[0].y = rootY;
    chain.points[0].px = rootX;
    chain.points[0].py = rootY;

    const localAngle = chain.angle + bodyRot;
    const alignment = Math.cos(localAngle - biasAngle);
    const forward = biasStrength * Math.max(0, alignment);
    const targetLen =
      (player.r * 0.62 * chain.lengthFactor + 6 + options.tentacleBonus) *
      (1 +
        (dash ? 0.5 : 0) +
        speedNorm * 0.13 +
        forward * 0.36 +
        player.absorbPulse * 0.08);
    const seg = targetLen / (n - 1);
    const maxSeg = seg * 1.32;
    const minSeg = seg * 0.7;
    const baseAngle =
      localAngle +
      Math.sin(time * 1.55 + chain.phase) * 0.17 +
      Math.sin(time * 2.35 + chain.phase * 1.7) * 0.075;
    const desiredAngle =
      baseAngle + shortestAngle(baseAngle, biasAngle) * forward * 0.6;

    for (let j = 1; j < n; j += 1) {
      const pt = chain.points[j];
      const wobble = Math.sin(time * 2.6 + chain.phase + j * 0.6) * 0.11 * (j / (n - 1));
      const angleJ = desiredAngle + wobble;
      const restX = rootX + Math.cos(angleJ) * seg * j;
      const restY = rootY + Math.sin(angleJ) * seg * j;
      const vx = (pt.x - pt.px) * segDamp;
      const vy = (pt.y - pt.py) * segDamp;
      pt.px = pt.x;
      pt.py = pt.y;
      const spring = 0.02 + forward * 0.018 + (chain.arm ? 0 : 0.006);
      pt.x += vx + (restX - pt.x) * spring;
      pt.y += vy + (restY - pt.y) * spring + Math.sin(time * 2 + chain.phase + j) * 0.035;
    }

    for (let iteration = 0; iteration < 3; iteration += 1) {
      for (let j = 1; j < n; j += 1) {
        const prev = chain.points[j - 1];
        const pt = chain.points[j];
        const dx = pt.x - prev.x;
        const dy = pt.y - prev.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.0001) continue;
        if (dist > maxSeg) {
          const diff = (dist - maxSeg) / dist;
          pt.x -= dx * diff;
          pt.y -= dy * diff;
        } else if (dist < minSeg) {
          const diff = (minSeg - dist) / dist;
          pt.x += dx * diff;
          pt.y += dy * diff;
        }
      }
    }
  }
}

/** Impulso elástico para que los tentáculos "salpiquen" al absorber o recibir daño. */
export function kickTentacles(player: PlayerState, dirX: number, dirY: number, force: number): void {
  for (const chain of player.tentacles) {
    for (let i = 1; i < chain.points.length; i += 1) {
      const pt = chain.points[i];
      const falloff = i / (chain.points.length - 1);
      pt.px -= dirX * force * falloff;
      pt.py -= dirY * force * falloff;
    }
  }
}

/** Impulso radial: hace "pop" a todos los tentáculos hacia afuera. */
export function kickTentaclesRadial(player: PlayerState, force: number): void {
  const bodyRot = player.spin * 0.55;
  for (const chain of player.tentacles) {
    const angle = chain.angle + bodyRot;
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    for (let i = 1; i < chain.points.length; i += 1) {
      const pt = chain.points[i];
      const falloff = i / (chain.points.length - 1);
      pt.px -= dirX * force * falloff;
      pt.py -= dirY * force * falloff;
    }
  }
}

/** Reinicia las cadenas tras un teletransporte (por ejemplo, al cambiar de tamaño de pantalla). */
export function resetTentacles(player: PlayerState): void {
  for (const chain of player.tentacles) {
    const rootAngle = chain.angle + player.spin * 0.55;
    const rootDist = player.r * 0.78;
    const seg = (player.r * 0.62 * chain.lengthFactor + 6) / (chain.points.length - 1);
    for (let i = 0; i < chain.points.length; i += 1) {
      const dist = rootDist + seg * i;
      const x = player.x + Math.cos(rootAngle) * dist;
      const y = player.y + Math.sin(rootAngle) * dist;
      chain.points[i].x = x;
      chain.points[i].y = y;
      chain.points[i].px = x;
      chain.points[i].py = y;
    }
  }
}

export interface CreateObjectOptions {
  variant?: number;
  rotation?: number;
  spin?: number;
  life?: number;
}

export function createObject(
  id: number,
  type: ObjectType,
  x: number,
  y: number,
  rng: Rng,
  options: CreateObjectOptions = {},
): WorldObject {
  const def = OBJECT_DEFS[type];
  const life =
    options.life ??
    (def.level === 1 ? randRange(rng, 19, 27) : def.level === 2 ? randRange(rng, 22, 30) : randRange(rng, 28, 38));
  return {
    id,
    type,
    level: def.level,
    x: clamp(x, 25, WORLD_WIDTH - 25),
    y,
    r: def.radius,
    vx: 0,
    vy: 0,
    variant: options.variant ?? Math.floor(rng() * def.colors.length) % def.colors.length,
    rotation: options.rotation ?? randRange(rng, -Math.PI, Math.PI),
    spin: options.spin ?? randRange(rng, -0.3, 0.3),
    bobPhase: rng() * Math.PI * 2,
    age: 0,
    life,
    spawnAge: 0,
    dead: false,
    notifyCooldown: 0,
    wanderAngle: rng() * Math.PI * 2,
    wanderTimer: randRange(rng, 1.5, 4),
    pulling: false,
    pullProgress: 0,
    pullDuration: 0.11,
    pullStartX: clamp(x, 25, WORLD_WIDTH - 25),
    pullStartY: y,
  };
}

export function createPowerUp(
  id: number,
  kind: PowerUpKind,
  x: number,
  y: number,
  rng: Rng,
): PowerUpEntity {
  return {
    id,
    kind,
    x: clamp(x, 36, WORLD_WIDTH - 36),
    y,
    r: 19,
    age: 0,
    life: 14.5,
    bobPhase: rng() * Math.PI * 2,
    dead: false,
  };
}

export function createAttachedFromDef(
  type: ObjectType,
  variant: number,
  rng: Rng,
  attachedCount: number,
): AttachedItem {
  const def = OBJECT_DEFS[type];
  const golden = 2.399963229728653;
  const orbitAngle = attachedCount * golden + randRange(rng, -0.2, 0.2);
  return {
    type,
    variant,
    radius: def.radius,
    orbitAngle,
    // Anillo exterior: deja libre la carita y reparte los objetos alrededor.
    orbitDist: 0.74 + (attachedCount % 3) * 0.06 + randRange(rng, -0.015, 0.015),
    tilt: randRange(rng, -0.45, 0.45),
    spinOffset: randRange(rng, -0.6, 0.6),
  };
}

export function createSneaker(
  id: number,
  x: number,
  y: number,
  rng: Rng,
  warnDuration = 1.5,
): SneakerEntity {
  return {
    id,
    x,
    y,
    radius: 86,
    angle: randRange(rng, -0.42, -0.12),
    variant: rng() < 0.2 ? 1 : 0,
    phase: "warn",
    timer: warnDuration,
    duration: warnDuration,
    hitDone: false,
    latched: false,
    dashLatch: false,
    landed: false,
    nearMissDone: false,
    seed: rng() * 100,
  };
}

export function createPuddle(
  id: number,
  x: number,
  y: number,
  radius: number,
  rng: Rng,
): PuddleEntity {
  const warmup = 0.85;
  const fadeOut = 0.85;
  return {
    id,
    x,
    y,
    r: radius,
    age: 0,
    life: warmup + randRange(rng, 11, 14) + fadeOut,
    warmup,
    fadeOut,
    seed: rng() * 1000,
    phase: "forming",
    phaseT: 0,
    wasInside: false,
  };
}

export function createSpatula(
  id: number,
  axis: SpatulaAxis,
  lane: number,
  dir: 1 | -1,
  field: GameField,
  worldH: number,
  rng: Rng,
): SpatulaEntity {
  const spawnMargin = 92;
  const laneCenter = lane;
  const x = axis === "h" ? (dir === 1 ? field.left - spawnMargin : field.right + spawnMargin) : laneCenter;
  const y = axis === "h" ? laneCenter : dir === 1 ? field.top - spawnMargin : field.bottom + spawnMargin;
  return {
    id,
    axis,
    x,
    y,
    lane: laneCenter,
    dir,
    speed: axis === "h" ? 252 + Math.min(45, worldH * 0.02) : 238 + Math.min(40, worldH * 0.02),
    phase: "warn",
    timer: 1.15,
    warnDuration: 1.15,
    length: 144,
    thickness: 42,
    hitCooldown: 0,
    trailTimer: 0,
    nearMissDone: false,
    variant: Math.floor(rng() * 2),
  };
}

export function makeMotes(worldW: number, worldH: number, rng: Rng): AmbientMote[] {
  const motes: AmbientMote[] = [];
  for (let i = 0; i < 14; i += 1) {
    motes.push({
      x: rng() * worldW,
      y: rng() * worldH,
      size: randRange(rng, 1.1, 2.8),
      speed: randRange(rng, 0.06, 0.18),
      phase: rng() * Math.PI * 2,
      alpha: randRange(rng, 0.16, 0.42),
    });
  }
  return motes;
}

export { STEP };
