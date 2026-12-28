/**
 * Audio 100 % procedural con Web Audio API: no hay archivos de sonido.
 * Todos los métodos son seguros en SSR y antes del primer gesto del usuario.
 */

type Wave = OscillatorType;

interface ToneOptions {
  from: number;
  to: number;
  dur: number;
  type?: Wave;
  vol?: number;
  delay?: number;
  attack?: number;
  lowpass?: number;
}

interface NoiseOptions {
  dur: number;
  vol?: number;
  delay?: number;
  filter?: BiquadFilterType;
  from?: number;
  to?: number;
  q?: number;
  attack?: number;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private sizzle:
    | { source: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode }
    | undefined;
  private sizzleWanted = false;
  private sizzleIntensity = 0;

  /** Debe llamarse desde un gesto del usuario (click / touch). */
  unlock(): void {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
      } catch {
        this.ctx = null;
        return;
      }
      const master = this.ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.82;
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 22;
      compressor.ratio.value = 5;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.22;
      master.connect(compressor);
      compressor.connect(this.ctx.destination);
      this.master = master;
      this.noiseBuffer = this.buildNoise(this.ctx);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => undefined);
    }
    if (this.sizzleWanted) this.ensureSizzle();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(muted ? 0 : 0.82, now, 0.025);
    }
    if (!muted && this.ctx?.state === "suspended") {
      void this.ctx.resume().catch(() => undefined);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  private buildNoise(ctx: AudioContext): AudioBuffer {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.5), ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < channel.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.32 + white * 0.68;
      channel[i] = last;
    }
    return buffer;
  }

  private canPlay(): boolean {
    return Boolean(this.ctx && this.master && !this.muted);
  }

  private tone(options: ToneOptions): void {
    if (!this.canPlay() || !this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + (options.delay ?? 0);
    const dur = Math.max(0.03, options.dur);
    const attack = options.attack ?? 0.012;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = options.type ?? "sine";
    osc.frequency.setValueAtTime(Math.max(18, options.from), t0);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(18, options.to),
      t0 + dur,
    );
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0002, options.vol ?? 0.1),
      t0 + attack,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let output: AudioNode = osc;
    if (options.lowpass) {
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = options.lowpass;
      filter.Q.value = 0.7;
      output.connect(filter);
      output = filter;
    }
    output.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);
  }

  private noise(options: NoiseOptions): void {
    if (!this.canPlay() || !this.ctx || !this.master || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + (options.delay ?? 0);
    const dur = Math.max(0.04, options.dur);
    const attack = options.attack ?? 0.008;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = options.filter ?? "bandpass";
    filter.Q.value = options.q ?? 0.9;
    filter.frequency.setValueAtTime(Math.max(30, options.from ?? 900), t0);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(30, options.to ?? options.from ?? 900),
      t0 + dur,
    );
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0002, options.vol ?? 0.1),
      t0 + attack,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t0, Math.random() * 0.45);
    source.stop(t0 + dur + 0.04);
  }

  // ---------------------------------------------------------------- gameplay

  /** "Squish" al absorber: chasquido húmedo con un pequeño bloop. */
  squish(level = 1, combo = 1): void {
    const pitch = 300 + Math.min(combo, 9) * 26 + level * 14;
    const weight = 0.1 + level * 0.018;
    this.noise({
      dur: 0.14 + level * 0.012,
      vol: 0.08 + level * 0.012,
      filter: "bandpass",
      from: 980 + combo * 40,
      to: 240,
      q: 1.5,
    });
    this.tone({
      from: pitch,
      to: 118 + level * 5,
      dur: 0.17,
      type: "sine",
      vol: weight,
    });
    this.tone({
      from: pitch * 1.9,
      to: 360,
      dur: 0.07,
      type: "triangle",
      vol: weight * 0.35,
      delay: 0.012,
    });
  }

  /** Campanita brillante de moneda / compra. */
  coin(): void {
    this.tone({ from: 1318.5, to: 1318.5, dur: 0.24, type: "sine", vol: 0.085 });
    this.tone({
      from: 1760,
      to: 1760,
      dur: 0.32,
      type: "sine",
      vol: 0.07,
      delay: 0.065,
    });
    this.tone({
      from: 2637,
      to: 2637,
      dur: 0.16,
      type: "triangle",
      vol: 0.03,
      delay: 0.065,
    });
  }

  /** "Pop" corto de interfaz. */
  pop(): void {
    this.tone({ from: 430, to: 820, dur: 0.075, type: "triangle", vol: 0.075 });
    this.noise({ dur: 0.045, vol: 0.03, filter: "highpass", from: 1500, to: 2600 });
  }

  uiClick(): void {
    this.tone({ from: 620, to: 470, dur: 0.055, type: "triangle", vol: 0.055 });
  }

  uiBack(): void {
    this.tone({ from: 430, to: 300, dur: 0.07, type: "triangle", vol: 0.05 });
  }

  /** Subida de nivel: arpegio pop ascendente. */
  levelUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, index) => {
      this.tone({
        from: freq,
        to: freq,
        dur: 0.22,
        type: "triangle",
        vol: 0.095,
        delay: index * 0.08,
      });
      this.tone({
        from: freq / 2,
        to: freq / 2,
        dur: 0.2,
        type: "sine",
        vol: 0.06,
        delay: index * 0.08,
      });
    });
    this.noise({
      dur: 0.26,
      vol: 0.045,
      filter: "bandpass",
      from: 500,
      to: 2600,
      q: 0.8,
      delay: 0.05,
    });
  }

  /** Alerta grave del tenis: dos pulsos bajos que se acercan. */
  sneakerAlarm(): void {
    for (let i = 0; i < 2; i += 1) {
      this.tone({
        from: 94,
        to: 62,
        dur: 0.34,
        type: "sawtooth",
        vol: 0.11,
        delay: i * 0.42,
        attack: 0.025,
        lowpass: 260,
      });
      this.tone({
        from: 47,
        to: 36,
        dur: 0.4,
        type: "sine",
        vol: 0.15,
        delay: i * 0.42,
        attack: 0.02,
      });
      this.noise({
        dur: 0.2,
        vol: 0.045,
        filter: "lowpass",
        from: 330,
        to: 130,
        delay: i * 0.42,
      });
    }
  }

  /** Impacto de pisada. */
  stomp(): void {
    this.tone({
      from: 104,
      to: 35,
      dur: 0.4,
      type: "sine",
      vol: 0.32,
      attack: 0.006,
    });
    this.tone({
      from: 160,
      to: 52,
      dur: 0.16,
      type: "square",
      vol: 0.07,
      attack: 0.003,
      lowpass: 420,
    });
    this.noise({
      dur: 0.34,
      vol: 0.24,
      filter: "lowpass",
      from: 760,
      to: 90,
      q: 0.6,
    });
  }

  /** Golpe / daño general. */
  hurt(): void {
    this.tone({
      from: 210,
      to: 56,
      dur: 0.34,
      type: "sawtooth",
      vol: 0.13,
      lowpass: 560,
    });
    this.tone({
      from: 150,
      to: 72,
      dur: 0.22,
      type: "triangle",
      vol: 0.1,
      delay: 0.03,
    });
    this.noise({
      dur: 0.22,
      vol: 0.12,
      filter: "lowpass",
      from: 900,
      to: 180,
    });
  }

  /** Dash "Estirar": whoosh elástico ascendente. */
  dash(): void {
    this.noise({
      dur: 0.24,
      vol: 0.14,
      filter: "bandpass",
      from: 480,
      to: 2500,
      q: 0.8,
      attack: 0.025,
    });
    this.tone({
      from: 190,
      to: 560,
      dur: 0.22,
      type: "triangle",
      vol: 0.085,
      attack: 0.02,
    });
    this.tone({
      from: 880,
      to: 420,
      dur: 0.1,
      type: "sine",
      vol: 0.045,
      delay: 0.12,
    });
  }

  /** Chirrido metálico de la espátula al entrar en acción. */
  spatula(): void {
    this.noise({
      dur: 0.42,
      vol: 0.065,
      filter: "bandpass",
      from: 1750,
      to: 520,
      q: 2.4,
      attack: 0.04,
    });
    this.tone({
      from: 520,
      to: 410,
      dur: 0.28,
      type: "sine",
      vol: 0.035,
      delay: 0.05,
    });
  }

  /** Salpicadura al entrar a un charco. */
  splash(): void {
    this.noise({
      dur: 0.26,
      vol: 0.12,
      filter: "lowpass",
      from: 1500,
      to: 320,
      q: 1.2,
      attack: 0.015,
    });
    this.tone({
      from: 250,
      to: 96,
      dur: 0.2,
      type: "sine",
      vol: 0.085,
    });
  }

  /** Campanita de dúo para recompensas y compras. */
  purchase(): void {
    this.coin();
    this.tone({
      from: 659.25,
      to: 987.77,
      dur: 0.22,
      type: "triangle",
      vol: 0.07,
      delay: 0.17,
    });
  }

  /** Jingle de fin de ronda. */
  roundEnd(success: boolean): void {
    const notes = success ? [392, 523.25, 659.25, 783.99] : [392, 329.63, 261.63];
    notes.forEach((freq, index) => {
      this.tone({
        from: freq,
        to: freq,
        dur: 0.3,
        type: "triangle",
        vol: 0.085,
        delay: index * 0.13,
      });
      this.tone({
        from: freq / 2,
        to: freq / 2,
        dur: 0.3,
        type: "sine",
        vol: 0.055,
        delay: index * 0.13,
      });
    });
  }

  // ------------------------------------------------------------ sizzle loop

  private ensureSizzle(): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    if (!this.sizzle) {
      const ctx = this.ctx;
      const source = ctx.createBufferSource();
      source.buffer = this.noiseBuffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 2100;
      filter.Q.value = 0.6;
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      source.start();
      this.sizzle = { source, gain, filter };
    }
    const now = this.ctx.currentTime;
    const target = this.sizzleWanted ? 0.05 * this.sizzleIntensity : 0.0001;
    this.sizzle.gain.gain.cancelScheduledValues(now);
    this.sizzle.gain.gain.setTargetAtTime(target, now, 0.08);
    this.sizzle.filter.frequency.setTargetAtTime(
      this.sizzleWanted ? 2200 + this.sizzleIntensity * 900 : 2100,
      now,
      0.12,
    );
  }

  /** Hiss continuo del charco caliente; se desvanece solo cuando ya no aplica. */
  setSizzle(active: boolean, intensity = 1): void {
    this.sizzleWanted = active;
    this.sizzleIntensity = Math.max(0, Math.min(1.5, intensity));
    if (!this.ctx) return;
    if (!this.sizzle && !active) return;
    if (this.ctx.state === "suspended" && active) {
      void this.ctx.resume().catch(() => undefined);
    }
    this.ensureSizzle();
  }

  /** Corta el loop sin destruir el AudioContext (pausa / fin de ronda). */
  silenceLoop(): void {
    this.sizzleWanted = false;
    if (!this.ctx || !this.sizzle) return;
    const now = this.ctx.currentTime;
    this.sizzle.gain.gain.cancelScheduledValues(now);
    this.sizzle.gain.gain.setTargetAtTime(0.0001, now, 0.04);
  }
}

/** Instancia única compartida por la UI y el motor. */
export const audio = new AudioEngine();
