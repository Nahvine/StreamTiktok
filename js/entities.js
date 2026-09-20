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
    this.attackRange = config.balance.attackRange || 2400; // Tầm bắn bao trùm toàn sân đấu rộng rãi
    this.attackInterval = config.balance.attackInterval || 850;
    this.lastAttackTime = Date.now() + Math.random() * 500;

    this.level = 1;
    this.xp = 0;
    this.kills = 0;
    this.isAlive = true;

    // Góc quay của thân xe và nòng pháo
    this.facingAngle = team === "LEFT" ? 0 : Math.PI;
    this.turretAngle = this.facingAngle;

    // Avatar cache (hỗ trợ cả ảnh URL từ TikTok thật)
    this.avatar = window.avatarManager.getAvatar(this.name, this.color, avatarUrl);

    this.pulseAngle = Math.random() * Math.PI * 2;
    this.config = config;

    // Vật lý bồng bềnh Diep.io (Floating Inertia & Friction)
    this.friction = 0.92; // Ma sát trượt bồng bềnh êm ái
    this.hoverSpeed = 0.35 + Math.random() * 0.25;
    this.hoverSeed = Math.random() * 100;

    // Cơ chế Đại Chiến Titan Boss
    this.isTitanBoss = false;
    this.bossNovaTimer = 0;

    // Hàng đợi tim thời gian thực (Realtime Like Queue)
    this.likeQueue = 0;
    this.likeFireInterval = 65;
    this.lastLikeFireTime = 0;
  }

  // Tên phân hạng tiến hóa xe tăng Diep.io
  getClassName() {
    if (this.isTitanBoss) return "👑 TITAN BOSS";
    if (this.level >= 10) return "👑 Overlord";
    if (this.level >= 7) return "💥 Destroyer";
    if (this.level >= 5) return "🔥 Triplet";
    if (this.level >= 3) return "⚡ Twin";
    return "🎯 Tank";
  }

  // Đột biến thành TITAN BOSS (Cơ chế cân bằng tự động khi có người quá mạnh)
  mutateToTitanBoss() {
    this.isTitanBoss = true;
    this.targetRadius = this.baseRadius * 2.2;
    this.maxHp = 18000;
    this.hp = this.maxHp;
    this.attack = Math.round(this.attack * 1.6);
    this.bossNovaTimer = 0;

    window.soundEngine.playMegaNuke();
    window.fxManager.spawnShockwave(this.x, this.y, 250, "#f59e0b", 12);
    window.fxManager.spawnExplosion(this.x, this.y, 60, "#f59e0b", [5, 12]);
    window.fxManager.triggerShake(16, 700);

    if (window.game) {
      window.game.onUnitMutatedToBoss(this);
    }
  }

  // Tăng điểm kinh nghiệm khi bắn vỡ hình khối Diep.io
  gainXp(amount) {
    this.xp += amount;
    const needed = this.level * 180;
    if (this.xp >= needed && this.level < 10) {
      this.xp -= needed;
      this.onKillEnemy();
    }
  }

  // Điều khiển di chuyển Diep.io bồng bềnh theo bình luận (up, down, left, right)
  moveStep(direction, commentText = null) {
    if (!this.isAlive) return;

    const impulse = 6.2; // Lực đẩy gia tốc trượt bồng bềnh chuẩn Diep.io
    let dirAngle = 0;

    if (direction === "up") {
      this.vy -= impulse;
      dirAngle = -Math.PI / 2;
    } else if (direction === "down") {
      this.vy += impulse;
      dirAngle = Math.PI / 2;
    } else if (direction === "left") {
      this.vx -= impulse;
      dirAngle = Math.PI;
    } else if (direction === "right") {
      this.vx += impulse;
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
    window.fxManager.spawnText(this.x, this.y - this.radius - 20, `${this.getClassName()} CẤP ${this.level}!`, "#d97706", 16, true);
    window.fxManager.spawnShockwave(this.x, this.y, this.radius * 2.5, "#f59e0b", 6);
    window.fxManager.spawnExplosion(this.x, this.y, 25, "#f59e0b", [3, 7]);

    // Kiểm tra đột biến thành TITAN BOSS nếu đạt kill streak >= 6 hoặc Cấp 10
    if (!this.isTitanBoss && (this.kills >= 6 || this.level >= 10)) {
      if (window.game && !window.game.activeTitanBoss) {
        this.mutateToTitanBoss();
      }
    }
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

      // Cập nhật thanh máu Boss trực tiếp nếu đây là Titan Boss
      if (this.isTitanBoss) {
        const bossFill = document.getElementById("bossHpFill");
        if (bossFill) {
          bossFill.style.width = `${Math.max(0, (this.hp / this.maxHp) * 100)}%`;
        }
      }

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
    window.soundEngine.playExplosion(this.isTitanBoss ? 2.6 : 1.5);
    window.fxManager.spawnExplosion(this.x, this.y, this.isTitanBoss ? 80 : 45, this.color, [4, 10]);
    window.fxManager.spawnShockwave(this.x, this.y, this.isTitanBoss ? 180 : 90, this.color, 8);
    window.fxManager.triggerShake(this.isTitanBoss ? 16 : 6, 350);

    if (this.isTitanBoss && window.game) {
      window.game.onTitanBossDefeated(this, killer);
    }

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

    let angle = this.turretAngle;
    if (target && target.isAlive) {
      angle = Math.atan2(target.y - this.y, target.x - this.x);
      this.turretAngle = angle;
    } else if (angle === undefined || isNaN(angle)) {
      angle = this.team === "LEFT" ? 0 : Math.PI;
      this.turretAngle = angle;
    }

    const speed = 10.5;
    const bullets = [];

    // TIẾN HÓA NÒNG PHÁO DIEP.IO THEO CẤP & ĐỘ GIẬT LÙI (RECOIL):
    if (this.level >= 10) {
      // Overlord / Quad: Bắn 3 đạn xòe trước + 1 đạn đẩy lùi sau
      const recoil = 1.3;
      this.vx -= Math.cos(angle) * recoil;
      this.vy -= Math.sin(angle) * recoil;

      [-0.22, 0, 0.22].forEach(offsetAngle => {
        const a = angle + offsetAngle;
        const vx = Math.cos(a) * speed;
        const vy = Math.sin(a) * speed;
        const mx = this.x + Math.cos(a) * (this.radius + 14);
        const my = this.y + Math.sin(a) * (this.radius + 14);
        bullets.push(new Bullet(mx, my, vx, vy, this.attack * 0.95, this.color, this));
      });
      const backA = angle + Math.PI;
      bullets.push(new Bullet(this.x + Math.cos(backA) * this.radius, this.y + Math.sin(backA) * this.radius, Math.cos(backA) * speed, Math.sin(backA) * speed, this.attack * 0.7, this.color, this));
    } else if (this.level >= 7) {
      // Destroyer: Đại bác hạng nặng nòng to, đạn cực đại, giật lùi cực mạnh
      const recoil = 2.4;
      this.vx -= Math.cos(angle) * recoil;
      this.vy -= Math.sin(angle) * recoil;

      const vx = Math.cos(angle) * (speed * 0.92);
      const vy = Math.sin(angle) * (speed * 0.92);
      const mx = this.x + Math.cos(angle) * (this.radius + 16);
      const my = this.y + Math.sin(angle) * (this.radius + 16);
      const heavyBullet = new Bullet(mx, my, vx, vy, this.attack * 2.3, this.color, this);
      heavyBullet.radius = 8;
      bullets.push(heavyBullet);
    } else if (this.level >= 5) {
      // Triplet: 3 nòng xòe quạt
      const recoil = 1.1;
      this.vx -= Math.cos(angle) * recoil;
      this.vy -= Math.sin(angle) * recoil;

      [-0.16, 0, 0.16].forEach(offsetAngle => {
        const a = angle + offsetAngle;
        const vx = Math.cos(a) * speed;
        const vy = Math.sin(a) * speed;
        const mx = this.x + Math.cos(a) * (this.radius + 12);
        const my = this.y + Math.sin(a) * (this.radius + 12);
        bullets.push(new Bullet(mx, my, vx, vy, this.attack * 0.75, this.color, this));
      });
    } else if (this.level >= 3) {
      // Twin: 2 nòng song song
      const recoil = 0.95;
      this.vx -= Math.cos(angle) * recoil;
      this.vy -= Math.sin(angle) * recoil;

      [-6.5, 6.5].forEach(offsetY => {
        const normAngle = angle + Math.PI / 2;
        const ox = Math.cos(normAngle) * offsetY;
        const oy = Math.sin(normAngle) * offsetY;
        const mx = this.x + Math.cos(angle) * (this.radius + 10) + ox;
        const my = this.y + Math.sin(angle) * (this.radius + 10) + oy;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;
        bullets.push(new Bullet(mx, my, vx, vy, this.attack * 0.85, this.color, this));
      });
    } else {
      // Basic: 1 nòng cơ bản
      const recoil = 0.85;
      this.vx -= Math.cos(angle) * recoil;
      this.vy -= Math.sin(angle) * recoil;

      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const mx = this.x + Math.cos(angle) * (this.radius + 10);
      const my = this.y + Math.sin(angle) * (this.radius + 10);
      bullets.push(new Bullet(mx, my, vx, vy, this.attack * 1.3, this.color, this));
    }

    const muzzleX = this.x + Math.cos(angle) * (this.radius + 12);
    const muzzleY = this.y + Math.sin(angle) * (this.radius + 12);
    window.fxManager.spawnParticle(muzzleX, muzzleY, Math.cos(angle) * 3, Math.sin(angle) * 3, 5, "#f59e0b", 0.1, "spark");

    return bullets;
  }

  update(dt, enemies, allies, width, height, shapes = []) {
    if (!this.isAlive) return null;

    if (this.radius < this.targetRadius) {
      this.radius += (this.targetRadius - this.radius) * 0.05 * (dt / 16.66);
    }

    if (this.shieldTimer > 0) {
      this.shieldTimer -= dt;
      if (this.shieldTimer <= 0) this.shield = 0;
    }

    // Tìm mục tiêu để ngắm nòng pháo: ưu tiên kẻ địch, nếu không có kẻ địch thì ngắm khối neutral shapes (Khoảng cách bình phương siêu tốc)
    let target = null;
    let targetDistSq = Infinity;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.isAlive) continue;
      const dx = e.x - this.x;
      const dy = e.y - this.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < targetDistSq) {
        targetDistSq = dSq;
        target = e;
      }
    }
    if (!target && shapes && shapes.length > 0) {
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        if (!s.isAlive) continue;
        const dx = s.x - this.x;
        const dy = s.y - this.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < targetDistSq) {
          targetDistSq = dSq;
          target = s;
        }
      }
    }

    if (target) {
      this.turretAngle = Math.atan2(target.y - this.y, target.x - this.x);
    }

    // VẬT LÝ BỒNG BỀNH DIEP.IO:
    // Ma sát trượt tắt dần + dao động bồng bềnh nhẹ tại chỗ (KHÔNG tự động lao vào giữa)
    const curSpeedSq = this.vx * this.vx + this.vy * this.vy;
    if (curSpeedSq > 0.0001) {
      this.vx *= 0.88;
      this.vy *= 0.88;
    } else {
      this.vx = 0;
      this.vy = 0;
    }

    // Dao động lượn bồng bềnh tự nhiên (Hover float)
    this.pulseAngle += 0.035;
    const floatHoverX = Math.cos(this.pulseAngle * this.hoverSpeed + this.hoverSeed) * 0.24;
    const floatHoverY = Math.sin(this.pulseAngle * this.hoverSpeed + this.hoverSeed) * 0.24;

    // Lực dãn cách nhẹ giữa các đồng minh TRÊN TRỤC DỌC (Y) (AABB + khoảng cách bình phương)
    let separationY = 0;
    for (let i = 0; i < allies.length; i++) {
      const ally = allies[i];
      if (ally === this || !ally.isAlive) continue;
      const sepDistX = this.x - ally.x;
      if (sepDistX > 60 || sepDistX < -60) continue;
      const sepDistY = this.y - ally.y;
      if (sepDistY > 60 || sepDistY < -60) continue;
      const minDist = this.radius + ally.radius + 6;
      const sepDistSq = sepDistX * sepDistX + sepDistY * sepDistY;
      if (sepDistSq > 0 && sepDistSq < minDist * minDist) {
        const sepDist = Math.sqrt(sepDistSq);
        const factor = (minDist - sepDist) / minDist;
        separationY += (sepDistY / sepDist) * factor * 0.9;
      }
    }
    this.vy += separationY * 0.3;

    this.x += (this.vx + floatHoverX) * (dt / 16.66);
    this.y += (this.vy + floatHoverY) * (dt / 16.66);

    // Giữ vị trí trong vùng sân đấu rộng rãi, không ép vào giữa
    const margin = this.radius + 12;
    this.x = Math.max(margin, Math.min(width - margin, this.x));
    this.y = Math.max(margin + 55, Math.min(height - margin - 25, this.y));

    // Cơ chế phòng vệ tự động của Titan Boss: Sóng chấn đẩy lùi mỗi 8.5s
    if (this.isTitanBoss) {
      this.bossNovaTimer += dt;
      if (this.bossNovaTimer >= 8500) {
        this.bossNovaTimer = 0;
        window.soundEngine.playShockwave();
        window.fxManager.spawnShockwave(this.x, this.y, 220, "#f59e0b", 9);
        window.fxManager.spawnText(this.x, this.y - this.radius - 28, "SÓNG CHẤN PHÒNG VỆ!", "#f59e0b", 16, true);
        enemies.forEach(e => {
          const edx = e.x - this.x;
          const edy = e.y - this.y;
          if (edx * edx + edy * edy < 220 * 220) {
            const angle = Math.atan2(edy, edx);
            e.vx += Math.cos(angle) * 11;
            e.vy += Math.sin(angle) * 11;
            e.takeDamage(320, this);
          }
        });
      }
    }

    const now = Date.now();

    // 1. Xả đạn từ hàng đợi tim thời gian thực (Zero Delay Like Stream)
    if (this.likeQueue > 0 && now - this.lastLikeFireTime >= this.likeFireInterval) {
      this.lastLikeFireTime = now;
      this.likeQueue--;
      return this.manualFire(target);
    }

    // 2. Tự động bắn nếu có mục tiêu trong tầm
    if (target && targetDistSq <= this.attackRange * this.attackRange && now - this.lastAttackTime >= this.attackInterval) {
      this.lastAttackTime = now;
      return this.manualFire(target);
    }

    return null;
  }

  draw(ctx) {
    if (!this.isAlive) return;

    ctx.save();

    // Bóng đổ gầm xe Mecha trên nền sàn sáng
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + this.radius * 0.75, this.radius * 1.1, this.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15, 23, 42, 0.12)";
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

    // NÒNG PHÁO DIEP.IO TIẾN HÓA THEO LEVEL:
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.turretAngle);
    ctx.fillStyle = "#475569";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1.5;

    if (this.level >= 10) {
      // Overlord / 4 nòng xoay quanh
      [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach(ang => {
        ctx.save();
        ctx.rotate(ang);
        ctx.fillRect(0, -4, this.radius + 13, 8);
        ctx.strokeRect(0, -4, this.radius + 13, 8);
        ctx.restore();
      });
    } else if (this.level >= 7) {
      // Destroyer - Nòng đại bác khổng lồ
      ctx.fillRect(0, -7, this.radius + 16, 14);
      ctx.strokeRect(0, -7, this.radius + 16, 14);
    } else if (this.level >= 5) {
      // 3 nòng Triplet
      [-0.18, 0, 0.18].forEach(ang => {
        ctx.save();
        ctx.rotate(ang);
        ctx.fillRect(0, -3.5, this.radius + 12, 7);
        ctx.strokeRect(0, -3.5, this.radius + 12, 7);
        ctx.restore();
      });
    } else if (this.level >= 3) {
      // 2 nòng Twin song song
      [-6, 6].forEach(offsetY => {
        ctx.fillRect(0, offsetY - 3, this.radius + 11, 6);
        ctx.strokeRect(0, offsetY - 3, this.radius + 11, 6);
      });
    } else {
      // 1 nòng cơ bản
      ctx.fillRect(0, -4, this.radius + 10, 8);
      ctx.strokeRect(0, -4, this.radius + 10, 8);
    }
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

    // Vương miện hoàng gia và hào quang xoay quanh Titan Boss
    if (this.isTitanBoss) {
      ctx.save();
      ctx.font = "22px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("👑", this.x, this.y - this.radius - 36);

      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 12 + Math.sin(this.pulseAngle * 2) * 3, 0, Math.PI * 2);
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // Tên người xem và cấp phân hạng xe tăng nổi phía trên
    const nameY = this.y - this.radius - 20;
    ctx.font = `bold 10px 'Inter', sans-serif`;
    ctx.fillStyle = this.level >= 5 ? "#d97706" : "#64748b";
    ctx.textAlign = "center";
    ctx.fillText(this.getClassName(), this.x, nameY);

    ctx.font = `600 12px 'Inter', sans-serif`;
    ctx.fillStyle = "#0f172a";
    ctx.fillText(this.name, this.x, nameY + 11);

    // Thanh máu (Health Bar)
    const barWidth = Math.max(46, this.radius * 2.2);
    const barHeight = 5;
    const barX = this.x - barWidth / 2;
    const barY = this.y - this.radius - 5;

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
    this.maxLifeTime = 4500; // Đạn bay xa xuyên suốt sân đấu rộng rãi
  }

  update(dt, enemies, shapes = []) {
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

    // Va chạm với các hình khối Diep.io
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
  }

  draw(ctx) {
    if (!this.isAlive) return;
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
    window.fxManager.spawnExplosion(this.x, this.y, 35, "#ea580c", [3, 7]);
    window.fxManager.spawnShockwave(this.x, this.y, 85, "#ea580c", 7);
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

/**
 * HÌNH KHỐI DIEP.IO (NEUTRAL FARMING SHAPES)
 * Khối Vuông Vàng (Yellow Square), Tam Giác Đỏ (Red Triangle), Ngũ Giác Lam (Blue Pentagon),
 * và Đại Trùm Ngũ Giác Vương (Alpha Pentagon) ở chính giữa sân đấu!
 */
class PolygonShape {
  constructor(id, type, x, y) {
    this.id = id;
    this.type = type; // "square" | "triangle" | "pentagon" | "alpha"
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 0.4;
    this.vy = (Math.random() - 0.5) * 0.4;
    this.angle = Math.random() * Math.PI * 2;
    this.rotationSpeed = (Math.random() - 0.5) * 0.015;
    this.isAlive = true;
    this.isAlpha = type === "alpha";

    if (type === "square") {
      this.sides = 4;
      this.radius = 14;
      this.maxHp = 90;
      this.color = "#fbbf24"; // Vàng
      this.borderColor = "#d97706";
      this.xp = 60;
    } else if (type === "triangle") {
      this.sides = 3;
      this.radius = 18;
      this.maxHp = 220;
      this.color = "#f87171"; // Đỏ san hô
      this.borderColor = "#dc2626";
      this.xp = 160;
    } else if (type === "pentagon") {
      this.sides = 5;
      this.radius = 26;
      this.maxHp = 600;
      this.color = "#60a5fa"; // Lam
      this.borderColor = "#2563eb";
      this.xp = 450;
    } else if (type === "alpha") {
      this.sides = 5;
      this.radius = 65;
      this.maxHp = 3600;
      this.color = "#c084fc"; // Tím vương giả
      this.borderColor = "#7e22ce";
      this.xp = 2500;
    }
    this.hp = this.maxHp;
  }

  takeDamage(amount, attacker = null) {
    if (!this.isAlive) return;
    this.hp -= amount;

    // Hiệu ứng nảy lùi Diep.io khi dính đạn
    if (attacker) {
      const angle = Math.atan2(this.y - attacker.y, this.x - attacker.x);
      const push = this.isAlpha ? 0.2 : 0.9;
      this.vx += Math.cos(angle) * push;
      this.vy += Math.sin(angle) * push;
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.isAlive = false;
      this.onDestroyed(attacker);
    }
  }

  onDestroyed(killer) {
    window.soundEngine.playExplosion(this.isAlpha ? 2.2 : 0.85);
    window.fxManager.spawnExplosion(this.x, this.y, this.radius * 1.5, this.color, [3, 7]);
    window.fxManager.spawnShockwave(this.x, this.y, this.radius * 2.2, this.borderColor, 4);

    if (killer && killer.isAlive) {
      killer.gainXp(this.xp);
      window.fxManager.spawnText(this.x, this.y - 14, `+${this.xp} XP`, this.color, 14, true);

      // Nếu hạ được Trùm Alpha Pentagon: Ban phước buff tốc độ và khiên cho toàn phe!
      if (this.isAlpha && window.game) {
        window.game.onAlphaDestroyed(killer);
      }
    }
  }

  update(dt, width, height) {
    if (!this.isAlive) return;

    this.angle += this.rotationSpeed * (dt / 16.66);
    this.vx *= 0.97;
    this.vy *= 0.97;

    this.x += this.vx * (dt / 16.66);
    this.y += this.vy * (dt / 16.66);

    // Giữ hình khối trôi bồng bềnh tự do ở khu vực trung lập
    const minX = width * 0.32;
    const maxX = width * 0.68;
    const minY = 90;
    const maxY = height - 80;

    if (this.x < minX) { this.x = minX; this.vx = Math.abs(this.vx) * 0.8; }
    if (this.x > maxX) { this.x = maxX; this.vx = -Math.abs(this.vx) * 0.8; }
    if (this.y < minY) { this.y = minY; this.vy = Math.abs(this.vy) * 0.8; }
    if (this.y > maxY) { this.y = maxY; this.vy = -Math.abs(this.vy) * 0.8; }
  }

  draw(ctx) {
    if (!this.isAlive) return;
    ctx.save();

    // Bóng đổ nhẹ
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + this.radius * 0.8, this.radius * 1.1, this.radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15, 23, 42, 0.08)";
    ctx.fill();

    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    ctx.beginPath();
    for (let i = 0; i < this.sides; i++) {
      const a = (i * 2 * Math.PI) / this.sides;
      const px = Math.cos(a) * this.radius;
      const py = Math.sin(a) * this.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.lineWidth = this.isAlpha ? 4 : 2.5;
    ctx.strokeStyle = this.borderColor;
    ctx.stroke();

    if (this.isAlpha) {
      // Hào quang vương miện Boss
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#7e22ce";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();

    // Thanh máu nếu đã nhận sát thương
    if (this.hp < this.maxHp) {
      const barW = Math.max(32, this.radius * 2);
      const barH = this.isAlpha ? 6 : 4;
      const barX = this.x - barW / 2;
      const barY = this.y - this.radius - 9;

      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = this.borderColor;
      ctx.fillRect(barX, barY, barW * (this.hp / this.maxHp), barH);
    }
  }
}

