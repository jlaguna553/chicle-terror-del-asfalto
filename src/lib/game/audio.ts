/**
 * Audio 100 % procedural con Web Audio API: SFX táctiles, combos en escala
 * pentatónica y música synth-funk adaptativa al nivel, racha y Frenesí.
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
  q?: number;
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

export interface MusicIntensity {
  level: number;
  combo: number;
  fever: boolean;
  rushHour: boolean;
}

// Escala pentatónica de Do mayor (C5 → C7): cada bocado en racha sube una nota musical.
const COMBO_SCALE = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  1046.5, // C6
  1174.66,// D6
  1318.51,// E6
  1567.98,// G6
  1760.0, // A6
  2093.0, // C7
] as const;

// Patrón de bajo synth-funk (16 semicorcheas en Do mayor / Mixolidio, 0 = silencio)
const BASS_PATTERN = [
  130.81, 0, 130.81, 146.83,
  164.81, 0, 196.0, 0,
  174.61, 0, 164.81, 146.83,
  130.81, 0, 196.0, 220.0,
] as const;

// Arpegio brillante para Frenesí / Hora Pico
const ARP_PATTERN = [
  523.25, 659.25, 783.99, 1046.5,
  880.0, 783.99, 659.25, 783.99,
  698.46, 880.0, 1046.5, 1318.51,
  1046.5, 880.0, 783.99, 659.25,
] as const;

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  private sizzle:
    | { source: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode }
    | undefined;
  private sizzleWanted = false;
  private sizzleIntensity = 0;

  // Secuenciador adaptativo de música
  private musicPlaying = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private nextNoteTime = 0;
  private intensity: MusicIntensity = {
    level: 1,
    combo: 0,
    fever: false,
    rushHour: false,
  };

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
      master.gain.value = this.muted ? 0 : 0.88;

      const sfxBus = this.ctx.createGain();
      sfxBus.gain.value = 1.0;

      const musicBus = this.ctx.createGain();
      musicBus.gain.value = 0.42;

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 4.5;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.18;

      sfxBus.connect(master);
      musicBus.connect(master);
      master.connect(compressor);
      compressor.connect(this.ctx.destination);

      this.master = master;
      this.sfxBus = sfxBus;
      this.musicBus = musicBus;
      this.noiseBuffer = this.buildNoise(this.ctx);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => undefined);
    }
    if (this.sizzleWanted) this.ensureSizzle();
    if (this.musicPlaying && this.musicTimer === null) {
      this.beginMusicScheduler();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(muted ? 0 : 0.88, now, 0.025);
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
      last = last * 0.28 + white * 0.72;
      channel[i] = last;
    }
    return buffer;
  }

  private canPlay(): boolean {
    return Boolean(this.ctx && this.sfxBus && !this.muted);
  }

  private tone(options: ToneOptions, dest?: AudioNode): void {
    if (!this.canPlay() || !this.ctx || !this.sfxBus) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + (options.delay ?? 0);
    const dur = Math.max(0.028, options.dur);
    const attack = Math.min(dur * 0.45, options.attack ?? 0.008);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = options.type ?? "sine";
    osc.frequency.setValueAtTime(Math.max(18, options.from), t0);
    if (Math.abs(options.to - options.from) > 0.5) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(18, options.to),
        t0 + dur,
      );
    }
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
      filter.frequency.setValueAtTime(options.lowpass, t0);
      filter.Q.value = options.q ?? 0.8;
      output.connect(filter);
      output = filter;
    }
    output.connect(gain);
    gain.connect(dest ?? this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);
  }

  private noise(options: NoiseOptions, dest?: AudioNode): void {
    if (!this.canPlay() || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + (options.delay ?? 0);
    const dur = Math.max(0.03, options.dur);
    const attack = Math.min(dur * 0.4, options.attack ?? 0.006);
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = options.filter ?? "bandpass";
    filter.Q.value = options.q ?? 1.0;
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
    gain.connect(dest ?? this.sfxBus);
    source.start(t0, Math.random() * 0.45);
    source.stop(t0 + dur + 0.04);
  }

  // ---------------------------------------------------------------- gameplay

  /**
   * "Pop" pegajoso + nota pentatónica ascendente: cada absorción en racha se
   * siente como reventar una burbuja musical con golpe táctil.
   */
  squish(level = 1, combo = 1, rare = false): void {
    const idx = Math.min(COMBO_SCALE.length - 1, Math.max(0, combo - 1));
    const jitter = 1 + (Math.random() - 0.5) * 0.014;
    const note = COMBO_SCALE[idx] * jitter;

    // 1. Burbuja húmeda rápida (subida corta -> pop elástico)
    this.tone({
      from: 145 + level * 14,
      to: 470 + Math.min(combo, 8) * 32,
      dur: 0.075,
      type: "sine",
      vol: 0.16,
      attack: 0.004,
    });

    // 2. Golpe sub-grave suave para dar cuerpo
    this.tone({
      from: 118 + level * 8,
      to: 54,
      dur: 0.09,
      type: "sine",
      vol: 0.11 + level * 0.015,
      attack: 0.003,
    });

    // 3. Nota musical tipo marimba/campanita en escala pentatónica
    this.tone({
      from: note,
      to: note,
      dur: rare ? 0.28 : 0.17,
      type: "triangle",
      vol: 0.12 + Math.min(combo, 10) * 0.006,
      delay: 0.012,
      attack: 0.005,
      lowpass: 3400,
    });

    // 4. Armónico brillante a partir de racha ×3 o en objetos raros
    if (combo >= 3 || rare) {
      this.tone({
        from: note * 1.5,
        to: note * 1.5,
        dur: rare ? 0.26 : 0.14,
        type: "sine",
        vol: rare ? 0.085 : 0.055,
        delay: 0.032,
        attack: 0.005,
      });
    }
    if (rare) {
      this.tone({
        from: note * 2,
        to: note * 2,
        dur: 0.3,
        type: "sine",
        vol: 0.075,
        delay: 0.065,
        attack: 0.006,
      });
    }

    // 5. Chispa húmeda muy corta
    this.noise({
      dur: 0.065,
      vol: 0.048,
      filter: "bandpass",
      from: 1300 + combo * 60,
      to: 520,
      q: 2.2,
    });
  }

  /** Esquive al límite ("¡POR UN PELO!"): brillo ascendente satisfactorio. */
  nearMiss(): void {
    this.tone({ from: 659.25, to: 987.77, dur: 0.11, type: "sine", vol: 0.11, attack: 0.004 });
    this.tone({
      from: 1318.51,
      to: 1567.98,
      dur: 0.18,
      type: "triangle",
      vol: 0.09,
      delay: 0.055,
      attack: 0.005,
    });
    this.noise({
      dur: 0.11,
      vol: 0.055,
      filter: "bandpass",
      from: 1600,
      to: 3600,
      q: 1.5,
    });
  }

  /** Activación de Modo Frenesí ("¡CHICLE FURIOSO!"). */
  feverStart(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((freq, i) => {
      this.tone({
        from: freq,
        to: freq * 1.01,
        dur: 0.34,
        type: "triangle",
        vol: 0.11,
        delay: i * 0.045,
        attack: 0.006,
      });
      this.tone({
        from: freq / 2,
        to: freq / 2,
        dur: 0.28,
        type: "sine",
        vol: 0.075,
        delay: i * 0.045,
      });
    });
    this.noise({
      dur: 0.36,
      vol: 0.09,
      filter: "bandpass",
      from: 420,
      to: 3800,
      q: 1.0,
    });
  }

  /** Alerta energética de Hora Pico (últimos 15 s). */
  rushHour(): void {
    [783.99, 1046.5, 1318.51].forEach((f, i) => {
      this.tone({
        from: f,
        to: f,
        dur: 0.22,
        type: "triangle",
        vol: 0.1,
        delay: i * 0.075,
      });
    });
  }

  /** Recoger un power-up especial. */
  powerup(kind: "menta" | "iman" | "burbuja"): void {
    if (kind === "menta") {
      // Destello helado cristalino
      [1046.5, 1318.51, 1567.98, 2093.0].forEach((f, i) => {
        this.tone({
          from: f,
          to: f,
          dur: 0.24,
          type: "sine",
          vol: 0.095,
          delay: i * 0.045,
        });
      });
      this.noise({ dur: 0.2, vol: 0.06, filter: "highpass", from: 2600, to: 4200 });
    } else if (kind === "iman") {
      // Pulso magnético ascendente
      this.tone({ from: 220, to: 660, dur: 0.26, type: "triangle", vol: 0.12 });
      this.tone({ from: 440, to: 1320, dur: 0.26, type: "sine", vol: 0.085, delay: 0.04 });
    } else {
      // Bomba burbuja: inflado + POP masivo
      this.tone({ from: 180, to: 620, dur: 0.12, type: "sine", vol: 0.14 });
      this.tone({ from: 130, to: 42, dur: 0.28, type: "sine", vol: 0.24, delay: 0.09, attack: 0.003 });
      this.tone({ from: 880, to: 1760, dur: 0.18, type: "triangle", vol: 0.11, delay: 0.1 });
      this.noise({
        dur: 0.22,
        vol: 0.16,
        filter: "bandpass",
        from: 1800,
        to: 320,
        q: 1.1,
        delay: 0.09,
      });
    }
  }

  /** Campanita brillante de moneda / enganche a la suela / compra. */
  coin(): void {
    this.tone({ from: 1046.5, to: 1046.5, dur: 0.2, type: "triangle", vol: 0.11 });
    this.tone({
      from: 1567.98,
      to: 1567.98,
      dur: 0.3,
      type: "sine",
      vol: 0.1,
      delay: 0.06,
    });
    this.tone({
      from: 2093.0,
      to: 2093.0,
      dur: 0.22,
      type: "sine",
      vol: 0.06,
      delay: 0.11,
    });
  }

  /** "Pop" corto de interfaz. */
  pop(): void {
    this.tone({ from: 380, to: 840, dur: 0.068, type: "sine", vol: 0.095 });
    this.noise({ dur: 0.04, vol: 0.03, filter: "highpass", from: 1600, to: 2800 });
  }

  uiClick(): void {
    this.tone({ from: 540, to: 720, dur: 0.052, type: "triangle", vol: 0.07 });
  }

  uiBack(): void {
    this.tone({ from: 420, to: 290, dur: 0.065, type: "triangle", vol: 0.06 });
  }

  /** Subida de nivel: arpegio mayor 9 con chispa triunfal. */
  levelUp(): void {
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((freq, index) => {
      this.tone({
        from: freq,
        to: freq,
        dur: 0.26,
        type: "triangle",
        vol: 0.11,
        delay: index * 0.06,
      });
      this.tone({
        from: freq / 2,
        to: freq / 2,
        dur: 0.22,
        type: "sine",
        vol: 0.065,
        delay: index * 0.06,
      });
    });
    this.noise({
      dur: 0.3,
      vol: 0.055,
      filter: "bandpass",
      from: 700,
      to: 3200,
      q: 0.9,
      delay: 0.04,
    });
  }

  /** Alerta del tenis: dos pulsos graves limpios (menos ásperos, más tensos). */
  sneakerAlarm(): void {
    for (let i = 0; i < 2; i += 1) {
      this.tone({
        from: 112,
        to: 68,
        dur: 0.24,
        type: "triangle",
        vol: 0.14,
        delay: i * 0.36,
        attack: 0.015,
        lowpass: 340,
      });
      this.tone({
        from: 56,
        to: 42,
        dur: 0.3,
        type: "sine",
        vol: 0.18,
        delay: i * 0.36,
        attack: 0.012,
      });
    }
  }

  /** Impacto de pisada con sub-bajo contundente. */
  stomp(): void {
    this.tone({
      from: 128,
      to: 34,
      dur: 0.34,
      type: "sine",
      vol: 0.34,
      attack: 0.004,
    });
    this.tone({
      from: 190,
      to: 58,
      dur: 0.14,
      type: "triangle",
      vol: 0.13,
      attack: 0.003,
      lowpass: 480,
    });
    this.noise({
      dur: 0.28,
      vol: 0.22,
      filter: "lowpass",
      from: 860,
      to: 110,
      q: 0.7,
    });
  }

  /** Golpe / daño: splat elástico con caída grave (no zumbido feo). */
  hurt(): void {
    this.tone({
      from: 260,
      to: 68,
      dur: 0.26,
      type: "triangle",
      vol: 0.18,
      lowpass: 720,
    });
    this.tone({
      from: 165,
      to: 52,
      dur: 0.32,
      type: "sine",
      vol: 0.2,
      delay: 0.02,
    });
    this.noise({
      dur: 0.18,
      vol: 0.13,
      filter: "bandpass",
      from: 1100,
      to: 240,
      q: 1.4,
    });
  }

  /** Dash "Estirar": boing elástico + whoosh enérgico. */
  dash(): void {
    this.tone({
      from: 180,
      to: 620,
      dur: 0.17,
      type: "sine",
      vol: 0.15,
      attack: 0.008,
    });
    this.tone({
      from: 620,
      to: 340,
      dur: 0.12,
      type: "triangle",
      vol: 0.075,
      delay: 0.09,
    });
    this.noise({
      dur: 0.2,
      vol: 0.13,
      filter: "bandpass",
      from: 620,
      to: 2900,
      q: 1.0,
      attack: 0.015,
    });
  }

  /** Deslizamiento metálico limpio de la espátula. */
  spatula(): void {
    this.noise({
      dur: 0.34,
      vol: 0.07,
      filter: "bandpass",
      from: 2000,
      to: 620,
      q: 2.2,
      attack: 0.03,
    });
    this.tone({
      from: 560,
      to: 420,
      dur: 0.22,
      type: "sine",
      vol: 0.04,
      delay: 0.04,
    });
  }

  /** Salpicadura al entrar a un charco. */
  splash(): void {
    this.noise({
      dur: 0.24,
      vol: 0.13,
      filter: "lowpass",
      from: 1650,
      to: 360,
      q: 1.2,
      attack: 0.012,
    });
    this.tone({
      from: 280,
      to: 105,
      dur: 0.18,
      type: "sine",
      vol: 0.095,
    });
  }

  /** Campanita de dúo para compras. */
  purchase(): void {
    this.coin();
    this.tone({
      from: 659.25,
      to: 1046.5,
      dur: 0.22,
      type: "triangle",
      vol: 0.085,
      delay: 0.14,
    });
  }

  /** Jingle de fin de ronda. */
  roundEnd(success: boolean): void {
    const notes = success
      ? [523.25, 659.25, 783.99, 1046.5]
      : [440.0, 392.0, 329.63, 261.63];
    notes.forEach((freq, index) => {
      this.tone({
        from: freq,
        to: freq,
        dur: 0.3,
        type: "triangle",
        vol: 0.1,
        delay: index * 0.11,
      });
      this.tone({
        from: freq / 2,
        to: freq / 2,
        dur: 0.3,
        type: "sine",
        vol: 0.065,
        delay: index * 0.11,
      });
    });
  }

  // ------------------------------------------------------- música adaptativa

  startMusic(): void {
    this.musicPlaying = true;
    this.musicStep = 0;
    if (!this.ctx || !this.musicBus) return;
    this.beginMusicScheduler();
  }

  stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicTimer !== null && typeof window !== "undefined") {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  setMusicState(next: MusicIntensity): void {
    this.intensity = next;
  }

  private beginMusicScheduler(): void {
    if (typeof window === "undefined" || !this.ctx) return;
    if (this.musicTimer !== null) return;
    this.nextNoteTime = this.ctx.currentTime + 0.06;
    this.musicTimer = window.setInterval(() => {
      this.scheduleMusicAhead();
    }, 60);
  }

  private scheduleMusicAhead(): void {
    if (!this.musicPlaying || !this.ctx || !this.musicBus || this.muted) return;
    if (this.ctx.state !== "running") return;

    const bpm =
      this.intensity.fever
        ? 136
        : this.intensity.rushHour
          ? 130
          : 116 + Math.min(8, (this.intensity.level - 1) * 2.5);
    const stepDur = 60 / bpm / 4; // semicorchea

    while (this.nextNoteTime < this.ctx.currentTime + 0.16) {
      this.playMusicStep(this.musicStep, this.nextNoteTime, stepDur);
      this.nextNoteTime += stepDur;
      this.musicStep = (this.musicStep + 1) % 16;
    }
  }

  private playMusicStep(step: number, time: number, stepDur: number): void {
    if (!this.ctx || !this.musicBus) return;
    const delay = Math.max(0, time - this.ctx.currentTime);
    const { level, combo, fever, rushHour } = this.intensity;
    const energized = fever || rushHour;

    // 1. Bombo suave en tiempos fuertes (0, 4, 8, 12 + síncopa en 14 si hay energía)
    if (step % 4 === 0 || (energized && step === 14)) {
      this.tone(
        {
          from: 115,
          to: 44,
          dur: 0.11,
          type: "sine",
          vol: energized ? 0.22 : 0.17,
          delay,
          attack: 0.004,
        },
        this.musicBus,
      );
    }

    // 2. Palmada / caja ligera en 4 y 12
    if (step === 4 || step === 12) {
      this.noise(
        {
          dur: 0.075,
          vol: energized ? 0.095 : 0.068,
          delay,
          filter: "bandpass",
          from: 1450,
          to: 920,
          q: 1.2,
          attack: 0.003,
        },
        this.musicBus,
      );
    }

    // 3. Hi-hat en contratiempo cuando nivel >= 2, combo >= 3 o energía alta
    if (level >= 2 || combo >= 3 || energized) {
      const hitHat = energized ? step % 2 === 0 : step % 4 === 2;
      if (hitHat) {
        this.noise(
          {
            dur: step % 4 === 2 ? 0.045 : 0.028,
            vol: step % 4 === 2 ? 0.052 : 0.032,
            delay,
            filter: "highpass",
            from: 5200,
            to: 7200,
            q: 0.8,
            attack: 0.002,
          },
          this.musicBus,
        );
      }
    }

    // 4. Línea de bajo cálida con filtro paso-bajo
    const bassFreq = BASS_PATTERN[step];
    if (bassFreq > 0) {
      this.tone(
        {
          from: bassFreq,
          to: bassFreq,
          dur: stepDur * 1.45,
          type: "triangle",
          vol: energized ? 0.145 : 0.12,
          delay,
          attack: 0.008,
          lowpass: energized ? 680 : 480,
          q: 1.2,
        },
        this.musicBus,
      );
    }

    // 5. Arpegio chispeante en Frenesí o Hora Pico (o racha >= 6)
    if (energized || combo >= 6) {
      if (fever || step % 2 === 0) {
        const arpFreq = ARP_PATTERN[step];
        this.tone(
          {
            from: arpFreq,
            to: arpFreq,
            dur: stepDur * 1.2,
            type: "sine",
            vol: fever ? 0.075 : 0.048,
            delay,
            attack: 0.006,
          },
          this.musicBus,
        );
      }
    }
  }

  // ------------------------------------------------------------ sizzle loop

  private ensureSizzle(): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer) return;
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
      gain.connect(this.sfxBus);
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

  /** Corta los loops sin destruir el AudioContext (pausa / fin de ronda). */
  silenceLoop(): void {
    this.sizzleWanted = false;
    this.stopMusic();
    if (!this.ctx || !this.sizzle) return;
    const now = this.ctx.currentTime;
    this.sizzle.gain.gain.cancelScheduledValues(now);
    this.sizzle.gain.gain.setTargetAtTime(0.0001, now, 0.04);
  }
}

/** Instancia única compartida por la UI y el motor. */
export const audio = new AudioEngine();
