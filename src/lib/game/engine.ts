import { audio } from "./audio";
import {
  COMBO_WINDOW,
  CRUSH_MASS_LOSS,
  ELIGIBLE_LEVEL_WEIGHTS,
  FEVER_COMBO_STEP,
  FEVER_DURATION,
  HUD_INTERVAL,
  MAX_ATTACHED_VISUAL,
  MAX_PARTICLES,
  OBJECT_DEFS,
  OBJECT_TYPES_BY_LEVEL,
  ROUND_DURATION,
  RUSH_HOUR_TIME,
  SPATULA_MASS_LOSS,
  START_MASS,
  STEP,
  WORLD_WIDTH,
  getPlayerStats,
  levelForMass,
  levelName,
  levelProgress,
  playerRadius,
} from "./config";
import {
  clamp,
  createAttachedFromDef,
  createObject,
  createPlayer,
  createPowerUp,
  createPuddle,
  createSneaker,
  createSpatula,
  kickTentacles,
  kickTentaclesRadial,
  lerp,
  makeMotes,
  pickOne,
  randRange,
  resetTentacles,
  shortestAngle,
  updateTentacles,
} from "./entities";
import type {
  GameField,
  GameState,
  LatchState,
  Particle,
  ParticleKind,
  PlayerState,
  PowerUpEntity,
  PuddleEntity,
  SneakerEntity,
  SpatulaAxis,
  SpatulaEntity,
  WorldObject,
} from "./entities";
import { Renderer } from "./renderer";
import type {
  HudState,
  ObjectLevel,
  ObjectType,
  PlayerStats,
  PowerUpKind,
  RoundEndReason,
  RoundResult,
  Upgrades,
} from "./types";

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

export interface EngineOptions {
  canvas: HTMLCanvasElement;
  upgrades: Upgrades;
  onHud: (hud: HudState) => void;
  onRoundEnd: (result: RoundResult) => void;
  debug?: boolean;
  seed?: number;
}

export interface DebugState {
  time: number;
  elapsed: number;
  timeLeft: number;
  score: number;
  sticky: number;
  combo: number;
  level: number;
  mass: number;
  radius: number;
  roundOver: boolean;
  outroTimer: number;
  particles: number;
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    dashTime: number;
    dashCooldown: number;
    invuln: number;
    launchTime: number;
    inPuddle: boolean;
    latched: boolean;
    expression: string;
    attached: number;
  };
  objects: Array<{
    id: number;
    type: string;
    level: number;
    x: number;
    y: number;
    r: number;
  }>;
  sneakers: Array<{
    id: number;
    phase: string;
    x: number;
    y: number;
    timer: number;
    latched: boolean;
  }>;
  puddles: Array<{
    id: number;
    phase: string;
    x: number;
    y: number;
    r: number;
    phaseT: number;
    wasInside: boolean;
  }>;
  spatulas: Array<{
    id: number;
    phase: string;
    axis: string;
    x: number;
    y: number;
    lane: number;
    dir: number;
    timer: number;
  }>;
}

/**
 * Motor del juego, totalmente independiente de React.
 * API pública: resize(), start(), setPaused(), destroy(), inputs, triggerDash().
 */
export class ChicleEngine {
  private readonly options: EngineOptions;
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: Renderer;
  private readonly debugMode: boolean;
  private readonly rng: () => number;

  private state!: GameState;
  private stats: PlayerStats;
  private worldH = 800;
  private started = false;
  private paused = false;
  private destroyed = false;
  private rafId = 0;
  private lastTs = 0;
  private accumulator = 0;
  private hudTimer = 0;
  private hudDirty = true;
  private callbackSent = false;

  // Entradas
  private joyX = 0;
  private joyY = 0;
  private keyX = 0;
  private keyY = 0;
  private dragActive = false;
  private dragX = 0;
  private dragY = 0;

  // Directores de ronda
  private nextId = 1;
  private spawnTimer = 0;
  private nextSneakerAt = 0;
  private nextSpatulaAt = 0;
  private nextPuddleAt = 0;
  private nextPowerUpAt = 0;
  private sizzleOn = false;
  private dashTrailTimer = 0;
  private gumTrailTimer = 0;
  private afterimageTimer = 0;
  private hitStop = 0;
  private directorEnabled = true;

  constructor(options: EngineOptions) {
    this.options = options;
    this.canvas = options.canvas;
    const ctx = this.canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D no está disponible en este navegador.");
    this.renderer = new Renderer(ctx);
    this.debugMode = Boolean(options.debug);
    const seed =
      options.seed ??
      ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0xffffffff));
    this.rng = mulberry32(seed);
    this.stats = getPlayerStats(options.upgrades);
  }

  /* ------------------------------------------------------------------ */
  /*                            Ciclo de vida                            */
  /* ------------------------------------------------------------------ */

  resize(cssWidth: number, cssHeight: number, dpr: number): void {
    const width = Math.max(1, cssWidth);
    const height = Math.max(1, cssHeight);
    const ratio = clamp(dpr, 1, 3);
    const pixelW = Math.max(1, Math.round(width * ratio));
    const pixelH = Math.max(1, Math.round(height * ratio));
    const newWorldH = (WORLD_WIDTH * pixelH) / pixelW;

    this.worldH = newWorldH;
    if (this.canvas.width !== pixelW) this.canvas.width = pixelW;
    if (this.canvas.height !== pixelH) this.canvas.height = pixelH;
    this.renderer.resize(WORLD_WIDTH, newWorldH, pixelW, pixelH);

    if (this.started && this.state) {
      this.adaptStateToViewport(newWorldH);
    }
  }

  start(): void {
    if (this.started || this.destroyed) return;
    this.started = true;
    this.initRound();
    this.lastTs = 0;
    this.accumulator = 0;
    this.hudTimer = HUD_INTERVAL;
    this.hudDirty = true;
    if (!this.paused) audio.startMusic();
    this.rafId = requestAnimationFrame(this.frame);
  }

  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    this.accumulator = 0;
    this.lastTs = 0;
    if (paused) {
      audio.setSizzle(false);
      audio.stopMusic();
      this.sizzleOn = false;
    } else {
      if (this.started && !this.state?.roundOver) {
        audio.startMusic();
      }
      if (this.state?.player.inPuddle && !this.state.roundOver) {
        audio.setSizzle(true, 1);
        this.sizzleOn = true;
      }
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    cancelAnimationFrame(this.rafId);
    audio.setSizzle(false);
    audio.silenceLoop();
    this.sizzleOn = false;
  }

  private frame = (ts: number): void => {
    if (this.destroyed || !this.started) return;
    this.rafId = requestAnimationFrame(this.frame);
    if (this.paused) {
      this.lastTs = ts;
      return;
    }
    if (!this.lastTs) this.lastTs = ts;
    let delta = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    if (delta > 0.12) delta = 0.12;
    this.accumulator += delta;
    let steps = 0;
    while (this.accumulator >= STEP && steps < 6) {
      this.fixedUpdate(STEP);
      this.accumulator -= STEP;
      steps += 1;
    }
    if (steps === 6) this.accumulator = 0;
    this.renderer.render(this.state);
    this.hudTimer += delta;
    if (this.hudTimer >= HUD_INTERVAL || this.hudDirty) {
      this.hudTimer = 0;
      this.hudDirty = false;
      this.emitHud();
    }
  };

  /* ------------------------------------------------------------------ */
  /*                              Entradas                               */
  /* ------------------------------------------------------------------ */

  unlockAudio(): void {
    audio.unlock();
  }

  setJoystick(x: number, y: number): void {
    this.joyX = clamp(x, -1, 1);
    this.joyY = clamp(y, -1, 1);
  }

  setKeyboard(x: number, y: number): void {
    this.keyX = clamp(x, -1, 1);
    this.keyY = clamp(y, -1, 1);
  }

  setDrag(active: boolean, x = 0, y = 0): void {
    this.dragActive = active;
    if (active) {
      this.dragX = x;
      this.dragY = y;
    }
  }

  /**
   * Botón "Estirar": dash elástico en la dirección de la entrada actual.
   * Durante el dash puedes pegarte a la suela del tenis y salir disparado.
   */
  triggerDash(): boolean {
    if (!this.state || this.paused || this.destroyed) return false;
    const s = this.state;
    const p = s.player;
    if (s.roundOver || p.latch || p.dashTime > 0 || p.dashCooldown > 0) {
      return false;
    }

    let dx = this.joyX + this.keyX;
    let dy = this.joyY + this.keyY;
    let mag = Math.hypot(dx, dy);
    if (this.dragActive) {
      const tx = this.dragX - p.x;
      const ty = this.dragY - p.y;
      const td = Math.hypot(tx, ty);
      if (td > 6) {
        dx = tx / td;
        dy = ty / td;
        mag = Math.max(mag, 0.8);
      }
    }
    if (mag < 0.12) {
      dx = p.lastDirX;
      dy = p.lastDirY;
      mag = Math.hypot(dx, dy) || 1;
    }
    dx /= mag;
    dy /= mag;

    p.dashDirX = dx;
    p.dashDirY = dy;
    p.lastDirX = dx;
    p.lastDirY = dy;
    p.dashTime = 0.5;
    p.dashCooldown = this.stats.dashCooldown;
    p.latchGrace = 1.05;
    p.launchTime = 0;
    p.expression = "dash";
    p.expressionTimer = 0;
    p.absorbPulse = Math.max(p.absorbPulse, 0.6);
    p.vx = dx * this.stats.maxSpeed * 1.75;
    p.vy = dy * this.stats.maxSpeed * 1.75;
    p.squashVelX += 1.5;
    p.squashVelY -= 1.2;
    this.dashTrailTimer = 0;

    // Si el dash nace dentro de un aviso de tenis, queda "armado" para pegarse
    // a la suela aunque el impulso te saque un poco del aro.
    for (const shoe of s.sneakers) {
      if (shoe.phase !== "warn") continue;
      if (Math.hypot(p.x - shoe.x, p.y - shoe.y) < shoe.radius + p.r * 0.25) {
        shoe.dashLatch = true;
        this.spawnSparkles(shoe.x, shoe.y, 4, "#ffe27a");
      }
    }

    this.spawnRing(p.x, p.y, p.r * 0.6, 70, 0.34, "#ffe6f2", 0.9);
    this.spawnSpeedLines(p.x, p.y, dx, dy, 7);
    this.spawnGoo(p.x, p.y, 6, ["#ffd0e3", "#ff8ab8", "#fff4dc"], 30, 110, 2.2, 4.2);
    audio.dash();
    this.vibrate(15);
    s.shake = Math.max(s.shake, 2.6);
    this.hudDirty = true;
    return true;
  }

  /* ------------------------------------------------------------------ */
  /*                         Configuración de ronda                      */
  /* ------------------------------------------------------------------ */

  private computeField(worldH: number): GameField {
    const left = 18;
    const right = WORLD_WIDTH - 18;
    // Reservas proporcionales al nuevo lienzo de 500 unidades: dejan libre el
    // HUD arriba y el joystick/Estirar abajo en cualquier proporción 9:16+.
    const top = 138;
    const bottom = Math.max(top + 410, worldH - 212);
    return {
      left,
      right,
      top,
      bottom,
      width: right - left,
      height: bottom - top,
    };
  }

  private adaptStateToViewport(newWorldH: number): void {
    const s = this.state;
    const oldField = s.field;
    const oldCenter = (oldField.top + oldField.bottom) / 2;
    const field = this.computeField(newWorldH);
    const delta = (field.top + field.bottom) / 2 - oldCenter;
    s.worldH = newWorldH;
    s.field = field;

    const p = s.player;
    p.y = clamp(p.y + delta, field.top + p.r * 0.9, field.bottom - p.r * 0.8);
    p.x = clamp(p.x, field.left + p.r * 0.62, field.right - p.r * 0.62);
    resetTentacles(p);

    for (const obj of s.objects) {
      obj.y = clamp(obj.y + delta, field.top + obj.r + 6, field.bottom - obj.r - 6);
    }
    for (const puddle of s.puddles) {
      puddle.y = clamp(puddle.y + delta, field.top + puddle.r * 0.6, field.bottom - puddle.r * 0.6);
    }
    for (const shoe of s.sneakers) {
      shoe.y = clamp(shoe.y + delta, field.top + 70, field.bottom - 70);
    }
    for (const spatula of s.spatulas) {
      if (spatula.axis === "h") {
        spatula.y = clamp(spatula.y + delta, field.top + 40, field.bottom - 40);
        spatula.lane = spatula.y;
      }
    }
    s.motes = makeMotes(WORLD_WIDTH, newWorldH, this.rng);
  }

  private initRound(): void {
    this.stats = getPlayerStats(this.options.upgrades);
    const field = this.computeField(this.worldH);
    const startX = (field.left + field.right) / 2;
    const startY = (field.top + field.bottom) / 2;
    const player = createPlayer(startX, startY, START_MASS, playerRadius(START_MASS), this.rng);
    player.level = levelForMass(player.mass);
    this.nextId = 1;
    this.callbackSent = false;
    this.sizzleOn = false;
    this.dashTrailTimer = 0;
    this.gumTrailTimer = 0;
    this.afterimageTimer = 0;
    this.hitStop = 0;
    this.directorEnabled = true;

    this.state = {
      worldW: WORLD_WIDTH,
      worldH: this.worldH,
      elapsed: 0,
      duration: ROUND_DURATION,
      timeLeft: ROUND_DURATION,
      time: 0,
      player,
      objects: [],
      powerups: [],
      sneakers: [],
      puddles: [],
      spatulas: [],
      particles: [],
      trails: [],
      afterimages: [],
      banner: null,
      field,
      motes: makeMotes(WORLD_WIDTH, this.worldH, this.rng),
      stats: this.stats,
      score: 0,
      absorbed: 0,
      rareAbsorbed: 0,
      combo: 0,
      comboTimer: 0,
      maxCombo: 0,
      feverTimer: 0,
      mintTimer: 0,
      magnetTimer: 0,
      rushHour: false,
      cameraZoom: 1,
      shake: 0,
      shakeX: 0,
      shakeY: 0,
      damageFlash: 0,
      heatFlash: 0,
      feverFlash: 0,
      pointerActive: false,
      pointerX: 0,
      pointerY: 0,
      roundOver: false,
      outroTimer: 0,
      outroReason: null,
      roundLabel: "",
    };

    // Carga inicial: mayoría de nivel 1, algunos niveles 2 y 3 como anzuelo visual.
    const initialCounts: Array<[ObjectLevel, number]> = [
      [1, 11],
      [2, 4],
      [3, 2],
    ];
    for (const [level, count] of initialCounts) {
      for (let i = 0; i < count; i += 1) {
        this.spawnRandomObject(level, { initial: true });
      }
    }

    this.spawnTimer = 0.85;
    this.nextSneakerAt = 5.0;
    this.nextSpatulaAt = 10.5;
    this.nextPuddleAt = 13.5;
    this.nextPowerUpAt = 11.0;
    audio.setSizzle(false);
    audio.setMusicState({ level: 1, combo: 0, fever: false, rushHour: false });
    this.hudDirty = true;
  }

  /* ------------------------------------------------------------------ */
  /*                            Bucle fijo                               */
  /* ------------------------------------------------------------------ */

  private fixedUpdate(dt: number): void {
    const s = this.state;
    s.time += dt;
    this.updateEffectTimers(dt);

    if (this.hitStop > 0 && !s.roundOver) {
      this.hitStop = Math.max(0, this.hitStop - dt);
      return;
    }

    if (s.roundOver) {
      s.outroTimer -= dt;
      this.updateParticles(dt);
      if (s.outroTimer <= 0 && !this.callbackSent) {
        this.callbackSent = true;
        this.options.onRoundEnd(this.buildResult());
      }
      return;
    }

    s.elapsed += dt;
    s.timeLeft = Math.max(0, s.duration - s.elapsed);
    s.pointerActive = this.dragActive;
    s.pointerX = this.dragX;
    s.pointerY = this.dragY;

    if (!s.rushHour && s.timeLeft <= RUSH_HOUR_TIME && s.timeLeft > 0) {
      s.rushHour = true;
      s.cameraZoom = Math.max(s.cameraZoom, 1.045);
      s.shake = Math.max(s.shake, 5.5);
      this.showBanner("¡HORA PICO!", "×2 PUNTOS · ¡A DEVORAR!", "#ffe27a", 2.0);
      audio.rushHour();
      this.vibrate([15, 25, 20]);
      this.hudDirty = true;
    }

    this.updatePlayer(dt);
    if (s.roundOver) return;
    this.updateObjects(dt);
    this.updatePowerUps(dt);
    this.updateHazards(dt);
    if (s.roundOver) return;
    this.checkAbsorption();
    this.updatePuddles(dt);
    if (s.roundOver) return;
    this.updateSpawns(dt);
    this.updateParticles(dt);

    audio.setMusicState({
      level: s.player.level,
      combo: s.combo,
      fever: s.feverTimer > 0,
      rushHour: s.rushHour,
    });

    if (s.timeLeft <= 0) {
      this.finishRound("time");
    }
  }

  private showBanner(text: string, subtext: string, color: string, life = 1.65): void {
    this.state.banner = { text, subtext, color, life, maxLife: life };
  }

  private updateEffectTimers(dt: number): void {
    const s = this.state;
    if (s.comboTimer > 0) {
      s.comboTimer = Math.max(0, s.comboTimer - dt);
      if (s.comboTimer === 0) s.combo = 0;
    }
    if (s.feverTimer > 0) {
      s.feverTimer = Math.max(0, s.feverTimer - dt);
    }
    if (s.mintTimer > 0) {
      s.mintTimer = Math.max(0, s.mintTimer - dt);
    }
    if (s.magnetTimer > 0) {
      s.magnetTimer = Math.max(0, s.magnetTimer - dt);
    }
    if (s.banner) {
      s.banner.life -= dt;
      if (s.banner.life <= 0) s.banner = null;
    }

    s.cameraZoom = lerp(s.cameraZoom, 1, 1 - Math.exp(-dt * 9.5));
    s.damageFlash = Math.max(0, s.damageFlash - dt * 2.4);
    s.heatFlash = Math.max(0, s.heatFlash - dt * 2.1);
    s.feverFlash = Math.max(0, s.feverFlash - dt * 2.2);

    // Estelas pegajosas y fantasmas de movimiento
    if (s.trails.length > 0) {
      let removeTrails = false;
      for (const mark of s.trails) {
        mark.life -= dt;
        if (mark.life <= 0) removeTrails = true;
      }
      if (removeTrails) s.trails = s.trails.filter((m) => m.life > 0);
    }
    if (s.afterimages.length > 0) {
      let removeAfter = false;
      for (const ghost of s.afterimages) {
        ghost.life -= dt;
        if (ghost.life <= 0) removeAfter = true;
      }
      if (removeAfter) s.afterimages = s.afterimages.filter((g) => g.life > 0);
    }

    if (s.shake > 0.04) {
      s.shake = Math.max(0, s.shake - dt * 34);
      s.shakeX = (this.rng() * 2 - 1) * s.shake * 0.55;
      s.shakeY = (this.rng() * 2 - 1) * s.shake * 0.55;
    } else {
      s.shake = 0;
      s.shakeX = 0;
      s.shakeY = 0;
    }
  }

  /* ------------------------------------------------------------------ */
  /*                              Jugador                                */
  /* ------------------------------------------------------------------ */

  private computeInput(p: PlayerState): { x: number; y: number; mag: number } {
    let x = this.joyX + this.keyX;
    let y = this.joyY + this.keyY;
    let mag = Math.hypot(x, y);
    if (mag < 0.07) {
      x = 0;
      y = 0;
      mag = 0;
    } else if (mag > 1) {
      x /= mag;
      y /= mag;
      mag = 1;
    }
    if (this.dragActive) {
      const dx = this.dragX - p.x;
      const dy = this.dragY - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const strength = clamp((dist - 4) / 52, 0, 1);
        x = (dx / dist) * strength;
        y = (dy / dist) * strength;
        mag = Math.hypot(x, y);
      } else {
        x = 0;
        y = 0;
        mag = 0;
      }
    }
    return { x, y, mag };
  }

  private isPlayerThreatened(): boolean {
    const s = this.state;
    const p = s.player;
    if (p.latch || s.feverTimer > 0) return false;
    for (const shoe of s.sneakers) {
      if (shoe.phase === "warn" && !shoe.dashLatch && p.level < 3) {
        if (Math.hypot(p.x - shoe.x, p.y - shoe.y) < shoe.radius + p.r * 0.3) {
          return true;
        }
      }
    }
    for (const sp of s.spatulas) {
      if (sp.phase === "warn") {
        const dist = sp.axis === "h" ? Math.abs(p.y - sp.lane) : Math.abs(p.x - sp.lane);
        if (dist < sp.length * 0.48 + p.r * 0.4) return true;
      }
    }
    return false;
  }

  private updatePlayer(dt: number): void {
    const s = this.state;
    const p = s.player;
    const f = s.field;
    const stats = this.stats;
    const feverBoost = s.feverTimer > 0 ? 1.25 : 1;

    p.invuln = Math.max(0, p.invuln - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.latchGrace = Math.max(0, p.latchGrace - dt);
    p.absorbPulse = Math.max(0, p.absorbPulse - dt * 3.2);
    p.blinkTimer -= dt;
    if (p.blinkTimer <= 0) p.blinkTimer = 1.9 + this.rng() * 2.5;

    // Resorte de squash & stretch más elástico y vivo
    const k = 185;
    const c = 14;
    p.squashVelX += (-(p.squashX - 1) * k - p.squashVelX * c) * dt;
    p.squashVelY += (-(p.squashY - 1) * k - p.squashVelY * c) * dt;
    p.squashX = clamp(p.squashX + p.squashVelX * dt, 0.56, 1.54);
    p.squashY = clamp(p.squashY + p.squashVelY * dt, 0.56, 1.54);

    p.r = lerp(p.r, playerRadius(p.mass), 1 - Math.exp(-dt * 8));
    p.level = levelForMass(p.mass);

    // Expresiones: prioridad temporal (feliz, daño) -> automáticas (frenesí, dash, susto, calor, reposo)
    if (p.expressionTimer > 0) {
      p.expressionTimer = Math.max(0, p.expressionTimer - dt);
      if (p.expressionTimer === 0) {
        p.expression =
          s.feverTimer > 0
            ? "fever"
            : p.inPuddle
              ? "hot"
              : this.isPlayerThreatened()
                ? "scared"
                : "idle";
      }
    } else if (p.expression !== "latched") {
      p.expression =
        p.dashTime > 0
          ? "dash"
          : s.feverTimer > 0
            ? "fever"
            : p.inPuddle
              ? "hot"
              : this.isPlayerThreatened()
                ? "scared"
                : "idle";
    }

    if (p.latch) {
      this.updateLatch(dt);
      return;
    }

    const input = this.computeInput(p);
    let ix = input.x;
    let iy = input.y;
    const inputMag = input.mag;

    if (p.dashTime > 0) {
      p.dashTime = Math.max(0, p.dashTime - dt);
      const dashSpeed = stats.maxSpeed * feverBoost * 2.15;
      const blend = 1 - Math.exp(-dt * 22);
      p.vx = lerp(p.vx, p.dashDirX * dashSpeed, blend);
      p.vy = lerp(p.vy, p.dashDirY * dashSpeed, blend);
      this.dashTrailTimer -= dt;
      if (this.dashTrailTimer <= 0) {
        this.dashTrailTimer = 0.036;
        this.spawnSpeedLines(
          p.x - p.dashDirX * p.r * 0.5,
          p.y - p.dashDirY * p.r * 0.5,
          p.dashDirX,
          p.dashDirY,
          2,
        );
        this.spawnGoo(
          p.x + (this.rng() - 0.5) * p.r * 0.7,
          p.y + (this.rng() - 0.5) * p.r * 0.7,
          1,
          s.feverTimer > 0 ? ["#ffe27a", "#ff72a9", "#69f0d8"] : ["#ff9cc5", "#ffd3e5"],
          8,
          36,
          2.2,
          4.2,
        );
      }
    } else if (p.launchTime > 0) {
      p.launchTime = Math.max(0, p.launchTime - dt);
      const decay = Math.pow(0.07, dt);
      p.vx *= decay;
      p.vy *= decay;
    } else {
      const targetVx = ix * stats.maxSpeed * feverBoost;
      const targetVy = iy * stats.maxSpeed * feverBoost;
      // Respuesta mucho más ágil y táctil
      const blend = 1 - Math.exp(-dt * 15.5);
      p.vx = lerp(p.vx, targetVx, blend);
      p.vy = lerp(p.vy, targetVy, blend);
      if (Math.abs(p.vx) < 1.2 && inputMag === 0) p.vx = 0;
      if (Math.abs(p.vy) < 1.2 && inputMag === 0) p.vy = 0;
    }

    if (inputMag > 0.12) {
      const dx = ix / inputMag;
      const dy = iy / inputMag;
      p.lastDirX = dx;
      p.lastDirY = dy;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const marginX = p.r * 0.62;
    const minX = f.left + marginX;
    const maxX = f.right - marginX;
    const minY =
      p.launchTime > 0 ? 46 + p.r * 0.32 : f.top + p.r * 0.9;
    const maxY = f.bottom - p.r * 0.8;
    if (p.x < minX) {
      p.x = minX;
      if (p.vx < 0) p.vx *= -0.22;
    } else if (p.x > maxX) {
      p.x = maxX;
      if (p.vx > 0) p.vx *= -0.22;
    }
    if (p.y < minY) {
      p.y = minY;
      if (p.vy < 0) p.vy *= -0.22;
    } else if (p.y > maxY) {
      p.y = maxY;
      if (p.vy > 0) p.vy *= -0.22;
    }

    const speed = Math.hypot(p.vx, p.vy);
    const speedNorm = clamp(speed / stats.maxSpeed, 0, 1.8);
    p.spin += dt * (0.45 + speedNorm * 1.45 + (p.dashTime > 0 ? 2.1 : 0) + (s.feverTimer > 0 ? 1.2 : 0));

    // Huella pegajosa sutil sobre el concreto al deslizarse
    this.gumTrailTimer -= dt;
    if (speed > 45 && this.gumTrailTimer <= 0) {
      this.gumTrailTimer = p.dashTime > 0 ? 0.03 : 0.065;
      if (s.trails.length >= 42) s.trails.shift();
      const trailColor =
        s.mintTimer > 0
          ? "rgba(116, 232, 224, 0.24)"
          : s.feverTimer > 0
            ? "rgba(255, 212, 92, 0.26)"
            : "rgba(255, 114, 169, 0.22)";
      s.trails.push({
        x: p.x + (this.rng() - 0.5) * p.r * 0.35,
        y: p.y + p.r * 0.25 + (this.rng() - 0.5) * p.r * 0.25,
        r: p.r * randRange(this.rng, 0.24, 0.42),
        life: 0.75,
        maxLife: 0.75,
        color: trailColor,
      });
    }

    // Fantasmas elásticos (afterimages) en Dash, Launch o Frenesí
    this.afterimageTimer -= dt;
    if ((p.dashTime > 0 || p.launchTime > 0 || s.feverTimer > 0) && speed > 130 && this.afterimageTimer <= 0) {
      this.afterimageTimer = p.dashTime > 0 ? 0.032 : 0.055;
      if (s.afterimages.length >= 12) s.afterimages.shift();
      s.afterimages.push({
        x: p.x,
        y: p.y,
        r: p.r,
        stretchAngle: p.stretchAngle,
        stretchX: p.stretchX,
        stretchY: p.stretchY,
        life: 0.22,
        maxLife: 0.22,
        color:
          s.feverTimer > 0
            ? "#ffd45c"
            : s.mintTimer > 0
              ? "#7deee4"
              : "#ff8ab8",
      });
    }

    this.updateStretchAndTentacles(dt, true);
    this.updateLook(dt, ix, iy, inputMag);
  }

  private updateStretchAndTentacles(dt: number, allowPointer: boolean): void {
    const s = this.state;
    const p = s.player;
    const speed = Math.hypot(p.vx, p.vy);
    const speedNorm = clamp(speed / this.stats.maxSpeed, 0, 1.7);
    const latched = Boolean(p.latch);
    const target = latched
      ? 0.26
      : clamp(
          speedNorm * 0.15 +
            (p.dashTime > 0 ? 0.28 : 0) +
            (p.launchTime > 0 ? 0.1 : 0),
          0,
          0.46,
        );
    p.stretchAmount = lerp(p.stretchAmount, target, 1 - Math.exp(-dt * 11));
    if (speed > 6) {
      p.stretchAngle +=
        shortestAngle(p.stretchAngle, Math.atan2(p.vy, p.vx)) *
        (1 - Math.exp(-dt * 11));
    } else if (target < 0.03) {
      p.stretchAngle +=
        shortestAngle(p.stretchAngle, -Math.PI / 2) *
        (1 - Math.exp(-dt * 3));
    }
    p.stretchX = clamp(p.squashX * (1 + p.stretchAmount), 0.62, 1.52);
    p.stretchY = clamp(p.squashY / (1 + p.stretchAmount * 0.82), 0.62, 1.52);

    updateTentacles(p, {
      time: s.time,
      maxSpeed: this.stats.maxSpeed,
      tentacleBonus: this.stats.tentacleBonus,
      pointerActive: allowPointer && this.dragActive && !latched,
      pointerX: this.dragX,
      pointerY: this.dragY,
    });
  }

  private updateLook(
    dt: number,
    ix: number,
    iy: number,
    inputMag: number,
  ): void {
    const s = this.state;
    const p = s.player;
    let tx: number | null = null;
    let ty = 0;

    if (p.latch) {
      tx = p.latch.shoe.x;
      ty = p.latch.shoe.y;
    } else if (this.dragActive) {
      tx = this.dragX;
      ty = this.dragY;
    } else {
      let best = 175 * 175;
      for (const obj of s.objects) {
        if (obj.dead || obj.level > p.level) continue;
        const d2 = (obj.x - p.x) ** 2 + (obj.y - p.y) ** 2;
        if (d2 < best) {
          best = d2;
          tx = obj.x;
          ty = obj.y;
        }
      }
      if (tx === null && inputMag > 0.1) {
        tx = p.x + ix * 70;
        ty = p.y + iy * 70;
      }
    }

    const k = 1 - Math.exp(-dt * 9);
    if (tx !== null) {
      const dx = tx - p.x;
      const dy = ty - p.y;
      const d = Math.hypot(dx, dy) || 1;
      p.lookX = lerp(p.lookX, clamp((dx / d) * 0.95, -1, 1), k);
      p.lookY = lerp(p.lookY, clamp((dy / d) * 0.95, -1, 1), k);
    } else {
      p.lookX = lerp(p.lookX, 0, k * 0.6);
      p.lookY = lerp(p.lookY, 0, k * 0.6);
    }
  }

  private updateLatch(dt: number): void {
    const s = this.state;
    const p = s.player;
    const latch = p.latch;
    if (!latch) return;
    const shoe = latch.shoe;
    const f = s.field;
    const oldX = p.x;
    const oldY = p.y;

    latch.timer -= dt;
    let lift = 0;
    if (shoe.phase === "lift") {
      const lp = 1 - clamp(shoe.timer / shoe.duration, 0, 1);
      lift = -lp * 118 * 0.6;
    }
    const targetX = clamp(
      shoe.x + latch.anchorX + Math.sin(s.time * 30) * 1.2,
      26 + p.r * 0.3,
      f.right - 8,
    );
    const targetY = clamp(
      shoe.y + lift + latch.anchorY,
      44 + p.r * 0.25,
      f.bottom - p.r * 0.3,
    );
    const follow = 1 - Math.exp(-dt * 22);
    p.x = lerp(p.x, targetX, follow);
    p.y = lerp(p.y, targetY, follow);
    p.vx = (p.x - oldX) / Math.max(dt, 0.0001);
    p.vy = (p.y - oldY) / Math.max(dt, 0.0001);
    p.spin += dt * 5.2;
    p.dashTime = 0;
    p.launchTime = 0;
    p.invuln = Math.max(p.invuln, 0.25);
    p.expression = "latched";
    p.expressionTimer = 0;
    p.inPuddle = false;

    if (latch.timer <= 0) {
      this.flingFromLatch(latch);
      return;
    }
    this.updateStretchAndTentacles(dt, false);
    this.updateLook(dt, 0, 0, 0);
  }

  private flingFromLatch(latch: LatchState): void {
    const s = this.state;
    const p = s.player;
    const f = s.field;
    const shoe = latch.shoe;
    const centerX = (f.left + f.right) / 2;
    const centerY = (f.top + f.bottom) / 2;

    let ax = (p.x - shoe.x) * 0.6 + (centerX - p.x) * 0.8;
    let ay = (p.y - shoe.y + 24) * 0.6 + (centerY - p.y) * 0.8;
    const mag = Math.hypot(ax, ay);
    if (mag < 0.001) {
      ax = 0;
      ay = 1;
    } else {
      ax /= mag;
      ay /= mag;
    }
    const flingSpeed = this.stats.maxSpeed * 2.15;
    p.launchTime = 0.46;
    p.launchVx = ax * flingSpeed;
    p.launchVy = ay * flingSpeed;
    p.vx = p.launchVx;
    p.vy = p.launchVy;
    p.invuln = Math.max(p.invuln, 1.2);
    p.latch = null;
    shoe.latched = false;
    p.dashTime = 0;
    p.expression = "happy";
    p.expressionTimer = 0.72;
    p.squashVelX += 2.0;
    p.squashVelY -= 1.8;

    kickTentaclesRadial(p, 6);
    this.spawnRing(p.x, p.y, p.r * 0.6, 78, 0.4, "#fff1c9", 0.95);
    this.spawnSparkles(p.x, p.y, 8, "#ffe27a");
    this.spawnSpeedLines(p.x, p.y, ax, ay, 6);
    this.spawnGoo(p.x, p.y, 6, ["#ff9cc5", "#ffd3e5", "#fff4dc"], 30, 110, 2.2, 4.4);
    audio.dash();
    this.vibrate(15);
    s.shake = Math.max(s.shake, 3);
    this.hudDirty = true;
  }

  /* ------------------------------------------------------------------ */
  /*                              Objetos                               */
  /* ------------------------------------------------------------------ */

  private createPlacedObject(
    type: ObjectType,
    x: number,
    y: number,
  ): WorldObject {
    const obj = createObject(this.nextId, type, x, y, this.rng);
    this.nextId += 1;
    const moving = obj.type === "hormiga" || obj.type === "paloma";
    if (moving) {
      obj.spin = 0;
      obj.rotation =
        obj.type === "paloma"
          ? randRange(this.rng, -0.45, 0.25)
          : randRange(this.rng, -Math.PI, Math.PI);
      obj.wanderAngle =
        obj.type === "hormiga"
          ? obj.rotation - Math.PI / 2
          : obj.rotation;
      obj.wanderTimer = randRange(this.rng, 1.2, 3.2);
    }
    return obj;
  }

  private isSpotFree(
    x: number,
    y: number,
    r: number,
    avoidPlayer: boolean,
  ): boolean {
    const s = this.state;
    const f = s.field;
    const p = s.player;
    const pad = 10;
    if (
      x < f.left + pad + r ||
      x > f.right - pad - r ||
      y < f.top + pad + r ||
      y > f.bottom - pad - r
    ) {
      return false;
    }
    if (avoidPlayer) {
      const minD = p.r + 58 + r;
      if (Math.hypot(x - p.x, y - p.y) < minD) return false;
    }
    for (const obj of s.objects) {
      if (obj.dead) continue;
      if (Math.hypot(x - obj.x, y - obj.y) < r + obj.r + 15) return false;
    }
    for (const shoe of s.sneakers) {
      if (shoe.phase !== "lift") {
        if (Math.hypot(x - shoe.x, y - shoe.y) < shoe.radius * 0.86 + r) {
          return false;
        }
      }
    }
    for (const puddle of s.puddles) {
      if (puddle.phase === "evaporating") continue;
      if (Math.hypot(x - puddle.x, y - puddle.y) < puddle.r + r + 8) {
        return false;
      }
    }
    for (const spatula of s.spatulas) {
      if (
        spatula.axis === "h" &&
        Math.abs(y - spatula.lane) < spatula.length / 2 + r + 8
      ) {
        return false;
      }
      if (
        spatula.axis === "v" &&
        Math.abs(x - spatula.lane) < spatula.length / 2 + r + 8
      ) {
        return false;
      }
    }
    return true;
  }

  private pickLevelForSpawn(allowTeaser = true): ObjectLevel {
    const pLevel = this.state.player.level;
    if (allowTeaser && pLevel < 4 && this.rng() < 0.17) {
      return (pLevel + 1) as ObjectLevel;
    }
    const weights = ELIGIBLE_LEVEL_WEIGHTS[pLevel];
    let total = 0;
    for (let level = 1; level <= pLevel; level += 1) {
      total += weights[level as ObjectLevel] ?? 0;
    }
    let roll = this.rng() * total;
    for (let level = 1; level <= pLevel; level += 1) {
      roll -= weights[level as ObjectLevel] ?? 0;
      if (roll <= 0) return level as ObjectLevel;
    }
    return 1;
  }

  /** Elige el tipo menos repetido del nivel para que la banqueta tenga variedad. */
  private pickTypeForLevel(level: ObjectLevel): ObjectType {
    const options = OBJECT_TYPES_BY_LEVEL[level];
    const counts = new Map<ObjectType, number>();
    for (const type of options) counts.set(type, 0);
    for (const obj of this.state.objects) {
      if (obj.dead || !counts.has(obj.type)) continue;
      counts.set(obj.type, (counts.get(obj.type) ?? 0) + 1);
    }
    let min = Infinity;
    for (const count of counts.values()) min = Math.min(min, count);
    const least = options.filter((type) => (counts.get(type) ?? 0) === min);
    return pickOne(this.rng, least);
  }

  private spawnRandomObject(
    forcedLevel?: ObjectLevel,
    options: { initial?: boolean; gift?: boolean } = {},
  ): WorldObject | null {
    const s = this.state;
    const f = s.field;
    const p = s.player;
    const level = forcedLevel ?? this.pickLevelForSpawn(!options.initial);
    const type = this.pickTypeForLevel(level);
    const def = OBJECT_DEFS[type];
    const r = def.radius;
    let fallbackX = (f.left + f.right) / 2;
    let fallbackY = (f.top + f.bottom) / 2;

    for (let attempt = 0; attempt < 28; attempt += 1) {
      let x: number;
      let y: number;
      if (options.gift) {
        const angle = this.rng() * Math.PI * 2;
        const dist = randRange(this.rng, 96, 136);
        x = p.x + Math.cos(angle) * dist;
        y = p.y + Math.sin(angle) * dist;
        x = clamp(x, f.left + 12 + r, f.right - 12 - r);
        y = clamp(y, f.top + 12 + r, f.bottom - 12 - r);
      } else {
        x = randRange(this.rng, f.left + 12 + r, f.right - 12 - r);
        y = randRange(this.rng, f.top + 12 + r, f.bottom - 12 - r);
      }
      if (attempt === 0 && options.gift) {
        fallbackX = x;
        fallbackY = y;
      }
      if (attempt === 0 && !options.gift) {
        fallbackX = x;
        fallbackY = y;
      }
      if (this.isSpotFree(x, y, r, !options.gift)) {
        const obj = this.createPlacedObject(type, x, y);
        s.objects.push(obj);
        return obj;
      }
    }

    // Si el campo está muy lleno, colocamos en un punto libre de hazards/otros objetos
    // (el chequeo de "avoidPlayer" es el único que se relaja aquí).
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const x = randRange(this.rng, f.left + 12 + r, f.right - 12 - r);
      const y = randRange(this.rng, f.top + 12 + r, f.bottom - 12 - r);
      if (this.isSpotFree(x, y, r, false)) {
        const obj = this.createPlacedObject(type, x, y);
        s.objects.push(obj);
        return obj;
      }
    }
    const obj = this.createPlacedObject(type, fallbackX, fallbackY);
    s.objects.push(obj);
    return obj;
  }

  private updateObjects(dt: number): void {
    const s = this.state;
    const f = s.field;
    const p = s.player;
    const magnetRange =
      s.magnetTimer > 0 ? 195 : s.feverTimer > 0 ? 145 : 0;
    let removed = false;

    for (const obj of s.objects) {
      if (obj.dead) {
        removed = true;
        continue;
      }
      obj.age += dt;
      obj.spawnAge += dt;
      obj.notifyCooldown = Math.max(0, obj.notifyCooldown - dt);

      // Succión elástica: el objeto viaja rápido hacia el chicle atado a un hilo de goma
      if (obj.pulling) {
        obj.pullProgress += dt / Math.max(0.04, obj.pullDuration);
        const t = clamp(obj.pullProgress, 0, 1);
        const eased = t * t * (2.2 - 1.2 * t);
        obj.x = lerp(obj.pullStartX, p.x, eased);
        obj.y = lerp(obj.pullStartY, p.y, eased);
        obj.rotation += dt * 14;
        if (obj.pullProgress >= 1) {
          this.absorbObject(obj, obj.pullStartX - p.x, obj.pullStartY - p.y, Math.hypot(obj.pullStartX - p.x, obj.pullStartY - p.y));
          removed = true;
        }
        continue;
      }

      if (obj.age >= obj.life) {
        obj.dead = true;
        removed = true;
        continue;
      }

      // Atracción magnética (Imán de Azúcar o Modo Frenesí)
      if (magnetRange > 0 && obj.level <= p.level && obj.spawnAge >= 0.14) {
        const dx = p.x - obj.x;
        const dy = p.y - obj.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < magnetRange + obj.r) {
          const pullSpeed = s.magnetTimer > 0 ? 310 : 225;
          const strength = 1 - dist / (magnetRange + obj.r);
          obj.x += (dx / dist) * pullSpeed * (0.45 + 0.55 * strength) * dt;
          obj.y += (dy / dist) * pullSpeed * (0.45 + 0.55 * strength) * dt;
          obj.rotation += dt * 5;
        }
      }

      const moving = obj.type === "hormiga" || obj.type === "paloma";
      if (moving) {
        obj.wanderTimer -= dt;
        if (obj.wanderTimer <= 0) {
          obj.wanderAngle += randRange(this.rng, -1.8, 1.8);
          obj.wanderTimer = randRange(this.rng, 1.2, 3.2);
        }
        const speed = obj.type === "hormiga" ? 15 : 21;
        const k = 1 - Math.exp(-dt * 3.2);
        obj.vx = lerp(obj.vx, Math.cos(obj.wanderAngle) * speed, k);
        obj.vy = lerp(obj.vy, Math.sin(obj.wanderAngle) * speed, k);
        obj.x += obj.vx * dt;
        obj.y += obj.vy * dt;
        const minX = f.left + 18 + obj.r * 0.4;
        const maxX = f.right - 18 - obj.r * 0.4;
        const minY = f.top + 18 + obj.r * 0.4;
        const maxY = f.bottom - 18 - obj.r * 0.4;
        if (obj.x < minX) {
          obj.x = minX;
          obj.wanderAngle = Math.PI - obj.wanderAngle;
        } else if (obj.x > maxX) {
          obj.x = maxX;
          obj.wanderAngle = Math.PI - obj.wanderAngle;
        }
        if (obj.y < minY) {
          obj.y = minY;
          obj.wanderAngle = -obj.wanderAngle;
        } else if (obj.y > maxY) {
          obj.y = maxY;
          obj.wanderAngle = -obj.wanderAngle;
        }
        const heading = Math.atan2(obj.vy, obj.vx);
        obj.rotation =
          obj.type === "hormiga" ? heading + Math.PI / 2 : heading;
      }
    }
    if (removed) s.objects = s.objects.filter((o) => !o.dead);
  }

  private spawnPowerUp(): boolean {
    const s = this.state;
    const f = s.field;
    if (s.powerups.length >= 1) return false;
    const kinds: PowerUpKind[] =
      s.puddles.length > 0 ? ["menta", "iman", "burbuja"] : ["iman", "burbuja", "menta"];
    const kind = pickOne(this.rng, kinds);
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const x = randRange(this.rng, f.left + 44, f.right - 44);
      const y = randRange(this.rng, f.top + 44, f.bottom - 44);
      if (this.isSpotFree(x, y, 24, true)) {
        const pu = createPowerUp(this.nextId, kind, x, y, this.rng);
        this.nextId += 1;
        s.powerups.push(pu);
        this.spawnSparkles(x, y, 6, kind === "menta" ? "#7cf3ea" : kind === "iman" ? "#ffe27a" : "#ff8fc1");
        return true;
      }
    }
    return false;
  }

  private updatePowerUps(dt: number): void {
    const s = this.state;
    const p = s.player;
    let removed = false;
    for (const pu of s.powerups) {
      pu.age += dt;
      if (pu.age >= pu.life) {
        pu.dead = true;
        removed = true;
        continue;
      }
      const dist = Math.hypot(pu.x - p.x, pu.y - p.y);
      if (dist <= p.r + this.stats.absorbReach + pu.r * 0.9) {
        pu.dead = true;
        removed = true;
        this.activatePowerUp(pu);
      }
    }
    if (removed) s.powerups = s.powerups.filter((pu) => !pu.dead);
  }

  private activatePowerUp(pu: PowerUpEntity): void {
    const s = this.state;
    const p = s.player;
    audio.powerup(pu.kind);
    this.vibrate(20);
    p.squashVelX += 2.3;
    p.squashVelY -= 2.0;
    s.cameraZoom = Math.max(s.cameraZoom, 1.048);
    s.shake = Math.max(s.shake, 5.5);
    kickTentaclesRadial(p, 7);

    if (pu.kind === "menta") {
      s.mintTimer = 6.5;
      // Enfría y evapora charcos activos al instante
      for (const puddle of s.puddles) {
        if (puddle.phase !== "evaporating") {
          puddle.phase = "evaporating";
          puddle.phaseT = 0;
          this.spawnSparkles(puddle.x, puddle.y, 7, "#9cf8f2");
        }
      }
      this.spawnRing(pu.x, pu.y, 20, 120, 0.5, "#8af6ee", 0.95);
      this.spawnSparkles(pu.x, pu.y, 10, "#bdfcf7");
      this.showBanner("¡MENTA HELADA!", "INMUNE AL CALOR · 6.5 s", "#7ef3ea", 1.5);
    } else if (pu.kind === "iman") {
      s.magnetTimer = 5.5;
      this.spawnRing(pu.x, pu.y, 24, 150, 0.52, "#ffe27a", 0.95);
      this.spawnStars(pu.x, pu.y, 10, ["#ffe27a", "#ff8ab8", "#fff4dc"]);
      this.showBanner("¡IMÁN DE AZÚCAR!", "ATRACCIÓN MASIVA · 5.5 s", "#ffe27a", 1.5);
    } else {
      // Bomba Burbuja: absorbe todo lo elegible en radio 175 px y repele espátulas
      this.hitStop = Math.max(this.hitStop, 0.045);
      s.cameraZoom = Math.max(s.cameraZoom, 1.07);
      s.shake = Math.max(s.shake, 10);
      this.spawnRing(p.x, p.y, p.r * 0.8, 185, 0.48, "#ff99c8", 1);
      this.spawnRing(p.x, p.y, p.r * 0.5, 140, 0.4, "#fff2d6", 0.9);
      this.spawnStars(p.x, p.y, 14, ["#ff8ab8", "#ffe27a", "#fff4dc"]);
      this.spawnGoo(p.x, p.y, 14, ["#ff8ab8", "#ffd0e3", "#ffe27a"], 60, 210, 2.8, 5.8);
      this.showBanner("¡BOMBA BURBUJA!", "¡TODO PA' DENTRO!", "#ff8fc1", 1.45);

      for (const obj of s.objects) {
        if (obj.dead || obj.pulling || obj.level > p.level) continue;
        if (Math.hypot(obj.x - p.x, obj.y - p.y) <= 175 + obj.r) {
          obj.pulling = true;
          obj.pullProgress = 0;
          obj.pullDuration = 0.085;
          obj.pullStartX = obj.x;
          obj.pullStartY = obj.y;
        }
      }
      // Repele espátulas activas que estén barriendo cerca
      for (const sp of s.spatulas) {
        if (sp.phase === "sweep") {
          sp.hitCooldown = 1.8;
          this.spawnSparkles(sp.x, sp.y, 6, "#fff1c9");
        }
      }
    }
    this.hudDirty = true;
  }

  private checkAbsorption(): void {
    const s = this.state;
    const p = s.player;
    const reach =
      this.stats.absorbReach +
      (p.dashTime > 0 ? 22 : 0) +
      (s.feverTimer > 0 ? 14 : 0);

    for (const obj of s.objects) {
      if (obj.dead || obj.pulling || obj.spawnAge < 0.14) continue;
      const dx = obj.x - p.x;
      const dy = obj.y - p.y;
      const dist = Math.hypot(dx, dy);
      const limit = p.r + reach + obj.r * 0.85;
      if (dist > limit) continue;

      if (obj.level <= p.level) {
        // Inicia succión elástica con hilo de chicle hacia el cuerpo
        obj.pulling = true;
        obj.pullProgress = 0;
        obj.pullDuration = p.dashTime > 0 || s.feverTimer > 0 ? 0.065 : 0.105;
        obj.pullStartX = obj.x;
        obj.pullStartY = obj.y;
        const dirLen = dist || 1;
        kickTentacles(p, dx / dirLen, dy / dirLen, 1.5);
      } else if (obj.notifyCooldown <= 0) {
        obj.notifyCooldown = 1.5;
        this.addText(
          obj.x,
          obj.y - obj.r - 14,
          "¡MUY GRANDE!",
          "#fff4dc",
          14,
          0.75,
        );
      }
    }
  }

  private nextCombo(): number {
    const s = this.state;
    s.combo = s.comboTimer > 0 ? s.combo + 1 : 1;
    s.comboTimer = COMBO_WINDOW;
    s.maxCombo = Math.max(s.maxCombo, s.combo);

    // Cada 8 bocados seguidos enciende Modo Frenesí ("¡CHICLE FURIOSO!")
    if (s.combo > 0 && s.combo % FEVER_COMBO_STEP === 0) {
      const wasActive = s.feverTimer > 0;
      s.feverTimer = FEVER_DURATION;
      s.feverFlash = 1;
      s.cameraZoom = Math.max(s.cameraZoom, 1.06);
      s.shake = Math.max(s.shake, 7);
      this.hitStop = Math.max(this.hitStop, 0.04);
      audio.feverStart();
      this.vibrate([18, 22, 26]);
      this.showBanner(
        wasActive ? "¡FRENESÍ EXTENDIDO!" : "¡MODO FRENESÍ!",
        "×2.5 PUNTOS · IMÁN · VELOCIDAD",
        "#ffd45c",
        1.75,
      );
      this.spawnRing(s.player.x, s.player.y, s.player.r * 0.7, 130, 0.55, "#ffe27a", 1);
      this.spawnStars(s.player.x, s.player.y, 14, ["#ffe27a", "#ff72a9", "#7cf3ea", "#fff4dc"]);
      kickTentaclesRadial(s.player, 8);
    }

    return 1 + Math.min(12, s.combo - 1) * 0.1;
  }

  private absorbObject(obj: WorldObject, dx: number, dy: number, dist: number): void {
    const s = this.state;
    const p = s.player;
    const def = OBJECT_DEFS[obj.type];
    obj.dead = true;

    const comboMult = this.nextCombo();
    const feverMult = s.feverTimer > 0 ? 2.5 : 1;
    const rushMult = s.rushHour ? 2 : 1;
    const scoreGain = Math.round(
      def.points * this.stats.valueMultiplier * comboMult * feverMult * rushMult,
    );
    const oldLevel = levelForMass(p.mass);
    s.score += scoreGain;
    s.absorbed += 1;
    if (def.rare) s.rareAbsorbed += 1;
    p.mass += def.mass;
    p.level = levelForMass(p.mass);
    p.absorbPulse = 1;
    p.squashVelX += 2.1 + def.level * 0.2;
    p.squashVelY -= 1.8 + def.level * 0.18;
    if (p.expressionTimer <= 0 && !p.latch) {
      p.expression = s.feverTimer > 0 ? "fever" : "happy";
      p.expressionTimer = 0.45;
    }

    // Reembolso táctil de cooldown de Estirar cada 3 bocados
    if (s.absorbed % 3 === 0 && p.dashCooldown > 0) {
      p.dashCooldown = Math.max(0, p.dashCooldown - 0.4);
    }

    p.attachedCount += 1;
    if (p.attached.length < MAX_ATTACHED_VISUAL) {
      p.attached.push(
        createAttachedFromDef(obj.type, obj.variant, this.rng, p.attachedCount),
      );
    }
    this.limitAttachedVisuals(false);

    const dirLength = dist || 1;
    kickTentacles(p, -dx / dirLength, -dy / dirLength, 2.5 + def.level * 0.9);

    // Partículas y micro-impacto
    const burstColors =
      s.feverTimer > 0
        ? ["#ffe27a", "#ff72a9", "#7cf3ea", ...def.colors]
        : [...def.colors, "#ff8ab8", "#ffd0e3"];
    this.spawnGoo(
      p.x + (dx / dirLength) * p.r * 0.35,
      p.y + (dy / dirLength) * p.r * 0.35,
      5 + def.level * 2,
      burstColors,
      44,
      125 + def.level * 30,
      2.4,
      3.8 + def.level * 0.6,
    );
    this.spawnRing(
      p.x,
      p.y,
      p.r * 0.72,
      p.r + 22 + def.level * 6,
      0.28,
      s.feverTimer > 0 ? "#ffe27a" : "#ffe8f3",
      0.7,
    );
    if (def.level >= 3 || s.combo >= 6) {
      this.spawnStars(
        p.x,
        p.y - 6,
        def.level === 4 ? 9 : 5,
        ["#ffe27a", "#fff4dc", def.colors[0]],
      );
    }
    if (def.rare) {
      this.hitStop = Math.max(this.hitStop, 0.032);
      s.cameraZoom = Math.max(s.cameraZoom, 1.032);
      s.shake = Math.max(s.shake, 4.2);
    } else if (s.combo >= 5) {
      s.shake = Math.max(s.shake, 2.2);
    }

    const labelColor =
      s.feverTimer > 0
        ? "#ffd45c"
        : s.combo >= 4
          ? "#ffe27a"
          : "#fff7e4";
    this.addText(
      p.x + (this.rng() - 0.5) * 18,
      p.y - p.r - 12,
      `+${scoreGain}`,
      labelColor,
      18 + Math.min(8, def.level * 2 + (s.feverTimer > 0 ? 3 : 0)),
      0.92,
    );

    audio.squish(def.level, s.combo, def.rare);
    if (def.rare) this.vibrate(15);

    const newLevel = levelForMass(p.mass);
    if (newLevel > oldLevel) {
      p.level = newLevel;
      this.onLevelUp(oldLevel, newLevel);
    }
    this.hudDirty = true;
  }

  private onLevelUp(oldLevel: number, newLevel: number): void {
    const s = this.state;
    const p = s.player;
    const bonus = Math.round(45 * (newLevel - oldLevel) * this.stats.valueMultiplier);
    s.score += bonus;
    p.expression = "happy";
    p.expressionTimer = 1.35;
    p.absorbPulse = 1;
    p.squashVelX += 2.8;
    p.squashVelY -= 2.4;
    this.hitStop = Math.max(this.hitStop, 0.048);
    s.cameraZoom = Math.max(s.cameraZoom, 1.065);
    kickTentaclesRadial(p, 8);
    this.showBanner(`¡NIVEL ${newLevel}!`, `${levelName(newLevel)} · +${bonus} PTS`, "#ffe27a", 1.55);
    this.spawnRing(p.x, p.y, p.r * 0.7, 110, 0.55, "#ffe9f3", 0.95);
    this.spawnRing(p.x, p.y, p.r * 1.0, 80, 0.65, "#ffe27a", 0.85);
    this.spawnStars(p.x, p.y, 16, ["#ffe27a", "#ff9cc5", "#fff4dc", "#7cf3ea"]);
    this.spawnSparkles(p.x + (this.rng() - 0.5) * p.r, p.y - p.r * 0.5, 10, "#fff6d5");
    this.spawnGoo(p.x, p.y, 11, ["#ffb3d3", "#ff7fb3", "#fff0d6"], 50, 175, 2.8, 5.4);
    audio.levelUp();
    this.vibrate([18, 20, 24]);
    s.shake = Math.max(s.shake, 7.5);

    // Regalito del director: dos objetos alcanzables cerca de tu nueva talla.
    for (let i = 0; i < 2; i += 1) {
      const gift = this.spawnRandomObject(undefined, { gift: true });
      if (gift) {
        this.spawnSparkles(gift.x, gift.y, 4, "#fff1c4");
      }
    }
    this.hudDirty = true;
  }

  private maxAttachedForMass(mass: number): number {
    return clamp(2 + Math.floor((mass - START_MASS) / 8), 0, MAX_ATTACHED_VISUAL);
  }

  private limitAttachedVisuals(scatter: boolean): number {
    const s = this.state;
    const p = s.player;
    const limit = this.maxAttachedForMass(p.mass);
    let removed = 0;
    while (p.attached.length > limit) {
      const item = p.attached.pop();
      if (!item) break;
      removed += 1;
      if (scatter) {
        const def = OBJECT_DEFS[item.type];
        const a = this.rng() * Math.PI * 2;
        const ox = p.x + Math.cos(a) * p.r * 0.45;
        const oy = p.y + Math.sin(a) * p.r * 0.45;
        this.spawnGoo(ox, oy, 3, def.colors, 40, 130, 2.2, 4.0);
      }
    }
    return removed;
  }

  /* ------------------------------------------------------------------ */
  /*                      Tenis, espátulas y charcos                     */
  /* ------------------------------------------------------------------ */

  private updateHazards(dt: number): void {
    this.updateSneakers(dt);
    if (this.state.roundOver) return;
    this.updateSpatulas(dt);
  }

  private pickSneakerTarget(shoeRadius: number): { x: number; y: number } {
    const s = this.state;
    const f = s.field;
    const p = s.player;
    const minX = Math.max(f.left + 8, 92);
    const maxX = Math.min(f.right - 8, WORLD_WIDTH - 92);
    const minY = f.top + shoeRadius + 6;
    const maxY = f.bottom - shoeRadius * 0.45;

    for (let attempt = 0; attempt < 12; attempt += 1) {
      let x: number;
      let y: number;
      if (attempt < 7 && this.rng() < 0.72) {
        x = p.x + randRange(this.rng, -46, 46);
        y = p.y + randRange(this.rng, -46, 46);
      } else {
        x = randRange(this.rng, minX, maxX);
        y = randRange(this.rng, minY, maxY);
      }
      x = clamp(x, minX, maxX);
      y = clamp(y, minY, maxY);
      let clear = true;
      for (const other of s.sneakers) {
        if (
          other.phase !== "lift" &&
          Math.hypot(x - other.x, y - other.y) < shoeRadius * 1.05
        ) {
          clear = false;
          break;
        }
      }
      if (clear) return { x, y };
    }
    return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
  }

  private spawnSneaker(): boolean {
    const s = this.state;
    const active = s.sneakers.filter((sh) => sh.phase !== "lift");
    if (active.length >= 2) return false;
    const target = this.pickSneakerTarget(86);
    const shoe = createSneaker(this.nextId, target.x, target.y, this.rng, 1.5);
    this.nextId += 1;
    s.sneakers.push(shoe);
    audio.sneakerAlarm();
    if (s.elapsed < 16) {
      this.addText(target.x, target.y - 84, "¡TENIS!", "#ff756b", 21, 1.05);
    }
    return true;
  }

  private updateSneakers(dt: number): void {
    const s = this.state;
    let changed = false;

    for (const shoe of s.sneakers) {
      shoe.timer -= dt;
      if (shoe.phase === "warn" && shoe.timer <= 0) {
        shoe.phase = "stomp";
        shoe.duration = 0.34;
        shoe.timer = 0.34;
        shoe.landed = true;
        shoe.hitDone = false;
        this.onSneakerStomp(shoe);
        if (s.roundOver) {
          changed = true;
          break;
        }
      } else if (shoe.phase === "stomp" && shoe.timer <= 0) {
        shoe.phase = "lift";
        shoe.duration = 0.42;
        shoe.timer = 0.42;
      } else if (shoe.phase === "lift" && shoe.timer <= 0) {
        shoe.timer = 0;
        changed = true;
      }
    }
    if (changed) {
      s.sneakers = s.sneakers.filter((shoe) => !(shoe.phase === "lift" && shoe.timer <= 0));
    }
  }

  private onSneakerStomp(shoe: SneakerEntity): void {
    const s = this.state;
    const p = s.player;
    const dx = p.x - shoe.x;
    const dy = p.y - shoe.y;
    const dist = Math.hypot(dx, dy);

    // Efectos de la pisada (siempre, aunque el jugador haya esquivado)
    audio.stomp();
    s.shake = Math.max(s.shake, 12.5);
    this.spawnRing(shoe.x, shoe.y, 34, 122, 0.44, "#fff4dc", 1);
    this.spawnRing(shoe.x, shoe.y, 20, 100, 0.52, "#ef6a5c", 0.75);
    this.spawnDust(shoe.x, shoe.y, 12, shoe.radius * 0.72);
    this.spawnCrumbs(shoe.x, shoe.y, 6, ["#d8c8b0", "#bfae95", "#fff4dc"], 60, 170);

    const hitRadius = shoe.radius - 4 + p.r * 0.1;
    if (shoe.hitDone) return;
    shoe.hitDone = true;
    if (p.invuln > 0.03 || p.latch) return;

    const canLatch =
      p.dashTime > 0 || p.latchGrace > 0 || shoe.dashLatch || p.level >= 3 || s.feverTimer > 0;
    const insideRing = dist <= hitRadius;
    const latchWindow = shoe.dashLatch && canLatch && dist <= hitRadius + 88;
    if (!insideRing && !latchWindow) {
      if (!shoe.nearMissDone && dist <= hitRadius + 46) {
        shoe.nearMissDone = true;
        this.awardNearMiss(p.x, p.y - p.r - 22);
      }
      return;
    }

    if (canLatch && (insideRing || latchWindow)) {
      const bonus = Math.round((130 + p.level * 20) * this.stats.valueMultiplier);
      s.score += bonus;
      const comboMult = this.nextCombo();
      // El combo también multiplica el bono de la suela (redondeo extra).
      const comboBonus = Math.round(bonus * (comboMult - 1));
      s.score += comboBonus;
      const totalBonus = bonus + comboBonus;

      this.hitStop = Math.max(this.hitStop, 0.042);
      s.cameraZoom = Math.max(s.cameraZoom, 1.055);
      p.latch = {
        shoe,
        timer: 0.64,
        duration: 0.64,
        anchorX: clamp(dx, -shoe.radius * 0.55, shoe.radius * 0.55),
        anchorY: clamp(dy, -shoe.radius * 0.35, shoe.radius * 0.35),
        flung: false,
        bonusTextShown: true,
      };
      shoe.latched = true;
      p.dashTime = 0;
      p.latchGrace = 0;
      p.launchTime = 0;
      p.invuln = Math.max(p.invuln, 1.3);
      p.expression = "latched";
      p.expressionTimer = 0;
      p.absorbPulse = 1;
      p.squashVelX += 2.4;
      p.squashVelY -= 1.9;

      this.addText(
        p.x,
        p.y - p.r - 34,
        `¡A LA SUELA! +${totalBonus}`,
        "#ffe27a",
        22,
        1.2,
      );
      this.spawnRing(p.x, p.y, p.r * 0.7, 84, 0.44, "#fff1c9", 0.95);
      this.spawnStars(p.x, p.y - 6, 8, ["#ffe27a", "#ff9cc5", "#fff4dc"]);
      this.spawnSparkles(p.x, p.y - p.r * 0.5, 7, "#fff6d5");
      audio.coin();
      this.vibrate(18);
      this.hudDirty = true;
      return;
    }

    // Aplastado: pierde CRUSH_MASS_LOSS de su masa
    const awayLength = dist || 1;
    let awayX = -dx / awayLength;
    let awayY = -dy / awayLength;
    if (dist < 0.01) {
      awayX = 0;
      awayY = -1;
    }
    const launchSpeed = this.stats.maxSpeed * 1.28;
    this.applyImpactDamage(
      CRUSH_MASS_LOSS,
      "crushed",
      "¡APLASTADO!",
      awayX * launchSpeed,
      awayY * launchSpeed,
      0.3,
      true,
    );
  }

  private chooseLane(axis: SpatulaAxis): { lane: number; dir: 1 | -1 } {
    const s = this.state;
    const f = s.field;
    const p = s.player;
    const half = 72;
    let lane: number;
    if (axis === "h") {
      const minLane = f.top + half + 10 + p.r * 1.1;
      const maxLane = f.bottom - half - 10 - p.r * 1.1;
      if (maxLane > minLane) {
        lane =
          this.rng() < 0.58
            ? clamp(p.y + randRange(this.rng, -95, 95), minLane, maxLane)
            : randRange(this.rng, minLane, maxLane);
      } else {
        lane = (f.top + f.bottom) / 2;
      }
    } else {
      const minLane = f.left + half + 10 + p.r * 1.1;
      const maxLane = f.right - half - 10 - p.r * 1.1;
      if (maxLane > minLane) {
        lane =
          this.rng() < 0.58
            ? clamp(p.x + randRange(this.rng, -80, 80), minLane, maxLane)
            : randRange(this.rng, minLane, maxLane);
      } else {
        lane = (f.left + f.right) / 2;
      }
    }
    return { lane, dir: this.rng() < 0.5 ? 1 : -1 };
  }

  private spawnSpatula(): boolean {
    const s = this.state;
    // Límite simple: máximo 2 espátulas visibles a la vez.
    if (s.spatulas.length >= 2) return false;
    const axis: SpatulaAxis = this.rng() < 0.62 ? "h" : "v";
    const { lane, dir } = this.chooseLane(axis);
    const spatula = createSpatula(
      this.nextId,
      axis,
      lane,
      dir,
      s.field,
      s.worldH,
      this.rng,
    );
    this.nextId += 1;
    s.spatulas.push(spatula);
    if (s.elapsed < 24) {
      const tx = axis === "h" ? (s.field.left + s.field.right) / 2 : lane;
      const ty = axis === "h" ? lane : (s.field.top + s.field.bottom) / 2;
      this.addText(tx, ty - 16, "¡ESPÁTULA!", "#fff1d9", 19, 1.1);
    }
    return true;
  }

  private updateSpatulas(dt: number): void {
    const s = this.state;
    const p = s.player;
    const f = s.field;
    let removed = false;

    for (const sp of s.spatulas) {
      sp.hitCooldown = Math.max(0, sp.hitCooldown - dt);
      if (sp.phase === "warn") {
        sp.timer -= dt;
        if (sp.timer <= 0) {
          sp.phase = "sweep";
          sp.timer = 0;
          sp.trailTimer = 0;
          audio.spatula();
        }
        continue;
      }

      if (sp.axis === "h") sp.x += sp.dir * sp.speed * dt;
      else sp.y += sp.dir * sp.speed * dt;

      // Estela de polvo y espuma detrás de la espátula
      sp.trailTimer -= dt;
      if (sp.trailTimer <= 0) {
        sp.trailTimer = 0.055;
        const along = randRange(this.rng, -sp.length * 0.44, sp.length * 0.44);
        const back = 22 + this.rng() * 10;
        const tx = sp.axis === "h" ? sp.x - sp.dir * back : sp.lane + along;
        const ty = sp.axis === "h" ? sp.lane + along : sp.y - sp.dir * back;
        this.addParticle({
          kind: "steam",
          x: tx,
          y: ty,
          vx: -sp.dir * (sp.axis === "h" ? 18 : 0) + randRange(this.rng, -16, 16),
          vy: -sp.dir * (sp.axis === "v" ? 18 : 0) + randRange(this.rng, -18, 8),
          life: randRange(this.rng, 0.4, 0.7),
          size: randRange(this.rng, 4, 7),
          color: "rgba(244,235,214,0.46)",
          drag: 2.2,
          gravity: -6,
        });
        if (this.rng() < 0.5) {
          this.addParticle({
            kind: "bubble",
            x: tx + randRange(this.rng, -8, 8),
            y: ty + randRange(this.rng, -8, 8),
            vx: -sp.dir * (sp.axis === "h" ? 38 : 0) + randRange(this.rng, -20, 20),
            vy: -sp.dir * (sp.axis === "v" ? 38 : 0) + randRange(this.rng, -20, 20),
            life: randRange(this.rng, 0.45, 0.8),
            size: randRange(this.rng, 2.3, 4.6),
            color: "rgba(255,250,235,0.75)",
            drag: 1.6,
            gravity: -10,
          });
        }
      }

      // Colisión con la hoja (caja alineada a los ejes)
      if (sp.hitCooldown <= 0 && !p.latch && p.invuln <= 0.03) {
        const along = sp.length / 2 - 8 + p.r * 0.3;
        const thick = 22 + p.r * 0.55;
        const dMain = sp.axis === "h" ? Math.abs(p.x - sp.x) : Math.abs(p.y - sp.y);
        const dCross = sp.axis === "h" ? Math.abs(p.y - sp.y) : Math.abs(p.x - sp.x);
        const hitH = dMain < thick && dCross < along;
        if (hitH) {
          let lvx: number;
          let lvy: number;
          if (sp.axis === "h") {
            const side = p.x >= sp.x ? 1 : -1;
            lvx = side * this.stats.maxSpeed * 1.05 + sp.dir * sp.speed * 0.35;
            lvy = (p.y >= sp.y ? 1 : -1) * this.stats.maxSpeed * 0.55;
          } else {
            const side = p.y >= sp.y ? 1 : -1;
            lvy = side * this.stats.maxSpeed * 1.05 + sp.dir * sp.speed * 0.35;
            lvx = (p.x >= sp.x ? 1 : -1) * this.stats.maxSpeed * 0.55;
          }
          sp.hitCooldown = 1.1;
          const hit = this.applyImpactDamage(
            SPATULA_MASS_LOSS,
            "swept",
            "¡BARRIDO!",
            lvx,
            lvy,
            0.34,
            false,
          );
          if (hit) {
            this.spawnDust(p.x, p.y, 5, p.r * 0.5);
          }
          if (s.roundOver) break;
        } else if (!sp.nearMissDone && dMain < thick + 28 && dCross < along + 32) {
          sp.nearMissDone = true;
          this.awardNearMiss(p.x, p.y - p.r - 20);
        }
      }

      if (
        sp.axis === "h"
          ? sp.x < f.left - 150 || sp.x > f.right + 150
          : sp.y < f.top - 150 || sp.y > f.bottom + 150
      ) {
        sp.timer = 0;
        sp.phase = "warn";
        sp.hitCooldown = 0;
        // Se marca para eliminar con timer 0 y phase "warn" mediante bandera local
        (sp as SpatulaEntity & { done?: boolean }).done = true;
        removed = true;
      }
    }
    if (removed) {
      s.spatulas = s.spatulas.filter(
        (sp) => !(sp as SpatulaEntity & { done?: boolean }).done,
      );
    }
  }

  private awardNearMiss(x: number, y: number): void {
    const s = this.state;
    const bonus = Math.round(75 * this.stats.valueMultiplier * (s.rushHour ? 2 : 1));
    s.score += bonus;
    if (s.combo > 0) {
      s.comboTimer = Math.max(s.comboTimer, COMBO_WINDOW * 0.9);
    }
    this.addText(x, y, `¡POR UN PELO! +${bonus}`, "#7cf3ea", 18, 1.05);
    this.spawnRing(s.player.x, s.player.y, s.player.r * 0.7, s.player.r + 44, 0.35, "#7cf3ea", 0.9);
    this.spawnSparkles(s.player.x, s.player.y, 7, "#bdfcf7");
    audio.nearMiss();
    this.vibrate(12);
    this.hudDirty = true;
  }

  private applyImpactDamage(
    fraction: number,
    reason: RoundEndReason,
    label: string,
    launchVx: number,
    launchVy: number,
    launchTime: number,
    crush: boolean,
  ): boolean {
    const s = this.state;
    const p = s.player;
    if (s.roundOver || p.invuln > 0.03 || p.latch) return false;
    const amount = Math.max(2, p.mass * fraction);
    p.mass = Math.max(0, p.mass - amount);
    p.level = levelForMass(p.mass);
    p.r = Math.max(playerRadius(p.mass), p.r * 0.93);
    p.invuln = 1.6;
    p.expression = "hurt";
    p.expressionTimer = 0.9;
    p.latch = null;
    p.dashTime = 0;
    p.launchTime = launchTime;
    p.launchVx = launchVx;
    p.launchVy = launchVy;
    p.vx = launchVx;
    p.vy = launchVy;
    if (crush) {
      p.squashX = 1.38;
      p.squashY = 0.62;
      p.squashVelX = 0;
      p.squashVelY = 0;
    } else {
      p.squashVelX += 2.0;
      p.squashVelY -= 1.7;
    }
    this.hitStop = Math.max(this.hitStop, crush ? 0.052 : 0.036);
    s.damageFlash = 1;
    s.shake = Math.max(s.shake, crush ? 16 : 12);
    s.combo = 0;
    s.comboTimer = 0;
    this.limitAttachedVisuals(true);
    kickTentaclesRadial(p, 7);
    this.spawnRing(p.x, p.y, p.r * 0.5, 76, 0.45, "#ff8b7d", 0.9);
    this.spawnGoo(p.x, p.y, 10, ["#ff8ab8", "#ffb3d3", "#fff4dc"], 45, 150, 2.5, 5);
    this.addText(
      p.x,
      p.y - p.r - 28,
      `${label}  -${Math.round(fraction * 100)}%`,
      "#ff8f86",
      22,
      1.05,
    );
    audio.hurt();
    this.vibrate([26, 22, 38]);
    this.hudDirty = true;

    if (p.mass <= 0.01) {
      p.mass = 0;
      this.finishRound(reason);
    }
    return true;
  }

  private updatePuddles(dt: number): void {
    const s = this.state;
    const p = s.player;
    const f = s.field;
    const heatImmune = s.mintTimer > 0 || s.feverTimer > 0;
    let inAny = false;
    let removed = false;
    let entered: PuddleEntity | null = null;

    for (const puddle of s.puddles) {
      puddle.age += dt;
      puddle.phaseT += dt;
      if (puddle.phase === "forming") {
        if (puddle.phaseT >= puddle.warmup) {
          puddle.phase = "active";
          puddle.phaseT = 0;
        }
      } else if (puddle.phase === "active") {
        if (puddle.age >= puddle.life - puddle.fadeOut) {
          puddle.phase = "evaporating";
          puddle.phaseT = 0;
          for (let i = 0; i < 6; i += 1) {
            this.spawnSteam(
              puddle.x + randRange(this.rng, -puddle.r * 0.55, puddle.r * 0.55),
              puddle.y + randRange(this.rng, -puddle.r * 0.4, puddle.r * 0.4),
              1.2,
            );
          }
        }
      } else if (puddle.phaseT >= puddle.fadeOut) {
        removed = true;
        continue;
      }

      // Vapor y burbujas ambientales
      if (puddle.phase !== "evaporating") {
        if (this.rng() < dt * (puddle.phase === "forming" ? 3.2 : 5.2)) {
          const a = this.rng() * Math.PI * 2;
          const rad = Math.sqrt(this.rng()) * puddle.r * 0.62;
          this.spawnSteam(
            puddle.x + Math.cos(a) * rad,
            puddle.y + Math.sin(a) * rad - 4,
            puddle.phase === "forming" ? 0.7 : 1,
          );
        }
      } else {
        if (this.rng() < dt * 17) {
          const a = this.rng() * Math.PI * 2;
          const rad = Math.sqrt(this.rng()) * puddle.r * 0.7;
          this.spawnSteam(
            puddle.x + Math.cos(a) * rad,
            puddle.y + Math.sin(a) * rad,
            1.25,
          );
        }
      }

      const prevInside = puddle.wasInside;
      const harmful = puddle.phase === "active" && !p.latch && !heatImmune;
      const d = Math.hypot(p.x - puddle.x, p.y - puddle.y);
      const inside = harmful && d < puddle.r * 0.9 + p.r * 0.2;
      puddle.wasInside = inside;

      if (inside) {
        inAny = true;
        if (!prevInside) entered = puddle;
        const melt = this.stats.meltRate * dt;
        p.mass = Math.max(0, p.mass - melt);
        p.level = levelForMass(p.mass);
        p.heatFlash = Math.max(p.heatFlash, 0.55);
        s.heatFlash = Math.max(s.heatFlash, 0.45);
        if (p.expressionTimer <= 0 && !p.latch) p.expression = "hot";
        // vapor pegajoso
        if (this.rng() < dt * 13) {
          this.spawnSteam(
            p.x + randRange(this.rng, -p.r * 0.6, p.r * 0.6),
            p.y + randRange(this.rng, -p.r * 0.55, -p.r * 0.05),
            0.8,
          );
        }
        if (p.mass <= 0.02) {
          p.mass = 0;
          p.level = 1;
          this.finishRound("melt");
          break;
        }
        // mantiene la masa visualmente sana al bajar de nivel
        if (p.attached.length > this.maxAttachedForMass(p.mass)) {
          this.limitAttachedVisuals(false);
        }
      }
    }

    if (removed) {
      s.puddles = s.puddles.filter(
        (pd) => !(pd.phase === "evaporating" && pd.phaseT >= pd.fadeOut),
      );
    }

    if (entered && !s.roundOver) {
      const pd = entered;
      audio.splash();
      this.vibrate(15);
      this.addText(
        clamp(p.x, 76, WORLD_WIDTH - 76),
        Math.max(f.top + 26, p.y - p.r - 32),
        "¡CALIENTE!",
        "#ffd76a",
        20,
        0.95,
      );
      for (let i = 0; i < 5; i += 1) {
        this.addParticle({
          kind: "splash",
          x: pd.x + randRange(this.rng, -pd.r * 0.5, pd.r * 0.5),
          y: pd.y + randRange(this.rng, -pd.r * 0.35, pd.r * 0.35),
          vx: randRange(this.rng, -55, 55),
          vy: randRange(this.rng, -120, -50),
          life: randRange(this.rng, 0.35, 0.55),
          size: randRange(this.rng, 3.2, 5.2),
          color: "#ffc24c",
          gravity: 260,
          drag: 0.8,
          rot: randRange(this.rng, -0.8, 0.8),
        });
      }
    }

    if (!s.roundOver) {
      if (inAny !== p.inPuddle) {
        p.inPuddle = inAny;
        if (inAny) {
          if (p.expressionTimer <= 0) p.expression = "hot";
        } else if (p.expression === "hot") {
          p.expression = "idle";
        }
      }
      if (inAny !== this.sizzleOn) {
        this.sizzleOn = inAny;
        audio.setSizzle(inAny, 1);
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /*                       Director de apariciones                       */
  /* ------------------------------------------------------------------ */

  private updateSpawns(dt: number): void {
    const s = this.state;
    const p = s.player;
    const elapsed = s.elapsed;
    if (!this.directorEnabled) return;

    this.spawnTimer -= dt;
    const maxObjects =
      20 +
      Math.min(5, Math.floor(elapsed / 18)) +
      (p.level >= 3 ? 2 : 0) +
      (s.rushHour ? 4 : 0);
    if (this.spawnTimer <= 0 && s.objects.length < maxObjects) {
      const batch = s.objects.length < 14 || s.rushHour ? 2 : 1;
      for (let i = 0; i < batch && s.objects.length < maxObjects; i += 1) {
        this.spawnRandomObject();
      }
      const baseTimer = clamp(
        randRange(this.rng, 0.54, 0.86) - elapsed * 0.0035,
        0.32,
        0.86,
      );
      this.spawnTimer = s.rushHour ? baseTimer * 0.68 : baseTimer;
    }

    if (elapsed >= this.nextPowerUpAt) {
      const spawned = this.spawnPowerUp();
      this.nextPowerUpAt = elapsed + (spawned ? randRange(this.rng, 13.5, 17.5) : 2.5);
    }

    if (elapsed >= this.nextSneakerAt) {
      const spawned = this.spawnSneaker();
      const interval = clamp(
        randRange(this.rng, 5.8, 7.6) - elapsed * 0.013,
        4.7,
        7.8,
      );
      this.nextSneakerAt = elapsed + (spawned ? interval : 1.2);
    }

    if (elapsed >= this.nextSpatulaAt) {
      const spawned = this.spawnSpatula();
      const interval = clamp(
        randRange(this.rng, 9.6, 12.4) - elapsed * 0.018,
        8.2,
        12.5,
      );
      this.nextSpatulaAt = elapsed + (spawned ? interval : 1.4);
    }

    if (elapsed >= this.nextPuddleAt) {
      const spawned = this.spawnPuddle();
      const interval = clamp(
        randRange(this.rng, 11.6, 14.8) - elapsed * 0.02,
        9.8,
        14.8,
      );
      this.nextPuddleAt = elapsed + (spawned ? interval : 1.4);
    }
  }

  private spawnPuddle(): boolean {
    const s = this.state;
    const f = s.field;
    const p = s.player;
    const active = s.puddles.filter((pd) => pd.phase !== "evaporating");
    if (active.length >= 2) return false;
    const radius = randRange(this.rng, 54, 66);
    for (let attempt = 0; attempt < 26; attempt += 1) {
      let x: number;
      let y: number;
      if (attempt < 16 && this.rng() < 0.65) {
        const angle = this.rng() * Math.PI * 2;
        const dist = randRange(this.rng, 26, 74);
        x = p.x + Math.cos(angle) * dist;
        y = p.y + Math.sin(angle) * dist;
      } else {
        x = randRange(this.rng, f.left + radius + 12, f.right - radius - 12);
        y = randRange(this.rng, f.top + radius + 12, f.bottom - radius - 12);
      }
      x = clamp(x, f.left + 10 + radius * 0.7, f.right - 10 - radius * 0.7);
      y = clamp(y, f.top + 10 + radius * 0.7, f.bottom - 10 - radius * 0.7);
      let clear = true;
      for (const pd of active) {
        if (Math.hypot(x - pd.x, y - pd.y) < radius + pd.r + 16) {
          clear = false;
          break;
        }
      }
      for (const shoe of s.sneakers) {
        if (
          shoe.phase !== "lift" &&
          Math.hypot(x - shoe.x, y - shoe.y) < shoe.radius * 0.7 + radius * 0.4
        ) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;
      const puddle = createPuddle(this.nextId, x, y, radius, this.rng);
      this.nextId += 1;
      s.puddles.push(puddle);
      this.addText(
        clamp(x, 80, WORLD_WIDTH - 80),
        Math.max(f.top + 24, y - radius - 14),
        "¡AGUA CALIENTE!",
        "#ffd45f",
        17,
        1.1,
      );
      return true;
    }
    return false;
  }

  /* ------------------------------------------------------------------ */
  /*                       Partículas y efectos                          */
  /* ------------------------------------------------------------------ */

  private addParticle(part: Partial<Particle> & { kind: ParticleKind; x: number; y: number }): void {
    const particles = this.state.particles;
    if (particles.length >= MAX_PARTICLES) {
      const index = particles.findIndex(
        (p) =>
          p.kind === "goo" ||
          p.kind === "crumb" ||
          p.kind === "speedline" ||
          p.kind === "steam" ||
          p.kind === "bubble",
      );
      if (index >= 0) particles.splice(index, 1);
      else particles.shift();
    }
    const life = part.life ?? 0.6;
    particles.push({
      kind: part.kind,
      x: part.x,
      y: part.y,
      vx: part.vx ?? 0,
      vy: part.vy ?? 0,
      life,
      maxLife: part.maxLife ?? life,
      size: part.size ?? 4,
      color: part.color ?? "#ff9cc5",
      gravity: part.gravity ?? 0,
      drag: part.drag ?? 0,
      rot: part.rot ?? 0,
      vr: part.vr ?? 0,
      text: part.text,
      fontSize: part.fontSize,
      alpha: part.alpha ?? 1,
      stroke: part.stroke,
    });
  }

  private updateParticles(dt: number): void {
    const s = this.state;
    const parts = s.particles;
    let removed = false;
    for (const part of parts) {
      part.life -= dt;
      if (part.life <= 0) {
        removed = true;
        continue;
      }
      if (part.kind === "ring") {
        part.size += part.vr * dt;
        part.x += part.vx * dt;
        part.y += part.vy * dt;
        continue;
      }
      if (part.kind === "text") {
        part.y += part.vy * dt;
        part.vy *= Math.exp(-2.1 * dt);
        part.vx *= Math.exp(-2.1 * dt);
        continue;
      }
      part.vy += part.gravity * dt;
      const dragFactor = Math.exp(-part.drag * dt);
      part.vx *= dragFactor;
      part.vy *= dragFactor;
      part.x += part.vx * dt;
      part.y += part.vy * dt;
      part.rot += part.vr * dt;
    }
    if (removed) s.particles = parts.filter((part) => part.life > 0);
  }

  private spawnGoo(
    x: number,
    y: number,
    count: number,
    colors: string[],
    speedMin: number,
    speedMax: number,
    sizeMin: number,
    sizeMax: number,
  ): void {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const speed = randRange(this.rng, speedMin, speedMax);
      this.addParticle({
        kind: "goo",
        x: x + randRange(this.rng, -4, 4),
        y: y + randRange(this.rng, -4, 4),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: randRange(this.rng, 0.34, 0.68),
        size: randRange(this.rng, sizeMin, sizeMax),
        color: pickOne(this.rng, colors),
        gravity: 95,
        drag: 2.4,
      });
    }
  }

  private spawnCrumbs(
    x: number,
    y: number,
    count: number,
    colors: string[],
    speedMin: number,
    speedMax: number,
  ): void {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const speed = randRange(this.rng, speedMin, speedMax);
      this.addParticle({
        kind: "crumb",
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: randRange(this.rng, 0.45, 0.85),
        size: randRange(this.rng, 3.2, 6.2),
        color: pickOne(this.rng, colors),
        gravity: 420,
        drag: 1.1,
        rot: this.rng() * Math.PI,
        vr: randRange(this.rng, -10, 10),
      });
    }
  }

  private spawnStars(x: number, y: number, count: number, colors: string[]): void {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const speed = randRange(this.rng, 55, 190);
      this.addParticle({
        kind: "star",
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 55,
        life: randRange(this.rng, 0.65, 1.1),
        size: randRange(this.rng, 4.2, 7.4),
        color: pickOne(this.rng, colors),
        gravity: 250,
        drag: 1.2,
        rot: this.rng() * Math.PI,
        vr: randRange(this.rng, -7, 7),
        alpha: 0.95,
      });
    }
  }

  private spawnSparkles(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const speed = randRange(this.rng, 20, 90);
      this.addParticle({
        kind: "sparkle",
        x: x + randRange(this.rng, -10, 10),
        y: y + randRange(this.rng, -10, 10),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        life: randRange(this.rng, 0.45, 0.85),
        size: randRange(this.rng, 4.2, 8.2),
        color,
        gravity: 20,
        drag: 2.2,
      });
    }
  }

  private spawnRing(
    x: number,
    y: number,
    startRadius: number,
    endRadius: number,
    life: number,
    color: string,
    alpha: number,
  ): void {
    this.addParticle({
      kind: "ring",
      x,
      y,
      life,
      size: startRadius,
      vr: (endRadius - startRadius) / life,
      color,
      alpha,
    });
  }

  private spawnSteam(x: number, y: number, scale: number): void {
    this.addParticle({
      kind: "steam",
      x,
      y,
      vx: randRange(this.rng, -9, 9),
      vy: randRange(this.rng, -30, -14),
      life: randRange(this.rng, 0.8, 1.35),
      size: randRange(this.rng, 5.5, 8.5) * scale,
      color: "rgba(255,248,236,0.34)",
      gravity: -8,
      drag: 0.7,
    });
  }

  private spawnDust(x: number, y: number, count: number, radius: number): void {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const dist = randRange(this.rng, radius * 0.35, radius);
      const px = x + Math.cos(angle) * dist;
      const py = y + Math.sin(angle) * dist * 0.85;
      this.addParticle({
        kind: "steam",
        x: px,
        y: py,
        vx: Math.cos(angle) * randRange(this.rng, 20, 70),
        vy: Math.sin(angle) * randRange(this.rng, 14, 52) - 14,
        life: randRange(this.rng, 0.42, 0.78),
        size: randRange(this.rng, 5, 9.5),
        color: "rgba(240,227,203,0.52)",
        gravity: -12,
        drag: 2.0,
        rot: this.rng() * Math.PI,
      });
    }
  }

  private spawnSpeedLines(
    x: number,
    y: number,
    dirX: number,
    dirY: number,
    count: number,
  ): void {
    const px = -dirY;
    const py = dirX;
    for (let i = 0; i < count; i += 1) {
      const lateral = randRange(this.rng, -32, 32);
      const back = randRange(this.rng, 12, 46);
      this.addParticle({
        kind: "speedline",
        x: x - dirX * back + px * lateral,
        y: y - dirY * back + py * lateral,
        vx: -dirX * randRange(this.rng, 120, 230) + px * randRange(this.rng, -22, 22),
        vy: -dirY * randRange(this.rng, 120, 230) + py * randRange(this.rng, -22, 22),
        life: randRange(this.rng, 0.2, 0.36),
        size: randRange(this.rng, 2.2, 3.6),
        color: "rgba(255,246,232,0.85)",
        drag: 0.4,
        alpha: 0.85,
      });
    }
  }

  private addText(
    x: number,
    y: number,
    text: string,
    color: string,
    fontSize = 20,
    life = 0.95,
  ): void {
    this.addParticle({
      kind: "text",
      x: clamp(x, 72, WORLD_WIDTH - 72),
      y: Math.max(54, y),
      vy: -36,
      life,
      maxLife: life,
      color,
      fontSize,
      text,
      alpha: 1,
      drag: 0,
    });
  }

  /* ------------------------------------------------------------------ */
  /*                         Fin de ronda / datos                         */
  /* ------------------------------------------------------------------ */

  private finishRound(reason: RoundEndReason): void {
    const s = this.state;
    if (s.roundOver) return;
    const p = s.player;
    s.roundOver = true;
    s.outroReason = reason;
    s.outroTimer = 0.78;
    if (reason === "time") s.timeLeft = 0;
    p.latch = null;
    p.dashTime = 0;
    p.launchTime = 0;
    p.invuln = 0.6;
    p.inPuddle = false;
    p.expression = reason === "time" ? "happy" : "hurt";
    p.expressionTimer = 0.8;
    this.sizzleOn = false;
    audio.silenceLoop();
    audio.setSizzle(false);

    const labels: Record<RoundEndReason, string> = {
      time: "¡TIEMPO!",
      melt: "¡TE DERRITIERON!",
      crushed: "¡APLASTADO!",
      swept: "¡BARRIDO!",
    };
    const f = s.field;
    this.addText(
      (f.left + f.right) / 2,
      f.top + Math.min(170, f.height * 0.34),
      labels[reason],
      reason === "time" ? "#ffe27a" : "#ff9a8d",
      36,
      1.2,
    );
    if (reason === "time") {
      this.spawnStars(p.x, p.y, 10, ["#ffe27a", "#ff9cc5", "#fff4dc"]);
      this.spawnSparkles(p.x, p.y, 8, "#fff4c2");
    }
    const success = reason === "time" || p.level >= 2 || s.score >= 600;
    audio.roundEnd(success);
    if (reason !== "time") s.shake = Math.max(s.shake, 7);
    this.hudDirty = true;
  }

  private buildResult(): RoundResult {
    const s = this.state;
    const p = s.player;
    const baseSticky = Math.floor(s.score / 20);
    const levelBonus = (p.level - 1) * 15;
    const survivalBonus = s.outroReason === "time" ? 10 : 0;
    return {
      score: Math.round(s.score),
      mass: Math.round(p.mass * 10) / 10,
      level: p.level,
      absorbed: s.absorbed,
      rareAbsorbed: s.rareAbsorbed,
      maxCombo: s.maxCombo,
      timeSurvived: Math.min(s.duration, s.elapsed),
      timeLeft: Math.max(0, s.timeLeft),
      reason: s.outroReason ?? "time",
      baseSticky,
      levelBonus,
      survivalBonus,
      stickyEarned: baseSticky + levelBonus + survivalBonus,
    };
  }

  private emitHud(): void {
    const s = this.state;
    if (!s) return;
    const p = s.player;
    const activePowerUp: PowerUpKind | null =
      s.magnetTimer > 0 ? "iman" : s.mintTimer > 0 ? "menta" : null;
    const powerUpTimer =
      activePowerUp === "iman" ? s.magnetTimer : activePowerUp === "menta" ? s.mintTimer : 0;
    const powerUpMax =
      activePowerUp === "iman" ? 5.5 : activePowerUp === "menta" ? 6.5 : 1;

    const hud: HudState = {
      score: Math.round(s.score),
      mass: Math.round(p.mass * 10) / 10,
      level: p.level,
      levelName: levelName(p.level),
      levelProgress: levelProgress(p.mass),
      timeLeft: Math.max(0, s.timeLeft),
      duration: s.duration,
      stickyEarned: Math.max(0, Math.floor(s.score / 20)),
      combo: s.combo > 1 ? s.combo : 0,
      comboTimer: s.comboTimer,
      comboMax: COMBO_WINDOW,
      feverTimer: s.feverTimer,
      feverMax: FEVER_DURATION,
      activePowerUp,
      powerUpTimer,
      powerUpMax,
      rushHour: s.rushHour,
      dashCooldown: p.dashCooldown,
      dashCooldownMax: this.stats.dashCooldown,
      dashReady:
        p.dashCooldown <= 0 && !p.latch && !s.roundOver && p.dashTime <= 0,
      inPuddle: p.inPuddle,
      finished: s.roundOver,
      absorbed: s.absorbed,
    };
    this.options.onHud(hud);
  }

  private vibrate(pattern: number | number[]): void {
    if (typeof navigator === "undefined") return;
    try {
      if (typeof navigator.vibrate === "function") navigator.vibrate(pattern);
    } catch {
      // La vibración es opcional (iOS no la soporta).
    }
  }

  /* ------------------------------------------------------------------ */
  /*                    Hooks de QA (solo con ?debug=1)                  */
  /* ------------------------------------------------------------------ */

  debugState(): DebugState | null {
    if (!this.debugMode || !this.state) return null;
    const s = this.state;
    const p = s.player;
    return {
      time: s.time,
      elapsed: s.elapsed,
      timeLeft: s.timeLeft,
      score: Math.round(s.score),
      sticky: Math.max(0, Math.floor(s.score / 20)),
      combo: s.combo,
      level: p.level,
      mass: Math.round(p.mass * 100) / 100,
      radius: p.r,
      roundOver: s.roundOver,
      outroTimer: s.outroTimer,
      particles: s.particles.length,
      player: {
        x: p.x,
        y: p.y,
        vx: p.vx,
        vy: p.vy,
        dashTime: p.dashTime,
        dashCooldown: p.dashCooldown,
        invuln: p.invuln,
        launchTime: p.launchTime,
        inPuddle: p.inPuddle,
        latched: Boolean(p.latch),
        expression: p.expression,
        attached: p.attached.length,
      },
      objects: s.objects.map((o) => ({
        id: o.id,
        type: o.type,
        level: o.level,
        x: o.x,
        y: o.y,
        r: o.r,
      })),
      sneakers: s.sneakers.map((sh) => ({
        id: sh.id,
        phase: sh.phase,
        x: sh.x,
        y: sh.y,
        timer: sh.timer,
        latched: sh.latched,
      })),
      puddles: s.puddles.map((pd) => ({
        id: pd.id,
        phase: pd.phase,
        x: pd.x,
        y: pd.y,
        r: pd.r,
        phaseT: pd.phaseT,
        wasInside: pd.wasInside,
      })),
      spatulas: s.spatulas.map((sp) => ({
        id: sp.id,
        phase: sp.phase,
        axis: sp.axis,
        x: sp.x,
        y: sp.y,
        lane: sp.lane,
        dir: sp.dir,
        timer: sp.timer,
      })),
    };
  }

  debugSpawnObject(type: ObjectType, x: number, y: number): void {
    if (!this.debugMode || !this.state) return;
    const obj = this.createPlacedObject(type, x, y);
    obj.spawnAge = 0.4;
    obj.life = 60;
    obj.age = 0;
    this.state.objects.push(obj);
  }

  debugSpawnSneaker(x?: number, y?: number, warn = 1.5): number {
    if (!this.debugMode || !this.state) return -1;
    const p = this.state.player;
    const shoe = createSneaker(
      this.nextId,
      x ?? p.x,
      y ?? p.y,
      this.rng,
      warn,
    );
    this.nextId += 1;
    this.state.sneakers.push(shoe);
    audio.sneakerAlarm();
    return shoe.id;
  }

  debugSpawnPuddle(x?: number, y?: number, radius = 58): number {
    if (!this.debugMode || !this.state) return -1;
    const p = this.state.player;
    const puddle = createPuddle(
      this.nextId,
      x ?? p.x,
      y ?? p.y,
      radius,
      this.rng,
    );
    puddle.phase = "active";
    puddle.phaseT = 0;
    puddle.age = puddle.warmup;
    this.nextId += 1;
    this.state.puddles.push(puddle);
    return puddle.id;
  }

  debugSpawnSpatula(
    axis: SpatulaAxis,
    lane: number,
    dir: 1 | -1,
    immediate = false,
  ): number {
    if (!this.debugMode || !this.state) return -1;
    const sp = createSpatula(
      this.nextId,
      axis,
      lane,
      dir,
      this.state.field,
      this.state.worldH,
      this.rng,
    );
    this.nextId += 1;
    if (immediate) {
      sp.phase = "sweep";
      sp.timer = 0;
    }
    this.state.spatulas.push(sp);
    return sp.id;
  }

  /** Avanza la simulación sin esperar en tiempo real (útil para QA). */
  debugAdvance(seconds: number): void {
    if (!this.debugMode || !this.state) return;
    const steps = clamp(Math.round(seconds / STEP), 1, 60 * 60 * 3);
    for (let i = 0; i < steps; i += 1) {
      this.fixedUpdate(STEP);
    }
    this.hudDirty = true;
  }

  debugSetTimeLeft(seconds: number): void {
    if (!this.debugMode || !this.state) return;
    this.state.elapsed = Math.max(0, this.state.duration - seconds);
    this.state.timeLeft = Math.max(0, seconds);
    this.hudDirty = true;
  }

  debugSetMass(mass: number): void {
    if (!this.debugMode || !this.state) return;
    const p = this.state.player;
    p.mass = Math.max(0.02, mass);
    p.r = playerRadius(p.mass);
    p.level = levelForMass(p.mass);
    resetTentacles(p);
    this.hudDirty = true;
  }

  debugTeleport(x: number, y: number): void {
    if (!this.debugMode || !this.state) return;
    const p = this.state.player;
    const f = this.state.field;
    p.x = clamp(x, f.left + p.r * 0.62, f.right - p.r * 0.62);
    p.y = clamp(y, f.top + p.r * 0.9, f.bottom - p.r * 0.8);
    p.vx = 0;
    p.vy = 0;
    p.dashTime = 0;
    p.launchTime = 0;
    if (p.latch) p.latch.shoe.latched = false;
    p.latch = null;
    p.latchGrace = 0;
    p.expression = "idle";
    p.expressionTimer = 0;
    resetTentacles(p);
  }

  debugSetDirector(enabled: boolean): void {
    if (!this.debugMode) return;
    this.directorEnabled = enabled;
  }

  debugClearObjects(): void {
    if (!this.debugMode || !this.state) return;
    this.state.objects = [];
  }

  debugSetInvuln(seconds: number): void {
    if (!this.debugMode || !this.state) return;
    this.state.player.invuln = Math.max(0, seconds);
  }

  debugClearHazards(): void {
    if (!this.debugMode || !this.state) return;
    this.state.sneakers = [];
    this.state.puddles = [];
    this.state.spatulas = [];
  }
}

export type { GameState, ObjectLevel, PuddleEntity, SpatulaEntity };
