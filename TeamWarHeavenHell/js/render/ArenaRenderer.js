/**
 * ArenaRenderer.js
 * High-fidelity rendering of the Heaven vs Hell arena matching @z.pk.yan stream:
 * - Exact center navy-steel divider with silver chevron teeth (/\/\/\/\).
 * - High-res angelic sky and volcanic magma cavern.
 * - Ambient ember sparks and celestial motes.
 */
export class ArenaRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;

    // Background assets
    this.heavenImg = new Image();
    this.heavenLoaded = false;
    this.heavenImg.onload = () => { this.heavenLoaded = true; };
    this.heavenImg.src = 'assets/heaven_top.jpg';

    this.hellImg = new Image();
    this.hellLoaded = false;
    this.hellImg.onload = () => { this.hellLoaded = true; };
    this.hellImg.src = 'assets/hell_bottom.jpg';

    this.ambientParticles = [];
    this.initAmbientParticles();
  }

  resize(w, h) {
    this.width = w;
    this.height = h;
    this.canvas.width = w;
    this.canvas.height = h;
  }

  initAmbientParticles() {
    this.ambientParticles = [];
    for (let i = 0; i < 30; i++) {
      const isTop = i < 15;
      this.ambientParticles.push({
        x: Math.random() * (this.width || 720),
        y: isTop ? 120 + Math.random() * 410 : 565 + Math.random() * 320,
        vx: (Math.random() - 0.5) * 12,
        vy: isTop ? (Math.random() * -10 - 2) : (Math.random() * -20 - 6),
        size: Math.random() * 1.8 + 0.6,
        color: isTop ? '#fffae6' : '#ff4422',
        alpha: Math.random() * 0.5 + 0.2,
        isTop
      });
    }
  }

  update(dt) {
    this.ambientParticles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.isTop) {
        if (p.y < 115) p.y = 535;
        if (p.y > 537) p.y = 120;
      } else {
        if (p.y < 560) p.y = 890;
        if (p.y > 895) p.y = 565;
      }
      if (p.x < 0) p.x = this.width;
      if (p.x > this.width) p.x = 0;
    });
  }

  drawBackground() {
    const ctx = this.ctx;
    const w = this.width;

    // 1. TOP LETTERBOX: Solid Black (0 to 113)
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, 113);

    // 2. TOP ARENA: Heaven (Team A) from 113 to 541 (height 428)
    if (this.heavenLoaded) {
      ctx.drawImage(this.heavenImg, 0, 113, w, 428);
    } else {
      ctx.fillStyle = '#1c2d4a';
      ctx.fillRect(0, 113, w, 428);
    }

    // 3. AMBIENT PARTICLES (In Arena Bounds)
    this.ambientParticles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 4. CENTER BOUNDARY DIVIDER: (y = 541 to 557, height 16)
    ctx.save();
    const divY = 541;
    const divH = 16;

    // Dark slate navy background
    ctx.fillStyle = '#202c3d';
    ctx.fillRect(0, divY, w, divH);

    // Top border line
    ctx.strokeStyle = '#5c789d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, divY);
    ctx.lineTo(w, divY);
    ctx.stroke();

    // Bottom border line
    ctx.beginPath();
    ctx.moveTo(0, divY + divH);
    ctx.lineTo(w, divY + divH);
    ctx.stroke();

    // Silver zigzag chevrons (/\/\/\/\/\/\/\)
    ctx.strokeStyle = 'rgba(215, 230, 255, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const step = 22;
    for (let x = 0; x < w + step; x += step) {
      ctx.moveTo(x, divY + 1);
      ctx.lineTo(x + step / 2, divY + divH - 1);
      ctx.lineTo(x + step, divY + 1);
    }
    ctx.stroke();
    ctx.restore();

    // 5. BOTTOM ARENA: Hell (Team B) from 557 to 901 (height 344)
    if (this.hellLoaded) {
      ctx.drawImage(this.hellImg, 0, 557, w, 344);
    } else {
      ctx.fillStyle = '#1c080a';
      ctx.fillRect(0, 557, w, 344);
    }

    // 6. BOTTOM SECTION: Solid Black (901 to 1280, height 379)
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 901, w, 379);
  }

  drawParticles(particles, dt) {
    const ctx = this.ctx;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.gravity || 0) * dt;

      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
