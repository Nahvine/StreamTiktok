/**
 * CORE: BULLET (Đạn pháo cơ bản)
 */
class Bullet {
  constructor(x, y, vx, vy, damage, color, owner) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.damage = damage;
    this.color = color;
    this.owner = owner;
    this.radius = 4.5;
    this.isAlive = true;
    this.lifeTime = 0;
    this.maxLifeTime = 4500; // Đạn bay xa xuyên suốt sân đấu rộng rãi
    this.pierceObstacles = false; // Khi bật, đạn xuyên qua mọi hình khối/vật cản để chạm thẳng vào địch
    this.isRoseTurretBullet = false;
    this.isPlasmaNeedle = false;
    this.piercedShapeIds = null;
  }

  update(dt, enemies, shapes = [], enemySwarms = [], enemyClones = []) {
    if (!this.isAlive) return;

    this.lifeTime += dt;
    if (this.lifeTime >= this.maxLifeTime) {
      this.isAlive = false;
      return;
    }

    this.x += this.vx * (dt / 16.66);
    this.y += this.vy * (dt / 16.66);

    if (Math.random() < 0.25) {
      window.fxManager.spawnParticle(this.x, this.y, 0, 0, 2, this.color, 0.08, "circle");
    }

    // Va chạm với tướng đối phương (Thuật toán Fast AABB + Squared Distance, loại bỏ Math.sqrt)
    const bx = this.x;
    const by = this.y;
    const br = this.radius;

    for (let i = 0; i < enemies.length; i++) {
      const enemy = enemies[i];
      if (!enemy.isAlive) continue;
      const maxR = enemy.radius + br;
      const dx = enemy.x - bx;
      if (dx > -maxR && dx < maxR) {
        const dy = enemy.y - by;
        if (dy > -maxR && dy < maxR && (dx * dx + dy * dy <= maxR * maxR)) {
          enemy.takeDamage(this.damage, this.owner);
          this.isAlive = false;
          return;
        }
      }
    }

    // Va chạm với lính nhân bản Clone đối phương (Clone hứng đạn, che chắn và chia lửa cho tướng)
    if (enemyClones && enemyClones.length > 0) {
      for (let cIdx = 0; cIdx < enemyClones.length; cIdx++) {
        const c = enemyClones[cIdx];
        if (!c || !c.isAlive || !c.isSpawned) continue;
        const maxR = c.radius + br;
        const dx = c.x - bx;
        if (dx > -maxR && dx < maxR) {
          const dy = c.y - by;
          if (dy > -maxR && dy < maxR && (dx * dx + dy * dy <= maxR * maxR)) {
            c.takeDamage(this.damage, this.owner);
            if (!this.pierceObstacles) {
              this.isAlive = false;
              return;
            }
          }
        }
      }
    }

    // Va chạm với bầy sinh vật bay đối phương (Dơi có thể bị bắn hạ, che chắn đạn)
    if (enemySwarms && enemySwarms.length > 0) {
      for (let sIdx = 0; sIdx < enemySwarms.length; sIdx++) {
        const swarm = enemySwarms[sIdx];
        if (!swarm || !swarm.isAlive || !swarm.creatures) continue;
        const creatures = swarm.creatures;
        const cLen = creatures.length;
        for (let cIdx = 0; cIdx < cLen; cIdx++) {
          const c = creatures[cIdx];
          if (!c || !c.isAlive) continue;
          const maxR = c.radius + br;
          const dx = c.x - bx;
          if (dx > -maxR && dx < maxR) {
            const dy = c.y - by;
            if (dy > -maxR && dy < maxR && (dx * dx + dy * dy <= maxR * maxR)) {
              c.takeDamage(this.damage, this.owner);
              if (!this.pierceObstacles) {
                this.isAlive = false;
                return;
              }
            }
          }
        }
      }
    }

    // Va chạm với các hình khối Diep.io
    if (!this.pierceObstacles) {
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        if (!s.isAlive) continue;
        const maxR = s.radius + br;
        const dx = s.x - bx;
        if (dx > -maxR && dx < maxR) {
          const dy = s.y - by;
          if (dy > -maxR && dy < maxR && (dx * dx + dy * dy <= maxR * maxR)) {
            s.takeDamage(this.damage, this.owner);
            window.soundEngine.playShapePop();
            window.fxManager.spawnParticle(bx, by, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 3, s.color, 0.08, "spark");
            this.isAlive = false;
            return;
          }
        }
      }
    } else {
      // Đạn xuyên thấu (Rose Turret): Bắn xuyên qua các hình khối/vật cản để tiến thẳng đến mục tiêu kẻ địch
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        if (!s.isAlive) continue;
        const maxR = s.radius + br;
        const dx = s.x - bx;
        if (dx > -maxR && dx < maxR) {
          const dy = s.y - by;
          if (dy > -maxR && dy < maxR && (dx * dx + dy * dy <= maxR * maxR)) {
            if (!this.piercedShapeIds) this.piercedShapeIds = new Set();
            if (!this.piercedShapeIds.has(s)) {
              this.piercedShapeIds.add(s);
              s.takeDamage(this.damage * 0.4, this.owner);
              window.fxManager.spawnParticle(bx, by, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 3, "#fb7185", 0.08, "spark");
            }
          }
        }
      }
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;

    if (this.isPlasmaNeedle) {
      ctx.save();
      const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy) || 1;
      const tailLen = 16;
      const nx = this.vx / speed;
      const ny = this.vy / speed;

      const tailX = this.x - nx * tailLen;
      const tailY = this.y - ny * tailLen;

      // Vệt phi châm năng lượng tím neon bén ngọt (Dual-stroke neon laser: Zero-allocation)
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(this.x, this.y);
      ctx.strokeStyle = "rgba(168, 85, 247, 0.75)";
      ctx.lineWidth = 3.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(tailX + nx * 4, tailY + ny * 4);
      ctx.lineTo(this.x, this.y);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Đầu phi châm phát quang
      ctx.beginPath();
      ctx.arc(this.x, this.y, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(168, 85, 247, 0.35)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(this.x, this.y, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      ctx.restore();
      return;
    }

    if (this.isRoseTurretBullet) {
      ctx.save();
      const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy) || 1;
      const tailLen = 14;
      const nx = this.vx / speed;
      const ny = this.vy / speed;

      const tailX = this.x - nx * tailLen;
      const tailY = this.y - ny * tailLen;

      // Vệt sáng tracer đạn đôi năng lượng cao (Dual-stroke neon: Zero-allocation)
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(this.x, this.y);
      ctx.strokeStyle = "rgba(251, 113, 133, 0.75)";
      ctx.lineWidth = this.radius * 1.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(tailX + nx * 3, tailY + ny * 3);
      ctx.lineTo(this.x, this.y);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = this.radius * 0.7;
      ctx.stroke();

      // Đầu đạn sáng rực lõi trắng viền hồng rực
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius * 1.8, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(244, 63, 94, 0.28)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius * 1.4, 0, Math.PI * 2);
      ctx.strokeStyle = "#fb7185";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 1.4, 0, Math.PI * 2);
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

if (typeof window !== "undefined") window.Bullet = Bullet;
if (typeof global !== "undefined") global.Bullet = Bullet;
