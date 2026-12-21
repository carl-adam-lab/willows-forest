/* ==========================================================================
   Progressive Magic FX & Living Atmosphere Canvas Engine (v2.5)
   - Zero per-particle shadowBlur (cached offscreen glow sprites for 60fps iPad)
   - Hard-capped particles, ambient motes, and water ripples
   - Pip the Firefly Companion (gentle spring-damped guide & 13s idle nudge)
   - Synced 2-beat wand beam callbacks + tailored world & bystander FX
   ========================================================================== */

(function () {
  const MAX_PARTICLES = 140;
  const MAX_AMBIENT = 24;
  const MAX_RIPPLES = 6;

  class MagicEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = 1024;
      this.height = 768;
      this.dpr = 1;
      this.particles = [];
      this.rings = [];
      this.beams = [];
      this.auroras = [];
      this.lanterns = [];
      this.ambient = [];
      this.ripples = [];
      this.floatingLabels = [];
      this.ambientMode = 'pollen';
      this.lastTime = performance.now();
      this.rafId = null;

      // Pip the firefly companion
      this.pip = {
        x: 180,
        y: 420,
        vx: 0,
        vy: 0,
        anchorX: 180,
        anchorY: 420,
        mode: 'follow', // 'follow' | 'nudge' | 'celebrate' | 'scout'
        timer: 0,
        phase: 0,
        trailAcc: 0
      };

      // Pre-rendered offscreen sprite stamps (replaces slow per-particle shadowBlur)
      this.stamps = {
        dots: {},
        stars: {}
      };
      this.buildStamps();

      this.resize();
      window.addEventListener('resize', () => this.resize());
      document.addEventListener('visibilitychange', () => this.handleVisibility());
      this.seedAmbient('pollen');

      this.loop = this.loop.bind(this);
      this.rafId = requestAnimationFrame(this.loop);
    }

    buildStamps() {
      const colors = [
        '#d6a8ff', '#ffe599', '#9ee6ff', '#fff8dc',
        '#a8f0c6', '#f6c1ff', '#ffd97d', '#b784ff', '#e3d0ff', '#fff2c9'
      ];
      colors.forEach((hex) => {
        this.stamps.dots[hex] = this.createDotStamp(hex);
        this.stamps.stars[hex] = this.createStarStamp(hex);
      });
      this.orbStamp = this.createDotStamp('#fff7d6');
      this.pipHalo = this.createDotStamp('#ffe599');
    }

    createDotStamp(color) {
      const size = 36;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      const half = size / 2;
      const grad = g.createRadialGradient(half, half, 1, half, half, half);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.28, color);
      grad.addColorStop(0.62, this.hexToRgba(color, 0.34));
      grad.addColorStop(1, this.hexToRgba(color, 0));
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      return c;
    }

    createStarStamp(color) {
      const size = 40;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      const half = size / 2;

      // Soft bloom behind star
      const grad = g.createRadialGradient(half, half, 1, half, half, half);
      grad.addColorStop(0, this.hexToRgba(color, 0.65));
      grad.addColorStop(0.55, this.hexToRgba(color, 0.22));
      grad.addColorStop(1, this.hexToRgba(color, 0));
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);

      // Crisp 4-point storybook star core
      g.save();
      g.translate(half, half);
      g.fillStyle = '#fffdf4';
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? 11 : 3.6;
        const a = (Math.PI * i) / 4;
        if (i === 0) g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      g.closePath();
      g.fill();

      g.fillStyle = color;
      g.globalAlpha = 0.72;
      g.beginPath();
      g.arc(0, 0, 3.2, 0, Math.PI * 2);
      g.fill();
      g.restore();
      return c;
    }

    hexToRgba(hex, alpha) {
      const clean = hex.replace('#', '');
      const n = parseInt(clean, 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;
      return `rgba(${r},${g},${b},${alpha})`;
    }

    pushParticle(pt) {
      if (this.particles.length >= MAX_PARTICLES) {
        this.particles.shift();
      }
      this.particles.push(pt);
    }

    handleVisibility() {
      if (document.hidden) {
        if (this.rafId) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
      } else {
        this.lastTime = performance.now();
        if (!this.rafId) {
          this.rafId = requestAnimationFrame(this.loop);
        }
      }
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.width = Math.max(320, rect.width);
      this.height = Math.max(240, rect.height);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    /* Pip the Firefly Companion Controls */
    setPipAnchor(x, y) {
      this.pip.anchorX = x;
      this.pip.anchorY = y;
      if (this.pip.mode === 'scout') {
        this.pip.mode = 'follow';
      }
    }

    nudgePipTo(x, y) {
      this.pip.anchorX = x;
      this.pip.anchorY = y;
      this.pip.mode = 'nudge';
      this.pip.timer = 4.2;
      this.spawnFriendlyPuff(x, y);
    }

    celebratePipAt(x, y) {
      this.pip.anchorX = x;
      this.pip.anchorY = y;
      this.pip.mode = 'celebrate';
      this.pip.timer = 2.2;
    }

    scoutPipAhead() {
      this.pip.mode = 'scout';
      this.pip.anchorX = this.width * 0.94;
      this.pip.anchorY = this.height * 0.52;
      this.pip.timer = 1.6;
    }

    /* Clearing ambient modes: pollen, dappled, brook, golden, fireflies */
    seedAmbient(mode) {
      this.ambientMode = mode || 'pollen';
      this.ambient = [];
      this.ripples = [];

      const count = this.ambientMode === 'fireflies' ? MAX_AMBIENT : 18;
      for (let i = 0; i < count; i++) {
        const isLeaf = this.ambientMode === 'dappled' && i % 5 === 0;
        this.ambient.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height * 0.84,
          size: this.ambientMode === 'fireflies'
            ? 12 + Math.random() * 10
            : (isLeaf ? 7 + Math.random() * 4 : 8 + Math.random() * 8),
          vx: isLeaf ? 16 + Math.random() * 14 : (Math.random() - 0.5) * 14,
          vy: isLeaf ? 10 + Math.random() * 10 : (Math.random() - 0.5) * 9 - 2,
          phase: Math.random() * Math.PI * 2,
          speed: 1.1 + Math.random() * 1.5,
          isLeaf,
          color: this.ambientMode === 'fireflies'
            ? (i % 3 === 0 ? '#d6a8ff' : '#ffe599')
            : (this.ambientMode === 'golden' ? '#ffd97d' : '#fff8dc')
        });
      }

      if (this.ambientMode === 'brook') {
        for (let i = 0; i < 4; i++) {
          this.ripples.push({
            x: this.width * (0.28 + Math.random() * 0.56),
            y: this.height * (0.68 + Math.random() * 0.14),
            life: Math.random() * 2.8,
            maxLife: 2.6 + Math.random() * 1.4,
            maxRx: 26 + Math.random() * 24,
            color: '#fff8dc'
          });
        }
      }
    }

    spawnFriendlyPuff(x, y) {
      for (let i = 0; i < 9; i++) {
        const angle = (Math.PI * 2 * i) / 9 + Math.random() * 0.3;
        const spd = 22 + Math.random() * 42;
        this.pushParticle({
          x, y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 12,
          size: 11 + Math.random() * 8,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.25,
          color: i % 2 === 0 ? '#e3d0ff' : '#fff2c9',
          shape: 'dot',
          gravity: -14
        });
      }
    }

    spawnFootSparkle(x, y) {
      for (let i = 0; i < 3; i++) {
        this.pushParticle({
          x: x + (Math.random() - 0.5) * 18,
          y: y + (Math.random() - 0.5) * 8,
          vx: -18 - Math.random() * 24,
          vy: -14 - Math.random() * 28,
          size: 12 + Math.random() * 7,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.35,
          color: Math.random() > 0.4 ? '#d6a8ff' : '#ffe599',
          shape: 'star',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 4,
          gravity: -8
        });
      }
    }

    spawnPickupSparkles(x, y) {
      for (let i = 0; i < 18; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = 35 + Math.random() * 82;
        this.pushParticle({
          x, y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 22,
          size: 13 + Math.random() * 9,
          life: 0,
          maxLife: 0.68 + Math.random() * 0.32,
          color: i % 2 === 0 ? '#ffe599' : '#d6a8ff',
          shape: 'star',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 5,
          gravity: 26
        });
      }
    }

    spawnSonarWave(x, y) {
      this.rings.push({
        x, y,
        radius: 16,
        maxRadius: Math.max(this.width, this.height) * 0.62,
        life: 0,
        maxLife: 1.55,
        color: '#d6a8ff',
        lineWidth: 3.5,
        style: 'glow'
      });
      this.rings.push({
        x, y,
        radius: 6,
        maxRadius: Math.max(this.width, this.height) * 0.48,
        life: 0,
        maxLife: 1.35,
        color: '#ffe599',
        lineWidth: 2,
        style: 'glow'
      });
    }

    spawnChargeSpark(fromX, fromY, wandX, wandY) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 42 + Math.random() * 34;
      const sx = wandX + Math.cos(angle) * dist;
      const sy = wandY + Math.sin(angle) * dist;
      const speed = 3.2;
      this.pushParticle({
        x: sx,
        y: sy,
        vx: (wandX - sx) * speed,
        vy: (wandY - sy) * speed,
        size: 12 + Math.random() * 6,
        life: 0,
        maxLife: 0.34,
        color: Math.random() > 0.5 ? '#ffe599' : '#d6a8ff',
        shape: 'star',
        rot: Math.random() * Math.PI,
        vrot: 6,
        gravity: 0
      });
    }

    spawnSecretBurst(x, y) {
      this.rings.push({
        x, y,
        radius: 10,
        maxRadius: 96,
        life: 0,
        maxLife: 0.9,
        color: '#ffe599',
        lineWidth: 3,
        style: 'glow'
      });
      for (let i = 0; i < 24; i++) {
        const a = (Math.PI * 2 * i) / 24 + Math.random() * 0.2;
        const spd = 48 + Math.random() * 90;
        this.pushParticle({
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 32,
          size: 14 + Math.random() * 10,
          life: 0,
          maxLife: 0.95 + Math.random() * 0.45,
          color: i % 3 === 0 ? '#ffe599' : (i % 3 === 1 ? '#d6a8ff' : '#a8f0c6'),
          shape: i % 2 === 0 ? 'star' : 'dot',
          rot: Math.random() * Math.PI,
          vrot: 4,
          gravity: 34
        });
      }
    }

    spawnBystanderFx(type, x, y) {
      switch (type) {
        case 'zzz':
          for (let i = 0; i < 2; i++) {
            this.floatingLabels.push({
              text: i === 0 ? 'z' : 'Z',
              x: x + 16 + i * 14,
              y: y - 24 - i * 14,
              vy: -24 - i * 6,
              life: -i * 0.22,
              maxLife: 1.35,
              color: '#fff4d2',
              size: i === 0 ? 20 : 26
            });
          }
          break;
        case 'water-ring':
          this.ripples.push({
            x, y: y + 26,
            life: 0,
            maxLife: 1.25,
            maxRx: 52,
            color: '#9ee6ff'
          });
          if (this.ripples.length > MAX_RIPPLES) this.ripples.shift();
          break;
        case 'droplets':
          for (let i = 0; i < 10; i++) {
            this.pushParticle({
              x: x + 22,
              y: y - 4,
              vx: 28 + Math.random() * 44,
              vy: -30 - Math.random() * 35,
              size: 10 + Math.random() * 5,
              life: 0,
              maxLife: 0.65,
              color: '#9ee6ff',
              shape: 'dot',
              gravity: 190
            });
          }
          break;
        case 'spores':
          for (let i = 0; i < 12; i++) {
            this.pushParticle({
              x: x + (Math.random() - 0.5) * 32,
              y: y - 10,
              vx: (Math.random() - 0.5) * 44,
              vy: -28 - Math.random() * 40,
              size: 11 + Math.random() * 7,
              life: 0,
              maxLife: 0.95 + Math.random() * 0.35,
              color: i % 2 === 0 ? '#d6a8ff' : '#a8f0c6',
              shape: 'dot',
              gravity: -18
            });
          }
          break;
        case 'leaves':
          for (let i = 0; i < 8; i++) {
            this.pushParticle({
              x: x + (Math.random() - 0.5) * 28,
              y: y - 8,
              vx: (Math.random() - 0.5) * 75,
              vy: -40 - Math.random() * 45,
              size: 9 + Math.random() * 4,
              life: 0,
              maxLife: 1.05,
              color: i % 2 === 0 ? '#a8f0c6' : '#ffd97d',
              shape: 'leaf',
              rot: Math.random() * Math.PI,
              vrot: (Math.random() - 0.5) * 5,
              gravity: 75
            });
          }
          break;
        case 'letter':
          this.floatingLabels.push({
            text: '♪',
            x: x + 10,
            y: y - 28,
            vy: -38,
            life: 0,
            maxLife: 1.15,
            color: '#ffe599',
            size: 26
          });
          this.spawnFriendlyPuff(x, y - 12);
          break;
        case 'fireflies':
          for (let i = 0; i < 12; i++) {
            const a = (Math.PI * 2 * i) / 12;
            this.pushParticle({
              x, y: y - 10,
              vx: Math.cos(a) * (30 + Math.random() * 30),
              vy: Math.sin(a) * (25 + Math.random() * 25) - 24,
              size: 14 + Math.random() * 6,
              life: 0,
              maxLife: 1.05,
              color: i % 2 === 0 ? '#ffe599' : '#fff8dc',
              shape: 'dot',
              gravity: -16
            });
          }
          break;
        case 'hearts':
          for (let i = 0; i < 6; i++) {
            this.pushParticle({
              x: x + (Math.random() - 0.5) * 38,
              y: y - 18,
              vx: (Math.random() - 0.5) * 36,
              vy: -42 - Math.random() * 26,
              size: 15 + Math.random() * 6,
              life: 0,
              maxLife: 0.9,
              color: i % 2 === 0 ? '#f6c1ff' : '#ffe599',
              shape: 'star',
              rot: 0,
              vrot: 3,
              gravity: -10
            });
          }
          break;
        default:
          this.spawnFriendlyPuff(x, y);
          break;
      }
    }

    spawnWorldReaction(type, x, y) {
      switch (type) {
        case 'gate-glow':
          for (let i = 0; i < 20; i++) {
            this.pushParticle({
              x: x + (Math.random() - 0.5) * 70,
              y: y - Math.random() * 60,
              vx: (Math.random() - 0.5) * 34,
              vy: -38 - Math.random() * 48,
              size: 15 + Math.random() * 10,
              life: 0,
              maxLife: 1.35,
              color: i % 2 === 0 ? '#ffe599' : '#d6a8ff',
              shape: 'star',
              rot: Math.random() * Math.PI,
              vrot: 2.5,
              gravity: -12
            });
          }
          break;
        case 'water-wake':
          for (let i = 0; i < 4; i++) {
            this.ripples.push({
              x: x + i * 24,
              y: y + 18,
              life: -i * 0.25,
              maxLife: 1.4,
              maxRx: 46 + i * 10,
              color: '#9ee6ff'
            });
          }
          if (this.ripples.length > MAX_RIPPLES) {
            this.ripples.splice(0, this.ripples.length - MAX_RIPPLES);
          }
          break;
        case 'lantern-bloom':
          this.rings.push({
            x, y: y - 10,
            radius: 18,
            maxRadius: 210,
            life: 0,
            maxLife: 1.5,
            color: '#ffe599',
            lineWidth: 4,
            style: 'glow'
          });
          this.spawnBystanderFx('fireflies', x, y - 10);
          break;
        case 'bridge-moss':
          for (let i = 0; i < 16; i++) {
            this.pushParticle({
              x: this.width * (0.48 + (i / 16) * 0.34),
              y: this.height * (0.48 - Math.sin((i / 15) * Math.PI) * 0.05),
              vx: (Math.random() - 0.5) * 18,
              vy: -20 - Math.random() * 28,
              size: 16 + Math.random() * 8,
              life: -i * 0.05,
              maxLife: 1.3,
              color: i % 2 === 0 ? '#a8f0c6' : '#ffe599',
              shape: 'star',
              rot: 0,
              vrot: 3,
              gravity: -6
            });
          }
          break;
        case 'spore-bloom':
          this.rings.push({
            x, y: y - 12,
            radius: 12,
            maxRadius: 120,
            life: 0,
            maxLife: 1.2,
            color: '#a8f0c6',
            lineWidth: 3,
            style: 'glow'
          });
          this.spawnBystanderFx('spores', x, y - 12);
          break;
        case 'cauldron-splash':
          for (let i = 0; i < 18; i++) {
            const a = (Math.PI * 2 * i) / 18;
            this.pushParticle({
              x, y: y - 24,
              vx: Math.cos(a) * (40 + Math.random() * 48),
              vy: -60 - Math.random() * 75,
              size: 14 + Math.random() * 9,
              life: 0,
              maxLife: 0.95 + Math.random() * 0.35,
              color: i % 2 === 0 ? '#d6a8ff' : '#ffe599',
              shape: i % 3 === 0 ? 'dot' : 'star',
              rot: 0,
              vrot: 4,
              gravity: 85
            });
          }
          break;
        case 'hearts-stars':
        default:
          this.spawnBystanderFx('hearts', x, y);
          break;
      }
    }

    /* Progressively richer curved wand beam with exact arrival callback */
    castSpell(tier, fromX, fromY, toX, toY, onImpact, chargeBoost) {
      const clampedTier = Math.max(1, Math.min(5, tier || 1));
      this.beams.push({
        fromX, fromY, toX, toY,
        ctrlX: (fromX + toX) * 0.5,
        ctrlY: Math.min(fromY, toY) - (86 + clampedTier * 18),
        life: 0,
        maxLife: 0.52,
        tier: clampedTier,
        chargeBoost: chargeBoost || 0,
        onImpact: typeof onImpact === 'function' ? onImpact : null,
        triggered: false
      });
    }

    triggerImpact(tier, x, y, chargeBoost) {
      const boost = Math.min(1, chargeBoost || 0);
      const palette = ['#b784ff', '#d6a8ff', '#ffe599', '#f6c1ff', '#9ee6ff'];

      // Expanding sparkle ring
      this.rings.push({
        x, y,
        radius: 14,
        maxRadius: 90 + tier * 26 + boost * 35,
        life: 0,
        maxLife: 0.85 + tier * 0.14,
        color: '#d6a8ff',
        lineWidth: 3 + tier * 0.55,
        style: 'glow'
      });

      // Star & glow burst (capped to preserve 60fps on iPad)
      const starCount = Math.min(48, 18 + tier * 6 + Math.round(boost * 12));
      for (let i = 0; i < starCount; i++) {
        const angle = (Math.PI * 2 * i) / starCount + (Math.random() - 0.5) * 0.25;
        const speed = 55 + Math.random() * (105 + tier * 30);
        this.pushParticle({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (22 + tier * 6),
          size: 13 + Math.random() * (8 + tier * 2.2),
          life: 0,
          maxLife: 0.92 + Math.random() * (0.4 + tier * 0.12),
          color: palette[i % palette.length],
          shape: i % 3 === 0 ? 'dot' : 'star',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 5,
          gravity: 52
        });
      }

      // Tier 2+: Swirling lavender orbit fireflies
      if (tier >= 2) {
        const fireflyCount = Math.min(20, 10 + tier * 2);
        for (let i = 0; i < fireflyCount; i++) {
          this.pushParticle({
            x, y,
            originX: x,
            originY: y,
            orbitAngle: (Math.PI * 2 * i) / fireflyCount,
            orbitSpeed: (i % 2 === 0 ? 1 : -1) * (2.2 + Math.random() * 1.4),
            orbitRadius: 20 + Math.random() * 42,
            orbitGrow: 50 + Math.random() * 40,
            riseSpeed: 38 + Math.random() * 40,
            size: 13 + Math.random() * 6,
            life: 0,
            maxLife: 1.4 + Math.random() * 0.45,
            color: i % 2 === 0 ? '#ffe599' : '#d6a8ff',
            shape: 'orbit'
          });
        }
      }

      // Tier 3+: Rising golden crescent moon halo
      if (tier >= 3) {
        this.rings.push({
          x, y: y - 16,
          radius: 24,
          maxRadius: 120 + tier * 18,
          life: 0,
          maxLife: 1.4,
          color: '#ffe599',
          lineWidth: 2.5,
          style: 'moon'
        });
      }

      // Tier 4+: Twin counter-rotating rune compass circles + cascading stardust
      if (tier >= 4) {
        this.rings.push({
          x, y,
          radius: 28,
          maxRadius: 162,
          life: 0,
          maxLife: 1.85,
          color: '#e3d0ff',
          lineWidth: 2.2,
          style: 'rune',
          rotDir: 1
        });
        this.rings.push({
          x, y,
          radius: 18,
          maxRadius: 114,
          life: 0,
          maxLife: 1.75,
          color: '#ffd97d',
          lineWidth: 2,
          style: 'rune',
          rotDir: -1
        });

        for (let i = 0; i < 24; i++) {
          this.pushParticle({
            x: x + (Math.random() - 0.5) * 320,
            y: Math.max(20, y - 200 - Math.random() * 120),
            vx: (Math.random() - 0.5) * 22,
            vy: 30 + Math.random() * 52,
            size: 12 + Math.random() * 8,
            life: 0,
            maxLife: 1.55 + Math.random() * 0.7,
            color: i % 2 === 0 ? '#ffe599' : '#d6a8ff',
            shape: 'star',
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 4,
            gravity: 14
          });
        }
      }

      // Tier 5: Grand Friendship Spell Finale — Aurora ribbons + floating lanterns
      if (tier >= 5) {
        this.auroras.push(
          { life: 0, maxLife: 4.5, yBase: this.height * 0.24, color: 'rgba(186, 134, 255, 0.34)', phase: 0 },
          { life: 0, maxLife: 4.5, yBase: this.height * 0.34, color: 'rgba(255, 214, 130, 0.28)', phase: 1.6 },
          { life: 0, maxLife: 4.5, yBase: this.height * 0.18, color: 'rgba(148, 224, 255, 0.24)', phase: 3.1 }
        );

        for (let i = 0; i < 12; i++) {
          this.lanterns.push({
            x: this.width * (0.12 + Math.random() * 0.76),
            y: this.height * (0.72 + Math.random() * 0.22),
            vy: -(28 + Math.random() * 24),
            swayPhase: Math.random() * Math.PI * 2,
            swayAmp: 12 + Math.random() * 14,
            size: 11 + Math.random() * 7,
            life: 0,
            maxLife: 4.5 + Math.random() * 1.4
          });
        }
      }
    }

    drawRuneRing(ctx, ring, progress) {
      const r = ring.radius + (ring.maxRadius - ring.radius) * (1 - Math.pow(1 - progress, 3));
      const alpha = Math.sin(progress * Math.PI);
      ctx.save();
      ctx.translate(ring.x, ring.y);
      ctx.rotate(progress * Math.PI * 1.4 * (ring.rotDir || 1));
      ctx.strokeStyle = ring.color;
      ctx.globalAlpha = Math.max(0, alpha * 0.85);
      ctx.lineWidth = ring.lineWidth;

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a1 = (Math.PI * 2 * i) / 6;
        const a2 = (Math.PI * 2 * ((i + 2) % 6)) / 6;
        ctx.moveTo(Math.cos(a1) * r * 0.88, Math.sin(a1) * r * 0.88);
        ctx.lineTo(Math.cos(a2) * r * 0.88, Math.sin(a2) * r * 0.88);
      }
      ctx.stroke();

      const stamp = this.stamps.stars[ring.color] || this.stamps.stars['#ffe599'];
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        ctx.drawImage(stamp, Math.cos(a) * r - 9, Math.sin(a) * r - 9, 18, 18);
      }
      ctx.restore();
    }

    drawMoonHalo(ctx, ring, progress) {
      const lift = progress * 56;
      const alpha = Math.sin(progress * Math.PI);
      const r = 20 + progress * 14;
      ctx.save();
      ctx.translate(ring.x, ring.y - lift);
      ctx.globalAlpha = Math.max(0, alpha * 0.92);
      ctx.drawImage(this.orbStamp, -r * 1.8, -r * 1.8, r * 3.6, r * 3.6);
      ctx.fillStyle = '#ffe9a6';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0.25 * Math.PI, 1.75 * Math.PI, false);
      ctx.arc(r * 0.38, -r * 0.08, r * 0.78, 1.65 * Math.PI, 0.35 * Math.PI, true);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    updateAndDrawPip(ctx, dt) {
      const pip = this.pip;
      pip.phase += dt * 3.1;

      if (pip.timer > 0) {
        pip.timer -= dt;
        if (pip.timer <= 0 && pip.mode !== 'follow') {
          pip.mode = 'follow';
        }
      }

      let tx = pip.anchorX + Math.sin(pip.phase * 0.7) * 16;
      let ty = pip.anchorY + Math.cos(pip.phase * 1.1) * 12;

      if (pip.mode === 'celebrate') {
        tx = pip.anchorX + Math.cos(pip.phase * 2.5) * 44;
        ty = pip.anchorY - 18 + Math.sin(pip.phase * 2.5) * 26;
      } else if (pip.mode === 'nudge') {
        tx = pip.anchorX + Math.cos(pip.phase * 1.6) * 26;
        ty = pip.anchorY - 22 + Math.sin(pip.phase * 2.2) * 14;
      }

      const stiffness = pip.mode === 'scout' ? 3.8 : 2.6;
      pip.vx += (tx - pip.x) * stiffness * dt;
      pip.vy += (ty - pip.y) * stiffness * dt;
      pip.vx *= Math.pow(0.28, dt);
      pip.vy *= Math.pow(0.28, dt);
      pip.x += pip.vx * dt * 10;
      pip.y += pip.vy * dt * 10;

      pip.trailAcc += dt;
      if (pip.trailAcc >= 0.09) {
        pip.trailAcc = 0;
        this.pushParticle({
          x: pip.x,
          y: pip.y,
          vx: (Math.random() - 0.5) * 8,
          vy: -6 + Math.random() * 6,
          size: pip.mode === 'nudge' ? 11 : 7,
          life: 0,
          maxLife: 0.48,
          color: pip.mode === 'nudge' ? '#ffe599' : '#d6a8ff',
          shape: 'dot',
          gravity: -4
        });
      }

      const pulse = 26 + Math.sin(pip.phase * 2) * 4;
      ctx.drawImage(this.pipHalo, pip.x - pulse / 2, pip.y - pulse / 2, pulse, pulse);
      ctx.fillStyle = '#fffdf2';
      ctx.beginPath();
      ctx.arc(pip.x, pip.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    loop(now) {
      if (document.hidden) {
        this.rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;

      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // 1. Water ripples (brook & bystander rings)
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.life += dt;
        if (rp.life < 0) continue;
        if (rp.life >= rp.maxLife) {
          if (this.ambientMode === 'brook' && i < 4) {
            rp.life = 0;
            rp.x = this.width * (0.28 + Math.random() * 0.56);
            rp.y = this.height * (0.68 + Math.random() * 0.14);
          } else {
            this.ripples.splice(i, 1);
          }
          continue;
        }
        const p = rp.life / rp.maxLife;
        const rx = 6 + rp.maxRx * p;
        const ry = rx * 0.3;
        ctx.save();
        ctx.globalAlpha = Math.sin(p * Math.PI) * 0.45;
        ctx.strokeStyle = rp.color || '#fff8dc';
        ctx.lineWidth = 1.8 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Ambient pollen / drifting leaves / golden motes / fireflies
      for (let i = 0; i < this.ambient.length; i++) {
        const a = this.ambient[i];
        a.phase += dt * a.speed;
        a.x += a.vx * dt + Math.sin(a.phase) * 6 * dt;
        a.y += a.vy * dt + Math.cos(a.phase * 0.8) * 4 * dt;
        if (a.x < -16) a.x = this.width + 14;
        if (a.x > this.width + 16) a.x = -14;
        if (a.y < -16) a.y = this.height * 0.82;
        if (a.y > this.height * 0.88) a.y = -10;

        if (a.isLeaf) {
          ctx.save();
          ctx.translate(a.x, a.y);
          ctx.rotate(a.phase * 0.8);
          ctx.globalAlpha = 0.52;
          ctx.fillStyle = '#97c97e';
          ctx.beginPath();
          ctx.ellipse(0, 0, a.size * 0.65, a.size * 0.32, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          const pulse = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(a.phase));
          ctx.globalAlpha = this.ambientMode === 'fireflies' ? pulse : pulse * 0.62;
          const stamp = this.stamps.dots[a.color] || this.stamps.dots['#fff8dc'];
          ctx.drawImage(stamp, a.x - a.size / 2, a.y - a.size / 2, a.size, a.size);
        }
      }
      ctx.globalAlpha = 1;

      // 3. Aurora ribbons (Tier 5 finale)
      for (let i = this.auroras.length - 1; i >= 0; i--) {
        const au = this.auroras[i];
        au.life += dt;
        if (au.life >= au.maxLife) {
          this.auroras.splice(i, 1);
          continue;
        }
        const p = au.life / au.maxLife;
        const alpha = Math.sin(p * Math.PI);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(0, au.yBase);
        for (let x = 0; x <= this.width; x += 56) {
          const wave = Math.sin(x * 0.006 + au.life * 1.9 + au.phase) * 34;
          ctx.lineTo(x, au.yBase + wave);
        }
        ctx.lineTo(this.width, au.yBase + 130);
        ctx.lineTo(0, au.yBase + 130);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, au.yBase - 40, 0, au.yBase + 130);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.45, au.color);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
      }

      // 4. Curved purple-and-gold wand beams
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        b.life += dt;
        const p = Math.min(1, b.life / b.maxLife);
        const inv = 1 - p;
        const curX = inv * inv * b.fromX + 2 * inv * p * b.ctrlX + p * p * b.toX;
        const curY = inv * inv * b.fromY + 2 * inv * p * b.ctrlY + p * p * b.toY;

        // Luminous trailing arc
        ctx.save();
        ctx.strokeStyle = 'rgba(214, 168, 255, 0.55)';
        ctx.lineWidth = 4 + b.tier * 0.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.fromX, b.fromY);
        const steps = 12;
        for (let s = 1; s <= steps; s++) {
          const t = (p * s) / steps;
          const ti = 1 - t;
          const sx = ti * ti * b.fromX + 2 * ti * t * b.ctrlX + t * t * b.toX;
          const sy = ti * ti * b.fromY + 2 * ti * t * b.ctrlY + t * t * b.toY;
          ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();

        // Sparkle trail
        for (let k = 0; k < 2 + Math.min(3, b.tier); k++) {
          this.pushParticle({
            x: curX + (Math.random() - 0.5) * 12,
            y: curY + (Math.random() - 0.5) * 12,
            vx: (Math.random() - 0.5) * 26,
            vy: (Math.random() - 0.5) * 26 - 8,
            size: 12 + Math.random() * 8,
            life: 0,
            maxLife: 0.42 + Math.random() * 0.22,
            color: k % 2 === 0 ? '#d6a8ff' : '#ffe599',
            shape: 'star',
            rot: Math.random() * Math.PI,
            vrot: 3,
            gravity: 10
          });
        }

        // Luminous beam head using cached glow orb stamp
        const headSize = 32 + b.tier * 6;
        ctx.drawImage(this.orbStamp, curX - headSize / 2, curY - headSize / 2, headSize, headSize);

        if (p >= 1) {
          if (!b.triggered) {
            b.triggered = true;
            this.triggerImpact(b.tier, b.toX, b.toY, b.chargeBoost);
            if (b.onImpact) b.onImpact();
          }
          this.beams.splice(i, 1);
        }
      }

      // 5. Expanding rings, moons, rune circles
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const ring = this.rings[i];
        ring.life += dt;
        if (ring.life >= ring.maxLife) {
          this.rings.splice(i, 1);
          continue;
        }
        const p = ring.life / ring.maxLife;
        if (ring.style === 'rune') {
          this.drawRuneRing(ctx, ring, p);
        } else if (ring.style === 'moon') {
          this.drawMoonHalo(ctx, ring, p);
        } else {
          const r = ring.radius + (ring.maxRadius - ring.radius) * (1 - Math.pow(1 - p, 3));
          ctx.save();
          ctx.strokeStyle = ring.color;
          ctx.globalAlpha = Math.max(0, (1 - p) * 0.85);
          ctx.lineWidth = ring.lineWidth * (1 - p * 0.5);
          ctx.beginPath();
          ctx.arc(ring.x, ring.y, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 6. Floating warm lanterns (Tier 5 finale)
      for (let i = this.lanterns.length - 1; i >= 0; i--) {
        const l = this.lanterns[i];
        l.life += dt;
        if (l.life >= l.maxLife) {
          this.lanterns.splice(i, 1);
          continue;
        }
        const p = l.life / l.maxLife;
        l.y += l.vy * dt;
        const lx = l.x + Math.sin(l.life * 1.8 + l.swayPhase) * l.swayAmp;
        const alpha = Math.min(1, p * 4) * (1 - Math.max(0, (p - 0.72) / 0.28));

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        const halo = l.size * 3.4;
        ctx.drawImage(this.pipHalo, lx - halo / 2, l.y - halo / 2, halo, halo);
        ctx.fillStyle = '#ffe9a8';
        ctx.beginPath();
        ctx.roundRect(lx - l.size * 0.55, l.y - l.size * 0.75, l.size * 1.1, l.size * 1.4, 5);
        ctx.fill();
        ctx.fillStyle = '#fffdf0';
        ctx.beginPath();
        ctx.arc(lx, l.y, l.size * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 7. Sparkle, leaf, & orbit particles (stamp-based — zero shadowBlur!)
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life += dt;
        if (pt.life < 0) continue;
        if (pt.life >= pt.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        const p = pt.life / pt.maxLife;
        const alpha = p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85;

        if (pt.shape === 'orbit') {
          pt.orbitAngle += pt.orbitSpeed * dt;
          const r = pt.orbitRadius + pt.orbitGrow * p;
          pt.x = pt.originX + Math.cos(pt.orbitAngle) * r;
          pt.y = pt.originY + Math.sin(pt.orbitAngle) * (r * 0.55) - pt.riseSpeed * pt.life;
        } else {
          pt.vy += (pt.gravity || 0) * dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.rot = (pt.rot || 0) + (pt.vrot || 0) * dt;
        }

        const sz = pt.size * (1 - p * 0.35);
        if (pt.shape === 'leaf') {
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot || 0);
          ctx.globalAlpha = Math.max(0, alpha);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, sz * 0.65, sz * 0.32, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          const table = pt.shape === 'star' ? this.stamps.stars : this.stamps.dots;
          const stamp = table[pt.color] || table['#ffe599'];
          ctx.globalAlpha = Math.max(0, alpha);
          ctx.drawImage(stamp, pt.x - sz / 2, pt.y - sz / 2, sz, sz);
        }
      }
      ctx.globalAlpha = 1;

      // 8. Floating tiny storybook glyphs (zZz, ♪)
      for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
        const fl = this.floatingLabels[i];
        fl.life += dt;
        if (fl.life < 0) continue;
        if (fl.life >= fl.maxLife) {
          this.floatingLabels.splice(i, 1);
          continue;
        }
        const p = fl.life / fl.maxLife;
        fl.y += fl.vy * dt;
        const fx = fl.x + Math.sin(p * Math.PI * 2) * 8;
        ctx.save();
        ctx.globalAlpha = Math.sin(p * Math.PI) * 0.92;
        ctx.font = `700 ${fl.size}px Georgia, serif`;
        ctx.fillStyle = fl.color;
        ctx.textAlign = 'center';
        ctx.fillText(fl.text, fx, fl.y);
        ctx.restore();
      }

      // 9. Pip the Firefly Companion
      this.updateAndDrawPip(ctx, dt);

      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  window.MagicEngine = MagicEngine;
})();
