/**
 * ENTITIES SYSTEM
 * Tướng người chơi (Units), Đạn (Bullets), Tên lửa (Rockets),
 * Chùm tia Laser vệ tinh (LaserBeam), Bom chùm (ClusterBomb), Siêu Nuke (MegaNuke).
 */

class Unit {
  constructor(id, name, team, x, y, config) {
    this.id = id;
    this.name = name;
    this.team = team; // "LEFT" (Phe Lam) hoặc "RIGHT" (Phe Đỏ)
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;

    const teamCfg = team === "LEFT" ? config.team1 : config.team2;
    this.color = teamCfg.color;
    this.secondaryColor = teamCfg.secondaryColor;
    this.accentColor = teamCfg.accentColor;

    // Chỉ số cơ bản (Máu rất trâu như yêu cầu của người dùng)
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

    // Avatar cache
    this.avatar = window.avatarManager.getAvatar(this.name, this.color);

    // Hiệu ứng thở / nhịp đập năng lượng
    this.pulseAngle = Math.random() * Math.PI * 2;
    this.config = config;
  }

  // Khi hạ gục 1 kẻ địch: To lên, tăng máu, tăng sát thương, tăng cấp
  onKillEnemy() {
    this.kills++;
    this.level++;
    const bonus = this.config.balance.killBonus;

    // Tăng kích thước
    this.targetRadius = Math.min(this.baseRadius * 2.2, this.targetRadius * (1 + bonus.sizePercent));

    // Tăng máu tối đa và hồi lại máu
    const hpGain = Math.round(this.maxHp * bonus.hpPercent);
    this.maxHp += hpGain;
    this.hp = Math.min(this.maxHp, this.hp + hpGain);

    // Tăng sát thương
    this.attack = Math.round(this.attack * (1 + bonus.attackPercent));

    // Hiệu ứng thăng cấp
    window.soundEngine.playLevelUp();
    window.fxManager.spawnText(this.x, this.y - this.radius - 20, `CẤP ${this.level}! +HP +SỨC MẠNH`, "#ffd700", 16, true);
    window.fxManager.spawnShockwave(this.x, this.y, this.radius * 2.5, "#ffd700", 6);
    window.fxManager.spawnExplosion(this.x, this.y, 25, "#ffd700", [3, 7]);
  }

  takeDamage(amount, attacker = null) {
    if (!this.isAlive) return;

    let remainingDamage = amount;
    // Khiên nhận sát thương trước
    if (this.shield > 0) {
      if (this.shield >= remainingDamage) {
        this.shield -= remainingDamage;
        remainingDamage = 0;
        window.fxManager.spawnText(this.x, this.y - 10, `KHIÊN -${Math.round(amount)}`, "#00d2ff", 13);
      } else {
        remainingDamage -= this.shield;
        this.shield = 0;
      }
    }

    if (remainingDamage > 0) {
      this.hp -= remainingDamage;
      const isCrit = Math.random() < 0.25;
      const displayDamage = Math.round(remainingDamage);
      const color = isCrit ? "#ff3366" : "#ffffff";
      window.fxManager.spawnText(
        this.x,
        this.y - 12,
        isCrit ? `BẠO KÍCH! -${displayDamage}` : `-${displayDamage}`,
        color,
        isCrit ? 16 : 13,
        isCrit
      );

      // Hiệu ứng tóe tia lửa khi trúng đòn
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
    window.fxManager.spawnText(this.x, this.y - 10, `+KHIÊN ${amount}`, "#00d2ff", 14, true);
    window.fxManager.spawnShockwave(this.x, this.y, this.radius * 1.8, "#00d2ff", 5);
  }

  heal(amount) {
    const healed = Math.min(amount, this.maxHp - this.hp);
    if (healed > 0) {
      this.hp += healed;
      window.fxManager.spawnText(this.x, this.y - 10, `+HỒI MÁU ${healed}`, "#00ff88", 14);
      window.fxManager.spawnParticle(this.x, this.y, 0, -2, 4, "#00ff88", 0.03, "circle");
    }
  }

  // Bắn đạn thủ công (khi người xem Thả tim / Bấm phím Like)
  manualFire(target) {
    if (!target || !target.isAlive) return null;
    window.soundEngine.playLaser(this.team === "LEFT");
    const angle = Math.atan2(target.y - this.y, target.x - this.x);
    const speed = 9;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    return new Bullet(this.x, this.y, vx, vy, this.attack * 1.3, this.color, this);
  }

  update(dt, enemies, allies, width, height) {
    if (!this.isAlive) return null;

    this.pulseAngle += 0.04 * (dt / 16.66);

    // Kích thước mở rộng mượt mà
    if (this.radius < this.targetRadius) {
      this.radius += (this.targetRadius - this.radius) * 0.05 * (dt / 16.66);
    }

    // Giảm thời hạn khiên
    if (this.shieldTimer > 0) {
      this.shieldTimer -= dt;
      if (this.shieldTimer <= 0) {
        this.shield = 0;
      }
    }

    // Tìm kẻ địch gần nhất
    let nearestEnemy = null;
    let nearestDist = Infinity;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.isAlive) continue;
      const dx = e.x - this.x;
      const dy = e.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestEnemy = e;
      }
    }

    // Hành vi di chuyển: Tiến dần về phía chiến tuyến / kẻ địch gần nhất
    const targetX = nearestEnemy ? nearestEnemy.x : (this.team === "LEFT" ? width * 0.6 : width * 0.4);
    const targetY = nearestEnemy ? nearestEnemy.y : height * 0.5;

    const dirX = targetX - this.x;
    const dirY = targetY - this.y;
    const distToTarget = Math.sqrt(dirX * dirX + dirY * dirY) || 1;

    // Giữ khoảng cách chiến đấu hợp lý (không đứng đè lên nhau)
    const desiredDist = this.attackRange * 0.65;
    let moveForceX = 0;
    let moveForceY = 0;

    if (distToTarget > desiredDist) {
      moveForceX = (dirX / distToTarget) * this.speed;
      moveForceY = (dirY / distToTarget) * this.speed;
    } else if (distToTarget < desiredDist * 0.4) {
      // Lùi nhẹ nếu quá gần
      moveForceX = -(dirX / distToTarget) * (this.speed * 0.6);
      moveForceY = -(dirY / distToTarget) * (this.speed * 0.6);
    }

    // Lực đẩy tránh dẫm lên đồng minh
    let separationX = 0;
    let separationY = 0;
    for (let i = 0; i < allies.length; i++) {
      const ally = allies[i];
      if (ally === this || !ally.isAlive) continue;
      const sepDistX = this.x - ally.x;
      const sepDistY = this.y - ally.y;
      const sepDist = Math.sqrt(sepDistX * sepDistX + sepDistY * sepDistY);
      const minDist = this.radius + ally.radius + 6;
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

    // Giới hạn trong sân đấu
    const margin = this.radius + 5;
    this.x = Math.max(margin, Math.min(width - margin, this.x));
    this.y = Math.max(margin + 50, Math.min(height - margin - 20, this.y));

    // Tự động bắn nếu kẻ địch trong tầm
    const now = Date.now();
    if (nearestEnemy && nearestDist <= this.attackRange && now - this.lastAttackTime >= this.attackInterval) {
      this.lastAttackTime = now;
      return this.manualFire(nearestEnemy);
    }

    return null;
  }

  draw(ctx) {
    if (!this.isAlive) return;

    ctx.save();

    // Hào quang cấp độ (Glow Aura) nếu cấp cao
    if (this.level > 1) {
      const auraPulse = Math.sin(this.pulseAngle) * 3;
      const auraRadius = this.radius + 6 + (this.level - 1) * 2 + auraPulse;
      ctx.beginPath();
      ctx.arc(this.x, this.y, auraRadius, 0, Math.PI * 2);
      ctx.fillStyle = this.level >= 5 ? "rgba(255, 215, 0, 0.22)" : `${this.color}22`;
      ctx.fill();
    }

    // Khiên năng lượng xoay quanh nếu có khiên
    if (this.shield > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 8, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(0, 210, 255, 0.75)";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -this.pulseAngle * 10;
      ctx.stroke();
      ctx.restore();
    }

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
    ctx.fillStyle = this.level >= 5 ? "#ffd700" : "#111827";
    ctx.fill();
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = `bold ${Math.max(9, Math.round(badgeSize * 1.1))}px 'Inter', sans-serif`;
    ctx.fillStyle = this.level >= 5 ? "#000" : "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.level, badgeX, badgeY);

    // Tên người xem nổi phía trên
    const nameY = this.y - this.radius - 16;
    ctx.font = `600 12px 'Inter', sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.shadowBlur = 4;
    ctx.shadowColor = "#000000";
    ctx.fillText(this.name, this.x, nameY);

    // Thanh máu (Health Bar)
    const barWidth = Math.max(46, this.radius * 2.2);
    const barHeight = 5;
    const barX = this.x - barWidth / 2;
    const barY = this.y - this.radius - 7;

    // Nền thanh máu
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(barX, barY, barWidth, barHeight);

    // Phần máu hiện tại
    const hpRatio = Math.max(0, this.hp / this.maxHp);
    const hpWidth = barWidth * hpRatio;
    ctx.fillStyle = hpRatio > 0.4 ? this.color : "#ff3366";
    ctx.fillRect(barX, barY, hpWidth, barHeight);

    // Lớp phủ thanh khiên (nếu có)
    if (this.shield > 0) {
      const shieldRatio = Math.min(1, this.shield / this.maxHp);
      ctx.fillStyle = "rgba(0, 210, 255, 0.85)";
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

    // Tạo vệt sáng
    if (Math.random() < 0.4) {
      window.fxManager.spawnParticle(this.x, this.y, 0, 0, 2, this.color, 0.08, "circle");
    }

    // Kiểm tra va chạm với địch
    for (let i = 0; i < enemies.length; i++) {
      const enemy = enemies[i];
      if (!enemy.isAlive) continue;
      const dx = enemy.x - this.x;
      const dy = enemy.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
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
    ctx.fillStyle = "#ffffff";
    ctx.shadowBlur = 8;
    ctx.shadowColor = this.color;
    ctx.fill();

    // Vòng phát sáng
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 1.6, 0, Math.PI * 2);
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
    this.vy = -6; // Phóng vụt lên trước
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
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const targetVx = (dx / dist) * this.speed;
      const targetVy = (dy / dist) * this.speed;
      // Đổi hướng tên lửa thông minh (Homing missile)
      this.vx += (targetVx - this.vx) * 0.12 * (dt / 16.66);
      this.vy += (targetVy - this.vy) * 0.12 * (dt / 16.66);
    }

    this.x += this.vx * (dt / 16.66);
    this.y += this.vy * (dt / 16.66);

    // Kiểm tra va chạm với bất kỳ kẻ địch nào trong vùng nổ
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
    window.fxManager.spawnExplosion(this.x, this.y, 35, "#ff8800", [3, 7]);
    window.fxManager.spawnShockwave(this.x, this.y, 85, "#ff5500", 7);
    window.fxManager.triggerShake(5, 180);

    // Sát thương diện rộng nổ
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

    // Thân tên lửa
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-8, -3, 16, 6);
    // Mũi tên lửa
    ctx.fillStyle = "#ff2a6d";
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

    // Sát thương theo nhịp (tick damage)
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

    // Chùm tia laser vệ tinh thẳng từ trời giáng xuống
    const grad = ctx.createLinearGradient(this.x - this.width / 2, 0, this.x + this.width / 2, 0);
    grad.addColorStop(0, "rgba(255, 255, 255, 0)");
    grad.addColorStop(0.3, this.color);
    grad.addColorStop(0.5, "#ffffff");
    grad.addColorStop(0.7, this.color);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");

    ctx.fillStyle = grad;
    ctx.fillRect(this.x - this.width / 2, 0, this.width, this.height);

    ctx.shadowBlur = 20;
    ctx.shadowColor = this.color;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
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
    this.flightTime = 700; // ms
    this.arcHeight = 120;
    this.isAlive = true;
  }

  update(dt, enemies) {
    if (!this.isAlive) return;
    this.progress += dt / this.flightTime;

    if (this.progress < 1) {
      // Quỹ đạo hình parabol
      const t = this.progress;
      this.x = this.startX + (this.targetX - this.startX) * t;
      const linearY = this.startY + (this.targetY - this.startY) * t;
      const arc = 4 * this.arcHeight * t * (1 - t);
      this.y = linearY - arc;
      window.fxManager.spawnParticle(this.x, this.y, 0, 0, 3, "#ff5500", 0.05, "spark");
    } else {
      this.detonate(enemies);
    }
  }

  detonate(enemies) {
    this.isAlive = false;
    window.soundEngine.playExplosion(2.2);
    window.fxManager.spawnExplosion(this.targetX, this.targetY, 50, "#ff2a6d", [4, 9]);
    window.fxManager.spawnShockwave(this.targetX, this.targetY, 150, "#ff0055", 9);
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
    ctx.fillStyle = "#ffd200";
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#ff2a6d";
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

    // Liên tục quét sát thương rộng
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.isAlive) continue;
      const dist = Math.hypot(e.x - this.x, e.y - this.y);
      if (dist <= this.radius && !e._hitByNuke) {
        e._hitByNuke = true;
        e.takeDamage(this.damage, this.owner);
        window.fxManager.spawnExplosion(e.x, e.y, 15, "#00ffff", [3, 7]);
      }
    }

    if (this.elapsed >= this.duration) {
      this.isAlive = false;
      // Dọn cờ
      enemies.forEach(e => { delete e._hitByNuke; });
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;
    const progress = this.elapsed / this.duration;
    const alpha = Math.max(0, 1 - progress);

    ctx.save();
    // Vòng nổ nguyên tử lan tỏa
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius);
    grad.addColorStop(0, `rgba(255, 255, 255, ${alpha * 0.8})`);
    grad.addColorStop(0.3, `rgba(0, 210, 255, ${alpha * 0.6})`);
    grad.addColorStop(0.7, `rgba(255, 42, 109, ${alpha * 0.4})`);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fill();

    // Vành đai chấn động siêu thanh
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.lineWidth = 8 * (1 - progress);
    ctx.stroke();

    ctx.restore();
  }
}
