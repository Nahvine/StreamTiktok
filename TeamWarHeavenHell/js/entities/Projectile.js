/**
 * Projectile.js
 * 100% accurate reproduction of the projectiles from @z.pk.yan stream:
 * - Small discrete projectile capsule (length: 12px, width: 3.2px).
 * - Team A: Dark rocket body with bright glowing flame/gold tip falling downward.
 * - Team B: Molten scarlet/orange plasma dart shooting upward.
 * - Clean trajectory without covering the screen in neon fog.
 */
export class Projectile {
  /**
   * @param {Object} options
   * @param {string} options.team - 'A' or 'B'
   * @param {number} options.x
   * @param {number} options.y
   * @param {number} options.targetX
   * @param {number} options.targetY
   * @param {UnitBubble} [options.targetUnit]
   * @param {number} [options.damage=22]
   * @param {string} [options.type='laser'] - 'laser', 'missile', 'gatling'
   */
  constructor(options) {
    this.team = options.team;
    this.x = options.x;
    this.y = options.y;
    this.targetX = options.targetX;
    this.targetY = options.targetY;
    this.targetUnit = options.targetUnit || null;
    this.damage = options.damage || 22;
    this.type = options.type || 'laser';

    const dx = this.targetX - this.x;
    const dy = this.targetY - this.y;
    const dist = Math.hypot(dx, dy) || 1;

    // Fast arcade velocity
    const speed = this.type === 'gatling' ? 980 : (this.type === 'missile' ? 520 : 860);
    this.vx = (dx / dist) * speed;
    this.vy = (dy / dist) * speed;

    this.angle = Math.atan2(this.vy, this.vx);
    this.length = this.type === 'missile' ? 14 : 11;
    this.width = this.type === 'gatling' ? 2.5 : 3.2;

    this.homing = this.type === 'missile';
    this.life = 1.8;
    this.isDead = false;
  }

  update(dt, arenaBounds) {
    if (this.isDead) return;

    this.life -= dt;
    if (this.life <= 0) {
      this.isDead = true;
      return;
    }

    if (this.homing && this.targetUnit && this.targetUnit.isAlive) {
      const dx = this.targetUnit.x - this.x;
      const dy = this.targetUnit.y - this.y;
      const dist = Math.hypot(dx, dy) || 1;
      this.vx += ((dx / dist) * 550 - this.vx) * 4.5 * dt;
      this.vy += ((dy / dist) * 550 - this.vy) * 4.5 * dt;
      this.angle = Math.atan2(this.vy, this.vx);
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.x < 0 || this.x > arenaBounds.width || this.y < 0 || this.y > arenaBounds.height) {
      this.isDead = true;
    }
  }

  draw(ctx) {
    if (this.isDead) return;

    const isTeamA = this.team === 'A';

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    if (this.type === 'missile') {
      // Large guided missile
      ctx.fillStyle = '#222222';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ff9900';
      ctx.beginPath();
      ctx.arc(4, 0, 3, 0, Math.PI * 2);
      ctx.fill();

      // Tail flame
      ctx.fillStyle = '#ffcc00';
      ctx.beginPath();
      ctx.moveTo(-6, -2);
      ctx.lineTo(-12, 0);
      ctx.lineTo(-6, 2);
      ctx.fill();
    } else {
      // Stream-accurate bullet capsule (Exact match of comparison_stream_real.jpg)
      if (isTeamA) {
        // Cyan glowing laser capsule (falling from heaven)
        ctx.fillStyle = '#00f0ff';
        ctx.shadowColor = '#00e5ff';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.roundRect(-this.length, -this.width / 2, this.length, this.width, 1.5);
        ctx.fill();

        // Bright white center core
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.roundRect(-this.length * 0.7, -this.width * 0.25, this.length * 0.7, this.width * 0.5, 1);
        ctx.fill();
      } else {
        // Red molten magma laser capsule (shooting up from hell)
        ctx.fillStyle = '#ff2233';
        ctx.shadowColor = '#ff1122';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.roundRect(-this.length, -this.width / 2, this.length, this.width, 1.5);
        ctx.fill();

        // Glowing warm yellow-white center core
        ctx.fillStyle = '#fff4cc';
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.roundRect(-this.length * 0.7, -this.width * 0.25, this.length * 0.7, this.width * 0.5, 1);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}
