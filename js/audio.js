/* ==========================================================================
   Cozy Woodland Music Box & Interactive Foley Audio (Web Audio API)
   Zero external audio files — 100% offline iPad Safari compatible.
   No TTS: musical word-tap chimes + charming woodland micro-SFX.
   ========================================================================== */

(function () {
  class WoodlandAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.warmFilter = null;
      this.isMuted = false;
      this.musicPlaying = false;
      this.stepIndex = 0;
      this.loopTimer = null;

      // Gentle pentatonic woodland music-box lullaby (F major / D minor cozy feel)
      // Frequencies in Hz; null = gentle breath/rest
      this.melody = [
        349.23, 440.00, 523.25, 440.00,  // F4 A4 C5 A4
        587.33, 523.25, 440.00, null,    // D5 C5 A4 -
        392.00, 440.00, 523.25, 587.33,  // G4 A4 C5 D5
        523.25, null,   440.00, null,    // C5 - A4 -
        698.46, 587.33, 523.25, 440.00,  // F5 D5 C5 A4
        466.16, 440.00, 392.00, null,    // Bb4 A4 G4 -
        349.23, 392.00, 440.00, 523.25,  // F4 G4 A4 C5
        440.00, 392.00, 349.23, null     // A4 G4 F4 -
      ];

      this.bass = [
        174.61, null, null, null,  // F3
        146.83, null, null, null,  // D3
        196.00, null, null, null,  // G3
        130.81, null, null, null,  // C3
        174.61, null, null, null,  // F3
        233.08, null, null, null,  // Bb3
        196.00, null, 130.81, null,// G3, C3
        174.61, null, null, null   // F3
      ];

      this.wordNotes = [392.00, 440.00, 523.25, 587.33, 659.25, 783.99];
      this.bindLifecycle();
    }

    bindLifecycle() {
      // iOS Safari suspends AudioContext when switching apps or locking screen
      const resumeSafe = () => {
        if (this.ctx && !document.hidden && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      };
      document.addEventListener('visibilitychange', resumeSafe);
      window.addEventListener('pageshow', resumeSafe);
      window.addEventListener('pointerdown', () => {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      }, { passive: true });
    }

    init() {
      if (this.ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.85;
      this.masterGain.connect(this.ctx.destination);

      // Gentle warm low-pass filter so tones sound like a wooden celesta / harp
      this.warmFilter = this.ctx.createBiquadFilter();
      this.warmFilter.type = 'lowpass';
      this.warmFilter.frequency.value = 2800;
      this.warmFilter.Q.value = 0.65;
      this.warmFilter.connect(this.masterGain);

      // Soft fairytale echo delay for music box
      this.delayNode = this.ctx.createDelay(0.6);
      this.delayNode.delayTime.value = 0.34;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.24;
      this.delayWet = this.ctx.createGain();
      this.delayWet.gain.value = 0.22;

      this.delayNode.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      this.delayNode.connect(this.delayWet);
      this.delayWet.connect(this.warmFilter);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.25;
      this.musicGain.connect(this.warmFilter);
      this.musicGain.connect(this.delayNode);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.56;
      this.sfxGain.connect(this.warmFilter);
    }

    unlock() {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setMuted(muted) {
      this.isMuted = Boolean(muted);
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.85, now, 0.06);
      }
    }

    toggleMute() {
      this.unlock();
      this.setMuted(!this.isMuted);
      if (!this.isMuted && !this.musicPlaying) {
        this.startMusic();
      }
      return this.isMuted;
    }

    playCelestaNote(freq, startTime, duration, volume, dest) {
      if (!this.ctx || !freq) return;
      const out = dest || this.musicGain;

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, startTime);

      // Soft bell overtone
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, startTime);

      const overtoneGain = this.ctx.createGain();
      overtoneGain.gain.value = 0.16;

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.022);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

      osc1.connect(gain);
      osc2.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(out);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + duration + 0.05);
      osc2.stop(startTime + duration + 0.05);
    }

    playPitchGlide(startFreq, endFreq, startTime, duration, volume, type) {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(startFreq, startTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.04);
    }

    playNoiseBurst(startTime, duration, filterFreq, volume) {
      if (!this.ctx) return;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, startTime);
      filter.Q.value = 1.2;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(startTime);
    }

    startMusic() {
      this.unlock();
      if (!this.ctx || this.musicPlaying) return;
      this.musicPlaying = true;

      const stepMs = 460; // Calm ~65 BPM storybook waltz feel
      const tick = () => {
        if (!this.musicPlaying || !this.ctx) return;
        if (!document.hidden && this.ctx.state === 'running' && !this.isMuted) {
          const now = this.ctx.currentTime + 0.02;
          const idx = this.stepIndex % this.melody.length;
          const note = this.melody[idx];
          const bassNote = this.bass[idx];

          if (note) {
            this.playCelestaNote(note, now, 1.38, 0.27, this.musicGain);
          }
          if (bassNote) {
            this.playCelestaNote(bassNote, now, 1.95, 0.17, this.musicGain);
          }
          this.stepIndex++;
        }
        this.loopTimer = window.setTimeout(tick, stepMs);
      };

      tick();
    }

    stopMusic() {
      this.musicPlaying = false;
      if (this.loopTimer) {
        clearTimeout(this.loopTimer);
        this.loopTimer = null;
      }
    }

    /* Tactile ascending wooden-marimba chime for finger-tracked word taps */
    playWordTap(stepIndex) {
      this.unlock();
      if (!this.ctx || this.isMuted) return;
      const now = this.ctx.currentTime;
      const freq = this.wordNotes[(stepIndex || 0) % this.wordNotes.length];
      this.playCelestaNote(freq, now, 0.26, 0.26, this.sfxGain);
    }

    /* Charming bystander micro-SFX (never sounds like an error!) */
    playBystander(type) {
      this.unlock();
      if (!this.ctx || this.isMuted) return;
      const now = this.ctx.currentTime;

      switch (type) {
        case 'hop':
          // Playful frog boing slide
          this.playPitchGlide(240, 480, now, 0.12, 0.22, 'sine');
          this.playPitchGlide(360, 290, now + 0.11, 0.10, 0.14, 'triangle');
          break;
        case 'sleepy':
          // Warm low sleepy double-hum
          this.playCelestaNote(196.00, now, 0.42, 0.18, this.sfxGain);
          this.playCelestaNote(174.61, now + 0.22, 0.52, 0.15, this.sfxGain);
          break;
        case 'hoot':
          // Soft two-note owl flute
          this.playPitchGlide(520, 495, now, 0.18, 0.20, 'sine');
          this.playPitchGlide(440, 392, now + 0.22, 0.28, 0.18, 'sine');
          break;
        case 'flutter':
          // Airy high butterfly sparkle
          [784, 987.77, 1174.66].forEach((f, i) => {
            this.playCelestaNote(f, now + i * 0.045, 0.28, 0.15, this.sfxGain);
          });
          break;
        case 'water':
          // Gentle droplet plop
          this.playPitchGlide(340, 620, now, 0.09, 0.22, 'sine');
          this.playPitchGlide(460, 740, now + 0.09, 0.08, 0.14, 'sine');
          break;
        case 'lantern':
          // Warm brass bell shimmer
          this.playCelestaNote(659.25, now, 0.72, 0.24, this.sfxGain);
          this.playCelestaNote(987.77, now + 0.03, 0.68, 0.13, this.sfxGain);
          break;
        case 'leaves':
          // Soft airy leaf rustle + tiny tick
          this.playNoiseBurst(now, 0.20, 1450, 0.16);
          this.playCelestaNote(440, now + 0.04, 0.16, 0.10, this.sfxGain);
          break;
        case 'chime':
        default:
          this.playCelestaNote(523.25, now, 0.24, 0.18, this.sfxGain);
          this.playCelestaNote(659.25, now + 0.06, 0.28, 0.14, this.sfxGain);
          break;
      }
    }

    /* Legacy alias kept harmlessly */
    playWiggle() {
      this.playBystander('chime');
    }

    /* Ethereal rising lavender shimmer chord for Willow's Magic Lantern Pulse */
    playSonar() {
      this.unlock();
      if (!this.ctx || this.isMuted) return;
      const now = this.ctx.currentTime;
      const notes = [349.23, 523.25, 659.25, 880.00];
      notes.forEach((f, i) => {
        this.playCelestaNote(f, now + i * 0.085, 1.15, 0.20, this.sfxGain);
      });
    }

    /* Joyful 5-note woodland harp arpeggio for discovering a hidden secret */
    playSecret() {
      this.unlock();
      if (!this.ctx || this.isMuted) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
      notes.forEach((f, i) => {
        this.playCelestaNote(f, now + i * 0.065, 1.05, 0.26, this.sfxGain);
      });
    }

    /* Soft rising sparkle tick during optional press-and-hold wand charge */
    playChargeTick(progress) {
      this.unlock();
      if (!this.ctx || this.isMuted) return;
      const now = this.ctx.currentTime;
      const freq = 420 + Math.min(1, Math.max(0, progress)) * 520;
      this.playCelestaNote(freq, now, 0.18, 0.14, this.sfxGain);
    }

    /* Bubbly ascending chord for tossing keepsakes into the finale cauldron */
    playBrewDrop(stepIndex) {
      this.unlock();
      if (!this.ctx || this.isMuted) return;
      const now = this.ctx.currentTime;
      const base = 290 + (stepIndex || 0) * 58;
      this.playPitchGlide(base * 0.72, base * 1.45, now, 0.18, 0.26, 'sine');
      this.playCelestaNote(base * 2, now + 0.08, 0.65, 0.22, this.sfxGain);
      this.playCelestaNote(base * 2.5, now + 0.15, 0.72, 0.16, this.sfxGain);
    }

    /* Happy sparkle lift when picking up a gift (step 1 of 2-part prompt) */
    playPickup() {
      this.unlock();
      if (!this.ctx || this.isMuted) return;
      const now = this.ctx.currentTime;
      [440, 554.37, 659.25].forEach((f, i) => {
        this.playCelestaNote(f, now + i * 0.072, 0.55, 0.28, this.sfxGain);
      });
    }

    /* Soft mossy footstep tap while walking */
    playStep(isAlternate) {
      this.unlock();
      if (!this.ctx || this.isMuted) return;
      const now = this.ctx.currentTime;
      const freq = isAlternate ? 290 : 252;
      this.playCelestaNote(freq, now, 0.11, 0.10, this.sfxGain);
    }

    /* Warm harp page-turn when wooden trail signposts appear */
    playForkOpen() {
      this.unlock();
      if (!this.ctx || this.isMuted) return;
      const now = this.ctx.currentTime;
      [349.23, 440.00, 523.25, 698.46].forEach((f, i) => {
        this.playCelestaNote(f, now + i * 0.07, 0.72, 0.22, this.sfxGain);
      });
    }

    /* Progressively richer magic spell chimes (Tier 1 -> Tier 5) */
    playSpell(tier) {
      this.unlock();
      if (!this.ctx || this.isMuted) return;
      const now = this.ctx.currentTime;

      const tiers = {
        1: [523.25, 659.25, 783.99, 1046.50],
        2: [349.23, 440.00, 523.25, 659.25, 783.99, 1046.50],
        3: [392.00, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98],
        4: [349.23, 440.00, 523.25, 698.46, 880.00, 1046.50, 1318.51, 1396.91],
        5: [261.63, 349.23, 440.00, 523.25, 659.25, 698.46, 880.00, 1046.50, 1318.51, 1567.98]
      };

      const notes = tiers[tier] || tiers[1];
      const spacing = tier >= 4 ? 0.068 : 0.085;

      notes.forEach((freq, i) => {
        const t = now + i * spacing;
        const dur = tier >= 4 ? 1.5 : 1.05;
        this.playCelestaNote(freq, t, dur, 0.30, this.sfxGain);
        if (tier >= 3 && i % 2 === 1) {
          this.playCelestaNote(freq * 1.5, t + 0.04, dur * 0.9, 0.14, this.sfxGain);
        }
      });

      if (tier >= 5) {
        const chordTime = now + notes.length * spacing + 0.08;
        [349.23, 440.00, 523.25, 698.46, 1046.50].forEach((freq) => {
          this.playCelestaNote(freq, chordTime, 2.8, 0.24, this.sfxGain);
        });
      }
    }
  }

  window.WoodlandAudio = new WoodlandAudio();
})();
