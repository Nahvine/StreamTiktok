/**
 * PARTICLE & VISUAL FX ENGINE (LIGHT MODE COMPLIANT)
 * Tối ưu hóa hiệu năng cao 60-120 FPS.
 * Bao gồm: Particle Pool, Floating Text, Speech Bubbles (Bong bóng thoại),
 * Hex Shield, Muzzle Flash, Shockwaves & Screen Shake.
 */

class Particle {
  constructor() {
    this.active = false;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.size = 2;
    this.color = "#000";
    this.alpha = 1;
    this.decay = 0.02;
    this.shape = "circle"; // "circle", "spark", "smoke", "dust"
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
      ctx.lineTo(this.x - this.vx * 2.2, this.y - this.vy * 2.2);
      ctx.stroke();
    } else if (this.shape === "smoke" || this.shape === "dust") {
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
    this.color = "#0f172a";
    this.fontSize = 14;
    this.alpha = 1;
    this.vy = -1.2;
    this.scale = 1;
  }

  init(x, y, text, color = "#0f172a", fontSize = 14, isBig = false) {
    this.x = x + (Math.random() * 20 - 10);
    this.y = y + (Math.random() * 8 - 4);
    this.text = text;
    this.color = color;
    this.fontSize = fontSize;
    this.alpha = 1;
    this.vy = isBig ? -2.2 : -1.3;
    this.scale = isBig ? 1.3 : 1;
    this.active = true;
  }

  update(dt) {
    if (!this.active) return;
    this.y += this.vy * (dt / 16.66);
    this.alpha -= 0.022 * (dt / 16.66);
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
    ctx.shadowBlur = 3;
    ctx.shadowColor = "rgba(255, 255, 255, 0.8)";
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
}

class SpeechBubble {
  constructor() {
    this.active = false;
    this.targetUnit = null;
    this.text = "";
    this.alpha = 1;
    this.lifeTime = 0;
    this.maxLifeTime = 2200; // ms
  }

  init(targetUnit, text) {
    this.targetUnit = targetUnit;
    this.text = text.length > 28 ? text.substring(0, 25) + "..." : text;
    this.alpha = 1;
    this.lifeTime = 0;
    this.active = true;
  }

  update(dt) {
    if (!this.active || !this.targetUnit || !this.targetUnit.isAlive) {
      this.active = false;
      return;
    }
    this.lifeTime += dt;
    if (this.lifeTime >= this.maxLifeTime) {
      this.alpha -= 0.05 * (dt / 16.66);
      if (this.alpha <= 0) {
        this.active = false;
      }
    }
  }

  draw(ctx) {
    if (!this.active || !this.targetUnit) return;

    const x = this.targetUnit.x;
    const y = this.targetUnit.y - this.targetUnit.radius - 32;

    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);

    ctx.font = "600 12px 'Inter', sans-serif";
    const textWidth = ctx.measureText(this.text).width;
    const paddingX = 10;
    const paddingY = 6;
    const bubbleWidth = Math.max(48, textWidth + paddingX * 2);
    const bubbleHeight = 24;
    const bx = x - bubbleWidth / 2;
    const by = y - bubbleHeight;
    const radius = 8;

    // Bóng đổ mềm mại phong cách Light Mode
    ctx.shadowColor = "rgba(0, 0, 0, 0.12)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;

    // Thân bong bóng thoại màu trắng ngọc trai
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(bx + radius, by);
    ctx.lineTo(bx + bubbleWidth - radius, by);
    ctx.quadraticCurveTo(bx + bubbleWidth, by, bx + bubbleWidth, by + radius);
    ctx.lineTo(bx + bubbleWidth, by + bubbleHeight - radius);
    ctx.quadraticCurveTo(bx + bubbleWidth, by + bubbleHeight, bx + bubbleWidth - radius, by + bubbleHeight);
    
    // Mũi nhọn trỏ xuống đầu tướng
    ctx.lineTo(x + 5, by + bubbleHeight);
    ctx.lineTo(x, by + bubbleHeight + 6);
    ctx.lineTo(x - 5, by + bubbleHeight);

    ctx.lineTo(bx + radius, by + bubbleHeight);
    ctx.quadraticCurveTo(bx, by + bubbleHeight, bx, by + bubbleHeight - radius);
    ctx.lineTo(bx, by + radius);
    ctx.quadraticCurveTo(bx, by, bx + radius, by);
    ctx.closePath();
    ctx.fill();

    // Viền sáng theo màu phe
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = this.targetUnit.color || "#0284c7";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Nội dung chữ bình luận sắc nét
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.text, x, by + bubbleHeight / 2);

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
    this.color = "#0284c7";
    this.lineWidth = 4;
    this.speed = 8;
  }

  init(x, y, maxRadius, color = "#0284c7", speed = 8) {
    this.x = x;
    this.y = y;
    this.radius = 8;
    this.maxRadius = maxRadius;
    this.color = color;
    this.speed = speed;
    this.lineWidth = 4;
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
    ctx.shadowBlur = 6;
    ctx.shadowColor = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

class FXManager {
  constructor() {
    this.particlePoolSize = 600;
    this.particles = Array.from({ length: this.particlePoolSize }, () => new Particle());
    this.nextParticleIdx = 0;

    this.textPoolSize = 150;
    this.texts = Array.from({ length: this.textPoolSize }, () => new FloatingText());
    this.nextTextIdx = 0;

    this.bubblePoolSize = 40;
    this.bubbles = Array.from({ length: this.bubblePoolSize }, () => new SpeechBubble());
    this.nextBubbleIdx = 0;

    this.shockwavePoolSize = 30;
    this.shockwaves = Array.from({ length: this.shockwavePoolSize }, () => new Shockwave());
    this.nextShockwaveIdx = 0;

    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.shakeOffset = { x: 0, y: 0 };
  }

  spawnParticle(x, y, vx, vy, size, color, decay, shape = "circle") {
    const p = this.particles[this.nextParticleIdx];
    p.init(x, y, vx, vy, size, color, decay, shape);
    this.nextParticleIdx = (this.nextParticleIdx + 1) % this.particlePoolSize;
  }

  spawnExplosion(x, y, count = 25, color = "#ea580c", sizeRange = [2, 6]) {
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

  spawnSmokeTrail(x, y, color = "rgba(148, 163, 184, 0.4)") {
    const vx = (Math.random() - 0.5) * 0.8;
    const vy = (Math.random() - 0.5) * 0.8;
    this.spawnParticle(x, y, vx, vy, Math.random() * 4 + 2, color, 0.04, "smoke");
  }

  spawnDustImpulse(x, y, dirAngle, color = "rgba(148, 163, 184, 0.6)") {
    for (let i = 0; i < 5; i++) {
      const angle = dirAngle + Math.PI + (Math.random() - 0.5) * 0.9;
      const speed = Math.random() * 3 + 1;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      this.spawnParticle(x, y, vx, vy, Math.random() * 4 + 2, color, 0.06, "dust");
    }
  }

  spawnText(x, y, text, color = "#0f172a", fontSize = 14, isBig = false) {
    const t = this.texts[this.nextTextIdx];
    t.init(x, y, text, color, fontSize, isBig);
    this.nextTextIdx = (this.nextTextIdx + 1) % this.textPoolSize;
  }

  spawnSpeechBubble(targetUnit, text) {
    const b = this.bubbles[this.nextBubbleIdx];
    b.init(targetUnit, text);
    this.nextBubbleIdx = (this.nextBubbleIdx + 1) % this.bubblePoolSize;
  }

  spawnShockwave(x, y, maxRadius, color = "#0284c7", speed = 8) {
    const sw = this.shockwaves[this.nextShockwaveIdx];
    sw.init(x, y, maxRadius, color, speed);
    this.nextShockwaveIdx = (this.nextShockwaveIdx + 1) % this.shockwavePoolSize;
  }

  triggerShake(intensity = 7, durationMs = 220) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(this.shakeDuration, durationMs);
  }

  update(dt) {
    for (let i = 0; i < this.particlePoolSize; i++) {
      if (this.particles[i].active) this.particles[i].update(dt);
    }
    for (let i = 0; i < this.textPoolSize; i++) {
      if (this.texts[i].active) this.texts[i].update(dt);
    }
    for (let i = 0; i < this.bubblePoolSize; i++) {
      if (this.bubbles[i].active) this.bubbles[i].update(dt);
    }
    for (let i = 0; i < this.shockwavePoolSize; i++) {
      if (this.shockwaves[i].active) this.shockwaves[i].update(dt);
    }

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
    for (let i = 0; i < this.shockwavePoolSize; i++) {
      if (this.shockwaves[i].active) this.shockwaves[i].draw(ctx);
    }
    for (let i = 0; i < this.particlePoolSize; i++) {
      if (this.particles[i].active) this.particles[i].draw(ctx);
    }
    for (let i = 0; i < this.textPoolSize; i++) {
      if (this.texts[i].active) this.texts[i].draw(ctx);
    }
    for (let i = 0; i < this.bubblePoolSize; i++) {
      if (this.bubbles[i].active) this.bubbles[i].draw(ctx);
    }
  }
}

window.fxManager = new FXManager();
