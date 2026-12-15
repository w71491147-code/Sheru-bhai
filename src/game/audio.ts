import { RadioStationId, VehicleType, WeaponId } from './types';

/**
 * 100% Procedural Web Audio API synthesizer for Sheru Bhai.
 * Features 3 switchable Desi / Hip-Hop radio stations, gunfire & RPG explosions,
 * baseball bat smack, engine RPM acceleration, tire drift screech, helicopter rotor,
 * police sirens, lion roar, and mission fanfare.
 */
export class SheruAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private station: RadioStationId = 'off';
  private beatTimer: number | null = null;
  private beatStep = 0;

  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

  private rotorOsc: OscillatorNode | null = null;
  private rotorLfo: OscillatorNode | null = null;
  private rotorLfoGain: GainNode | null = null;
  private rotorGain: GainNode | null = null;

  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  private screechOsc: OscillatorNode | null = null;
  private screechGain: GainNode | null = null;

  public isMuted(): boolean {
    return this.muted;
  }

  public getStation(): RadioStationId {
    return this.station;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && muted) {
      const now = this.ctx.currentTime;
      this.engineGain?.gain.setTargetAtTime(0, now, 0.05);
      this.rotorGain?.gain.setTargetAtTime(0, now, 0.05);
      this.sirenGain?.gain.setTargetAtTime(0, now, 0.05);
      this.screechGain?.gain.setTargetAtTime(0, now, 0.05);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public setRadioStation(station: RadioStationId): void {
    this.unlock();
    this.station = station;
    this.stopRadio();
    if (station !== 'off') {
      this.startRadio(station);
    }
  }

  public cycleRadioStation(): RadioStationId {
    const order: RadioStationId[] = ['off', 'vice_synth', 'royal_bass', 'gully_trap', 'sunset_cruise'];
    const next = order[(order.indexOf(this.station) + 1) % order.length];
    this.setRadioStation(next);
    return next;
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.initContinuousLoops();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private initContinuousLoops(): void {
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    this.engineOsc = osc;
    this.engineFilter = filter;
    this.engineGain = gain;

    const rOsc = this.ctx.createOscillator();
    rOsc.type = 'triangle';
    rOsc.frequency.value = 46;
    const rFilter = this.ctx.createBiquadFilter();
    rFilter.type = 'lowpass';
    rFilter.frequency.value = 180;
    const rGain = this.ctx.createGain();
    rGain.gain.value = 0;
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 11;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.038;
    lfo.connect(lfoGain);
    lfoGain.connect(rGain.gain);
    rOsc.connect(rFilter);
    rFilter.connect(rGain);
    rGain.connect(this.ctx.destination);
    rOsc.start();
    lfo.start();
    this.rotorOsc = rOsc;
    this.rotorLfo = lfo;
    this.rotorLfoGain = lfoGain;
    this.rotorGain = rGain;

    const sOsc = this.ctx.createOscillator();
    sOsc.type = 'triangle';
    sOsc.frequency.value = 680;
    const sFilter = this.ctx.createBiquadFilter();
    sFilter.type = 'bandpass';
    sFilter.frequency.value = 920;
    sFilter.Q.value = 2.0;
    const sGain = this.ctx.createGain();
    sGain.gain.value = 0;
    sOsc.connect(sFilter);
    sFilter.connect(sGain);
    sGain.connect(this.ctx.destination);
    sOsc.start();
    this.sirenOsc = sOsc;
    this.sirenGain = sGain;

    const tOsc = this.ctx.createOscillator();
    tOsc.type = 'sawtooth';
    tOsc.frequency.value = 920;
    const tFilter = this.ctx.createBiquadFilter();
    tFilter.type = 'bandpass';
    tFilter.frequency.value = 1480;
    tFilter.Q.value = 6.5;
    const tGain = this.ctx.createGain();
    tGain.gain.value = 0;
    tOsc.connect(tFilter);
    tFilter.connect(tGain);
    tGain.connect(this.ctx.destination);
    tOsc.start();
    this.screechOsc = tOsc;
    this.screechGain = tGain;
  }

  private startRadio(station: RadioStationId): void {
    this.beatStep = 0;
    const stepMs =
      station === 'gully_trap'
        ? 114
        : station === 'vice_synth'
          ? 126
          : station === 'sunset_cruise'
            ? 158
            : 138;

    const royalScale = [146.83, 164.81, 174.61, 220.0, 174.61, 164.81, 146.83, 130.81];
    const trapBass = [55, 55, 65.41, 55, 73.42, 65.41, 49.0, 55];
    const chillChords = [220, 261.63, 329.63, 293.66];
    const viceBass = [65.41, 65.41, 77.78, 77.78, 87.31, 87.31, 73.42, 65.41];
    const viceArp = [261.63, 311.13, 392.0, 523.25, 392.0, 311.13, 349.23, 466.16];

    this.beatTimer = window.setInterval(() => {
      if (!this.ctx || this.muted || this.station === 'off' || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const s = this.beatStep % 16;

      if (station === 'vice_synth') {
        // Vice 80s Wave FM: Driving retro synthwave bass + neon arpeggio + gated 80s snare
        if (s === 0 || s === 4 || s === 8 || s === 12) {
          this.playDrumKick(now, 108, 0.095);
        }
        if (s === 4 || s === 12) {
          this.playSnareSnap(now, 420, 0.068);
        }
        if (s % 2 === 1) {
          this.playHatTick(now, 0.02);
        }
        const barIdx = Math.floor(this.beatStep / 8) % viceBass.length;
        this.playSynthPluck(now, viceBass[barIdx], 0.042, 'sawtooth');
        if (s % 2 === 0) {
          this.playSynthPluck(now, viceArp[(s / 2) % viceArp.length], 0.024, 'triangle');
        }
        if (s === 0 || s === 8) {
          this.playWarmPad(now, viceBass[barIdx] * 4, 0.022);
        }
      } else if (station === 'royal_bass') {
        // Station 1: Royal Bass FM (Dhol + Tumbi Swagger)
        if (s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14) {
          this.playDrumKick(now, s === 0 || s === 8 ? 115 : 88, 0.1);
        }
        if (s === 4 || s === 12) this.playSnareSnap(now, 340, 0.055);
        if (s % 2 === 0) {
          this.playSynthPluck(now, royalScale[(s / 2) % royalScale.length] * 2, 0.028, 'sawtooth');
        }
      } else if (station === 'gully_trap') {
        // Station 2: Gully Trap 808 (Hard Hip-Hop 808 glides + rapid hi-hat ticks)
        if (s === 0 || s === 6 || s === 10) {
          this.play808Sub(now, trapBass[(s / 2) % trapBass.length]);
        }
        if (s === 4 || s === 12) this.playSnareSnap(now, 520, 0.07);
        // Rapid trap hi-hat pulse
        if (s % 2 === 0 || s === 15 || s === 7) {
          this.playHatTick(now, s === 15 ? 0.032 : 0.018);
        }
        if (s === 0 || s === 3 || s === 8 || s === 11) {
          this.playSynthPluck(now, royalScale[s % royalScale.length] * 2.5, 0.022, 'square');
        }
      } else if (station === 'sunset_cruise') {
        // Station 3: Sunset Cruise FM (Smooth chilled Bollywood lo-fi synth)
        if (s === 0 || s === 10) this.playDrumKick(now, 84, 0.075);
        if (s === 4 || s === 12) this.playSnareSnap(now, 260, 0.035);
        if (s % 4 === 0) {
          const root = chillChords[(this.beatStep / 4) % chillChords.length | 0];
          this.playWarmPad(now, root, 0.026);
          this.playWarmPad(now, root * 1.5, 0.018);
        }
      }

      this.beatStep++;
    }, stepMs);
  }

  private playDrumKick(now: number, startFreq: number, vol: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.11);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  private play808Sub(now: number, freq: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.35, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.08);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  private playSnareSnap(now: number, freq: number, vol: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.06);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  private playHatTick(now: number, vol: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 6200;
    f.type = 'highpass';
    f.frequency.value = 5000;
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    osc.connect(f);
    f.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  private playSynthPluck(now: number, freq: number, vol: number, type: OscillatorType): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(1400, now);
    f.frequency.exponentialRampToValueAtTime(340, now + 0.12);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(f);
    f.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  private playWarmPad(now: number, freq: number, vol: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    f.type = 'lowpass';
    f.frequency.value = 750;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
    osc.connect(f);
    f.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  private stopRadio(): void {
    if (this.beatTimer !== null) {
      window.clearInterval(this.beatTimer);
      this.beatTimer = null;
    }
  }

  public updateContinuousAudio(
    mode: 'foot' | VehicleType,
    speedNorm: number,
    boosting: boolean,
    drifting: boolean,
    policeProximity: number,
    elapsed: number,
  ): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    if (this.muted) {
      this.engineGain?.gain.setTargetAtTime(0, now, 0.06);
      this.rotorGain?.gain.setTargetAtTime(0, now, 0.06);
      this.sirenGain?.gain.setTargetAtTime(0, now, 0.06);
      this.screechGain?.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    if (this.sirenOsc && this.sirenGain) {
      if (policeProximity > 0.02) {
        const wail = 640 + Math.sin(elapsed * 5.2) * 260;
        this.sirenOsc.frequency.setTargetAtTime(wail, now, 0.04);
        this.sirenGain.gain.setTargetAtTime(policeProximity * 0.045, now, 0.08);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.1);
      }
    }

    if (this.screechOsc && this.screechGain) {
      if (drifting && mode !== 'foot' && mode !== 'helicopter') {
        this.screechOsc.frequency.setTargetAtTime(980 + speedNorm * 260, now, 0.04);
        this.screechGain.gain.setTargetAtTime(0.036, now, 0.05);
      } else {
        this.screechGain.gain.setTargetAtTime(0, now, 0.06);
      }
    }

    if (mode === 'foot') {
      this.engineGain?.gain.setTargetAtTime(0, now, 0.08);
      this.rotorGain?.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    if (mode === 'helicopter') {
      this.engineGain?.gain.setTargetAtTime(0, now, 0.08);
      if (this.rotorOsc && this.rotorLfo && this.rotorGain && this.rotorLfoGain) {
        this.rotorOsc.frequency.setTargetAtTime(48 + speedNorm * 28, now, 0.1);
        this.rotorLfo.frequency.setTargetAtTime(10 + speedNorm * 8, now, 0.1);
        this.rotorGain.gain.setTargetAtTime(0.06 + speedNorm * 0.028, now, 0.12);
        this.rotorLfoGain.gain.setTargetAtTime(0.034, now, 0.12);
      }
    } else {
      this.rotorGain?.gain.setTargetAtTime(0, now, 0.08);
      if (this.engineOsc && this.engineFilter && this.engineGain) {
        const baseFreq = mode === 'bike' ? 92 : mode === 'supercar' ? 68 : mode === 'suv' ? 46 : 56;
        const range = mode === 'bike' ? 215 : mode === 'supercar' ? 155 : 95;
        const targetFreq = baseFreq + speedNorm * range + (boosting ? 52 : 0);
        this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
        this.engineFilter.frequency.setTargetAtTime(
          240 + speedNorm * 680 + (boosting ? 420 : 0),
          now,
          0.07,
        );
        this.engineGain.gain.setTargetAtTime(
          0.04 + speedNorm * 0.045 + (boosting ? 0.024 : 0),
          now,
          0.07,
        );
      }
    }
  }

  public playWeaponFire(weapon: WeaponId, hitTarget = false): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (weapon === 'fists' || weapon === 'bat') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = weapon === 'bat' ? 'square' : hitTarget ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(weapon === 'bat' ? (hitTarget ? 320 : 210) : hitTarget ? 160 : 280, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.13);
      g.gain.setValueAtTime(hitTarget ? 0.17 : 0.07, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
      return;
    }

    if (weapon === 'pistol' || weapon === 'rifle') {
      // Sharp gunshot crack + low punch
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(weapon === 'pistol' ? 420 : 540, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.09);
      filter.type = 'bandpass';
      filter.frequency.value = weapon === 'pistol' ? 1100 : 1450;
      g.gain.setValueAtTime(weapon === 'pistol' ? 0.15 : 0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
      return;
    }

    if (weapon === 'rpg') {
      // Rocket launch whoosh
      const osc = this.ctx.createOscillator();
      const f = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.25);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.55);
      f.type = 'lowpass';
      f.frequency.value = 650;
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(f);
      f.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.6);
    }
  }

  public playExplosion(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.65);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(580, now);
    f.frequency.exponentialRampToValueAtTime(90, now + 0.65);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    sub.connect(f);
    f.connect(g);
    g.connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + 0.75);
  }

  public playCrash(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.22);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playCashPickup(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [880, 1174.66, 1567.98].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      gain.gain.setValueAtTime(0.001, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.055 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.24);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.26);
    });
  }

  public playLionRoar(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(165, now);
    osc1.frequency.exponentialRampToValueAtTime(72, now + 0.65);
    osc2.frequency.setValueAtTime(92, now);
    osc2.frequency.exponentialRampToValueAtTime(44, now + 0.7);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(190, now + 0.65);
    filter.Q.value = 2.4;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.8);
    osc2.stop(now + 0.8);
  }

  public playJump(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.14);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playEnterVehicle(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(65, now);
    osc.frequency.exponentialRampToValueAtTime(155, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(78, now + 0.36);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playMissionComplete(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.11, now + idx * 0.08 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.55);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.6);
    });
  }

  public playCheckpoint(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [659.25, 987.77].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.09, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.25);
    });
  }

  public playFootstep(sprinting: boolean): void {
    if (this.muted) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = sprinting ? 128 + Math.random() * 24 : 96 + Math.random() * 18;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.055);
    filter.type = 'lowpass';
    filter.frequency.value = sprinting ? 520 : 340;
    const vol = sprinting ? 0.045 : 0.026;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public dispose(): void {
    this.stopRadio();
    try {
      this.engineOsc?.stop();
      this.rotorOsc?.stop();
      this.rotorLfo?.stop();
      this.sirenOsc?.stop();
      this.screechOsc?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore already stopped audio nodes
    }
    this.ctx = null;
  }
}
