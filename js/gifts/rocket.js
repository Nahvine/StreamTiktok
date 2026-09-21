/**
 * GIFT: ROCKET (Tên lửa tầm nhiệt)
 */
class Rocket {
  constructor(x, y, target, damage, color, owner) {
    this.x = x;
    this.y = y;
    this.target = target;
    this.damage = damage;
    this.color = color;
    this.owner = owner;
    this.speed = 6.5;
    this.vx = (Math.random() - 0.5) * 4;
    this.vy = -6;
    this.isAlive = true;
    this.lifeTime = 0;
  }

  update(dt, enemies) {
    if (!this.isAlive) return;

    this.lifeTime += dt;
    // Vệt khói lửa phản lực hồng phấn + cánh hoa hồng bay lượn
    window.fxManager.spawnSmokeTrail(this.x, this.y, "rgba(251, 113, 133, 0.45)");
    if (Math.random() < 0.45) {
      window.fxManager.spawnRosePetalTrail(this.x, this.y);
    }

    if (this.target && this.target.isAlive) {
      const dx = this.target.x - this.x;
      const dy = this.target.y - this.y;
      const distSq = dx * dx + dy * dy;
      const dist = distSq > 0 ? Math.sqrt(distSq) : 1;
      const targetVx = (dx / dist) * this.speed;
      const targetVy = (dy / dist) * this.speed;
      this.vx += (targetVx - this.vx) * 0.12 * (dt / 16.66);
      this.vy += (targetVy - this.vy) * 0.12 * (dt / 16.66);
    }

    this.x += this.vx * (dt / 16.66);
    this.y += this.vy * (dt / 16.66);

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.isAlive) continue;
      const ex = e.x - this.x;
      const ey = e.y - this.y;
      const hitRadius = e.radius + 8;
      if (ex * ex + ey * ey <= hitRadius * hitRadius) {
        this.explode(enemies);
        return;
      }
    }

    if (this.lifeTime > 4000) {
      this.explode(enemies);
    }
  }

  explode(enemies) {
    this.isAlive = false;
    window.soundEngine.playExplosion(1.6);
    // Vụ nổ nở hoa hồng thần tốc (Rose Blossom Detonation)
    window.fxManager.spawnRoseBlossomExplosion(this.x, this.y, this.damage);
    window.fxManager.triggerShake(5, 180);

    const splashRadius = 85;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.isAlive) continue;
      const exd = e.x - this.x;
      const eyd = e.y - this.y;
      const distSq = exd * exd + eyd * eyd;
      if (distSq <= splashRadius * splashRadius) {
        const dist = Math.sqrt(distSq);
        const falloff = 1 - (dist / splashRadius) * 0.5;
        let finalDamage = this.damage * falloff;

        // HIỆU ỨNG CÂN BẰNG ĐẶC BIỆT: Tên Lửa Hoa Hồng khắc chế Titan Boss!
        // Gây thêm 4% máu tối đa và làm chậm Boss trong 1 giây để thợ săn dồn sát thương
        if (e.isTitanBoss) {
          finalDamage += Math.min(650, e.maxHp * 0.04);
          e.bossSlowTimer = 1000;
          window.fxManager.spawnText(e.x, e.y - e.radius - 35, "🌹 BOSS ARMOR BREAK!", "#f43f5e", 15, true);
        }

        e.takeDamage(finalDamage, this.owner);
      }
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;

    // 1. Hồng tâm khóa mục tiêu công nghệ cao (Target-Lock Reticle)
    if (this.target && this.target.isAlive) {
      ctx.save();
      const tx = this.target.x;
      const ty = this.target.y;
      const tr = this.target.radius + 11;
      const pulse = Math.sin(Date.now() * 0.012) * 2.5;

      ctx.strokeStyle = "rgba(244, 63, 94, 0.8)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(tx, ty, tr + pulse, 0, Math.PI * 2);
      ctx.stroke();

      // 4 góc ngoặc ngắm bắn
      [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach(ang => {
        const bx = tx + Math.cos(ang) * (tr + pulse);
        const by = ty + Math.sin(ang) * (tr + pulse);
        ctx.fillStyle = "#f43f5e";
        ctx.beginPath();
        ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // 2. Thân Tên Lửa Hoa Hồng Mecha hiện đại
    ctx.save();
    const angle = Math.atan2(this.vy, this.vx);
    ctx.translate(this.x, this.y);
    ctx.rotate(angle);

    // Lửa phản lực phụt ra phía sau (Animated Jet Flame)
    const flameLen = 12 + Math.random() * 7;
    const grad = ctx.createLinearGradient(0, 0, -flameLen, 0);
    grad.addColorStop(0, "#fbbf24");
    grad.addColorStop(0.5, "#f43f5e");
    grad.addColorStop(1, "rgba(244, 63, 94, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-7, -3);
    ctx.lineTo(-7 - flameLen, 0);
    ctx.lineTo(-7, 3);
    ctx.closePath();
    ctx.fill();

    // Thân tên lửa đỏ hoa hồng ánh kim
    ctx.fillStyle = "#e11d48";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-8, -4, 16, 8, 3);
    else ctx.rect(-8, -4, 16, 8);
    ctx.fill();

    // Vạch viền highlight sáng bóng
    ctx.fillStyle = "#fda4af";
    ctx.fillRect(-6, -3, 10, 2);

    // Cánh tên lửa dạng cánh hoa (Rose Fins)
    ctx.fillStyle = "#be123c";
    ctx.beginPath();
    ctx.moveTo(-3, -4);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-1, -4);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-3, 4);
    ctx.lineTo(-8, 9);
    ctx.lineTo(-1, 4);
    ctx.closePath();
    ctx.fill();

    // Đầu đạn pha lê hoa hồng (Crystal Rose Warhead)
    ctx.fillStyle = "#ffe4e6";
    ctx.beginPath();
    ctx.moveTo(8, -4);
    ctx.lineTo(16, 0);
    ctx.lineTo(8, 4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

if (typeof window !== "undefined") window.Rocket = Rocket;
if (typeof global !== "undefined") global.Rocket = Rocket;
