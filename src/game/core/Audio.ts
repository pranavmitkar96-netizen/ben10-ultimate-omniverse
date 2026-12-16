// Fully procedural audio — no external files, works offline in the APK.
export type Sfx =
  | 'ui'
  | 'hit'
  | 'heavy'
  | 'jump'
  | 'transform'
  | 'ability'
  | 'pickup'
  | 'levelup'
  | 'hurt'
  | 'death'
  | 'mission'
  | 'achievement'
  | 'boss'
  | 'dialogue'
  | 'block'
  | 'dodge';

export class AudioSystem {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private step = 0;
  private noiseBuffer: AudioBuffer | null = null;
  private started = false;
  sfxVolume = 0.8;
  musicVolume = 0.35;
  muted = false;

  init() {
    if (this.started) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.master);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume * 0.5;
      this.musicGain.connect(this.master);
      this.noiseBuffer = this.makeNoise();
      this.started = true;
      this.startMusic();
    } catch {
      this.started = false;
    }
  }

  resume() {
    if (!this.ctx) this.init();
    if (this.ctx?.state === 'suspended') void this.ctx.resume();
  }

  setVolumes(sfx: number, music: number) {
    this.sfxVolume = sfx;
    this.musicVolume = music;
    if (this.sfxGain && this.ctx) this.sfxGain.gain.value = this.muted ? 0 : sfx;
    if (this.musicGain && this.ctx) this.musicGain.gain.value = this.muted ? 0 : music * 0.5;
  }

  setMuted(m: boolean) {
    this.muted = m;
    this.setVolumes(this.sfxVolume, this.musicVolume);
  }

  private makeNoise() {
    if (!this.ctx) return null;
    const len = this.ctx.sampleRate * 1;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, slideTo?: number, delay = 0) {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  private noise(dur: number, gain: number, filterFreq: number, delay = 0, q = 1) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  play(name: Sfx) {
    if (!this.started || !this.ctx) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    switch (name) {
      case 'ui':
        this.tone(660, 0.08, 'sine', 0.08, 880);
        break;
      case 'hit':
        this.noise(0.09, 0.22, 900, 0, 0.8);
        this.tone(150, 0.08, 'square', 0.1, 70);
        break;
      case 'heavy':
        this.noise(0.22, 0.3, 300, 0, 0.6);
        this.tone(90, 0.3, 'sine', 0.25, 40);
        break;
      case 'jump':
        this.tone(220, 0.16, 'sine', 0.1, 520);
        break;
      case 'transform':
        this.tone(120, 0.7, 'sawtooth', 0.12, 900);
        this.tone(400, 0.9, 'sine', 0.1, 1600, 0.05);
        this.noise(0.8, 0.15, 2000, 0, 0.5);
        break;
      case 'ability':
        this.tone(300, 0.25, 'square', 0.09, 900);
        this.noise(0.2, 0.14, 1400);
        break;
      case 'pickup':
        this.tone(880, 0.12, 'sine', 0.12, 1320);
        this.tone(1320, 0.14, 'sine', 0.1, 1760, 0.08);
        break;
      case 'levelup':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.12, f, i * 0.09));
        break;
      case 'hurt':
        this.tone(200, 0.18, 'sawtooth', 0.12, 90);
        this.noise(0.12, 0.18, 500);
        break;
      case 'death':
        this.tone(220, 0.9, 'sawtooth', 0.15, 40);
        this.noise(0.6, 0.2, 400);
        break;
      case 'mission':
        [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.25, 'sine', 0.1, f, i * 0.1));
        break;
      case 'achievement':
        [659, 880, 1108, 1318].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.1, f, i * 0.08));
        break;
      case 'boss':
        this.tone(70, 1.2, 'sawtooth', 0.2, 45);
        this.noise(1.2, 0.18, 200, 0, 0.4);
        break;
      case 'dialogue':
        this.tone(520, 0.03, 'square', 0.03, 560);
        break;
      case 'block':
        this.noise(0.12, 0.2, 2200, 0, 2);
        this.tone(320, 0.1, 'square', 0.06, 240);
        break;
      case 'dodge':
        this.noise(0.15, 0.12, 1200, 0, 1.5);
        break;
    }
  }

  startMusic() {
    if (!this.ctx || !this.musicGain || this.musicTimer !== null) return;
    const scale = [130.81, 146.83, 174.61, 196.0, 233.08, 261.63, 293.66, 349.23];
    const bass = [65.41, 65.41, 87.31, 98.0];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted) return;
      const t = this.ctx.currentTime;
      const s = this.step++;
      if (s % 4 === 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = bass[(s / 4) % bass.length];
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.09, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(t);
        osc.stop(t + 1.7);
      }
      if (s % 2 === 0) {
        const note = scale[(s * 3 + Math.floor(s / 8)) % scale.length] * 2;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = note;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.035, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(t);
        osc.stop(t + 1);
      }
    }, 420);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const audio = new AudioSystem();
