// Helper for retro 8-bit audio synthesis using Web Audio API

class AudioSynth {
  private ctx: AudioContext | null = null;
  private bgmInterval: any = null;
  private currentBgmNodes: { oscs: OscillatorNode[]; gain: GainNode }[] = [];
  public isMuted: boolean = false;
  private currentTheme: "none" | "map" | "battle" = "none";

  private initCtx() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  public toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.stopAllBgm();
    } else {
      // Resume current BGM
      if (this.currentTheme === "map") {
        this.playBgmMap();
      } else if (this.currentTheme === "battle") {
        this.playBgmBattle();
      }
    }
    return this.isMuted;
  }

  private createGain(duration: number, startVolume: number = 0.1, stopVol: number = 0) {
    const ctx = this.initCtx();
    if (!ctx || this.isMuted) return null;
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(startVolume, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(Math.max(0.0001, stopVol), ctx.currentTime + duration);
    gainNode.connect(ctx.destination);
    return gainNode;
  }

  // Play a simple retro note
  public playNote(freq: number, duration: number, type: OscillatorType = "square", volume: number = 0.05) {
    const ctx = this.initCtx();
    if (!ctx || this.isMuted) return;

    try {
      const osc = ctx.createOscillator();
      const gain = this.createGain(duration, volume, 0.0001);
      if (!gain) return;

      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.connect(gain);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      console.warn("Audio note play failed", e);
    }
  }

  // SFX: Attack Impact
  public playSfxAttack() {
    this.playNote(150, 0.1, "sawtooth", 0.1);
    setTimeout(() => {
      this.playNote(80, 0.15, "triangle", 0.15);
    }, 70);
  }

  // SFX: Critical Attack Impact
  public playSfxCrit() {
    this.playNote(300, 0.05, "sawtooth", 0.15);
    setTimeout(() => {
      this.playNote(180, 0.1, "sawtooth", 0.15);
    }, 45);
    setTimeout(() => {
      this.playNote(90, 0.2, "triangle", 0.2);
    }, 90);
  }

  // SFX: Chest Opening Action
  public playSfxChestOpen() {
    const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playNote(freq, 0.15, "square", 0.08);
      }, idx * 100);
    });
  }

  // SFX: Level Up Jingle
  public playSfxLevelUp() {
    const notes = [349.23, 440.00, 523.25, 587.33, 698.46, 880.00]; // F4, A4, C5, D5, F5, A5
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playNote(freq, idx === 5 ? 0.4 : 0.12, "triangle", 0.08);
      }, idx * 80);
    });
  }

  // SFX: Gashapon Roll Tension
  public playSfxGachaRoll() {
    let t = 0;
    for (let i = 0; i < 12; i++) {
      const pitch = 200 + i * 50;
      setTimeout(() => {
        this.playNote(pitch, 0.06, "square", 0.05);
      }, t);
      t += 80;
    }
    setTimeout(() => {
      // Big impact
      this.playNote(659.25, 0.15, "sawtooth", 0.1); // E5
      this.playNote(783.99, 0.3, "square", 0.1); // G5
    }, t);
  }

  // SFX: UI Select Blip
  public playSfxClick() {
    this.playNote(600, 0.05, "sine", 0.08);
  }

  // SFX: Flee Battle
  public playSfxFlee() {
    this.playNote(400, 0.08, "triangle", 0.08);
    setTimeout(() => this.playNote(300, 0.08, "triangle", 0.08), 80);
    setTimeout(() => this.playNote(200, 0.12, "triangle", 0.08), 160);
  }

  // SFX: Recover HP
  public playSfxHeal() {
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playNote(freq, 0.2, "sine", 0.06);
      }, idx * 60);
    });
  }

  public stopAllBgm() {
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
    this.currentBgmNodes.forEach(nodeGroup => {
      try {
        nodeGroup.oscs.forEach(osc => osc.stop());
      } catch (e) {}
    });
    this.currentBgmNodes = [];
  }

  // Loop a melody in the background
  public playBgmMap() {
    this.currentTheme = "map";
    this.stopAllBgm();
    const ctx = this.initCtx();
    if (!ctx || this.isMuted) return;

    // Sweet GBA world melody (arpeggios on C-Am-F-G loop)
    const chords = [
      [261.63, 329.63, 392.00], // C
      [220.00, 261.63, 329.63], // Am
      [174.61, 220.00, 261.63], // F
      [196.00, 246.94, 293.66], // G
    ];

    let measure = 0;
    const playMeasure = () => {
      const activeChord = chords[measure % chords.length];
      // Play 4 notes in a custom retro sequence
      const pattern = [0, 1, 2, 1];
      pattern.forEach((noteIdx, tickIdx) => {
        const freq = activeChord[noteIdx];
        setTimeout(() => {
          if (this.currentTheme === "map" && !this.isMuted) {
            this.playNote(freq, 0.2, "triangle", 0.03);
          }
        }, tickIdx * 250);
      });
      measure++;
    };

    playMeasure();
    this.bgmInterval = setInterval(playMeasure, 1000);
  }

  public playBgmBattle() {
    this.currentTheme = "battle";
    this.stopAllBgm();
    const ctx = this.initCtx();
    if (!ctx || this.isMuted) return;

    // Fast-paced dramatic battle progression (D minor style bassline)
    const bassline = [146.83, 146.83, 174.61, 196.00, 146.83, 146.83, 220.00, 196.00]; // D, D, F, G, D, D, A, G
    let beat = 0;
    const playBeat = () => {
      const idx = beat % bassline.length;
      const freq = bassline[idx];
      
      // Accent oscillator
      if (this.currentTheme === "battle" && !this.isMuted) {
        // Base note
        this.playNote(freq, 0.15, "sawtooth", 0.04);
        
        // High melody note on beat bounds
        if (beat % 4 === 0) {
          this.playNote(freq * 2, 0.25, "square", 0.02);
        } else if (beat % 4 === 2) {
          const melody = [293.66, 349.23, 392.00, 440.00];
          const melFreq = melody[Math.floor(Math.random() * melody.length)];
          this.playNote(melFreq, 0.15, "square", 0.015);
        }
      }
      beat++;
    };

    playBeat();
    this.bgmInterval = setInterval(playBeat, 200);
  }
}

export const synth = new AudioSynth();
