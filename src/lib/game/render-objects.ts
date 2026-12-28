import { OBJECT_DEFS } from "./config";
import type { ObjectType } from "./types";

const INK = "#42242c";
const PAPER = "#fff4dc";

function rr(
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

function ellipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill?: string | CanvasGradient,
  stroke?: string,
  lineWidth = 1,
): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function strokeLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.stroke();
}

export function starPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  points = 5,
  rotation = -Math.PI / 2,
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = rotation + (i * Math.PI) / points;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function puff(
  ctx: CanvasRenderingContext2D,
  circles: ReadonlyArray<readonly [number, number, number]>,
  fill: string,
  lineWidth: number,
): void {
  ctx.fillStyle = INK;
  for (const [x, y, r] of circles) {
    ctx.beginPath();
    ctx.arc(x, y, r + lineWidth, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  for (const [x, y, r] of circles) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* -------------------------------------------------------------------------- */
/*                          Objetos de la banqueta                            */
/* -------------------------------------------------------------------------- */

/**
 * Dibuja un objeto en coordenadas locales (origen en su centro). El llamador ya
 * aplicó traslación/rotación; aquí se escala a partir de `size` (radio visual).
 * Todos los objetos miden ~20 unidades normalizadas de radio.
 */
export function drawObjectShape(
  ctx: CanvasRenderingContext2D,
  type: ObjectType,
  variant: number,
  size: number,
  time: number,
  seed = 0,
): void {
  const def = OBJECT_DEFS[type];
  const k = size / 10;
  const lw = 2.25 / Math.sqrt(k);
  ctx.save();
  ctx.scale(k, k);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  switch (type) {
    case "pelusa": {
      const fills = ["#b9b6b0", "#a89f95"];
      const base = fills[variant % fills.length];
      const circles: Array<[number, number, number]> = [
        [-5.6, 2.4, 4.5],
        [-2.8, 5.1, 3.7],
        [2.4, 5.4, 4.0],
        [5.9, 2.2, 4.2],
        [5.0, -2.6, 3.8],
        [1.4, -4.8, 4.2],
        [-3.4, -4.0, 4.0],
        [0.2, 0.3, 5.4],
      ];
      // pelitos sueltos
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2 + seed * 0.37 + Math.sin(time * 2 + i) * 0.08;
        const r0 = 7.6;
        const r1 = 10.4 + (i % 3) * 0.7;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        ctx.quadraticCurveTo(
          Math.cos(a + 0.3) * r1,
          Math.sin(a + 0.3) * r1,
          Math.cos(a + 0.05) * (r1 + 1),
          Math.sin(a + 0.05) * (r1 + 1),
        );
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
      puff(ctx, circles, base, 1.25);
      // sombras y luz interna
      ctx.save();
      ctx.globalAlpha = 0.5;
      ellipse(ctx, 3.6, 2.8, 4.3, 3.2, "#817e79");
      ellipse(ctx, -2.8, 2.8, 2.8, 2.1, "#928f89");
      ctx.restore();
      ctx.globalAlpha = 0.55;
      ellipse(ctx, -3.2, -3.1, 2.4, 1.3, "#ece9e2");
      ellipse(ctx, 3.6, -2.6, 1.7, 1.0, "#e5e2db");
      ctx.globalAlpha = 1;
      // carita tímida
      ellipse(ctx, -2.0, -0.5, 1.5, 1.75, "#fffaf0", INK, 0.75);
      ellipse(ctx, 2.1, -0.5, 1.5, 1.75, "#fffaf0", INK, 0.75);
      ellipse(ctx, -1.8, -0.2, 0.62, 0.8, INK);
      ellipse(ctx, 2.3, -0.2, 0.62, 0.8, INK);
      ctx.beginPath();
      ctx.arc(0.1, 1.7, 1.25, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8;
      ctx.stroke();
      break;
    }

    case "hormiga": {
      const body = variant % 2 === 0 ? "#6b3c2c" : "#4e3027";
      const legOffset = Math.sin(time * 13 + seed) * 0.65;
      // patas
      for (let side = -1; side <= 1; side += 2) {
        for (let i = 0; i < 3; i += 1) {
          const y = -2.2 + i * 2.6;
          const sw = (i % 2 === 0 ? 1 : -1) * legOffset;
          ctx.beginPath();
          ctx.moveTo(side * 1.8, y);
          ctx.lineTo(side * 5.4, y - 1.8 + sw);
          ctx.lineTo(side * 7.6, y + 0.2 + sw);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.35;
          ctx.stroke();
        }
      }
      // antenas
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(side * 1.4, -7.2);
        ctx.quadraticCurveTo(side * 3.8, -9.2, side * 5.0, -11.0);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.15;
        ctx.stroke();
        ellipse(ctx, side * 5.2, -11.2, 0.9, 0.9, INK);
      }
      ctx.fillStyle = INK;
      ellipse(ctx, 0, 4.3, 4.7, 5.8, INK);
      ellipse(ctx, 0, -1.4, 3.0, 3.2, INK);
      ellipse(ctx, 0, -6.4, 3.7, 3.2, INK);
      ellipse(ctx, 0, 4.2, 3.8, 4.9, body);
      ellipse(ctx, 0, -1.4, 2.2, 2.5, body);
      ellipse(ctx, 0, -6.3, 2.9, 2.5, body);
      ellipse(ctx, -0.9, 2.3, 1.6, 2.8, "rgba(255,255,255,0.2)");
      ellipse(ctx, -0.8, -2.1, 0.9, 1.3, "rgba(255,255,255,0.18)");
      ellipse(ctx, -1.15, -6.7, 0.65, 0.65, "#fff7e8");
      ellipse(ctx, 1.15, -6.7, 0.65, 0.65, "#fff7e8");
      ellipse(ctx, -1.1, -6.6, 0.3, 0.35, INK);
      ellipse(ctx, 1.1, -6.6, 0.3, 0.35, INK);
      // brillo del lomo
      ctx.beginPath();
      ctx.arc(0, 0.2, 1.2, -0.4, 0.6);
      ctx.strokeStyle = "rgba(255,220,190,0.35)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
      break;
    }

    case "colilla": {
      ctx.rotate(-0.35 + (variant % 3) * 0.3);
      rr(ctx, -10.5, -4.0, 21, 8, 3.5);
      ctx.fillStyle = INK;
      ctx.fill();
      // papel
      ctx.save();
      rr(ctx, -9.2, -2.9, 18.4, 5.8, 2.2);
      ctx.fillStyle = "#f4e5c9";
      ctx.fill();
      ctx.clip();
      // filtro
      ctx.fillStyle = variant % 2 === 0 ? "#ea953c" : "#f0aa4c";
      ctx.fillRect(-9.6, -3.4, 6.6, 6.8);
      ctx.fillStyle = "rgba(160, 84, 28, 0.42)";
      ctx.fillRect(-8.1, -3.4, 0.7, 6.8);
      ctx.fillRect(-6.0, -3.4, 0.7, 6.8);
      // ceniza
      ctx.fillStyle = "#5a5350";
      ctx.beginPath();
      ctx.moveTo(5.5, -3.4);
      ctx.lineTo(9.8, -3.4);
      ctx.lineTo(9.8, 3.4);
      ctx.lineTo(6.2, 3.4);
      ctx.lineTo(5.0, 1.0);
      ctx.closePath();
      ctx.fill();
      ellipse(ctx, 8.1, -1.4, 0.9, 0.7, "#8d857f");
      ellipse(ctx, 7.0, 1.5, 0.7, 0.55, "#7b746f");
      ctx.restore();
      // fibra del papel
      strokeLine(ctx, -2.0, -1.9, 4.0, -1.9, "rgba(160,130,88,0.42)", 0.55);
      strokeLine(ctx, -1.0, 0.4, 3.2, 0.4, "rgba(160,130,88,0.34)", 0.5);
      rr(ctx, -9.2, -2.9, 18.4, 5.8, 2.2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 0.86;
      ctx.stroke();
      break;
    }

    case "moneda": {
      ellipse(ctx, 0.4, 0.8, 9.9, 9.9, "rgba(35,25,20,0.18)");
      ellipse(ctx, 0, 0, 9.9, 9.9, INK);
      const gold = ctx.createLinearGradient(-8, -9, 8, 9);
      gold.addColorStop(0, "#ffe98a");
      gold.addColorStop(0.45, "#ffc844");
      gold.addColorStop(1, "#e99a24");
      ellipse(ctx, 0, 0, 9.0, 9.0, gold);
      ellipse(ctx, 0, 0, 7.6, 7.6, undefined, "#b8781c", 1.05);
      ellipse(ctx, 0, 0, 5.5, 5.5, variant % 2 === 0 ? "#e5a22c" : "#f2b33a");
      starPath(ctx, 0, 0.25, 4.5, 2.0, 5);
      ctx.fillStyle = "#fff2b8";
      ctx.fill();
      ctx.strokeStyle = "rgba(130,80,13,0.55)";
      ctx.lineWidth = 0.65;
      ctx.stroke();
      // brillos
      ctx.beginPath();
      ctx.arc(0, 0, 8.4, Math.PI * 1.05, Math.PI * 1.42);
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 1.0;
      ctx.stroke();
      ellipse(ctx, -4.9, -5.2, 1.25, 0.65, "rgba(255,255,255,0.75)");
      break;
    }

    case "corcholata": {
      const colors = def.colors;
      const main = colors[variant % colors.length];
      const dark = variant % 3 === 0 ? "#257b73" : variant % 3 === 1 ? "#bd6a1e" : "#6d43a0";
      ellipse(ctx, 0.5, 0.9, 9.7, 9.7, "rgba(35,25,20,0.18)");
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        ellipse(ctx, Math.cos(a) * 8.3, Math.sin(a) * 8.3, 2.45, 2.45, INK);
      }
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        ellipse(ctx, Math.cos(a) * 8.3, Math.sin(a) * 8.3, 1.7, 1.7, main);
      }
      ellipse(ctx, 0, 0, 8.7, 8.7, INK);
      ellipse(ctx, 0, 0, 7.5, 7.5, main);
      ctx.save();
      ellipse(ctx, 0, 0, 5.6, 5.6);
      ctx.strokeStyle = "rgba(255,255,255,0.62)";
      ctx.lineWidth = 1.05;
      ctx.stroke();
      starPath(ctx, 0, 0.1, 4.1, 1.75, 5);
      ctx.fillStyle = dark;
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, Math.PI * 1.05, Math.PI * 1.45);
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 1.0;
      ctx.stroke();
      ellipse(ctx, -4.4, -4.8, 1.1, 0.55, "rgba(255,255,255,0.62)");
      break;
    }

    case "llave": {
      ctx.rotate(0.58 + (variant % 2) * 0.25);
      const gold = "#e1a94b";
      const light = "#f8d68a";
      const dark = "#b47a2c";
      ellipse(ctx, 0.8, 1.2, 10.3, 5.2, "rgba(35,25,20,0.16)");
      // contorno (silueta)
      ctx.fillStyle = INK;
      ellipse(ctx, -6.0, 0, 5.5, 5.5, INK);
      rr(ctx, -3.0, -2.55, 13.6, 5.1, 2.5);
      ctx.fill();
      rr(ctx, 5.0, 1.4, 2.1, 4.4, 1.0);
      ctx.fill();
      rr(ctx, 8.1, 1.4, 2.1, 5.1, 1.0);
      ctx.fill();
      // relleno
      const grad = ctx.createLinearGradient(-9, -5, 10, 5);
      grad.addColorStop(0, light);
      grad.addColorStop(0.5, gold);
      grad.addColorStop(1, dark);
      ellipse(ctx, -6.0, 0, 4.6, 4.6, grad);
      rr(ctx, -2.4, -1.8, 12.4, 3.6, 1.8);
      ctx.fillStyle = grad;
      ctx.fill();
      rr(ctx, 5.6, 1.5, 1.3, 3.5, 0.65);
      ctx.fillStyle = gold;
      ctx.fill();
      rr(ctx, 8.7, 1.5, 1.3, 4.2, 0.65);
      ctx.fill();
      ellipse(ctx, -6.0, 0, 2.3, 2.3, dark);
      ellipse(ctx, -6.5, -0.6, 1.0, 0.62, "rgba(255,255,255,0.5)");
      strokeLine(ctx, -1.6, -0.7, 8.6, -0.7, "rgba(255,255,255,0.45)", 0.62);
      break;
    }

    case "papas": {
      ellipse(ctx, 0.5, 6.2, 8.7, 4.5, "rgba(35,25,20,0.18)");
      // papas
      const fries: Array<[number, number, number, number, string]> = [
        [-7.0, -4.4, -0.18, 10.3, "#ffe37a"],
        [-4.0, -6.0, -0.09, 12.0, "#ffd45e"],
        [-0.6, -6.6, 0.02, 12.8, "#ffe98f"],
        [2.9, -6.0, 0.12, 12.2, "#ffd45e"],
        [6.3, -4.8, 0.22, 10.7, "#ffe37a"],
      ];
      for (const [x, y, rot, len, color] of fries) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot + Math.sin(time * 1.8 + x + seed) * 0.025);
        rr(ctx, -1.95, -len, 3.9, len + 5, 1.6);
        ctx.fillStyle = INK;
        ctx.fill();
        rr(ctx, -1.1, -len + 0.9, 2.2, len + 3, 1.0);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.fillRect(-0.85, -len + 1.5, 0.55, len * 0.6);
        ctx.restore();
      }
      // cartón
      ctx.beginPath();
      ctx.moveTo(-7.6, -2.6);
      ctx.lineTo(7.6, -2.6);
      ctx.lineTo(5.7, 9.3);
      ctx.quadraticCurveTo(0, 10.7, -5.7, 9.3);
      ctx.closePath();
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-6.6, -1.8);
      ctx.lineTo(6.6, -1.8);
      ctx.lineTo(4.9, 8.4);
      ctx.quadraticCurveTo(0, 9.6, -4.9, 8.4);
      ctx.closePath();
      const carton = ctx.createLinearGradient(-6, 0, 6, 8);
      carton.addColorStop(0, "#fa6a55");
      carton.addColorStop(1, "#d93e38");
      ctx.fillStyle = carton;
      ctx.fill();
      ctx.clip();
      ctx.strokeStyle = "rgba(255,235,190,0.85)";
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-8.5, 2.4);
      ctx.quadraticCurveTo(0, 0.4, 8.5, 2.4);
      ctx.stroke();
      starPath(ctx, 0, 5.5, 2.7, 1.2, 5);
      ctx.fillStyle = "#ffe37a";
      ctx.fill();
      ctx.restore();
      // borde superior
      rr(ctx, -7.9, -3.6, 15.8, 2.4, 1.2);
      ctx.fillStyle = "#ffe4a0";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.35;
      ctx.stroke();
      // sal
      ellipse(ctx, -3.0, -5.6, 0.38, 0.38, "#fff7dc");
      ellipse(ctx, 1.3, -8.6, 0.34, 0.34, "#fff7dc");
      ellipse(ctx, 4.4, -6.2, 0.32, 0.32, "#fff7dc");
      break;
    }

    case "zapato": {
      const uppers = ["#e95545", "#3e73b7", "#e8a038", "#6f5bb0"];
      const upper = uppers[variant % uppers.length];
      ellipse(ctx, 0.5, 4.4, 10.2, 3.4, "rgba(35,25,20,0.2)");
      // suela
      rr(ctx, -10.2, -5.0, 20.4, 10.4, 4.0);
      ctx.fillStyle = INK;
      ctx.fill();
      rr(ctx, -9.2, -4.0, 18.4, 8.4, 3.2);
      ctx.fillStyle = "#f7edd9";
      ctx.fill();
      // corte superior
      ctx.beginPath();
      ctx.moveTo(-8.6, -2.0);
      ctx.quadraticCurveTo(-5.4, -5.8, -1.0, -5.8);
      ctx.lineTo(2.8, -5.5);
      ctx.quadraticCurveTo(6.3, -4.5, 7.8, -0.5);
      ctx.lineTo(7.8, 2.2);
      ctx.quadraticCurveTo(5.4, 4.7, 2.0, 4.6);
      ctx.lineTo(-7.0, 4.3);
      ctx.quadraticCurveTo(-9.5, 2.0, -8.6, -2.0);
      ctx.closePath();
      ctx.fillStyle = upper;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.7;
      ctx.stroke();
      // puntera
      ellipse(ctx, 6.0, 0.1, 3.0, 4.0, "#f8eedb", INK, 1.5);
      // lengüeta y agujetas
      rr(ctx, -4.6, -5.2, 7.2, 3.0, 1.4);
      ctx.fillStyle = "#f6e8cd";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.15;
      ctx.stroke();
      strokeLine(ctx, -2.8, -4.2, -0.8, -4.2, INK, 1.05);
      strokeLine(ctx, -1.2, -4.2, 0.8, -4.2, INK, 1.05);
      strokeLine(ctx, -6.2, 2.6, 1.4, 3.6, "rgba(255,255,255,0.5)", 1.0);
      ellipse(ctx, -5.7, -2.8, 1.7, 0.8, "rgba(255,255,255,0.28)");
      break;
    }

    case "telefono": {
      const bodies = ["#6f5bb0", "#3f8f9f", "#d15472"];
      const body = bodies[variant % bodies.length];
      ctx.rotate(0.22 - (variant % 2) * 0.38);
      ellipse(ctx, 0.6, 2.0, 7.2, 10.8, "rgba(35,25,20,0.2)");
      rr(ctx, -6.6, -10.7, 13.2, 21.4, 3.5);
      ctx.fillStyle = INK;
      ctx.fill();
      rr(ctx, -5.7, -9.7, 11.4, 19.4, 2.85);
      ctx.fillStyle = body;
      ctx.fill();
      rr(ctx, -4.7, -8.4, 9.4, 16.2, 2.1);
      ctx.fillStyle = "#282637";
      ctx.fill();
      // isla / cámara
      rr(ctx, -1.9, -9.1, 3.8, 1.25, 0.6);
      ctx.fillStyle = "#16151f";
      ctx.fill();
      ellipse(ctx, -3.5, -9.0, 0.45, 0.45, "#75d4cf");
      // pantalla: corazón / sticker
      ellipse(ctx, 0, -0.5, 4.6, 6.3, "rgba(255,255,255,0.06)");
      ctx.save();
      ctx.translate(0.2, -1.4);
      ctx.beginPath();
      ctx.moveTo(0, 2.3);
      ctx.bezierCurveTo(-3.8, -0.4, -3.1, -3.6, -0.9, -3.3);
      ctx.bezierCurveTo(-0.3, -3.2, 0, -2.7, 0.1, -2.4);
      ctx.bezierCurveTo(0.7, -3.4, 3.2, -3.5, 3.7, -1.3);
      ctx.bezierCurveTo(4.2, 0.7, 1.2, 2.0, 0, 2.3);
      ctx.fillStyle = "#ff749f";
      ctx.fill();
      ctx.restore();
      // grieta
      ctx.beginPath();
      ctx.moveTo(3.6, -8.1);
      ctx.lineTo(1.6, -4.6);
      ctx.lineTo(3.0, -2.8);
      ctx.lineTo(1.3, 0.4);
      ctx.strokeStyle = "rgba(230,245,255,0.72)";
      ctx.lineWidth = 0.75;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(1.6, -4.6);
      ctx.lineTo(-0.4, -5.2);
      ctx.lineTo(-1.7, -3.7);
      ctx.moveTo(3.0, -2.8);
      ctx.lineTo(4.1, -2.0);
      ctx.stroke();
      // indicador inferior
      rr(ctx, -1.8, 8.8, 3.6, 0.75, 0.38);
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.fill();
      ellipse(ctx, -4.8, -5.7, 0.55, 1.7, "rgba(255,255,255,0.28)");
      break;
    }

    case "patineta": {
      const decks = ["#f6a53d", "#54b8ad", "#b26bd1"];
      const deck = decks[variant % decks.length];
      ellipse(ctx, 0.5, 3.2, 11.2, 5.6, "rgba(35,25,20,0.2)");
      // ruedas
      for (const wx of [-7.0, 7.0]) {
        for (const wy of [-4.9, 4.9]) {
          ellipse(ctx, wx, wy, 2.3, 1.8, INK);
          ellipse(ctx, wx, wy, 1.55, 1.15, "#f6e8cc");
          ellipse(ctx, wx - 0.3, wy - 0.2, 0.5, 0.4, "#c8a778");
        }
        strokeLine(ctx, wx, -4.2, wx, 4.2, "#9aa3a8", 1.6);
        ellipse(ctx, wx, -3.0, 0.9, 0.9, "#d8dde0");
        ellipse(ctx, wx, 3.0, 0.9, 0.9, "#d8dde0");
      }
      // tabla
      rr(ctx, -11.0, -3.8, 22.0, 7.6, 3.7);
      ctx.fillStyle = INK;
      ctx.fill();
      rr(ctx, -10.0, -2.9, 20.0, 5.8, 2.8);
      const grad = ctx.createLinearGradient(-9, 0, 9, 0);
      grad.addColorStop(0, deck);
      grad.addColorStop(0.5, "#ffe08a");
      grad.addColorStop(1, deck);
      ctx.fillStyle = grad;
      ctx.fill();
      // franja y logo
      ctx.beginPath();
      ctx.moveTo(-6.4, 2.0);
      ctx.quadraticCurveTo(0, -1.0, 6.4, 2.0);
      ctx.strokeStyle = "rgba(66,36,44,0.55)";
      ctx.lineWidth = 0.95;
      ctx.stroke();
      starPath(ctx, 0, 0, 2.0, 0.85, 5);
      ctx.fillStyle = "#fff4dc";
      ctx.fill();
      strokeLine(ctx, -7.5, -1.8, 1.5, -1.8, "rgba(255,255,255,0.5)", 0.7);
      // lija en los extremos
      ellipse(ctx, -9.2, 0, 1.1, 2.4, "#3b3b45");
      ellipse(ctx, 9.2, 0, 1.1, 2.4, "#3b3b45");
      break;
    }

    case "paloma": {
      const idx = variant % 2;
      const body = idx === 0 ? "#9aabbf" : "#b3a99a";
      const wing = idx === 0 ? "#72859e" : "#8a7f72";
      ctx.rotate(-0.18 + Math.sin(time * 2 + seed) * 0.05);
      ellipse(ctx, 0, 5.9, 8.7, 2.6, "rgba(35,25,20,0.18)");
      // patitas
      for (const fx of [0.7, 3.5]) {
        strokeLine(ctx, fx, 4.2, fx - 0.2, 7.0, "#e36f3d", 1.1);
        strokeLine(ctx, fx - 0.2, 7.0, fx - 1.2, 7.7, "#e36f3d", 0.95);
        strokeLine(ctx, fx - 0.2, 7.0, fx + 0.8, 7.7, "#e36f3d", 0.95);
      }
      // cola
      ctx.beginPath();
      ctx.moveTo(-5.0, -1.4);
      ctx.lineTo(-11.2, -3.2);
      ctx.lineTo(-10.0, 0.2);
      ctx.lineTo(-11.5, 2.4);
      ctx.lineTo(-5.2, 3.3);
      ctx.closePath();
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-5.0, -0.8);
      ctx.lineTo(-10.0, -2.2);
      ctx.lineTo(-8.9, 0.2);
      ctx.lineTo(-10.2, 1.7);
      ctx.lineTo(-5.2, 2.5);
      ctx.closePath();
      ctx.fillStyle = wing;
      ctx.fill();
      // cuerpo
      ellipse(ctx, -0.8, 0.8, 6.7, 4.9, INK);
      ellipse(ctx, -0.8, 0.8, 5.8, 4.0, body);
      // ala
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(-1.7, 1.0, 4.9, 3.1, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = wing;
      ctx.beginPath();
      ctx.ellipse(-1.7, 1.0, 4.1, 2.35, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(66,36,44,0.42)";
      ctx.lineWidth = 0.7;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-4.5 + i * 1.7, 0.0 + i * 0.55);
        ctx.quadraticCurveTo(-2.3 + i * 1.5, 1.5, 0.2 + i * 0.9, 1.0 + i * 0.55);
        ctx.stroke();
      }
      // cuello iridiscente
      ellipse(ctx, 3.4, -1.7, 2.4, 2.9, INK);
      const iris = ctx.createLinearGradient(2, -4, 5, 1);
      iris.addColorStop(0, "#5ed0b6");
      iris.addColorStop(0.55, "#7d9cd6");
      iris.addColorStop(1, "#a275c4");
      ellipse(ctx, 3.4, -1.7, 1.9, 2.35, iris);
      // cabeza
      ellipse(ctx, 5.7, -3.9, 3.3, 3.1, INK);
      ellipse(ctx, 5.7, -3.9, 2.65, 2.45, body);
      // pico
      ctx.beginPath();
      ctx.moveTo(7.9, -4.2);
      ctx.lineTo(10.7, -3.0);
      ctx.lineTo(7.8, -2.3);
      ctx.closePath();
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(8.2, -3.9);
      ctx.lineTo(10.0, -3.1);
      ctx.lineTo(8.1, -2.6);
      ctx.closePath();
      ctx.fillStyle = "#f29a3d";
      ctx.fill();
      // ojo
      ellipse(ctx, 6.4, -4.3, 1.15, 1.15, "#fff9ec");
      ellipse(ctx, 6.65, -4.3, 0.6, 0.65, idx === 0 ? "#e7673f" : "#b9562f");
      ellipse(ctx, 6.85, -4.5, 0.22, 0.25, INK);
      ellipse(ctx, -3.0, -2.1, 2.8, 1.05, "rgba(255,255,255,0.25)");
      break;
    }
  }
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/*                                Tenis gigante                               */
/* -------------------------------------------------------------------------- */

export interface SneakerDrawOptions {
  alpha?: number;
  scaleY?: number;
  flat?: number;
}

/**
 * Tenis gigante estilo cartoon. Se dibuja en coordenadas locales (largo ~190,
 * ancho ~100) con el origen en el centro de la pisada y la puntera hacia +X.
 */
export function drawSneaker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  scale: number,
  variant: number,
  options: SneakerDrawOptions = {},
): void {
  const blue = variant === 1;
  const main = blue ? "#d94b3f" : "#3f73b8";
  const dark = blue ? "#8d2929" : "#284f82";
  const mid = blue ? "#ef6a58" : "#5d8ed0";
  const alpha = options.alpha ?? 1;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  const flat = options.flat ?? 1;
  if (flat !== 1) ctx.scale(1, flat);
  ctx.lineJoin = "round";

  // sombra
  ctx.save();
  ctx.scale(1, 0.56);
  ctx.translate(8, 34);
  ctx.beginPath();
  ctx.arc(0, 0, 92, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(32,22,18,0.24)";
  ctx.fill();
  ctx.restore();

  // suela exterior
  rr(ctx, -84, -43, 170, 88, 37);
  ctx.fillStyle = INK;
  ctx.fill();
  const sole = ctx.createLinearGradient(0, -42, 0, 42);
  sole.addColorStop(0, "#faf1de");
  sole.addColorStop(0.55, "#eddfc7");
  sole.addColorStop(1, "#d4c3a6");
  rr(ctx, -80, -39, 162, 80, 35);
  ctx.fillStyle = sole;
  ctx.fill();

  // dibujo de la suela
  ctx.save();
  rr(ctx, -80, -39, 162, 80, 35);
  ctx.clip();
  ctx.strokeStyle = "rgba(105,86,64,0.32)";
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 7; i += 1) {
    const dx = 40 + i * 8.5;
    ctx.beginPath();
    ctx.moveTo(dx, 27);
    ctx.lineTo(dx + 7, 43);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-67, 31);
  ctx.quadraticCurveTo(0, 38, 79, 28);
  ctx.strokeStyle = "rgba(94,76,58,0.4)";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();

  // corte superior (azul / rojo)
  ctx.beginPath();
  ctx.moveTo(-77, -22);
  ctx.quadraticCurveTo(-49, -49, -8, -50);
  ctx.lineTo(25, -47);
  ctx.quadraticCurveTo(62, -43, 80, -10);
  ctx.lineTo(82, 12);
  ctx.quadraticCurveTo(63, 35, 31, 39);
  ctx.lineTo(-62, 37);
  ctx.quadraticCurveTo(-86, 25, -77, -22);
  ctx.closePath();
  const upper = ctx.createLinearGradient(-35, -48, 34, 44);
  upper.addColorStop(0, mid);
  upper.addColorStop(0.48, main);
  upper.addColorStop(1, dark);
  ctx.fillStyle = upper;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.2;
  ctx.stroke();

  // sombra interior del upper
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-77, -22);
  ctx.quadraticCurveTo(-49, -49, -8, -50);
  ctx.lineTo(25, -47);
  ctx.quadraticCurveTo(62, -43, 80, -10);
  ctx.lineTo(82, 12);
  ctx.quadraticCurveTo(63, 35, 31, 39);
  ctx.lineTo(-62, 37);
  ctx.quadraticCurveTo(-86, 25, -77, -22);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = "rgba(20,30,55,0.24)";
  ctx.beginPath();
  ctx.ellipse(0, 43, 86, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ellipse(ctx, -42, -28, 34, 11, "rgba(255,255,255,0.2)");
  ctx.restore();

  // franja lateral estilo Converse
  ctx.beginPath();
  ctx.moveTo(-68, 15);
  ctx.quadraticCurveTo(-30, 28, 15, 24);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 15;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-68, 15);
  ctx.quadraticCurveTo(-30, 28, 15, 24);
  ctx.strokeStyle = "#f5ead4";
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-63, 15.5);
  ctx.quadraticCurveTo(-30, 26.6, 10, 23.4);
  ctx.strokeStyle = blue ? "#b9312d" : "#2d5c98";
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // talón
  rr(ctx, -86, -17, 17, 35, 7);
  ctx.fillStyle = "#f5ead4";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ellipse(ctx, -77.5, 0, 3.4, 8.5, dark);
  ellipse(ctx, -77.5, 0, 1.4, 4.0, "#f5ead4");

  // lengüeta
  ctx.save();
  ctx.translate(-14, -25);
  ctx.rotate(0.07);
  rr(ctx, -28, -20, 56, 43, 14);
  ctx.fillStyle = INK;
  ctx.fill();
  rr(ctx, -24.5, -16.5, 49, 36, 11);
  ctx.fillStyle = "#f6ead4";
  ctx.fill();
  const tongueShade = ctx.createLinearGradient(0, -16, 0, 19);
  tongueShade.addColorStop(0, "rgba(255,255,255,0.28)");
  tongueShade.addColorStop(1, "rgba(125,98,70,0.2)");
  rr(ctx, -24.5, -16.5, 49, 36, 11);
  ctx.fillStyle = tongueShade;
  ctx.fill();
  ctx.restore();

  // agujetas
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.translate(-34 + i * 13.5, -14);
    ctx.rotate(-0.1);
    rr(ctx, -4.1, -16, 8.2, 34, 4.0);
    ctx.fillStyle = INK;
    ctx.fill();
    rr(ctx, -2.6, -14.4, 5.2, 30.8, 2.5);
    ctx.fillStyle = "#fbf2e2";
    ctx.fill();
    ellipse(ctx, -1.0, -10.5, 0.8, 1.8, "rgba(255,255,255,0.8)");
    ctx.restore();
  }
  // ojales
  for (const ex of [-36, -22.5, -9, 4.5, 18]) {
    ellipse(ctx, ex, -31, 2.1, 2.1, "#d7c4a3", INK, 1.7);
    ellipse(ctx, ex, 2.5, 2.1, 2.1, "#d7c4a3", INK, 1.7);
  }

  // puntera de goma
  ctx.beginPath();
  ctx.ellipse(58, -1, 26, 36, 0.04, 0, Math.PI * 2);
  ctx.fillStyle = "#f8efdc";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(57, -2, 20, 29, 0.04, Math.PI * 0.55, Math.PI * 1.1);
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.stroke();
  // manchitas de uso
  ellipse(ctx, 65, 13, 9, 4.5, "rgba(145,122,92,0.24)");
  ellipse(ctx, 49, -19, 5, 2.7, "rgba(145,122,92,0.22)");
  ellipse(ctx, 68, -6, 3.5, 7, "rgba(255,255,255,0.36)");
  // costura
  ctx.beginPath();
  ctx.arc(8, 0, 57, -0.58, 0.57);
  ctx.strokeStyle = "rgba(66,36,44,0.36)";
  ctx.lineWidth = 2.2;
  ctx.setLineDash([4, 5]);
  ctx.stroke();
  ctx.setLineDash([]);

  // brillo del upper
  ellipse(ctx, -35, -34, 24, 5.2, "rgba(255,255,255,0.24)");
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/*                            Espátula de limpieza                            */
/* -------------------------------------------------------------------------- */

/** Se dibuja con el frente de barrido hacia +X local (el llamador orienta). */
export function drawSpatulaBody(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  axis: "h" | "v",
  dir: 1 | -1,
  variant: number,
  time: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  if (axis === "v") ctx.rotate(Math.PI / 2);
  ctx.scale(dir, 1);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // sombra
  rr(ctx, -24, -72, 58, 150, 20);
  ctx.fillStyle = "rgba(32,22,18,0.18)";
  ctx.fill();

  // mango (va detrás)
  rr(ctx, -98, -7.2, 86, 14.4, 6.5);
  ctx.fillStyle = INK;
  ctx.fill();
  const wood = ctx.createLinearGradient(0, -7, 0, 7);
  wood.addColorStop(0, "#e6b177");
  wood.addColorStop(0.5, "#c98a4b");
  wood.addColorStop(1, "#a76a35");
  rr(ctx, -94, -3.9, 78, 7.8, 3.8);
  ctx.fillStyle = wood;
  ctx.fill();
  // agarre
  rr(ctx, -104, -11, 30, 22, 8);
  ctx.fillStyle = INK;
  ctx.fill();
  rr(ctx, -100.5, -7.8, 23, 15.6, 5.5);
  ctx.fillStyle = variant % 2 === 0 ? "#3f73b8" : "#e95545";
  ctx.fill();
  strokeLine(ctx, -93, -2.3, -84, -2.3, "rgba(255,255,255,0.45)", 1.4);
  strokeLine(ctx, -93, 1.6, -88, 1.6, "rgba(255,255,255,0.3)", 1.2);

  // hoja metálica
  rr(ctx, -25, -73, 47, 146, 11);
  ctx.fillStyle = INK;
  ctx.fill();
  const metal = ctx.createLinearGradient(-16, 0, 22, 0);
  metal.addColorStop(0, "#7e9297");
  metal.addColorStop(0.22, "#d9e6e5");
  metal.addColorStop(0.5, "#f7fbf8");
  metal.addColorStop(0.75, "#a9bcbd");
  metal.addColorStop(1, "#6f858a");
  rr(ctx, -20, -68, 36, 136, 8);
  ctx.fillStyle = metal;
  ctx.fill();

  // bisel
  rr(ctx, -13, -32, 4.5, 64, 2.2);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fill();
  rr(ctx, 7, -52, 4.0, 104, 2.0);
  ctx.fillStyle = "rgba(45,68,78,0.3)";
  ctx.fill();

  // ranuras
  for (const sy of [-36, 0, 36]) {
    rr(ctx, -5.8, sy - 11, 11.6, 22, 5.5);
    ctx.fillStyle = "#4a5f66";
    ctx.fill();
    rr(ctx, -4.5, sy - 9.5, 9.0, 19, 4.5);
    ctx.fillStyle = "#2f4148";
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.ellipse(-2.8, sy - 5.5, 1.5, 4.2, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // tornillos
  for (const sy of [-60, 60]) {
    ellipse(ctx, -13.5, sy, 3.0, 3.0, "#d9dfe0", INK, 1.5);
    strokeLine(ctx, -15.2, sy - 1.1, -11.8, sy + 1.1, INK, 1.1);
  }

  // labio de goma delantero
  rr(ctx, 10, -77, 17, 154, 8);
  ctx.fillStyle = INK;
  ctx.fill();
  const rubber = ctx.createLinearGradient(20, 0, 26, 0);
  rubber.addColorStop(0, "#ffd75e");
  rubber.addColorStop(0.55, "#ffbd2e");
  rubber.addColorStop(1, "#e58f1b");
  rr(ctx, 13.5, -73, 10.5, 146, 5);
  ctx.fillStyle = rubber;
  ctx.fill();
  // muescas del labio
  ctx.strokeStyle = "rgba(92,48,16,0.55)";
  ctx.lineWidth = 2.0;
  for (let i = -4; i <= 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(20.5, i * 16 - 3.5);
    ctx.lineTo(24.2, i * 16 + Math.sin(time * 10 + i) * 1.3);
    ctx.stroke();
  }

  // brillo frontal
  ctx.beginPath();
  ctx.moveTo(-16, -58);
  ctx.lineTo(-16, 30);
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

export { PAPER };
