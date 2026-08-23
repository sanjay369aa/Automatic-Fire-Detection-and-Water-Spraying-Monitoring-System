/**
 * Web Audio API synthesizer for emergency fire alarm buzzer
 */
class SoundService {
  private audioCtx: AudioContext | null = null;
  private isAlarmRunning = false;
  private oscillator: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private intervalTimer: number | null = null;
  public isMuted = false;

  private initContext() {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  public playBeep(freq = 880, durationMs = 150) {
    if (this.isMuted) return;
    try {
      this.initContext();
      if (!this.audioCtx) return;

      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);

      gain.gain.setValueAtTime(0.08, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + durationMs / 1000);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start();
      osc.stop(this.audioCtx.currentTime + durationMs / 1000);
    } catch {
      // Ignore audio permission errors
    }
  }

  public playWaterSpraySound() {
    if (this.isMuted) return;
    try {
      this.initContext();
      if (!this.audioCtx) return;

      // Generate white noise burst for water pump spraying
      const bufferSize = this.audioCtx.sampleRate * 0.4;
      const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = this.audioCtx.createBufferSource();
      whiteNoise.buffer = buffer;

      const filter = this.audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1200;

      const gain = this.audioCtx.createGain();
      gain.gain.setValueAtTime(0.05, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.4);

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(this.audioCtx.destination);

      whiteNoise.start();
    } catch {
      // Ignore
    }
  }

  public startFireAlarm() {
    if (this.isAlarmRunning || this.isMuted) return;
    try {
      this.initContext();
      if (!this.audioCtx) return;

      this.isAlarmRunning = true;
      let high = true;

      const beepLoop = () => {
        if (!this.isAlarmRunning || this.isMuted) return;
        this.playBeep(high ? 950 : 650, 220);
        high = !high;
      };

      beepLoop();
      this.intervalTimer = window.setInterval(beepLoop, 300);
    } catch {
      // Ignore
    }
  }

  public stopFireAlarm() {
    this.isAlarmRunning = false;
    if (this.intervalTimer !== null) {
      clearInterval(this.intervalTimer);
      this.intervalTimer = null;
    }
  }
}

export const soundService = new SoundService();
