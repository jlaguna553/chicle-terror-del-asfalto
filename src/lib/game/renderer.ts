import { COLORS, OBJECT_DEFS } from "./config";
import type {
  GameState,
  Particle,
  PlayerState,
  PuddleEntity,
  SneakerEntity,
  SpatulaEntity,
  TentacleChain,
} from "./entities";
import { clamp, lerp } from "./entities";
import {
  drawObjectShape,
  drawSneaker,
  drawSpatulaBody,
  starPath,
} from "./render-objects";
import type { ObjectType } from "./types";

const TAU = Math.PI * 2;
const INK = COLORS.ink as string;

type BlobPoint = { x: number; y: number };
type CircleSample = { x: number; y: number; w: number };

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fillEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
  rotation = 0,
): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

function catmull(
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  t: number,
): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

/** Dibuja un contorno orgánico suavizando los puntos con curvas cuadráticas. */
function traceClosedBlob(
  ctx: CanvasRenderingContext2D,
  points: BlobPoint[],
): void {
  const n = points.length;
  const firstMidX = (points[n - 1].x + points[0].x) / 2;
  const firstMidY = (points[n - 1].y + points[0].y) / 2;
  ctx.beginPath();
  ctx.moveTo(firstMidX, firstMidY);
  for (let i = 0; i < n; i += 1) {
    const current = points[i];
    const next = points[(i + 1) % n];
    ctx.quadraticCurveTo(
      current.x,
      current.y,
      (current.x + next.x) / 2,
      (current.y + next.y) / 2,
    );
  }
  ctx.closePath();
}

function makeBlob(
  count: number,
  radiusAt: (angle: number, index: number) => number,
): BlobPoint[] {
  const points: BlobPoint[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * TAU;
    const r = radiusAt(angle, i);
    points.push({ x: Math.cos(angle) * r, y: Math.sin(angle) * r });
  }
  return points;
}

function fillCircles(
  ctx: CanvasRenderingContext2D,
  samples: CircleSample[],
  offsetX: number,
  offsetY: number,
  radiusAdd: number,
): void {
  ctx.beginPath();
  for (const sample of samples) {
    const x = sample.x + offsetX;
    const y = sample.y + offsetY;
    const r = Math.max(0.1, sample.w + radiusAdd);
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
  }
  ctx.fill();
}

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private background: HTMLCanvasElement | null = null;
  private worldW = 500;
  private worldH = 800;
  private pixelW = 500;
  private pixelH = 800;
  private scale = 1;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  /** Recalcula la escala lógica (ancho fijo de 500) y regenera la banqueta. */
  resize(
    worldW: number,
    worldH: number,
    pixelW: number,
    pixelH: number,
  ): void {
    this.worldW = worldW;
    this.worldH = worldH;
    this.pixelW = pixelW;
    this.pixelH = pixelH;
    this.scale = pixelW / worldW;
    this.background = this.buildBackground(worldW, worldH);
  }

  render(state: GameState): void {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.pixelW, this.pixelH);
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.save();
    if (state.cameraZoom > 1.001) {
      const cx = lerp(this.worldW / 2, state.player.x, 0.35);
      const cy = lerp(this.worldH / 2, state.player.y, 0.35);
      ctx.translate(cx, cy);
      ctx.scale(state.cameraZoom, state.cameraZoom);
      ctx.translate(-cx, -cy);
    }
    if (state.shake > 0.05) ctx.translate(state.shakeX, state.shakeY);

    if (this.background) {
      ctx.drawImage(this.background, -14, -14, this.worldW + 28, this.worldH + 28);
    }

    this.drawMotes(ctx, state);
    this.drawTrails(ctx, state);
    this.drawGroundHazards(ctx, state);
    this.drawPuddles(ctx, state);
    this.drawPowerUps(ctx, state);
    this.drawSuctionStrands(ctx, state);
    this.drawObjects(ctx, state);
    this.drawSpatulas(ctx, state);
    this.drawSneakers(ctx, state, "pre");
    this.drawAfterimages(ctx, state);
    this.drawPlayer(ctx, state);
    this.drawSneakers(ctx, state, "post");
    this.drawParticles(ctx, state);
    this.drawOverlays(ctx, state);
    this.drawBanner(ctx, state);

    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /*                         Fondo: banqueta                             */
  /* ------------------------------------------------------------------ */

  private buildBackground(w: number, h: number): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    const superSample = 2;
    canvas.width = Math.ceil(w * superSample);
    canvas.height = Math.ceil(h * superSample);
    const b = canvas.getContext("2d");
    if (!b) return canvas;
    b.scale(superSample, superSample);
    b.lineJoin = "round";
    b.lineCap = "round";
    const rng = mulberry32(0x51c1e5);

    // Base de concreto cálido
    const base = b.createLinearGradient(0, 0, w * 0.35, h);
    base.addColorStop(0, "#f3e9d6");
    base.addColorStop(0.45, "#e8dcc8");
    base.addColorStop(1, "#d4c6b0");
    b.fillStyle = base;
    b.fillRect(0, 0, w, h);

    const sun = b.createRadialGradient(
      w * 0.14,
      h * 0.05,
      20,
      w * 0.14,
      h * 0.05,
      w * 1.05,
    );
    sun.addColorStop(0, "rgba(255,251,236,0.6)");
    sun.addColorStop(0.55, "rgba(255,246,226,0.15)");
    sun.addColorStop(1, "rgba(255,255,255,0)");
    b.fillStyle = sun;
    b.fillRect(0, 0, w, h);

    // Manchas grandes y musgo
    b.save();
    b.filter = "blur(15px)";
    for (let i = 0; i < 14; i += 1) {
      const x = rng() * w;
      const y = rng() * h;
      const rx = 30 + rng() * 75;
      const ry = 24 + rng() * 58;
      const mossy = i % 4 === 0;
      b.fillStyle = mossy
        ? `rgba(102, 118, 70, ${0.045 + rng() * 0.035})`
        : `rgba(128, 107, 84, ${0.035 + rng() * 0.045})`;
      b.beginPath();
      b.ellipse(x, y, rx, ry, rng() * 3, 0, TAU);
      b.fill();
    }
    b.restore();

    // Manchas medianas
    for (let i = 0; i < 34; i += 1) {
      const x = rng() * w;
      const y = rng() * h;
      b.fillStyle =
        rng() < 0.5
          ? `rgba(255,249,236,${0.05 + rng() * 0.06})`
          : `rgba(142,120,96,${0.035 + rng() * 0.04})`;
      b.beginPath();
      b.ellipse(x, y, 8 + rng() * 24, 6 + rng() * 16, rng() * 3, 0, TAU);
      b.fill();
    }

    // Textura: granitos y poros
    for (let i = 0; i < 640; i += 1) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 0.35 + rng() * 1.45;
      const dark = rng() < 0.58;
      b.fillStyle = dark
        ? `rgba(86,68,52,${0.05 + rng() * 0.14})`
        : `rgba(255,250,240,${0.08 + rng() * 0.15})`;
      b.beginPath();
      b.arc(x, y, r, 0, TAU);
      b.fill();
    }

    // Rayones y marcas de llanta muy sutiles
    for (let i = 0; i < 9; i += 1) {
      const x = rng() * w;
      const y = rng() * h;
      const len = 16 + rng() * 42;
      const a = rng() * Math.PI;
      b.beginPath();
      b.moveTo(x, y);
      b.quadraticCurveTo(
        x + Math.cos(a) * len * 0.5 + 6,
        y + Math.sin(a) * len * 0.5 - 4,
        x + Math.cos(a) * len,
        y + Math.sin(a) * len,
      );
      b.strokeStyle = `rgba(96,77,59,${0.08 + rng() * 0.07})`;
      b.lineWidth = 1.1;
      b.stroke();
    }

    const jointYs: number[] = [-30];
    let jy = 146 + (rng() - 0.5) * 10;
    while (jy < h + 92) {
      jointYs.push(jy);
      jy += 196 + (rng() - 0.5) * 10;
    }

    const strokePolyline = (
      points: Array<[number, number]>,
      color: string,
      width: number,
      ox = 0,
      oy = 0,
    ) => {
      b.beginPath();
      points.forEach(([x, y], index) => {
        if (index === 0) b.moveTo(x + ox, y + oy);
        else b.lineTo(x + ox, y + oy);
      });
      b.strokeStyle = color;
      b.lineWidth = width;
      b.stroke();
    };

    const drawJoint = (points: Array<[number, number]>) => {
      strokePolyline(points, "rgba(255,249,236,0.55)", 5.6, 0, 2.1);
      strokePolyline(points, "#988470", 3.5, 0, 0);
      strokePolyline(points, "#6f5d4f", 1.2, 0, 0);
    };

    const drawCrack = (
      startX: number,
      startY: number,
      angle: number,
      length: number,
      branch: boolean,
    ) => {
      const pts: Array<[number, number]> = [[startX, startY]];
      const steps = 6 + Math.floor(rng() * 3);
      let x = startX;
      let y = startY;
      let a = angle;
      for (let i = 0; i < steps; i += 1) {
        a += (rng() - 0.5) * 0.95;
        x += (Math.cos(a) * length) / steps;
        y += (Math.sin(a) * length) / steps;
        pts.push([x, y]);
      }
      strokePolyline(pts, "rgba(77,60,48,0.72)", 1.55);
      if (branch && pts.length > 4) {
        const origin = pts[3];
        const branchPts: Array<[number, number]> = [origin];
        let bx = origin[0];
        let by = origin[1];
        let ba = angle + (rng() < 0.5 ? 0.8 : -0.8);
        for (let i = 0; i < 4; i += 1) {
          ba += (rng() - 0.5) * 0.7;
          bx += (Math.cos(ba) * length * 0.4) / 4;
          by += (Math.sin(ba) * length * 0.4) / 4;
          branchPts.push([bx, by]);
        }
        strokePolyline(branchPts, "rgba(77,60,48,0.6)", 1.15);
      }
    };

    // Juntas verticales (filas tipo ladrillo) y grietas que nacen de ellas
    const columnBases = [0.72, 0.24, 0.77, 0.21, 0.79, 0.27].map((f) => f * w);
    for (let row = 0; row < jointYs.length - 1; row += 1) {
      const yTop = jointYs[row];
      const yBot = jointYs[row + 1];
      const baseX = columnBases[row % columnBases.length];
      const xTop = baseX + (rng() - 0.5) * 20;
      const xBot = baseX + (rng() - 0.5) * 26;
      const pts: Array<[number, number]> = [];
      const steps = 5;
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        pts.push([
          lerp(xTop, xBot, t) + (i > 0 && i < steps ? (rng() - 0.5) * 8 : 0),
          lerp(yTop, yBot, t),
        ]);
      }
      drawJoint(pts);
      if (rng() < 0.92) {
        const cy = lerp(yTop, yBot, 0.28 + rng() * 0.42);
        const dir = rng() < 0.5 ? -1 : 1;
        drawCrack(
          lerp(xTop, xBot, 0.5) + dir * (12 + rng() * 10),
          cy,
          dir > 0 ? 0.2 + (rng() - 0.5) * 0.5 : Math.PI - 0.2 + (rng() - 0.5) * 0.5,
          58 + rng() * 62,
          rng() < 0.62,
        );
      }
    }

    // Juntas horizontales
    for (let k = 1; k < jointYs.length; k += 1) {
      const baseY = jointYs[k];
      const pts: Array<[number, number]> = [];
      for (let x = -14; x <= w + 20; x += 42) {
        pts.push([x, baseY + (rng() - 0.5) * 4.2]);
      }
      drawJoint(pts);
      if (k % 2 === 1) {
        const cx = 60 + rng() * (w - 140);
        const dir = rng() < 0.5 ? 1 : -1;
        drawCrack(
          cx,
          baseY + 4,
          dir > 0 ? Math.PI * 0.5 + (rng() - 0.5) * 0.7 : -Math.PI * 0.5 + (rng() - 0.5) * 0.7,
          55 + rng() * 48,
          rng() < 0.55,
        );
      }
    }

    // Matitas de hierba saliendo de las grietas
    const tuftSpots: Array<[number, number, number]> = [
      [w * 0.8, jointYs[1] ?? 150, 1.0],
      [w * 0.12, jointYs[2] ?? 340, 0.86],
      [w * 0.8, jointYs[3] ?? 535, 1.06],
      [w * 0.17, jointYs[4] ?? 730, 0.9],
      [w * 0.9, h - 200, 0.82],
    ];
    for (const [tx, ty, ts] of tuftSpots) {
      if (ty > -8 && ty < h + 8) this.drawGrassTuft(b, tx, ty, ts, rng);
    }

    // Piedritas
    for (let i = 0; i < 16; i += 1) {
      const x = 18 + rng() * (w - 36);
      const y = 20 + rng() * (h - 40);
      const r = 2 + rng() * 3.2;
      fillEllipse(b, x + r * 0.5, y + r * 0.55, r * 1.05, r * 0.55, "rgba(55,40,30,0.16)");
      fillEllipse(b, x, y, r, r * 0.7, rng() < 0.5 ? "#c9bba5" : "#b8a991");
      b.beginPath();
      b.ellipse(x, y, r, r * 0.7, 0, 0, TAU);
      b.strokeStyle = "rgba(78,60,46,0.4)";
      b.lineWidth = 1;
      b.stroke();
      fillEllipse(b, x - r * 0.25, y - r * 0.22, r * 0.36, r * 0.18, "rgba(255,250,240,0.42)");
    }

    // Viñetas suaves para que la UI y los controles respiren
    const top = b.createLinearGradient(0, 0, 0, 118);
    top.addColorStop(0, "rgba(44,28,21,0.2)");
    top.addColorStop(1, "rgba(44,28,21,0)");
    b.fillStyle = top;
    b.fillRect(0, 0, w, 118);

    const bottom = b.createLinearGradient(0, h - 205, 0, h);
    bottom.addColorStop(0, "rgba(40,28,21,0)");
    bottom.addColorStop(0.55, "rgba(40,28,21,0.2)");
    bottom.addColorStop(1, "rgba(31,22,18,0.46)");
    b.fillStyle = bottom;
    b.fillRect(0, h - 205, w, 205);

    const left = b.createLinearGradient(0, 0, 30, 0);
    left.addColorStop(0, "rgba(36,25,19,0.16)");
    left.addColorStop(1, "rgba(36,25,19,0)");
    b.fillStyle = left;
    b.fillRect(0, 0, 30, h);
    const right = b.createLinearGradient(w - 30, 0, w, 0);
    right.addColorStop(0, "rgba(36,25,19,0)");
    right.addColorStop(1, "rgba(36,25,19,0.16)");
    b.fillStyle = right;
    b.fillRect(w - 30, 0, 30, h);

    return canvas;
  }

  private drawGrassTuft(
    b: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    rng: () => number,
  ): void {
    b.save();
    b.translate(x, y);
    fillEllipse(b, 3, 4, 15 * scale, 4 * scale, "rgba(50,40,26,0.18)");
    const blades: Array<[number, number, number, number]> = [];
    const count = 6;
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI / 2 + (i - (count - 1) / 2) * 0.23 + (rng() - 0.5) * 0.12;
      const length = (14 + rng() * 11) * scale;
      const bend = (i % 2 === 0 ? -1 : 1) * (4 + rng() * 5) * scale;
      blades.push([
        Math.cos(angle) * length + bend,
        Math.sin(angle) * length,
        bend,
        length,
      ]);
    }
    for (const [ex, ey, bend, length] of blades) {
      b.beginPath();
      b.moveTo(0, 0);
      b.quadraticCurveTo(ex * 0.25 + bend * 0.45, -length * 0.55, ex, ey);
      b.strokeStyle = "#456931";
      b.lineWidth = 4.4 * Math.sqrt(scale);
      b.stroke();
    }
    for (const [ex, ey, bend, length] of blades) {
      b.beginPath();
      b.moveTo(0, 1);
      b.quadraticCurveTo(ex * 0.25 + bend * 0.45, -length * 0.55, ex, ey);
      b.strokeStyle = "#86b457";
      b.lineWidth = 2.2 * Math.sqrt(scale);
      b.stroke();
    }
    fillEllipse(b, 0, 2, 7 * scale, 2.4 * scale, "#6e9b48");
    b.restore();
  }

  /* ------------------------------------------------------------------ */
  /*                           Ambiente                                  */
  /* ------------------------------------------------------------------ */

  private drawMotes(ctx: CanvasRenderingContext2D, state: GameState): void {
    ctx.save();
    for (const mote of state.motes) {
      const x =
        ((mote.x + state.time * mote.speed * 15 + Math.sin(state.time * 0.5 + mote.phase) * 12) %
          (this.worldW + 40)) -
        20;
      const y =
        ((mote.y - state.time * mote.speed * 7 + Math.cos(state.time * 0.4 + mote.phase) * 9) %
          (this.worldH + 20)) +
        10;
      const alpha =
        mote.alpha * (0.55 + 0.45 * Math.sin(state.time * 1.3 + mote.phase));
      fillEllipse(ctx, x, y, mote.size, mote.size, `rgba(255,250,236,${Math.max(0, alpha)})`);
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /*                  Avisos en el suelo (antes de objetos)              */
  /* ------------------------------------------------------------------ */

  private drawGroundHazards(ctx: CanvasRenderingContext2D, state: GameState): void {
    for (const spatula of state.spatulas) {
      if (spatula.phase === "warn") this.drawSpatulaLane(ctx, spatula, state);
    }
    for (const shoe of state.sneakers) {
      if (shoe.phase === "warn") this.drawSneakerWarning(ctx, shoe, state.time);
    }
  }

  private drawSneakerWarning(
    ctx: CanvasRenderingContext2D,
    shoe: SneakerEntity,
    time: number,
  ): void {
    const remaining = clamp(shoe.timer / shoe.duration, 0, 1);
    const progress = 1 - remaining;
    const pulse = 0.5 + 0.5 * Math.sin(time * (8 + progress * 14));
    const r = shoe.radius;

    ctx.save();
    ctx.translate(shoe.x, shoe.y);

    const halo = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r + 8);
    halo.addColorStop(0, `rgba(239,75,69,${0.035 + 0.045 * progress})`);
    halo.addColorStop(0.78, `rgba(239,75,69,${0.1 + 0.11 * progress})`);
    halo.addColorStop(1, "rgba(239,75,69,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r + 9, 0, TAU);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, r - 12, 0, TAU);
    ctx.fillStyle = `rgba(239,75,69,${0.07 + 0.12 * progress + 0.05 * pulse})`;
    ctx.fill();

    // Aro exterior giratorio
    ctx.save();
    ctx.rotate(time * 0.85 * (shoe.variant === 1 ? -1 : 1));
    ctx.strokeStyle = shoe.dashLatch ? "#ffe27a" : "#ef4f48";
    ctx.lineWidth = shoe.dashLatch ? 6 : 5;
    ctx.setLineDash([18, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, r - 3, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // Aro interior
    ctx.save();
    ctx.rotate(-time * 1.45);
    ctx.strokeStyle = "rgba(255,244,220,0.92)";
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, r - 19, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // Mira central
    ctx.strokeStyle = "rgba(255,247,230,0.85)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 10);
    ctx.stroke();

    // Cuenta regresiva
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, TAU);
    ctx.strokeStyle = "rgba(66,36,44,0.32)";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 22, -Math.PI / 2, -Math.PI / 2 + TAU * remaining);
    ctx.strokeStyle = "#fff4dc";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.stroke();

    // Burbuja de exclamación
    const bubbleX = r * 0.63;
    const bubbleY = -r * 0.8 + Math.sin(time * 6) * 2.6;
    const bs = 16 + pulse * 1.6;
    ctx.save();
    ctx.translate(bubbleX, bubbleY);
    ctx.beginPath();
    ctx.moveTo(-8, bs - 2);
    ctx.lineTo(-19, bs + 10);
    ctx.lineTo(1, bs - 1);
    ctx.closePath();
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, bs + 2.8, 0, TAU);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, bs, 0, TAU);
    ctx.fillStyle = "#fff5de";
    ctx.fill();
    ctx.strokeStyle = "#ef4f48";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#e8423d";
    ctx.font = `700 ${bs * 1.55}px "Titan One", "Arial Rounded MT Bold", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", 0, 1.5);
    ctx.restore();
    ctx.restore();
  }

  private drawSpatulaLane(
    ctx: CanvasRenderingContext2D,
    spatula: SpatulaEntity,
    state: GameState,
  ): void {
    const f = state.field;
    const horizontal = spatula.axis === "h";
    const half = spatula.length / 2 + 6;
    const margin = 10;
    const x = horizontal ? f.left - margin : spatula.lane - half;
    const y = horizontal ? spatula.lane - half : f.top - margin;
    const w = horizontal ? f.right - f.left + margin * 2 : half * 2;
    const h = horizontal ? half * 2 : f.bottom - f.top + margin * 2;
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 9 + spatula.lane);

    ctx.save();
    roundRectPath(ctx, x, y, w, h, 22);
    ctx.fillStyle = `rgba(239,75,69,${0.06 + 0.04 * pulse})`;
    ctx.fill();
    ctx.strokeStyle = "rgba(239,75,69,0.76)";
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.lineDashOffset = -state.time * 46 * spatula.dir;
    ctx.stroke();
    ctx.setLineDash([]);

    // Flechas que muestran la dirección del barrido
    const spacing = 82;
    const offset = (state.time * 62) % spacing;
    for (let i = 0; i < 5; i += 1) {
      let cx: number;
      let cy: number;
      if (horizontal) {
        cx = f.left + 36 + i * ((f.right - f.left - 72) / 4);
        cx += (spatula.dir === 1 ? offset - spacing / 2 : -(offset - spacing / 2)) * 0.55;
        cx = clamp(cx, f.left + 24, f.right - 24);
        cy = spatula.lane;
      } else {
        cx = spatula.lane;
        cy = f.top + 36 + i * ((f.bottom - f.top - 72) / 4);
        cy += (spatula.dir === 1 ? offset - spacing / 2 : -(offset - spacing / 2)) * 0.55;
        cy = clamp(cy, f.top + 24, f.bottom - 24);
      }
      ctx.save();
      ctx.translate(cx, cy);
      if (horizontal) ctx.rotate(spatula.dir === 1 ? 0 : Math.PI);
      else ctx.rotate(spatula.dir === 1 ? Math.PI / 2 : -Math.PI / 2);
      ctx.globalAlpha = 0.34 + 0.3 * pulse;
      ctx.strokeStyle = "#fff4dc";
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(-7, -8);
      ctx.lineTo(2, 0);
      ctx.lineTo(-7, 8);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /*                    Charco de agua caliente                          */
  /* ------------------------------------------------------------------ */

  private drawPuddles(ctx: CanvasRenderingContext2D, state: GameState): void {
    for (const puddle of state.puddles) {
      this.drawPuddle(ctx, puddle, state.time);
    }
  }

  private drawPuddle(
    ctx: CanvasRenderingContext2D,
    puddle: PuddleEntity,
    time: number,
  ): void {
    let grow = 1;
    let alpha = 1;
    if (puddle.phase === "forming") {
      const p = clamp(puddle.phaseT / puddle.warmup, 0, 1);
      grow = 0.42 + 0.58 * easeOutBack(p);
      alpha = 0.5 + 0.5 * p;
    } else if (puddle.phase === "evaporating") {
      const p = clamp(puddle.phaseT / puddle.fadeOut, 0, 1);
      grow = 1 - 0.18 * p;
      alpha = Math.max(0, 1 - easeOutCubic(p));
    } else {
      grow = 1 + 0.018 * Math.sin(time * 3.1 + puddle.seed);
    }
    if (alpha <= 0.01) return;

    const r = puddle.r;
    const speedUp = puddle.wasInside ? 1.8 : 1;
    const ringPulse = 0.5 + 0.5 * Math.sin(time * 5 * speedUp + puddle.seed);

    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(puddle.x, puddle.y);

    // Aro de advertencia
    ctx.strokeStyle = puddle.wasInside
      ? `rgba(255,244,205,${0.55 + 0.35 * ringPulse})`
      : `rgba(255,176,72,${0.25 + 0.2 * ringPulse})`;
    ctx.lineWidth = puddle.wasInside ? 3.5 : 2.4;
    ctx.setLineDash(puddle.wasInside ? [10, 7] : [4, 9]);
    ctx.beginPath();
    ctx.arc(0, 0, (r + 8) * grow, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.save();
    ctx.rotate(0.3 + Math.sin(puddle.seed) * 0.25);
    ctx.scale(grow, grow * 0.93);

    // sombra
    fillEllipse(ctx, 5, 8, r * 0.98, r * 0.92, "rgba(46,26,16,0.2)");

    const points = makeBlob(30, (a) => {
      return (
        r *
        (1 +
          0.065 * Math.sin(3 * a + puddle.seed) +
          0.04 * Math.sin(5 * a - time * 1.2 + puddle.seed * 1.7) +
          0.025 * Math.sin(7 * a + time * 0.8))
      );
    });
    traceClosedBlob(ctx, points);
    const grad = ctx.createRadialGradient(-r * 0.26, -r * 0.3, r * 0.08, 0, 0, r * 1.08);
    grad.addColorStop(0, "#fff2a5");
    grad.addColorStop(0.38, "#ffc64d");
    grad.addColorStop(0.75, "#ff962f");
    grad.addColorStop(1, "#ec6a22");
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.save();
    ctx.clip();
    // borde profundo
    ctx.strokeStyle = "rgba(170,62,16,0.36)";
    ctx.lineWidth = r * 0.14;
    traceClosedBlob(ctx, points);
    ctx.stroke();
    // brillo superior
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, -r * 0.38, r * 0.33, r * 0.13, -0.5, 0, TAU);
    ctx.fillStyle = "rgba(255,255,255,0.48)";
    ctx.fill();
    fillEllipse(ctx, -r * 0.58, -r * 0.06, r * 0.075, r * 0.11, "rgba(255,255,255,0.36)", -0.3);
    fillEllipse(ctx, r * 0.38, -r * 0.1, r * 0.08, r * 0.055, "rgba(255,250,220,0.36)", 0.3);
    // burbujas
    for (let i = 0; i < 5; i += 1) {
      const a = puddle.seed * 1.93 + i * 2.1;
      const bx = Math.cos(a) * r * (0.2 + 0.42 * ((i * 0.37) % 1));
      const by = Math.sin(a) * r * (0.16 + 0.4 * ((i * 0.53) % 1));
      const bt = (time * (0.42 + i * 0.03) * speedUp + i * 0.27) % 1;
      const br = r * (0.055 + 0.035 * Math.sin(bt * Math.PI)) * (0.7 + (i % 3) * 0.2);
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, TAU);
      ctx.fillStyle = "rgba(255,238,166,0.42)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.72)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      fillEllipse(ctx, bx - br * 0.3, by - br * 0.32, br * 0.3, br * 0.2, "rgba(255,255,255,0.72)", -0.6);
    }
    ctx.restore();

    traceClosedBlob(ctx, points);
    ctx.strokeStyle = "#712c19";
    ctx.lineWidth = 4.1;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /*               Huellas pegajosas, power-ups y succión                */
  /* ------------------------------------------------------------------ */

  private drawTrails(ctx: CanvasRenderingContext2D, state: GameState): void {
    if (state.trails.length === 0) return;
    ctx.save();
    for (const mark of state.trails) {
      const t = clamp(mark.life / mark.maxLife, 0, 1);
      ctx.globalAlpha = t * t * 0.85;
      fillEllipse(ctx, mark.x, mark.y, mark.r * (0.7 + 0.3 * t), mark.r * 0.62 * (0.7 + 0.3 * t), mark.color);
      fillEllipse(
        ctx,
        mark.x - mark.r * 0.22,
        mark.y - mark.r * 0.16,
        mark.r * 0.26,
        mark.r * 0.14,
        "rgba(255,255,255,0.32)",
      );
    }
    ctx.restore();
  }

  private drawPowerUps(ctx: CanvasRenderingContext2D, state: GameState): void {
    if (state.powerups.length === 0) return;
    const time = state.time;
    for (const pu of state.powerups) {
      const spawn = clamp(pu.age / 0.32, 0, 1);
      const scale = spawn < 1 ? Math.max(0.1, easeOutBack(spawn)) : 1;
      const remaining = pu.life - pu.age;
      const alpha =
        remaining < 2
          ? clamp(remaining / 2, 0, 1) * (0.55 + 0.45 * Math.abs(Math.sin(time * 16)))
          : 1;
      if (alpha <= 0.02) continue;

      const bob = Math.sin(time * 4.2 + pu.bobPhase) * 3.5;
      const y = pu.y + bob;
      const pulse = 0.5 + 0.5 * Math.sin(time * 7 + pu.bobPhase);
      const accent =
        pu.kind === "menta" ? "#4ae6db" : pu.kind === "iman" ? "#ffd24d" : "#ff68a8";
      const light =
        pu.kind === "menta" ? "#c8fffb" : pu.kind === "iman" ? "#fff4be" : "#ffd6e8";

      ctx.save();
      ctx.globalAlpha = alpha;
      // Halo pulsante
      const halo = ctx.createRadialGradient(pu.x, y, 4, pu.x, y, pu.r * 1.9 + pulse * 4);
      halo.addColorStop(0, `${accent}66`);
      halo.addColorStop(1, `${accent}00`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(pu.x, y, pu.r * 1.9 + pulse * 4, 0, TAU);
      ctx.fill();

      // Anillo giratorio
      ctx.save();
      ctx.translate(pu.x, y);
      ctx.rotate(time * 1.8);
      ctx.strokeStyle = light;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, pu.r + 5 + pulse * 2, 0, TAU);
      ctx.stroke();
      ctx.restore();

      // Sombra
      fillEllipse(ctx, pu.x + 2, pu.y + pu.r * 0.82, pu.r * 0.78 * scale, pu.r * 0.28 * scale, "rgba(38,24,18,0.22)");

      // Medallón
      ctx.save();
      ctx.translate(pu.x, y);
      ctx.scale(scale, scale);
      ctx.beginPath();
      ctx.arc(0, 0, pu.r, 0, TAU);
      const grad = ctx.createRadialGradient(-5, -6, 2, 0, 0, pu.r);
      grad.addColorStop(0, light);
      grad.addColorStop(0.55, accent);
      grad.addColorStop(1, "#42242c");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Glifo interior
      ctx.fillStyle = "#fffaf0";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      if (pu.kind === "menta") {
        // Cristal helado / hoja menta
        starPath(ctx, 0, 0, 10.5, 4.4, 6);
        ctx.fill();
        ctx.stroke();
      } else if (pu.kind === "iman") {
        // Herradura de imán
        ctx.beginPath();
        ctx.arc(0, -1, 7.5, Math.PI, 0, false);
        ctx.lineTo(7.5, 7);
        ctx.lineTo(3.5, 7);
        ctx.lineTo(3.5, -1);
        ctx.arc(0, -1, 3.5, 0, Math.PI, true);
        ctx.lineTo(-3.5, 7);
        ctx.lineTo(-7.5, 7);
        ctx.closePath();
        ctx.fillStyle = "#ef4b45";
        ctx.fill();
        ctx.stroke();
      } else {
        // Burbuja bomba brillante
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0, TAU);
        ctx.fillStyle = "#ffb8d8";
        ctx.fill();
        ctx.stroke();
        fillEllipse(ctx, -3, -3.5, 3.2, 2, "rgba(255,255,255,0.85)", -0.5);
      }
      ctx.restore();

      // Chispas orbitando
      this.drawSparkle(
        ctx,
        pu.x + Math.cos(time * 3.2 + pu.bobPhase) * (pu.r + 7),
        y + Math.sin(time * 3.2 + pu.bobPhase) * (pu.r + 7),
        4.2,
        light,
        0.92,
      );
      ctx.restore();
    }
  }

  private drawSuctionStrands(ctx: CanvasRenderingContext2D, state: GameState): void {
    const p = state.player;
    for (const obj of state.objects) {
      if (!obj.pulling || obj.dead) continue;
      const dx = obj.x - p.x;
      const dy = obj.y - p.y;
      const midX = (p.x + obj.x) * 0.5 + Math.sin(state.time * 24 + obj.id) * 4;
      const midY = (p.y + obj.y) * 0.5 + Math.cos(state.time * 24 + obj.id) * 4;
      const thickness = lerp(8.5, 4.5, clamp(obj.pullProgress, 0, 1));
      ctx.save();
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(midX, midY, obj.x, obj.y);
      ctx.strokeStyle = INK;
      ctx.lineWidth = thickness + 4.2;
      ctx.stroke();
      ctx.strokeStyle = state.feverTimer > 0 ? "#ffd45c" : "#ff7eb2";
      ctx.lineWidth = thickness;
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = Math.max(1.5, thickness * 0.28);
      ctx.stroke();
      ctx.restore();
      void dx;
      void dy;
    }
  }

  private drawAfterimages(ctx: CanvasRenderingContext2D, state: GameState): void {
    if (state.afterimages.length === 0) return;
    for (const ghost of state.afterimages) {
      const t = clamp(ghost.life / ghost.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = t * 0.34;
      ctx.translate(ghost.x, ghost.y);
      ctx.rotate(ghost.stretchAngle);
      ctx.scale(ghost.stretchX, ghost.stretchY);
      ctx.beginPath();
      ctx.arc(0, 0, ghost.r * (0.86 + 0.14 * t), 0, TAU);
      ctx.fillStyle = ghost.color;
      ctx.fill();
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------ */
  /*                       Objetos absorbibles                           */
  /* ------------------------------------------------------------------ */

  private drawObjects(ctx: CanvasRenderingContext2D, state: GameState): void {
    const p = state.player;
    const nearRange = p.r + state.stats.absorbReach + 26;

    for (const obj of state.objects) {
      const spawn = clamp(obj.spawnAge / 0.34, 0, 1);
      let scale = spawn < 1 ? Math.max(0.05, easeOutBack(spawn)) : 1;
      if (obj.pulling) {
        scale *= clamp(1 - obj.pullProgress * 0.58, 0.35, 1.15);
      }
      const remaining = obj.life - obj.age;
      let alpha = 1;
      if (remaining < 1.8 && !obj.pulling) {
        alpha = clamp(remaining / 1.8, 0, 1);
        if (remaining < 0.7) {
          alpha *= 0.55 + 0.45 * Math.abs(Math.sin(state.time * 18 + obj.bobPhase));
        }
      }
      if (alpha <= 0.01) continue;

      const bob = obj.pulling
        ? 0
        : Math.sin(state.time * 2.1 + obj.bobPhase) * 1.5 +
          (obj.type === "paloma" ? Math.sin(state.time * 4.3 + obj.bobPhase) * 1.0 : 0);
      const dy = obj.y + bob;

      // Aro de "puedo comerlo" cuando ya está al alcance
      if (!obj.pulling && obj.level <= p.level && obj.spawnAge > 0.22 && remaining > 1.8) {
        const dist = Math.hypot(obj.x - p.x, dy - p.y);
        if (dist < nearRange + obj.r) {
          const ringPulse = 0.5 + 0.5 * Math.sin(state.time * 6 + obj.bobPhase);
          ctx.save();
          ctx.globalAlpha = alpha * (0.34 + 0.34 * ringPulse);
          ctx.strokeStyle = obj.level >= 3 ? "#ffe27a" : "#fff6df";
          ctx.lineWidth = 2.3;
          ctx.setLineDash([5, 6]);
          ctx.lineDashOffset = -state.time * 18;
          ctx.beginPath();
          ctx.arc(obj.x, dy, obj.r + 5 + ringPulse * 2, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Destellos de objetos raros
      if (OBJECT_DEFS[obj.type].rare) {
        ctx.save();
        ctx.globalAlpha *= alpha;
        for (let i = 0; i < 2; i += 1) {
          const a = state.time * 0.8 + obj.bobPhase + i * Math.PI;
          const sx = obj.x + Math.cos(a) * (obj.r + 7);
          const sy = dy + Math.sin(a) * (obj.r * 0.72 + 5);
          const ss = 2.6 + 1.4 * Math.sin(state.time * 5 + i + obj.bobPhase);
          this.drawSparkle(ctx, sx, sy, Math.max(1.2, ss), "#fff4c3", 0.85);
        }
        ctx.restore();
      }

      // sombra
      if (!obj.pulling) {
        fillEllipse(
          ctx,
          obj.x + 2.2,
          obj.y + obj.r * 0.72,
          obj.r * 0.82 * scale,
          obj.r * 0.33 * scale,
          `rgba(36,25,20,${0.17 * alpha})`,
        );
      }

      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(obj.x, dy);
      ctx.rotate(obj.rotation + obj.spin * state.time * 0.35);
      ctx.scale(scale, scale);
      if (obj.level > p.level) ctx.globalAlpha *= 0.86;
      drawObjectShape(ctx, obj.type, obj.variant, obj.r, state.time, obj.bobPhase);
      ctx.restore();

      // Candadito si todavía no puedes absorberlo
      if (obj.level > p.level) {
        this.drawLockBadge(
          ctx,
          obj.x + obj.r * 0.78,
          dy - obj.r * 0.78,
          alpha,
        );
      }
    }
  }

  private drawLockBadge(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    alpha: number,
  ): void {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, TAU);
    ctx.fillStyle = "rgba(66,36,44,0.94)";
    ctx.fill();
    ctx.strokeStyle = "#fff4dc";
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // arco del candado
    ctx.beginPath();
    ctx.arc(0, -2.1, 3.2, Math.PI, TAU);
    ctx.strokeStyle = "#fff4dc";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.stroke();
    roundRectPath(ctx, -4.3, -1.6, 8.6, 6.8, 1.8);
    ctx.fillStyle = "#fff4dc";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 1.5, 1.1, 0, TAU);
    ctx.fillStyle = "#5a2e3a";
    ctx.fill();
    ctx.restore();
  }

  private drawSparkle(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string,
    alpha: number,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const r = i % 2 === 0 ? size : size * 0.26;
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /*                     Espátulas y tenis (capas)                       */
  /* ------------------------------------------------------------------ */

  private drawSpatulas(ctx: CanvasRenderingContext2D, state: GameState): void {
    for (const spatula of state.spatulas) {
      if (spatula.phase !== "sweep") continue;
      drawSpatulaBody(
        ctx,
        spatula.x,
        spatula.y,
        spatula.axis,
        spatula.dir,
        spatula.variant,
        state.time,
      );
    }
  }

  private drawSneakers(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    layer: "pre" | "post",
  ): void {
    const latchedId = state.player.latch?.shoe.id ?? null;
    for (const shoe of state.sneakers) {
      const isLatchedShoe = shoe.id === latchedId;
      if (layer === "pre") {
        if (shoe.phase === "warn" || isLatchedShoe) this.drawSneakerEntity(ctx, shoe);
      } else if (shoe.phase !== "warn" && !isLatchedShoe) {
        this.drawSneakerEntity(ctx, shoe);
      }
    }
  }

  private drawSneakerEntity(
    ctx: CanvasRenderingContext2D,
    shoe: SneakerEntity,
  ): void {
    let scale = 1;
    let alpha = 1;
    let offsetY = 0;
    let extraRot = 0;
    let flat = 1;

    if (shoe.phase === "warn") {
      const remaining = clamp(shoe.timer / shoe.duration, 0, 1);
      const progress = 1 - remaining;
      const descend = 1 - Math.pow(1 - progress, 2.2);
      scale = 0.76 + 0.27 * descend;
      offsetY = -(1 - descend) * 96;
      extraRot = -(1 - descend) * 0.33;
      alpha = 0.5 + 0.44 * descend;
    } else if (shoe.phase === "stomp") {
      const p = 1 - clamp(shoe.timer / shoe.duration, 0, 1);
      scale = 1.17 - 0.17 * easeOutCubic(p);
      flat = 1.02;
    } else {
      const p = 1 - clamp(shoe.timer / shoe.duration, 0, 1);
      scale = 1 - 0.12 * p;
      offsetY = -p * 118;
      alpha = 1 - Math.pow(p, 1.5) * 0.88;
      extraRot = p * 0.22;
    }

    drawSneaker(
      ctx,
      shoe.x,
      shoe.y + offsetY,
      shoe.angle + extraRot,
      scale,
      shoe.variant,
      { alpha, flat },
    );
  }

  /* ------------------------------------------------------------------ */
  /*                              Jugador                                */
  /* ------------------------------------------------------------------ */

  private drawPlayer(ctx: CanvasRenderingContext2D, state: GameState): void {
    const p = state.player;
    const t = state.time;

    ctx.save();
    if (p.invuln > 0.02 && !p.latch) {
      ctx.globalAlpha = Math.sin(t * 42) > -0.2 ? 1 : 0.68;
    }

    // Auras de estados activos (Frenesí, Menta Helada, Imán de Azúcar)
    if (state.feverTimer > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 14);
      const auraR = p.r * (1.42 + 0.16 * pulse);
      ctx.save();
      const grad = ctx.createRadialGradient(p.x, p.y, p.r * 0.55, p.x, p.y, auraR);
      grad.addColorStop(0, "rgba(255,226,122,0.08)");
      grad.addColorStop(0.65, "rgba(255,114,169,0.28)");
      grad.addColorStop(1, "rgba(255,226,122,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, auraR, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = "#ffe27a";
      ctx.lineWidth = 3.5;
      ctx.setLineDash([11, 7]);
      ctx.lineDashOffset = -t * 90;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 1.18 + pulse * 4, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    if (state.mintTimer > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 9);
      ctx.save();
      ctx.strokeStyle = "rgba(124,243,234,0.88)";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 1.16 + pulse * 3, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = "rgba(124,243,234,0.12)";
      ctx.fill();
      ctx.restore();
    }

    if (state.magnetTimer > 0) {
      ctx.save();
      for (let i = 0; i < 2; i += 1) {
        const phase = (t * 1.5 + i * 0.5) % 1;
        const waveR = lerp(p.r * 2.5, p.r * 0.95, phase);
        ctx.globalAlpha = (1 - phase) * 0.42;
        ctx.strokeStyle = "#ffe27a";
        ctx.lineWidth = 2.6;
        ctx.setLineDash([8, 9]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, waveR, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Aura de dash
    if (p.dashTime > 0) {
      ctx.save();
      ctx.globalAlpha *= 0.65;
      ctx.strokeStyle = "#ffe8f2";
      ctx.lineWidth = 4;
      ctx.setLineDash([9, 8]);
      ctx.lineDashOffset = -t * 80;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 1.04 + Math.sin(t * 28) * 2, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Sombra
    ctx.save();
    const shadowStretch = clamp(p.stretchX, 0.92, 1.22);
    ctx.translate(p.x + 2.5, p.y + p.r * 0.76);
    ctx.rotate(p.stretchAngle);
    ctx.globalAlpha *= 0.52;
    fillEllipse(ctx, 0, 0, p.r * 0.94 * shadowStretch, p.r * 0.31, "rgba(34,23,19,0.34)");
    fillEllipse(ctx, 0, 0, p.r * 0.76 * shadowStretch, p.r * 0.22, "rgba(34,23,19,0.32)");
    ctx.restore();

    this.drawTentacles(ctx, p, t);

    // Cuerpo con squash & stretch
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.stretchAngle);
    ctx.scale(p.stretchX, p.stretchY);
    this.drawBlobBody(ctx, p, t);
    ctx.restore();

    // Objetos absorbidos girando con el chicle
    this.drawAttached(ctx, p, t);

    // Carita
    ctx.save();
    ctx.translate(p.x, p.y);
    const stretchActive = clamp(p.stretchAmount * 5, 0, 1);
    ctx.rotate(p.stretchAngle * 0.32 * stretchActive);
    const faceSx = clamp(1 + (p.stretchX - 1) * 0.4, 0.92, 1.07);
    const faceSy = clamp(p.stretchY, 0.85, 1.04);
    ctx.scale(faceSx, faceSy);
    this.drawFace(ctx, p, t);
    ctx.restore();

    ctx.restore();
  }

  private drawTentacles(
    ctx: CanvasRenderingContext2D,
    p: PlayerState,
    time: number,
  ): void {
    const chains = [...p.tentacles].sort(
      (a, b) => a.lengthFactor - b.lengthFactor,
    );
    for (const chain of chains) {
      this.drawTentacle(ctx, p, chain, time);
    }
  }

  private drawTentacle(
    ctx: CanvasRenderingContext2D,
    p: PlayerState,
    chain: TentacleChain,
    time: number,
  ): void {
    const pts = chain.points;
    const n = pts.length;
    const sub = 4;
    const samples: CircleSample[] = [];
    const rootHalf = Math.max(5.2, p.r * 0.9 * chain.widthFactor);
    const tipHalf = chain.arm ? Math.max(2.8, rootHalf * 0.3) : Math.max(2.1, rootHalf * 0.22);

    for (let j = 0; j < n - 1; j += 1) {
      const p0 = pts[Math.max(0, j - 1)];
      const p1 = pts[j];
      const p2 = pts[j + 1];
      const p3 = pts[Math.min(n - 1, j + 2)];
      for (let s = 0; s < sub; s += 1) {
        const t = s / sub;
        const x = catmull(p0.x, p1.x, p2.x, p3.x, t);
        const y = catmull(p0.y, p1.y, p2.y, p3.y, t);
        const overall = (j + t) / (n - 1);
        let w =
          rootHalf * (1 - 0.79 * overall) +
          tipHalf * Math.pow(overall, 2.2);
        w *= 1 + 0.1 * Math.sin(overall * Math.PI * 2.6 + chain.phase);
        w *= 1 + 0.06 * Math.sin(time * 2.2 + overall * 8 + chain.phase);
        if (chain.arm) {
          w *= 1 + 0.26 * Math.exp(-Math.pow((overall - 0.88) / 0.09, 2));
        }
        samples.push({ x, y, w: Math.max(1.9, w) });
      }
    }
    const last = pts[n - 1];
    samples.push({ x: last.x, y: last.y, w: tipHalf });
    const first = pts[0];

    // sombra húmeda
    ctx.fillStyle = "rgba(38,25,21,0.13)";
    fillCircles(ctx, samples, 3.2, 5.2, 0.6);

    // contorno
    ctx.fillStyle = INK;
    fillCircles(ctx, samples, 0, 0, 3.4);

    // relleno con degradado
    const grad = ctx.createLinearGradient(first.x, first.y, last.x, last.y);
    grad.addColorStop(0, "#ffa6ca");
    grad.addColorStop(0.45, "#ff7eb2");
    grad.addColorStop(1, "#f65a99");
    ctx.fillStyle = grad;
    fillCircles(ctx, samples, 0, 0, 0);

    // brillo
    const highlights: CircleSample[] = [];
    for (let i = 1; i < samples.length - 1; i += 2) {
      const s = samples[i];
      if (s.w < 2.7) continue;
      highlights.push({
        x: s.x - s.w * 0.28,
        y: s.y - s.w * 0.33,
        w: s.w * 0.27,
      });
    }
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    fillCircles(ctx, highlights, 0, 0, 0);
  }

  private drawBlobBody(
    ctx: CanvasRenderingContext2D,
    p: PlayerState,
    time: number,
  ): void {
    const r = p.r;
    const points = makeBlob(34, (a) => {
      return (
        r *
        (1 +
          0.052 * Math.sin(3 * a + p.spin * 0.9 + time * 1.15) +
          0.034 * Math.sin(5 * a - time * 1.6 + p.spin * 0.3) +
          0.022 * Math.sin(2 * a + time * 0.7) +
          p.absorbPulse * 0.042 * Math.sin(6 * a + time * 7))
      );
    });

    traceClosedBlob(ctx, points);
    const grad = ctx.createRadialGradient(
      -r * 0.34,
      -r * 0.4,
      r * 0.08,
      0,
      0,
      r * 1.18,
    );
    grad.addColorStop(0, "#ffd7e6");
    grad.addColorStop(0.32, "#ffa3c8");
    grad.addColorStop(0.68, "#ff72a9");
    grad.addColorStop(1, "#ed4e8c");
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.save();
    ctx.clip();
    // sombra inferior
    fillEllipse(ctx, r * 0.14, r * 0.62, r * 0.82, r * 0.5, "rgba(192,42,100,0.22)");
    // brillos grandotes
    ctx.beginPath();
    ctx.ellipse(-r * 0.34, -r * 0.5, r * 0.34, r * 0.14, -0.52, 0, TAU);
    ctx.fillStyle = "rgba(255,255,255,0.46)";
    ctx.fill();
    fillEllipse(ctx, -r * 0.56, -r * 0.22, r * 0.075, r * 0.1, "rgba(255,255,255,0.48)", -0.35);
    fillEllipse(ctx, r * 0.42, -r * 0.4, r * 0.065, r * 0.1, "rgba(255,255,255,0.32)", 0.55);
    fillEllipse(ctx, r * 0.56, r * 0.18, r * 0.055, r * 0.085, "rgba(255,255,255,0.24)", 0.2);
    // burbujitas internas
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i += 1) {
      const a = time * 0.3 + i * 2.3 + p.spin;
      const bx = Math.cos(a) * r * 0.62;
      const by = Math.sin(a) * r * 0.55 + r * 0.12;
      ctx.beginPath();
      ctx.arc(bx, by, r * (0.045 + i * 0.012), 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    traceClosedBlob(ctx, points);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.lineJoin = "round";
    ctx.stroke();
  }

  private drawAttached(
    ctx: CanvasRenderingContext2D,
    p: PlayerState,
    time: number,
  ): void {
    if (p.attached.length === 0) return;
    const shrink = clamp(0.48 + p.r / 125, 0.6, 1.06);
    const positioned = p.attached.map((item, index) => {
      const angle = item.orbitAngle + p.spin;
      const size =
        item.radius * shrink * (item.radius > 24 ? 0.82 : 1);
      // Los objetos nunca invaden la zona de la carita: se empujan hacia el borde.
      const dist = Math.max(
        p.r * item.orbitDist,
        p.r * 0.53 + size * 1.05,
      );
      return {
        item,
        index,
        x: p.x + Math.cos(angle) * dist,
        y: p.y + Math.sin(angle) * dist * 0.93,
        rotation: item.tilt + p.spin * 0.72 + item.spinOffset + Math.sin(time * 0.9 + index) * 0.05,
        size,
      };
    });
    positioned.sort((a, b) => a.y - b.y);

    for (const entry of positioned) {
      const size = entry.size;
      fillEllipse(
        ctx,
        entry.x + 1.8,
        entry.y + size * 0.62,
        size * 0.85,
        size * 0.42,
        "rgba(79,22,51,0.2)",
      );
      ctx.save();
      ctx.translate(entry.x, entry.y);
      ctx.rotate(entry.rotation);
      drawObjectShape(
        ctx,
        entry.item.type,
        entry.item.variant,
        size,
        time,
        entry.index * 1.7,
      );
      ctx.restore();
    }
  }

  private drawFace(
    ctx: CanvasRenderingContext2D,
    p: PlayerState,
    time: number,
  ): void {
    const r = p.r;
    const expr = p.expression;
    const eyeX = r * 0.285;
    const eyeY = -r * 0.09;
    const eyeW = r * 0.155;
    const eyeH = r * (expr === "scared" ? 0.225 : 0.2);
    const blink = p.blinkTimer < 0.11 && expr !== "hurt";
    const lookX = clamp(p.lookX, -1, 1);
    const lookY = clamp(p.lookY, -1, 1);
    const browLift = r * 0.055;
    const line = Math.max(2, r * 0.068);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // mejillas
    const cheekAlpha = expr === "hot" ? 0.34 : 0.28;
    fillEllipse(ctx, -r * 0.5, r * 0.17, r * 0.125, r * 0.07, `rgba(255,66,116,${cheekAlpha})`);
    fillEllipse(ctx, r * 0.5, r * 0.17, r * 0.125, r * 0.07, `rgba(255,66,116,${cheekAlpha})`);

    // ojos
    for (const side of [-1, 1] as const) {
      ctx.save();
      ctx.translate(side * eyeX, eyeY);
      if (expr === "hurt") {
        const dir = side === -1 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(-dir * eyeW * 0.55, -eyeH * 0.58);
        ctx.lineTo(dir * eyeW * 0.45, 0);
        ctx.lineTo(-dir * eyeW * 0.55, eyeH * 0.58);
        ctx.strokeStyle = INK;
        ctx.lineWidth = line;
        ctx.stroke();
      } else if (expr === "fever") {
        const starR = eyeH * (1.05 + 0.12 * Math.sin(time * 16 + side));
        ctx.rotate(Math.sin(time * 8 + side) * 0.16);
        starPath(ctx, 0, 0, starR, starR * 0.44, 5);
        ctx.fillStyle = "#ffe27a";
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = line * 0.85;
        ctx.stroke();
        fillEllipse(ctx, -starR * 0.18, -starR * 0.18, starR * 0.16, starR * 0.16, "#ffffff");
      } else {
        const h = eyeH * (blink ? 0.13 : 1);
        ctx.beginPath();
        ctx.ellipse(0, 0, eyeW, h, 0, 0, TAU);
        ctx.fillStyle = "#fffaf1";
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = line * 0.95;
        ctx.stroke();
        if (!blink) {
          const pupilR = r * (expr === "scared" ? 0.058 : 0.074);
          const px = lookX * eyeW * 0.4;
          const py = lookY * eyeH * 0.34;
          ctx.beginPath();
          ctx.arc(px, py, pupilR, 0, TAU);
          ctx.fillStyle = "#3a1f2c";
          ctx.fill();
          ctx.beginPath();
          ctx.arc(px - pupilR * 0.34, py - pupilR * 0.36, pupilR * 0.34, 0, TAU);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
          if (expr === "dash" || expr === "happy" || expr === "latched") {
            ctx.beginPath();
            ctx.arc(px + pupilR * 0.34, py + pupilR * 0.3, pupilR * 0.17, 0, TAU);
            ctx.fillStyle = "rgba(255,255,255,0.75)";
            ctx.fill();
          }
          if (expr === "hot") {
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(0, 0, eyeW + 0.4, eyeH + 0.4, 0, 0, TAU);
            ctx.clip();
            ctx.fillStyle = "#ff79ad";
            ctx.fillRect(-eyeW * 1.3, -eyeH * 1.2, eyeW * 2.6, eyeH * 1.13);
            ctx.restore();
            ctx.beginPath();
            ctx.moveTo(-eyeW, -eyeH * 0.1);
            ctx.quadraticCurveTo(0, eyeH * 0.1, eyeW, -eyeH * 0.1);
            ctx.strokeStyle = INK;
            ctx.lineWidth = line * 0.8;
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    // cejas
    if (expr !== "hurt") {
      for (const side of [-1, 1] as const) {
        const baseY = eyeY - eyeH - browLift;
        let innerY = baseY;
        let outerY = baseY;
        if (expr === "dash") {
          innerY += r * 0.05;
          outerY -= r * 0.035;
        } else if (expr === "scared" || expr === "hot") {
          innerY -= r * (expr === "scared" ? 0.075 : 0.05);
          outerY += r * (expr === "scared" ? 0.035 : 0.05);
        } else {
          innerY -= r * 0.012;
          outerY -= r * 0.028;
        }
        const ox = side * (eyeX + eyeW * 0.72);
        const ix = side * (eyeX - eyeW * 0.56);
        ctx.beginPath();
        ctx.moveTo(ox, outerY);
        ctx.quadraticCurveTo(
          side * eyeX,
          Math.min(innerY, outerY) - r * 0.04,
          ix,
          innerY,
        );
        ctx.strokeStyle = INK;
        ctx.lineWidth = line * 0.95;
        ctx.stroke();
      }
    }

    // boca
    const mouthY = r * 0.27;
    const mw = r * 0.21;
    if (expr === "happy" || expr === "latched" || expr === "dash" || expr === "fever") {
      const big = expr === "fever" ? 1.32 : expr === "dash" ? 1.08 : 1.2;
      this.drawOpenMouth(ctx, 0, mouthY, mw * big, r * (expr === "dash" || expr === "fever" ? 0.24 : 0.2), line, r);
    } else if (expr === "scared") {
      ctx.beginPath();
      ctx.ellipse(0, mouthY, r * 0.088, r * 0.115, 0, 0, TAU);
      ctx.fillStyle = "#5b1c34";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = line * 0.85;
      ctx.stroke();
    } else if (expr === "hot") {
      ctx.beginPath();
      ctx.ellipse(0, mouthY + r * 0.01, r * 0.1, r * 0.078, 0, 0, TAU);
      ctx.fillStyle = "#5b1c34";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = line * 0.82;
      ctx.stroke();
      fillEllipse(ctx, 0, mouthY + r * 0.058, r * 0.055, r * 0.035, "#ff7697");
    } else if (expr === "hurt") {
      ctx.beginPath();
      ctx.moveTo(-mw * 1.1, mouthY);
      ctx.quadraticCurveTo(-mw * 0.55, mouthY + r * 0.095, 0, mouthY);
      ctx.quadraticCurveTo(mw * 0.55, mouthY - r * 0.07, mw * 1.1, mouthY + r * 0.035);
      ctx.strokeStyle = INK;
      ctx.lineWidth = line * 0.95;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-mw, mouthY - r * 0.02);
      ctx.quadraticCurveTo(0, mouthY + r * 0.12, mw, mouthY - r * 0.02);
      ctx.strokeStyle = INK;
      ctx.lineWidth = line * 0.95;
      ctx.stroke();
      // pequeña sonrisa con hoyuelo
      fillEllipse(ctx, -mw - r * 0.035, mouthY - r * 0.04, r * 0.025, r * 0.02, INK);
      fillEllipse(ctx, mw + r * 0.035, mouthY - r * 0.04, r * 0.025, r * 0.02, INK);
    }

    // gotitas de sudor si está dentro del charco
    if (expr === "hot" || p.inPuddle) {
      for (let i = 0; i < 2; i += 1) {
        const dropT = (time * (0.75 + i * 0.2) + i * 0.45) % 1;
        const dx = (i === 0 ? -1 : 1) * r * (0.62 + i * 0.08);
        const dy = -r * (0.34 + i * 0.13) + dropT * r * 0.28;
        ctx.save();
        ctx.globalAlpha *= 1 - dropT * 0.55;
        ctx.translate(dx, dy);
        const s = r * 0.075;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.35);
        ctx.bezierCurveTo(s * 0.9, -s * 0.2, s, s * 0.85, 0, s * 0.95);
        ctx.bezierCurveTo(-s, s * 0.85, -s * 0.9, -s * 0.2, 0, -s * 1.35);
        ctx.closePath();
        ctx.fillStyle = "#b6e9ff";
        ctx.fill();
        ctx.strokeStyle = "#3c789f";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        fillEllipse(ctx, -s * 0.25, 0, s * 0.2, s * 0.38, "rgba(255,255,255,0.7)");
        ctx.restore();
      }
    }
  }

  private drawOpenMouth(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    line: number,
    r: number,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(-w, -h * 0.16);
    ctx.quadraticCurveTo(-w * 0.5, -h * 0.36, 0, -h * 0.24);
    ctx.quadraticCurveTo(w * 0.5, -h * 0.36, w, -h * 0.16);
    ctx.bezierCurveTo(w * 0.86, h * 0.95, -w * 0.86, h * 0.95, -w, -h * 0.16);
    ctx.closePath();
    ctx.fillStyle = "#5b1b34";
    ctx.fill();
    ctx.save();
    ctx.clip();
    fillEllipse(ctx, w * 0.08, h * 0.58, w * 0.58, h * 0.5, "#ff6f91");
    fillEllipse(ctx, w * 0.2, h * 0.44, w * 0.22, h * 0.14, "rgba(255,255,255,0.25)");
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.lineJoin = "round";
    ctx.stroke();
    // dientecitos
    if (r > 26) {
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, -h * 0.25);
      ctx.lineTo(-w * 0.42, -h * 0.06);
      ctx.lineTo(-w * 0.33, -h * 0.26);
      ctx.moveTo(-w * 0.12, -h * 0.27);
      ctx.lineTo(-w * 0.04, -h * 0.1);
      ctx.lineTo(w * 0.05, -h * 0.27);
      ctx.strokeStyle = "#fff7e8";
      ctx.lineWidth = Math.max(1.7, r * 0.04);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /*                          Partículas y textos                        */
  /* ------------------------------------------------------------------ */

  private drawParticles(ctx: CanvasRenderingContext2D, state: GameState): void {
    for (const part of state.particles) {
      if (part.kind !== "text") this.drawParticle(ctx, part, state.time);
    }
    for (const part of state.particles) {
      if (part.kind === "text") this.drawParticle(ctx, part, state.time);
    }
  }

  private drawParticle(
    ctx: CanvasRenderingContext2D,
    part: Particle,
    time: number,
  ): void {
    const t = clamp(part.life / part.maxLife, 0, 1);
    const age = part.maxLife - part.life;
    const baseAlpha = part.alpha ?? 1;
    if (t <= 0) return;

    if (part.kind === "text") {
      const alpha = clamp(t / 0.32, 0, 1) * baseAlpha;
      const pop = age < 0.14 ? 1 + 0.22 * (1 - age / 0.14) : 1;
      const size = (part.fontSize ?? 20) * pop;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(part.x, part.y);
      ctx.font = `700 ${size}px "Fredoka Variable", "Arial Rounded MT Bold", "Trebuchet MS", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(3.4, size * 0.2);
      ctx.strokeText(part.text ?? "", 0, 0);
      ctx.fillStyle = part.color;
      ctx.fillText(part.text ?? "", 0, 0);
      ctx.restore();
      return;
    }

    ctx.save();
    switch (part.kind) {
      case "goo": {
        const alpha = Math.pow(t, 0.62) * baseAlpha;
        const radius = part.size * (0.4 + 0.6 * t);
        ctx.globalAlpha = alpha;
        fillEllipse(ctx, part.x, part.y, radius, radius, part.color);
        if (part.size > 3.4) {
          fillEllipse(
            ctx,
            part.x - radius * 0.28,
            part.y - radius * 0.32,
            radius * 0.3,
            radius * 0.22,
            "rgba(255,255,255,0.5)",
            -0.5,
          );
        }
        break;
      }
      case "crumb": {
        ctx.globalAlpha = Math.pow(t, 0.5) * baseAlpha;
        ctx.translate(part.x, part.y);
        ctx.rotate(part.rot);
        roundRectPath(ctx, -part.size / 2, -part.size * 0.36, part.size, part.size * 0.72, part.size * 0.24);
        ctx.fillStyle = part.color;
        ctx.fill();
        ctx.strokeStyle = "rgba(66,36,44,0.45)";
        ctx.lineWidth = 1.1;
        ctx.stroke();
        break;
      }
      case "star": {
        ctx.globalAlpha = Math.pow(t, 0.55) * baseAlpha;
        ctx.translate(part.x, part.y);
        ctx.rotate(part.rot);
        const s = part.size * (0.65 + 0.35 * t);
        starPath(ctx, 0, 0, s, s * 0.4, 5);
        ctx.fillStyle = part.color;
        ctx.fill();
        ctx.strokeStyle = "rgba(66,36,44,0.6)";
        ctx.lineWidth = 1.2;
        ctx.lineJoin = "round";
        ctx.stroke();
        break;
      }
      case "sparkle": {
        this.drawSparkle(ctx, part.x, part.y, part.size * (0.6 + 0.4 * t), part.color, baseAlpha * Math.pow(t, 0.5));
        break;
      }
      case "ring": {
        ctx.globalAlpha = Math.pow(t, 1.15) * baseAlpha;
        ctx.strokeStyle = part.color;
        ctx.lineWidth = Math.max(1.2, part.size * 0.055 + 1.4 * t);
        ctx.beginPath();
        ctx.arc(part.x, part.y, part.size, 0, TAU);
        ctx.stroke();
        break;
      }
      case "steam": {
        const alpha = Math.pow(t, 0.9) * baseAlpha;
        const radius = part.size * (1.36 - 0.36 * t);
        ctx.globalAlpha = alpha;
        fillEllipse(ctx, part.x, part.y, radius, radius * 0.86, part.color);
        fillEllipse(ctx, part.x - radius * 0.35, part.y + radius * 0.18, radius * 0.68, radius * 0.6, part.color);
        fillEllipse(ctx, part.x + radius * 0.4, part.y - radius * 0.12, radius * 0.56, radius * 0.5, part.color);
        break;
      }
      case "bubble": {
        ctx.globalAlpha = Math.pow(t, 0.7) * baseAlpha;
        ctx.beginPath();
        ctx.arc(part.x, part.y, part.size, 0, TAU);
        ctx.fillStyle = "rgba(255,244,210,0.18)";
        ctx.fill();
        ctx.strokeStyle = part.color;
        ctx.lineWidth = 1.7;
        ctx.stroke();
        fillEllipse(ctx, part.x - part.size * 0.3, part.y - part.size * 0.3, part.size * 0.26, part.size * 0.18, "rgba(255,255,255,0.72)", -0.5);
        break;
      }
      case "splash": {
        ctx.globalAlpha = Math.pow(t, 0.7) * baseAlpha;
        ctx.translate(part.x, part.y);
        ctx.rotate(part.rot);
        fillEllipse(ctx, 0, 0, part.size, part.size * 0.42, part.color);
        break;
      }
      case "speedline": {
        ctx.globalAlpha = Math.pow(t, 0.6) * baseAlpha;
        ctx.strokeStyle = part.color;
        ctx.lineWidth = part.size;
        ctx.lineCap = "round";
        const len = Math.max(8, Math.hypot(part.vx, part.vy) * 0.055);
        const speed = Math.hypot(part.vx, part.vy) || 1;
        ctx.beginPath();
        ctx.moveTo(part.x, part.y);
        ctx.lineTo(part.x - (part.vx / speed) * len, part.y - (part.vy / speed) * len);
        ctx.stroke();
        break;
      }
      default:
        break;
    }
    ctx.restore();
    void time;
  }

  private drawOverlays(ctx: CanvasRenderingContext2D, state: GameState): void {
    const w = this.worldW;
    const h = this.worldH;
    if (state.damageFlash > 0.01) {
      const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
      g.addColorStop(0, "rgba(239,66,60,0)");
      g.addColorStop(0.7, `rgba(239,66,60,${0.16 * state.damageFlash})`);
      g.addColorStop(1, `rgba(226,45,45,${0.48 * state.damageFlash})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    if (state.heatFlash > 0.01 || state.player.inPuddle) {
      const intensity = Math.max(state.heatFlash, state.player.inPuddle ? 0.55 : 0);
      const g = ctx.createLinearGradient(0, h * 0.35, 0, h);
      g.addColorStop(0, "rgba(255,104,32,0)");
      g.addColorStop(1, `rgba(255,92,26,${0.26 * intensity})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, h * 0.35, w, h * 0.65);
    }
    if (state.feverTimer > 0 || state.feverFlash > 0.02) {
      const pulse = 0.55 + 0.45 * Math.sin(state.time * 10);
      const strength = Math.max(state.feverFlash * 0.5, state.feverTimer > 0 ? 0.18 + 0.1 * pulse : 0);
      const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.34, w / 2, h / 2, Math.max(w, h) * 0.72);
      g.addColorStop(0, "rgba(255,212,92,0)");
      g.addColorStop(0.75, `rgba(255,114,169,${0.12 * strength})`);
      g.addColorStop(1, `rgba(255,212,92,${0.42 * strength})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    // Marco interior de la banqueta
    ctx.strokeStyle =
      state.feverTimer > 0
        ? "rgba(255,226,122,0.52)"
        : state.rushHour
          ? "rgba(255,140,90,0.42)"
          : "rgba(255,246,226,0.2)";
    ctx.lineWidth = state.feverTimer > 0 ? 3.5 : 2;
    roundRectPath(ctx, 7, 7, w - 14, h - 14, 24);
    ctx.stroke();
  }

  private drawBanner(ctx: CanvasRenderingContext2D, state: GameState): void {
    const b = state.banner;
    if (!b || b.life <= 0) return;
    const age = b.maxLife - b.life;
    const inT = clamp(age / 0.22, 0, 1);
    const outT = clamp(b.life / 0.26, 0, 1);
    const scale = inT < 1 ? easeOutBack(inT) : 1 + (1 - outT) * 0.08;
    const alpha = Math.min(1, inT * 1.4, outT);
    const cx = this.worldW / 2;
    const cy = state.field.top + Math.min(92, state.field.height * 0.16);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    ctx.font = `700 30px "Titan One", "Fredoka Variable", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7.5;
    ctx.strokeText(b.text, 0, -6);
    ctx.fillStyle = b.color;
    ctx.fillText(b.text, 0, -6);

    if (b.subtext) {
      ctx.font = `800 13px "Nunito Variable", "Fredoka Variable", sans-serif`;
      ctx.lineWidth = 4.5;
      ctx.strokeText(b.subtext, 0, 20);
      ctx.fillStyle = "#fff7e8";
      ctx.fillText(b.subtext, 0, 20);
    }
    ctx.restore();
  }
}

export type { ObjectType };
