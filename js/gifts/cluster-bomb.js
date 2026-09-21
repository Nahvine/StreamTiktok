/**
 * GIFT: CLUSTER BOMB (Bom chùm rải thảm)
 */
class ClusterBomb {
  constructor(startX, startY, targetX, targetY, damage, color, owner) {
    this.x = startX;
    this.y = startY;
    this.startX = startX;
    this.startY = startY;
    this.targetX = targetX;
    this.targetY = targetY;
    this.damage = damage;
    this.color = color;
    this.owner = owner;
    this.progress = 0;
    this.flightTime = 700;
    this.arcHeight = 120;
    this.isAlive = true;
  }

  update(dt, enemies) {
    if (!this.isAlive) return;
    this.progress += dt / this.flightTime;

    if (this.progress < 1) {
      const t = this.progress;
      this.x = this.startX + (this.targetX - this.startX) * t;
      const linearY = this.startY + (this.targetY - this.startY) * t;
      const arc = 4 * this.arcHeight * t * (1 - t);
      this.y = linearY - arc;
      window.fxManager.spawnParticle(this.x, this.y, 0, 0, 3, "#ea580c", 0.05, "spark");
    } else {
      this.detonate(enemies);
    }
  }

  detonate(enemies) {
    this.isAlive = false;
    window.soundEngine.playExplosion(2.2);
    window.fxManager.spawnExplosion(this.targetX, this.targetY, 50, "#ea580c", [4, 9]);
    window.fxManager.spawnShockwave(this.targetX, this.targetY, 150, "#e11d48", 9);
    window.fxManager.triggerShake(10, 300);

    const radius = 150;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.isAlive) continue;
      const bxd = e.x - this.targetX;
      const byd = e.y - this.targetY;
      const distSq = bxd * bxd + byd * byd;
      if (distSq <= radius * radius) {
        const dist = Math.sqrt(distSq);
        const falloff = 1 - (dist / radius) * 0.4;
        e.takeDamage(this.damage * falloff, this.owner);
      }
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x, this.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#e11d48";
    ctx.fill();
    ctx.restore();
  }
}

if (typeof window !== "undefined") window.ClusterBomb = ClusterBomb;
if (typeof global !== "undefined") global.ClusterBomb = ClusterBomb;
