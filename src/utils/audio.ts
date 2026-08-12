class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  // Wind noise nodes
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  // Spin whoosh node
  private spinGain: GainNode | null = null;
  private spinFilter: BiquadFilterNode | null = null;
  private spinOsc: OscillatorNode | null = null;

  // Last sound trigger timestamp
  private lastClackTime: number = 0;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      if (this.windGain) this.windGain.gain.setValueAtTime(0, this.ctx?.currentTime || 0);
      if (this.spinGain) this.spinGain.gain.setValueAtTime(0, this.ctx?.currentTime || 0);
    }
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  // Play interface click
  public playClick() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(500, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, this.ctx.currentTime + 0.05);

      gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.05);
    } catch {
      // ignore audio errors
    }
  }

  // Play achievement / quest completed chime
  public playChime() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();

        osc.type = 'triangle';
        osc.frequency.value = freq;

        const startTime = this.ctx!.currentTime + idx * 0.1;
        gain.gain.setValueAtTime(0.2, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.4);

        osc.connect(gain);
        gain.connect(this.ctx!.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.4);
      });
    } catch {
      // ignore
    }
  }

  // Update dynamic audio according to wind speed, RPM, and wobble
  public updatePhysicsAudio(windSpeedKmH: number, rpm: number, wobbleSeverity: number) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

    // 1. Wind noise generator
    if (!this.windGain) {
      try {
        const bufferSize = this.ctx.sampleRate * 2;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }

        const whiteNoise = this.ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        this.windFilter = this.ctx.createBiquadFilter();
        this.windFilter.type = 'lowpass';
        this.windFilter.frequency.value = 200;

        this.windGain = this.ctx.createGain();
        this.windGain.gain.value = 0;

        whiteNoise.connect(this.windFilter);
        this.windFilter.connect(this.windGain);
        this.windGain.connect(this.ctx.destination);

        whiteNoise.start();
      } catch {
        // ignore
      }
    }

    if (this.windGain && this.windFilter) {
      const targetWindGain = Math.min(0.12, (windSpeedKmH / 100) * 0.12);
      const targetCutoff = 150 + windSpeedKmH * 8;

      this.windGain.gain.setTargetAtTime(targetWindGain, now, 0.2);
      this.windFilter.frequency.setTargetAtTime(targetCutoff, now, 0.2);
    }

    // 2. Wobble clack sound when rotating and unbalanced
    if (wobbleSeverity > 0.12 && rpm > 8) {
      const clackInterval = 60 / (rpm * 2); // twice per revolution or per wobble peak
      if (now - this.lastClackTime > clackInterval) {
        this.lastClackTime = now;
        this.playClackSound(wobbleSeverity);
      }
    }
  }

  private playClackSound(severity: number) {
    if (this.isMuted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(140 + Math.random() * 40, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.08);

      const vol = Math.min(0.25, severity * 0.25);
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.08);
    } catch {
      // ignore
    }
  }
}

export const soundEngine = new SoundEngine();
