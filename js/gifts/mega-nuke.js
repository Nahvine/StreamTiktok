/**
 * GIFT: MEGA NUKE (Siêu bom hạt nhân quét sạch bản đồ)
 */
class MegaNuke {
  constructor(targetX, targetY, damage, donorName, teamName, owner) {
    this.x = targetX;
    this.y = targetY;
    this.damage = damage;
    this.donorName = donorName;
    this.teamName = teamName;
    this.owner = owner;
    this.radius = 10;
    this.maxRadius = 380;
    this.isAlive = true;
    this.duration = 1600;
    this.elapsed = 0;

    window.soundEngine.playMegaNuke();
    window.fxManager.triggerShake(22, 900);
  }

  update(dt, enemies) {
    if (!this.isAlive) return;
    this.elapsed += dt;
    this.radius = (this.elapsed / this.duration) * this.maxRadius;

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.isAlive) continue;
      const nxd = e.x - this.x;
      const nyd = e.y - this.y;
      if (nxd * nxd + nyd * nyd <= this.radius * this.radius && !e._hitByNuke) {
        e._hitByNuke = true;
        e.takeDamage(this.damage, this.owner);
        window.fxManager.spawnExplosion(e.x, e.y, 15, "#0284c7", [3, 7]);
      }
    }

    if (this.elapsed >= this.duration) {
      this.isAlive = false;
      enemies.forEach(e => { delete e._hitByNuke; });
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;
    const progress = this.elapsed / this.duration;
    const alpha = Math.max(0, 1 - progress);

    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius);
    grad.addColorStop(0, `rgba(255, 255, 255, ${alpha * 0.85})`);
    grad.addColorStop(0.3, `rgba(2, 132, 199, ${alpha * 0.6})`);
    grad.addColorStop(0.7, `rgba(225, 29, 72, ${alpha * 0.4})`);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(15, 23, 42, ${alpha * 0.6})`;
    ctx.lineWidth = 6 * (1 - progress);
    ctx.stroke();

    ctx.restore();
  }
}

if (typeof window !== "undefined") window.MegaNuke = MegaNuke;
if (typeof global !== "undefined") global.MegaNuke = MegaNuke;
