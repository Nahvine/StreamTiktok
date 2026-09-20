/**
 * ENTITIES SYSTEM (LIGHT MODE & MECHA SPRITES)
 * Tướng Mecha người xem, Đạn pháo, Tên lửa, Laser vệ tinh, Bom chùm, Siêu Nuke.
 */

class Unit {
  constructor(id, name, team, x, y, config, avatarUrl = null) {
    this.id = id;
    this.name = name;
    this.team = team; // "LEFT" hoặc "RIGHT"
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;

    const teamCfg = team === "LEFT" ? config.team1 : config.team2;
    this.color = teamCfg.color;
    this.secondaryColor = teamCfg.secondaryColor;
    this.accentColor = teamCfg.accentColor;

    this.baseRadius = config.balance.unitBaseRadius || 26;
    this.radius = this.baseRadius;
    this.targetRadius = this.baseRadius;

    this.maxHp = config.balance.unitBaseHp || 6500;
    this.hp = this.maxHp;
    this.shield = 0;
    this.shieldTimer = 0;

    this.attack = config.balance.unitBaseAttack || 130;
    this.speed = config.balance.unitBaseSpeed || 1.15;
    this.attackRange = config.balance.attackRange || 280;
    this.attackInterval = config.balance.attackInterval || 850;
    this.lastAttackTime = Date.now() + Math.random() * 500;

    this.level = 1;
    this.kills = 0;
    this.isAlive = true;

    // Góc quay của thân xe và nòng pháo
    this.facingAngle = team === "LEFT" ? 0 : Math.PI;
    this.turretAngle = this.facingAngle;

    // Avatar cache (hỗ trợ cả ảnh URL từ TikTok thật)
    this.avatar = window.avatarManager.getAvatar(this.name, this.color, avatarUrl);

    this.pulseAngle = Math.random() * Math.PI * 2;
    this.config = config;

    // Hàng đợi tim thời gian thực (Realtime Like Queue)
    this.likeQueue = 0;
    this.likeFireInterval = 65; // ms giữa 2 viên đạn (khoảng 15 phát/giây cực nhanh, chuẩn nhịp tap máy)
    this.lastLikeFireTime = 0;
  }

  // Điều khiển bước di chuyển theo bình luận (up, down, left, right)
  moveStep(direction, commentText = null) {
    if (!this.isAlive) return;

    const stepDist = 45;
    let dirAngle = 0;

    if (direction === "up") {
      this.y = Math.max(110, this.y - stepDist);
      dirAngle = -Math.PI / 2;
    } else if (direction === "down") {
      this.y = Math.min(window.innerHeight - 80, this.y + stepDist);
      dirAngle = Math.PI / 2;
    } else if (direction === "left") {
      this.x = Math.max(this.radius + 10, this.x - stepDist);
      dirAngle = Math.PI;
    } else if (direction === "right") {
      this.x = Math.min(window.innerWidth - this.radius - 10, this.x + stepDist);
      dirAngle = 0;
    }

    this.facingAngle = dirAngle;
    window.fxManager.spawnDustImpulse(this.x, this.y, dirAngle);

    // Hiện bong bóng thoại bình luận trên đầu
    const bubbleText = commentText || direction.toUpperCase();
    window.fxManager.spawnSpeechBubble(this, bubbleText);
  }

  onKillEnemy() {
    this.kills++;
    this.level++;
    const bonus = this.config.balance.killBonus;

    this.targetRadius = Math.min(this.baseRadius * 2.2, this.targetRadius * (1 + bonus.sizePercent));
    const hpGain = Math.round(this.maxHp * bonus.hpPercent);
    this.maxHp += hpGain;
    this.hp = Math.min(this.maxHp, this.hp + hpGain);
    this.attack = Math.round(this.attack * (1 + bonus.attackPercent));

    window.soundEngine.playLevelUp();
    window.fxManager.spawnText(this.x, this.y - this.radius - 20, `CẤP ${this.level}! +HP +SỨC MẠNH`, "#d97706", 16, true);
    window.fxManager.spawnShockwave(this.x, this.y, this.radius * 2.5, "#f59e0b", 6);
    window.fxManager.spawnExplosion(this.x, this.y, 25, "#f59e0b", [3, 7]);
  }

  takeDamage(amount, attacker = null) {
    if (!this.isAlive) return;

    let remainingDamage = amount;
    if (this.shield > 0) {
      if (this.shield >= remainingDamage) {
        this.shield -= remainingDamage;
        remainingDamage = 0;
        window.fxManager.spawnText(this.x, this.y - 10, `KHIÊN -${Math.round(amount)}`, "#0284c7", 13);
      } else {
        remainingDamage -= this.shield;
        this.shield = 0;
      }
    }

    if (remainingDamage > 0) {
      this.hp -= remainingDamage;
      const isCrit = Math.random() < 0.25;
      const displayDamage = Math.round(remainingDamage);
      const color = isCrit ? "#e11d48" : "#334155";
      window.fxManager.spawnText(
        this.x,
        this.y - 12,
        isCrit ? `BẠO KÍCH! -${displayDamage}` : `-${displayDamage}`,
        color,
        isCrit ? 16 : 13,
        isCrit
      );

      window.fxManager.spawnParticle(
        this.x,
        this.y,
        (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 4,
        3,
        this.color,
        0.05,
        "spark"
      );
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.isAlive = false;
      this.onDeath(attacker);
    }
  }

  onDeath(killer) {
    window.soundEngine.playExplosion(1.5);
    window.fxManager.spawnExplosion(this.x, this.y, 45, this.color, [3, 8]);
    window.fxManager.spawnShockwave(this.x, this.y, 90, this.color, 7);
    window.fxManager.triggerShake(6, 200);

    if (killer && killer.isAlive) {
      killer.onKillEnemy();
    }
  }

  applyShield(amount, durationMs = 5000) {
    this.shield = Math.min(this.shield + amount, this.maxHp * 0.8);
    this.shieldTimer = durationMs;
    window.fxManager.spawnText(this.x, this.y - 10, `+KHIÊN ${amount}`, "#0284c7", 14, true);
    window.fxManager.spawnShockwave(this.x, this.y, this.radius * 1.8, "#0284c7", 5);
  }

  heal(amount) {
    const healed = Math.min(amount, this.maxHp - this.hp);
    if (healed > 0) {
      this.hp += healed;
      window.fxManager.spawnText(this.x, this.y - 10, `+HỒI MÁU ${healed}`, "#16a34a", 14);
      window.fxManager.spawnParticle(this.x, this.y, 0, -2, 4, "#16a34a", 0.03, "circle");
    }
  }

  manualFire(target = null) {
    if (!this.isAlive) return null;
    window.soundEngine.playLaser(this.team === "LEFT");

    // Nếu có mục tiêu còn sống thì ngắm vào mục tiêu, ngược lại bắn thẳng theo góc nòng pháo đang chĩa
    let angle = this.turretAngle;
    if (target && target.isAlive) {
      angle = Math.atan2(target.y - this.y, target.x - this.x);
      this.turretAngle = angle;
    } else if (angle === undefined || isNaN(angle)) {
      angle = this.team === "LEFT" ? 0 : Math.PI;
      this.turretAngle = angle;
    }

    const speed = 9;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;

    // Tia lửa đầu nòng
    const muzzleX = this.x + Math.cos(angle) * (this.radius + 10);
    const muzzleY = this.y + Math.sin(angle) * (this.radius + 10);
    window.fxManager.spawnParticle(muzzleX, muzzleY, vx * 0.2, vy * 0.2, 5, "#f59e0b", 0.1, "spark");

    return new Bullet(muzzleX, muzzleY, vx, vy, this.attack * 1.3, this.color, this);
  }

  update(dt, enemies, allies, width, height) {
    if (!this.isAlive) return null;

    this.pulseAngle += 0.04 * (dt / 16.66);

    if (this.radius < this.targetRadius) {
      this.radius += (this.targetRadius - this.radius) * 0.05 * (dt / 16.66);
    }

    if (this.shieldTimer > 0) {
      this.shieldTimer -= dt;
      if (this.shieldTimer <= 0) this.shield = 0;
    }

    // Tìm kẻ địch gần nhất
    let nearestEnemy = null;
    let nearestDist = Infinity;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.isAlive) continue;
      const dist = Math.hypot(e.x - this.x, e.y - this.y);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestEnemy = e;
      }
    }

    if (nearestEnemy) {
      this.turretAngle = Math.atan2(nearestEnemy.y - this.y, nearestEnemy.x - this.x);
    }

    const targetX = nearestEnemy ? nearestEnemy.x : (this.team === "LEFT" ? width * 0.6 : width * 0.4);
    const targetY = nearestEnemy ? nearestEnemy.y : height * 0.5;

    const dirX = targetX - this.x;
    const dirY = targetY - this.y;
    const distToTarget = Math.hypot(dirX, dirY) || 1;

    const desiredDist = this.attackRange * 0.65;
    let moveForceX = 0;
    let moveForceY = 0;

    if (distToTarget > desiredDist) {
      moveForceX = (dirX / distToTarget) * this.speed;
      moveForceY = (dirY / distToTarget) * this.speed;
    } else if (distToTarget < desiredDist * 0.4) {
      moveForceX = -(dirX / distToTarget) * (this.speed * 0.6);
      moveForceY = -(dirY / distToTarget) * (this.speed * 0.6);
    }

    let separationX = 0;
    let separationY = 0;
    for (let i = 0; i < allies.length; i++) {
      const ally = allies[i];
      if (ally === this || !ally.isAlive) continue;
      const sepDistX = this.x - ally.x;
      const sepDistY = this.y - ally.y;
      const sepDist = Math.hypot(sepDistX, sepDistY);
      const minDist = this.radius + ally.radius + 8;
      if (sepDist > 0 && sepDist < minDist) {
        const factor = (minDist - sepDist) / minDist;
        separationX += (sepDistX / sepDist) * factor * 1.5;
        separationY += (sepDistY / sepDist) * factor * 1.5;
      }
    }

    this.vx = (moveForceX + separationX) * 0.85;
    this.vy = (moveForceY + separationY) * 0.85;

    this.x += this.vx * (dt / 16.66);
    this.y += this.vy * (dt / 16.66);

    const margin = this.radius + 5;
    this.x = Math.max(margin, Math.min(width - margin, this.x));
    this.y = Math.max(margin + 60, Math.min(height - margin - 20, this.y));

    const now = Date.now();

    // 1. Xả đạn từ hàng đợi tim thời gian thực (Zero Delay Like Stream) - Bắn luôn theo hướng nòng dù hết địch
    if (this.likeQueue > 0 && now - this.lastLikeFireTime >= this.likeFireInterval) {
      this.lastLikeFireTime = now;
      this.likeQueue--;
      return this.manualFire(nearestEnemy);
    }

    // 2. Tự động bắn nếu kẻ địch trong tầm
    if (nearestEnemy && nearestDist <= this.attackRange && now - this.lastAttackTime >= this.attackInterval) {
      this.lastAttackTime = now;
      return this.manualFire(nearestEnemy);
    }

    return null;
  }

  draw(ctx) {
    if (!this.isAlive) return;

    ctx.save();

    // Bóng đổ gầm xe Mecha trên nền sàn sáng
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + this.radius * 0.75, this.radius * 1.1, this.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15, 23, 42, 0.14)";
    ctx.fill();

    // Hào quang cấp độ
    if (this.level > 1) {
      const auraPulse = Math.sin(this.pulseAngle) * 3;
      const auraRadius = this.radius + 7 + (this.level - 1) * 2 + auraPulse;
      ctx.beginPath();
      ctx.arc(this.x, this.y, auraRadius, 0, Math.PI * 2);
      ctx.fillStyle = this.level >= 5 ? "rgba(245, 158, 11, 0.22)" : `${this.color}18`;
      ctx.fill();
    }

    // Khiên năng lượng lục giác (Hex Shield)
    if (this.shield > 0) {
      ctx.save();
      const hexRadius = this.radius + 9;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + this.pulseAngle;
        const hx = this.x + Math.cos(a) * hexRadius;
        const hy = this.y + Math.sin(a) * hexRadius;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 2.5;
      ctx.fillStyle = "rgba(2, 132, 199, 0.12)";
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Nòng pháo xoay hướng mục tiêu
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.turretAngle);
    ctx.fillStyle = "#334155";
    ctx.fillRect(0, -3.5, this.radius + 10, 7);
    ctx.fillStyle = this.color;
    ctx.fillRect(this.radius + 6, -4, 4, 8);
    ctx.restore();

    // Thân xe Mecha / Khung giáp tròn
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + 3, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Vẽ ảnh Avatar tròn từ bộ đệm
    ctx.drawImage(
      this.avatar,
      this.x - this.radius,
      this.y - this.radius,
      this.radius * 2,
      this.radius * 2
    );

    // Huy hiệu cấp độ tròn ở góc dưới
    const badgeSize = Math.max(9, Math.round(this.radius * 0.38));
    const badgeX = this.x + this.radius * 0.7;
    const badgeY = this.y + this.radius * 0.7;

    ctx.beginPath();
    ctx.arc(badgeX, badgeY, badgeSize, 0, Math.PI * 2);
    ctx.fillStyle = this.level >= 5 ? "#f59e0b" : "#0f172a";
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = `bold ${Math.max(9, Math.round(badgeSize * 1.1))}px 'Inter', sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.level, badgeX, badgeY);

    // Tên người xem nổi phía trên (Chữ tối tương phản cao trên Light Mode)
    const nameY = this.y - this.radius - 16;
    ctx.font = `600 12px 'Inter', sans-serif`;
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.shadowBlur = 4;
    ctx.shadowColor = "rgba(255, 255, 255, 0.9)";
    ctx.fillText(this.name, this.x, nameY);

    // Thanh máu (Health Bar)
    const barWidth = Math.max(46, this.radius * 2.2);
    const barHeight = 5;
    const barX = this.x - barWidth / 2;
    const barY = this.y - this.radius - 7;

    // Nền thanh máu
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(barX, barY, barWidth, barHeight);

    // Phần máu hiện tại
    const hpRatio = Math.max(0, this.hp / this.maxHp);
    const hpWidth = barWidth * hpRatio;
    ctx.fillStyle = hpRatio > 0.4 ? this.color : "#e11d48";
    ctx.fillRect(barX, barY, hpWidth, barHeight);

    if (this.shield > 0) {
      const shieldRatio = Math.min(1, this.shield / this.maxHp);
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(barX, barY, barWidth * shieldRatio, barHeight * 0.5);
    }

    ctx.restore();
  }
}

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
    this.maxLifeTime = 2500;
  }

  update(dt, enemies) {
    if (!this.isAlive) return;

    this.lifeTime += dt;
    if (this.lifeTime >= this.maxLifeTime) {
      this.isAlive = false;
      return;
    }

    this.x += this.vx * (dt / 16.66);
    this.y += this.vy * (dt / 16.66);

    if (Math.random() < 0.35) {
      window.fxManager.spawnParticle(this.x, this.y, 0, 0, 2, this.color, 0.08, "circle");
    }

    for (let i = 0; i < enemies.length; i++) {
      const enemy = enemies[i];
      if (!enemy.isAlive) continue;
      const dist = Math.hypot(enemy.x - this.x, enemy.y - this.y);
      if (dist <= enemy.radius + this.radius) {
        enemy.takeDamage(this.damage, this.owner);
        this.isAlive = false;
        break;
      }
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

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
    window.fxManager.spawnSmokeTrail(this.x, this.y);

    if (this.target && this.target.isAlive) {
      const dx = this.target.x - this.x;
      const dy = this.target.y - this.y;
      const dist = Math.hypot(dx, dy) || 1;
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
      const dist = Math.hypot(e.x - this.x, e.y - this.y);
      if (dist <= e.radius + 8) {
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
    window.fxManager.spawnExplosion(this.x, this.y, 35, "#ea580c", [3, 7]);
    window.fxManager.spawnShockwave(this.x, this.y, 85, "#ea580c", 7);
    window.fxManager.triggerShake(5, 180);

    const splashRadius = 85;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.isAlive) continue;
      const dist = Math.hypot(e.x - this.x, e.y - this.y);
      if (dist <= splashRadius) {
        const falloff = 1 - (dist / splashRadius) * 0.5;
        e.takeDamage(this.damage * falloff, this.owner);
      }
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;
    ctx.save();
    const angle = Math.atan2(this.vy, this.vx);
    ctx.translate(this.x, this.y);
    ctx.rotate(angle);

    ctx.fillStyle = "#334155";
    ctx.fillRect(-8, -3, 16, 6);
    ctx.fillStyle = "#e11d48";
    ctx.beginPath();
    ctx.moveTo(8, -4);
    ctx.lineTo(14, 0);
    ctx.lineTo(8, 4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

class LaserBeam {
  constructor(targetX, damage, color, owner, height) {
    this.x = targetX;
    this.damage = damage;
    this.color = color;
    this.owner = owner;
    this.height = height;
    this.duration = 900;
    this.elapsed = 0;
    this.isAlive = true;
    this.width = 45;
    window.soundEngine.playLaser(true);
    window.fxManager.triggerShake(7, 400);
  }

  update(dt, enemies) {
    if (!this.isAlive) return;
    this.elapsed += dt;

    const tickInterval = 120;
    if (Math.floor(this.elapsed / tickInterval) > Math.floor((this.elapsed - dt) / tickInterval)) {
      const tickDamage = (this.damage / (this.duration / tickInterval));
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.isAlive) continue;
        if (Math.abs(e.x - this.x) <= this.width / 2 + e.radius) {
          e.takeDamage(tickDamage, this.owner);
          window.fxManager.spawnExplosion(e.x, e.y, 4, this.color, [2, 4]);
        }
      }
    }

    if (this.elapsed >= this.duration) {
      this.isAlive = false;
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;
    const progress = this.elapsed / this.duration;
    const alpha = Math.sin(progress * Math.PI);

    ctx.save();
    ctx.globalAlpha = alpha;

    const grad = ctx.createLinearGradient(this.x - this.width / 2, 0, this.x + this.width / 2, 0);
    grad.addColorStop(0, "rgba(255, 255, 255, 0)");
    grad.addColorStop(0.3, this.color);
    grad.addColorStop(0.5, "#ffffff");
    grad.addColorStop(0.7, this.color);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");

    ctx.fillStyle = grad;
    ctx.fillRect(this.x - this.width / 2, 0, this.width, this.height);

    ctx.strokeStyle = this.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.x, 0);
    ctx.lineTo(this.x, this.height);
    ctx.stroke();

    ctx.restore();
  }
}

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
      const dist = Math.hypot(e.x - this.targetX, e.y - this.targetY);
      if (dist <= radius) {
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
      const dist = Math.hypot(e.x - this.x, e.y - this.y);
      if (dist <= this.radius && !e._hitByNuke) {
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
