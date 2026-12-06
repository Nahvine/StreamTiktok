/**
 * GIFT: CLUSTER BOMB (Bom chùm rải thảm)
 */
class ClusterBomb {
  constructor(startX, startY, targetX, targetY, damage, color, owner, flightTime = 700, arcHeight = 120) {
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
    this.flightTime = flightTime || 700;
    this.arcHeight = arcHeight || 120;
    this.isAlive = true;
  }

  update(dt, enemies = [], enemyClones = [], enemySwarms = []) {
    if (!this.isAlive) return;
    this.progress += dt / this.flightTime;

    if (this.progress < 1) {
      const t = this.progress;
      this.x = this.startX + (this.targetX - this.startX) * t;
      const linearY = this.startY + (this.targetY - this.startY) * t;
      const arc = 4 * this.arcHeight * t * (1 - t);
      this.y = linearY - arc;
      if (window.fxManager && window.fxManager.spawnParticle) {
        window.fxManager.spawnParticle(this.x, this.y, 0, 0, 3.5, "#10b981", 0.06, "spark");
        window.fxManager.spawnParticle(this.x, this.y, 0, 0, 2, "#f59e0b", 0.08, "spark");
      }
    } else {
      this.detonate(enemies, enemyClones, enemySwarms);
    }
  }

  detonate(enemies = [], enemyClones = [], enemySwarms = []) {
    this.isAlive = false;
    if (window.soundEngine && window.soundEngine.playExplosion) {
      window.soundEngine.playExplosion(2.2);
    }
    if (window.fxManager) {
      // 1. Sóng chấn đôi đa tầng: Ngọc lục bảo tỏa rộng (165px) & Lõi vàng óng bùng nổ (100px)
      window.fxManager.spawnShockwave(this.targetX, this.targetY, 165, "#10b981", 8);
      window.fxManager.spawnShockwave(this.targetX, this.targetY, 105, "#fbbf24", 11);

      // 2. Cụm hạt lửa nổ bộc phá đa sắc (Emerald, Jade, Gold, Amber, Ruby sparks)
      window.fxManager.spawnExplosion(this.targetX, this.targetY, 32, "#10b981", [4, 9]);
      window.fxManager.spawnExplosion(this.targetX, this.targetY, 24, "#fbbf24", [3, 7]);
      window.fxManager.spawnExplosion(this.targetX, this.targetY, 16, "#f97316", [2, 5]);

      // 3. Mảnh đạn pháo sáng chói bung tỏa 8 hướng hình ngôi sao
      if (window.fxManager.spawnParticle) {
        for (let s = 0; s < 8; s++) {
          const angle = (s / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
          const spd = Math.random() * 4.5 + 3.5;
          window.fxManager.spawnParticle(
            this.targetX,
            this.targetY,
            Math.cos(angle) * spd,
            Math.sin(angle) * spd,
            4.2,
            s % 2 === 0 ? "#34d399" : "#fcd34d",
            0.028,
            "spark"
          );
        }
      }

      window.fxManager.triggerShake(10, 320);
    }

    const radius = 160;
    const radiusSq = radius * radius;
    const dmg = this.damage;
    const owner = this.owner;
    const tx = this.targetX;
    const ty = this.targetY;

    // Helper vòng lặp 0 allocation
    const applySplashToGroup = (targetList) => {
      if (!targetList) return;
      const len = targetList.length;
      for (let i = 0; i < len; i++) {
        const e = targetList[i];
        if (!e || !e.isAlive) continue;
        const bxd = e.x - tx;
        const byd = e.y - ty;
        const distSq = bxd * bxd + byd * byd;
        if (distSq <= radiusSq) {
          const dist = Math.sqrt(distSq);
          const falloff = 1 - (dist / radius) * 0.35;
          e.takeDamage(dmg * falloff, owner);
        }
      }
    };

    applySplashToGroup(enemies);
    applySplashToGroup(enemyClones);
    if (enemySwarms && enemySwarms.length > 0) {
      for (let i = 0; i < enemySwarms.length; i++) {
        const s = enemySwarms[i];
        if (s && s.isAlive && s.creatures) {
          applySplashToGroup(s.creatures);
        }
      }
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;
    ctx.save();
    // Vẽ thân bom chùm ngọc lục bảo viền vàng óng
    ctx.beginPath();
    ctx.arc(this.x, this.y, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = "#059669";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#34d399";
    ctx.stroke();

    // Điểm sáng trung tâm
    ctx.beginPath();
    ctx.arc(this.x, this.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = "#f59e0b";
    ctx.fill();
    ctx.restore();
  }
}

if (typeof window !== "undefined") window.ClusterBomb = ClusterBomb;
if (typeof global !== "undefined") global.ClusterBomb = ClusterBomb;
