/**
 * PARTICLE & VISUAL FX ENGINE
 * Tối ưu hóa hiệu năng cao cho màn hình 60-120 FPS.
 * Bao gồm: Particle Pool, Floating Combat Text, Shockwave Ring, Screen Shake.
 */

class Particle {
  constructor() {
    this.active = false;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.size = 2;
    this.color = "#fff";
    this.alpha = 1;
    this.decay = 0.02;
    this.shape = "circle"; // "circle", "spark", "smoke"
  }

  init(x, y, vx, vy, size, color, decay, shape = "circle") {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.size = size;
    this.color = color;
    this.decay = decay;
    this.alpha = 1;
    this.shape = shape;
    this.active = true;
  }

  update(dt) {
    if (!this.active) return;
    this.x += this.vx * (dt / 16.66);
    this.y += this.vy * (dt / 16.66);
    this.alpha -= this.decay * (dt / 16.66);
    if (this.alpha <= 0) {
      this.active = false;
    }
  }

  draw(ctx) {
    if (!this.active || this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.fillStyle = this.color;

    if (this.shape === "circle") {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.shape === "spark") {
      ctx.lineWidth = this.size;
      ctx.strokeStyle = this.color;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x - this.vx * 2, this.y - this.vy * 2);
      ctx.stroke();
    } else if (this.shape === "smoke") {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size * (2 - this.alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

class FloatingText {
  constructor() {
    this.active = false;
    this.x = 0;
    this.y = 0;
    this.text = "";
    this.color = "#fff";
    this.fontSize = 14;
    this.alpha = 1;
    this.vy = -1.2;
    this.scale = 1;
  }

  init(x, y, text, color = "#fff", fontSize = 14, isBig = false) {
    this.x = x + (Math.random() * 24 - 12);
    this.y = y + (Math.random() * 10 - 5);
    this.text = text;
    this.color = color;
    this.fontSize = fontSize;
    this.alpha = 1;
    this.vy = isBig ? -2.2 : -1.3;
    this.scale = isBig ? 1.4 : 1;
    this.active = true;
  }

  update(dt) {
    if (!this.active) return;
    this.y += this.vy * (dt / 16.66);
    this.alpha -= 0.02 * (dt / 16.66);
    if (this.alpha <= 0) {
      this.active = false;
    }
  }

  draw(ctx) {
    if (!this.active || this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.font = `bold ${Math.round(this.fontSize * this.scale)}px 'Inter', sans-serif`;
    ctx.fillStyle = this.color;
    ctx.textAlign = "center";
    ctx.shadowBlur = 4;
    ctx.shadowColor = "#000000";
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
}

class Shockwave {
  constructor() {
    this.active = false;
    this.x = 0;
    this.y = 0;
    this.radius = 0;
    this.maxRadius = 150;
    this.color = "#00d2ff";
    this.lineWidth = 6;
    this.speed = 8;
  }

  init(x, y, maxRadius, color = "#00d2ff", speed = 8) {
    this.x = x;
    this.y = y;
    this.radius = 8;
    this.maxRadius = maxRadius;
    this.color = color;
    this.speed = speed;
    this.lineWidth = 6;
    this.active = true;
  }

  update(dt) {
    if (!this.active) return;
    this.radius += this.speed * (dt / 16.66);
    if (this.radius >= this.maxRadius) {
      this.active = false;
    }
  }

  draw(ctx) {
    if (!this.active) return;
    const progress = this.radius / this.maxRadius;
    const alpha = Math.max(0, 1 - progress);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = Math.max(1, this.lineWidth * (1 - progress * 0.7));
    ctx.shadowBlur = 10;
    ctx.shadowColor = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

class FXManager {
  constructor() {
    // Particle pool (tái sử dụng đối tượng, chống thu gom rác gây lag)
    this.particlePoolSize = 600;
    this.particles = Array.from({ length: this.particlePoolSize }, () => new Particle());
    this.nextParticleIdx = 0;

    // Floating text pool
    this.textPoolSize = 150;
    this.texts = Array.from({ length: this.textPoolSize }, () => new FloatingText());
    this.nextTextIdx = 0;

    // Shockwave pool
    this.shockwavePoolSize = 30;
    this.shockwaves = Array.from({ length: this.shockwavePoolSize }, () => new Shockwave());
    this.nextShockwaveIdx = 0;

    // Screen Shake
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.shakeOffset = { x: 0, y: 0 };
  }

  spawnParticle(x, y, vx, vy, size, color, decay, shape = "circle") {
    const p = this.particles[this.nextParticleIdx];
    p.init(x, y, vx, vy, size, color, decay, shape);
    this.nextParticleIdx = (this.nextParticleIdx + 1) % this.particlePoolSize;
  }

  spawnExplosion(x, y, count = 25, color = "#ff9a3c", sizeRange = [2, 6]) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6 + 1.5;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const size = Math.random() * (sizeRange[1] - sizeRange[0]) + sizeRange[0];
      const decay = Math.random() * 0.025 + 0.015;
      this.spawnParticle(x, y, vx, vy, size, color, decay, Math.random() > 0.4 ? "spark" : "circle");
    }
  }

  spawnSmokeTrail(x, y, color = "rgba(200, 200, 200, 0.5)") {
    const vx = (Math.random() - 0.5) * 0.8;
    const vy = (Math.random() - 0.5) * 0.8;
    this.spawnParticle(x, y, vx, vy, Math.random() * 4 + 2, color, 0.04, "smoke");
  }

  spawnText(x, y, text, color = "#fff", fontSize = 14, isBig = false) {
    const t = this.texts[this.nextTextIdx];
    t.init(x, y, text, color, fontSize, isBig);
    this.nextTextIdx = (this.nextTextIdx + 1) % this.textPoolSize;
  }

  spawnShockwave(x, y, maxRadius, color = "#00d2ff", speed = 8) {
    const sw = this.shockwaves[this.nextShockwaveIdx];
    sw.init(x, y, maxRadius, color, speed);
    this.nextShockwaveIdx = (this.nextShockwaveIdx + 1) % this.shockwavePoolSize;
  }

  triggerShake(intensity = 8, durationMs = 250) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(this.shakeDuration, durationMs);
  }

  update(dt) {
    // Cập nhật hạt
    for (let i = 0; i < this.particlePoolSize; i++) {
      if (this.particles[i].active) {
        this.particles[i].update(dt);
      }
    }

    // Cập nhật chữ bay
    for (let i = 0; i < this.textPoolSize; i++) {
      if (this.texts[i].active) {
        this.texts[i].update(dt);
      }
    }

    // Cập nhật sóng chấn động
    for (let i = 0; i < this.shockwavePoolSize; i++) {
      if (this.shockwaves[i].active) {
        this.shockwaves[i].update(dt);
      }
    }

    // Rung màn hình
    if (this.shakeDuration > 0) {
      this.shakeDuration -= dt;
      this.shakeOffset.x = (Math.random() * 2 - 1) * this.shakeIntensity;
      this.shakeOffset.y = (Math.random() * 2 - 1) * this.shakeIntensity;
      if (this.shakeDuration <= 0) {
        this.shakeOffset.x = 0;
        this.shakeOffset.y = 0;
        this.shakeIntensity = 0;
      }
    }
  }

  draw(ctx) {
    // Vẽ sóng chấn động dưới
    for (let i = 0; i < this.shockwavePoolSize; i++) {
      if (this.shockwaves[i].active) {
        this.shockwaves[i].draw(ctx);
      }
    }

    // Vẽ hạt
    for (let i = 0; i < this.particlePoolSize; i++) {
      if (this.particles[i].active) {
        this.particles[i].draw(ctx);
      }
    }

    // Vẽ chữ bay trên cùng
    for (let i = 0; i < this.textPoolSize; i++) {
      if (this.texts[i].active) {
        this.texts[i].draw(ctx);
      }
    }
  }
}

window.fxManager = new FXManager();
