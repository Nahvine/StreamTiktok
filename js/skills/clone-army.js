/**
 * ============================================================================
 * CLONE MINION ARMY (Tier B / Divine Fingers - Triệu Hồi Quân Đoàn Tinh Nhuệ)
 * ============================================================================
 * Diễn biến chiến trận 5 giai đoạn:
 * 1. KHỞI TẠO VÒNG PHÉP (~0.5s): Vòng ma thuật elip xoay các ký tự Runes cổ ngữ
 *    bừng sáng dần lên mặt đất, cột thiên quang tím/vàng kim chiếu từ trời xuống.
 * 2. TRỒI LÊN LỆCH NHỊP (~1s): 8 lính nhỏ lần lượt xuất hiện với bước nhảy đàn hồi
 *    (Elastic Jump-pop), khói bụi ma thuật cuộn tròn, tia sáng vút lên và tiếng "poọc" gọn.
 *    Bóng đổ loang dần trên mặt đất theo độ cao trồi lên.
 * 3. HÔ XUNG TRẬN & LAO ĐI: Vừa đứng vững, lính cờ hiệu hô "⚔️ TIẾN LÊN!", các lính
 *    đồng thanh hô "HÔ!", rồi ào ạt chạy sang phe địch dàn thành hàng lộn xộn.
 * 4. QUÂY LẠI ĐÁNH TÚI BỤI: Va vào ai là quây lại đâm húc cận chiến tóe lửa EMP
 *    kết hợp xả đạn phi châm plasma liên tục, tạo đợt sóng người náo loạn đặc trưng.
 * 5. TAN BIẾN THANH THOÁT: Khi gục ngã hoặc hết trận, tan thành các đốm sáng huỳnh quang
 *    (Soul Motes) bay bổng lên trời rồi biến mất, không để lại xác lộn xộn.
 *
 * 3 Binh Chủng Biến Thể:
 * - Variant 0: FLAG_BEARER (Chỉ Huy Cờ Hiệu - 1 lính) mang cờ chiến phất phới, hô xung trận.
 * - Variant 1-4: SPEAR_RUSHER (Chiến Binh Tay Giáo - 4 lính) nhỏ gọn, chạy nhanh lao lên trước.
 * - Variant 5-7: HEAVY_BRUTE (Thiết Giáp Hộ Vệ - 3 lính) to lớn, giáp dày, lù đù gánh đòn.
 */

class CloneMinion {
  constructor(army, index, startX, startY, targetY, delayMs) {
    this.army = army;
    this.index = index;
    this.x = startX;
    this.y = startY;
    this.startX = startX;
    this.startY = startY;
    this.targetY = targetY; // Đường chạy để phủ đều khắp toàn sân
    this.team = army.team;
    this.owner = army.owner;
    this.color = army.color;
    this.accentColor = army.accentColor;

    // Phân loại 3 Binh Chủng Biến Thể
    if (index === 0) {
      this.variant = "FLAG_BEARER"; // 1 Chỉ Huy Cờ Hiệu
      this.radius = 13.5;
      this.maxHp = Math.round((army.minionHp || 380) * 1.05); // ~400 HP
      this.speed = (army.speed || 3.4) * 1.05; // 3.57
      this.baseDamage = Math.round((army.baseDamage || 32) * 1.0); // 32
      this.ramDamage = Math.round((army.ramDamage || 85) * 1.0); // 85
      this.flagWave = Math.random() * Math.PI * 2;
    } else if (index >= 1 && index <= 4) {
      this.variant = "SPEAR_RUSHER"; // 4 Tay Giáo Lao Nhanh
      this.radius = 12;
      this.maxHp = Math.round((army.minionHp || 380) * 0.95); // ~361 HP
      this.speed = (army.speed || 3.4) * 1.22; // 4.15 (xông xáo lên trước)
      this.baseDamage = Math.round((army.baseDamage || 32) * 1.06); // 34
      this.ramDamage = Math.round((army.ramDamage || 85) * 1.06); // 90
    } else {
      this.variant = "HEAVY_BRUTE"; // 3 Tay To Giáp Dày
      this.radius = 16.5;
      this.maxHp = Math.round((army.minionHp || 380) * 1.55); // ~589 HP (chịu đòn gánh team)
      this.speed = (army.speed || 3.4) * 0.78; // 2.65 (lù đù chạy sau che chắn)
      this.baseDamage = Math.round((army.baseDamage || 32) * 1.18); // 38
      this.ramDamage = Math.round((army.ramDamage || 85) * 1.35); // 115
    }

    this.hp = this.maxHp;
    this.spawnDelay = delayMs;
    this.isSpawned = false;
    this.isAlive = true;
    this.spawnProgress = 0;
    this.spawnAnim = 0; // Elastic Jump-pop (0 -> 1.35 -> 0.92 -> 1.0)
    this.standReadyTimer = 0; // Khựng nhún nhẹ khi vừa trồi lên trước khi ào đi
    this.hasShouted = false;

    this.vx = 0;
    this.vy = 0;
    this.angle = army.team === "LEFT" ? 0 : Math.PI;
    this.fireTimer = Math.random() * 250;
    this.attackInterval = 460; // ms giữa các loạt bắn phi châm
    this.ramCooldown = 0;
    this.flashWhiteTimer = 0;
    this.laneOffset = Math.sin(index * 1.8) * 18; // Dàn thành một hàng lộn xộn
    this.runWavePhase = index * 0.85;

    // Cấu hình quỹ đạo bay cơ động Lissajous / Rose Orbit quanh địch
    this.orbitPhase = (index / (army.minionCount || 8)) * Math.PI * 2;
    if (this.variant === "FLAG_BEARER") {
      this.orbitSpeedX = 0.0018;
      this.orbitSpeedY = 0.0024;
      this.orbitRadiusX = 210;
      this.orbitRadiusY = 130;
    } else if (this.variant === "SPEAR_RUSHER") {
      this.orbitSpeedX = 0.0028 + (index % 2) * 0.0006;
      this.orbitSpeedY = 0.0034 + ((index + 1) % 2) * 0.0005;
      this.orbitRadiusX = 120 + (index % 3) * 15;
      this.orbitRadiusY = 90 + ((index + 1) % 3) * 15;
    } else {
      // HEAVY_BRUTE
      this.orbitSpeedX = 0.0016 + (index % 2) * 0.0004;
      this.orbitSpeedY = 0.0020 + ((index + 1) % 2) * 0.0004;
      this.orbitRadiusX = 160 + (index % 2) * 20;
      this.orbitRadiusY = 150 + ((index + 1) % 2) * 20;
    }

    // Đốm sáng linh hồn tan biến thanh thoát khi gục ngã (Ascending Soul Motes)
    this.soulMotes = [];

    // Tối ưu hóa: Throttle lực tách đàn Flocking (80ms)
    this._flockTimer = Math.random() * 80;
    this._flockSepX = 0;
    this._flockSepY = 0;
  }

  takeDamage(amount, attacker = null) {
    if (!this.isAlive || !this.isSpawned) return;
    this.hp -= amount;
    this.flashWhiteTimer = 110;
    if (window.fxManager) {
      window.fxManager.spawnParticle(this.x, this.y, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 2.5, this.color, 0.08, "spark");
    }
    if (this.hp <= 0) {
      this.hp = 0;
      this.isAlive = false;
      this.onDestroyed();
    }
  }

  onDestroyed() {
    // Khi gục ngã: tan thành các đốm sáng bay lên rồi biến mất, không để xác lộn xộn
    if (window.soundEngine && window.soundEngine.playHit) {
      window.soundEngine.playHit(false);
    }
    if (window.fxManager) {
      window.fxManager.spawnShockwave(this.x, this.y, 38, "#c084fc", 5);
      for (let p = 0; p < 5; p++) {
        window.fxManager.spawnParticle(this.x, this.y, (Math.random() - 0.5) * 2, -Math.random() * 2.5 - 1, 2.5, "#f0abfc", 0.06, "spark");
      }

      // Khởi tạo các đốm sáng linh hồn bay lên trời (Ascending Soul Motes) qua FXManager
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
        const spd = Math.random() * 1.6 + 0.6;
        const col = (i % 2 === 0) ? "#f0abfc" : ((i % 3 === 0) ? "#fef08a" : this.color);
        window.fxManager.spawnParticle(
          this.x + (Math.random() - 0.5) * 10,
          this.y + (Math.random() - 0.5) * 10,
          Math.cos(a) * spd * 0.5,
          -Math.random() * 2.2 - 1.2,
          Math.random() * 3.5 + 2.0,
          col,
          0.024,
          "spark"
        );
      }
    }
  }

  update(dt, enemies, shapes, gameWidth, gameHeight, bulletsArray, now = Date.now()) {
    if (!this.isAlive) return;

    // Nếu chủ triệu hồi tử trận, lính chết theo ngay lập tức với hiệu ứng biến mất
    if (this.owner && !this.owner.isAlive) {
      this.hp = 0;
      this.isAlive = false;
      this.onDestroyed();
      return;
    }

    // Đợi đến lượt trồi lên lệch nhịp (Staggered emergence trong ~1s)
    if (!this.isSpawned) {
      this.spawnDelay -= dt;
      if (this.spawnDelay <= 0) {
        this.isSpawned = true;
        this.spawnProgress = 0;
        this.spawnAnim = 0;
        if (this.army) this.army.portalPulse = 1.0;

        // Âm thanh "poọc" gọn + khói/bụi sáng cuộn lên + tia sáng bắn lên
        if (window.soundEngine && window.soundEngine.playPop) {
          window.soundEngine.playPop();
        }
        if (window.fxManager) {
          window.fxManager.spawnShockwave(this.x, this.y, 56, "#c084fc", 6);
          window.fxManager.spawnShockwave(this.x, this.y, 30, "#ffffff", 8);

          // Khói/bụi sáng cuộn lên quanh chân
          for (let p = 0; p < 7; p++) {
            const pa = Math.random() * Math.PI * 2;
            const pSpd = Math.random() * 2.5 + 1.2;
            window.fxManager.spawnParticle(this.x, this.y, Math.cos(pa) * pSpd, Math.sin(pa) * pSpd, 3.2, "#f0abfc", 0.08, "spark");
          }
          window.fxManager.spawnText(this.x, this.y - 20, "✨ POP!", "#fef08a", 13, true);
        }
      }
      return;
    }

    // Elastic Jump-pop (0 -> 1.35x -> 0.92x -> 1.0x)
    if (this.spawnProgress < 1) {
      this.spawnProgress = Math.min(1, this.spawnProgress + dt / 220);
      const p = this.spawnProgress;
      if (p < 0.6) {
        this.spawnAnim = (p / 0.6) * 1.35;
      } else if (p < 0.85) {
        const sub = (p - 0.6) / 0.25;
        this.spawnAnim = 1.35 - sub * 0.43;
      } else {
        const sub = (p - 0.85) / 0.15;
        this.spawnAnim = 0.92 + sub * 0.08;
      }
      if (this.spawnProgress >= 1) {
        this.standReadyTimer = 140; // Nhún nhẹ đứng vững
      }
    } else {
      this.spawnAnim = 1;
    }

    // Giai đoạn 3: Vừa đứng vững, cả toán hô một tiếng rồi ào ạt chạy sang phe địch
    if (this.standReadyTimer > 0) {
      this.standReadyTimer -= dt;
      if (this.standReadyTimer <= 0 && !this.hasShouted) {
        this.hasShouted = true;
        if (window.fxManager) {
          if (this.variant === "FLAG_BEARER") {
            window.fxManager.spawnText(this.x, this.y - 28, "⚔️ TIẾN LÊN!", "#fef08a", 15, true);
          } else if (this.variant === "SPEAR_RUSHER") {
            const shout = (this.index % 2 === 0) ? "XÔNG LÊN!" : "HÔ!";
            window.fxManager.spawnText(this.x, this.y - 22, shout, "#38bdf8", 12, true);
          } else {
            window.fxManager.spawnText(this.x, this.y - 24, "YA!", "#f43f5e", 12, true);
          }
        }
      }
      return;
    }

    if (this.flashWhiteTimer > 0) this.flashWhiteTimer -= dt;
    if (this.ramCooldown > 0) this.ramCooldown -= dt;
    if (this.flagWave !== undefined) this.flagWave += dt * 0.009;

    // Nhận mục tiêu từ Army (chia sẻ mục tiêu chung, tính toán 1 lần mỗi 150ms cho cả quân đoàn)
    let nearestTarget = (this.army && this.army._sharedBestTarget && this.army._sharedBestTarget.isAlive)
      ? this.army._sharedBestTarget
      : null;
    let nearestDistSq = 650 * 650;
    if (nearestTarget) {
      const dx = nearestTarget.x - this.x;
      const dy = nearestTarget.y - this.y;
      nearestDistSq = dx * dx + dy * dy;
    }
    const nearestDist = nearestTarget ? Math.sqrt(nearestDistSq) : 9999;

    // Giai đoạn 4: Di chuyển, dàn đội hình & bay cơ động Lissajous quanh địch
    const forwardDir = this.team === "LEFT" ? 1 : -1;
    const midX = gameWidth * 0.5;
    const isPastMid = this.team === "LEFT" ? (this.x >= midX - 60) : (this.x <= midX + 60);
    const inCombatRange = nearestTarget && nearestDist <= 420;

    let targetVx = 0;
    let targetVy = 0;

    if (!isPastMid && !inCombatRange) {
      // Giai đoạn đầu: Lao nhanh sang nửa sân địch theo làn
      targetVx = forwardDir * this.speed * 1.1;
      const wave = Math.sin(this.runWavePhase + now * 0.0035) * 8;
      const desiredY = this.targetY + this.laneOffset + wave;
      const dy = desiredY - this.y;
      targetVy = Math.max(-this.speed * 0.75, Math.min(this.speed * 0.75, dy * 0.04));
    } else {
      // Giai đoạn giao chiến: Bay cơ động tuần hoàn (Lissajous / Rose Orbit) quanh địch

      // Tâm quay: Nếu có địch sống thì quay quanh mục tiêu gần nhất, nếu không thì tuần tra nửa sân địch
      let centerX = this.team === "LEFT" ? gameWidth * 0.78 : gameWidth * 0.22;
      let centerY = gameHeight * 0.5;
      if (nearestTarget) {
        centerX = nearestTarget.x;
        centerY = nearestTarget.y;
      }

      // Quỹ đạo Lissajous uốn lượn hình số 8 / cánh hoa
      const ox = Math.cos(now * this.orbitSpeedX + this.orbitPhase) * this.orbitRadiusX
                 + Math.sin(now * 0.0012 + this.index) * 26;
      const oy = Math.sin(now * this.orbitSpeedY + this.orbitPhase) * this.orbitRadiusY
                 + Math.cos(now * 0.0016 + this.index) * 20;

      let desiredX = centerX + ox;
      let desiredY = centerY + oy;

      // Giới hạn trong nửa sân tác chiến và màn hình
      if (this.team === "LEFT") {
        desiredX = Math.max(gameWidth * 0.42, Math.min(gameWidth - 65, desiredX));
      } else {
        desiredX = Math.max(65, Math.min(gameWidth * 0.58, desiredX));
      }
      desiredY = Math.max(65, Math.min(gameHeight - 65, desiredY));

      // Bổ nhào tập kích (Darting Dive): Nếu có địch gần và hồi chiêu ram đã sẵn sàng
      const canDive = (this.variant === "SPEAR_RUSHER" || this.variant === "HEAVY_BRUTE")
                      && nearestTarget && nearestDist < 160 && this.ramCooldown <= 0;
      if (canDive) {
        // Lao thẳng vào kẻ địch
        const toDx = nearestTarget.x - this.x;
        const toDy = nearestTarget.y - this.y;
        const toDist = Math.hypot(toDx, toDy) || 1;
        targetVx = (toDx / toDist) * this.speed * 1.5;
        targetVy = (toDy / toDist) * this.speed * 1.5;
      } else {
        const toDx = desiredX - this.x;
        const toDy = desiredY - this.y;
        const toDist = Math.hypot(toDx, toDy) || 1;
        const moveSpeed = this.speed * 1.05;
        targetVx = (toDx / toDist) * Math.min(moveSpeed, toDist * 0.08);
        targetVy = (toDy / toDist) * Math.min(moveSpeed, toDist * 0.08);
      }

      // Lực tách đàn (Flocking Separation) với các minion đồng đội cùng quân đoàn (throttled 80ms)
      this._flockTimer = (this._flockTimer || 0) + dt;
      if (this._flockTimer >= 80) {
        this._flockTimer = 0;
        this._flockSepX = 0;
        this._flockSepY = 0;
        if (this.army && this.army.minions) {
          for (let j = 0; j < this.army.minions.length; j++) {
            if (j === this.index) continue;
            const other = this.army.minions[j];
            if (!other || !other.isAlive || !other.isSpawned) continue;
            const sx = this.x - other.x;
            const sy = this.y - other.y;
            const sDistSq = sx * sx + sy * sy;
            const minDist = (this.radius + other.radius + 8);
            if (sDistSq < minDist * minDist && sDistSq > 0.01) {
              const sDist = Math.sqrt(sDistSq);
              const repulse = (minDist - sDist) / minDist * 1.6;
              this._flockSepX += (sx / sDist) * repulse;
              this._flockSepY += (sy / sDist) * repulse;
            }
          }
        }
      }
      targetVx += this._flockSepX || 0;
      targetVy += this._flockSepY || 0;
    }

    // Quán tính lướt êm
    this.vx += (targetVx - this.vx) * 0.10;
    this.vy += (targetVy - this.vy) * 0.10;

    this.x += this.vx * (dt / 16.66);
    this.y += this.vy * (dt / 16.66);

    // Giữ trong biên màn hình tuyệt đối
    if (this.x < 55) { this.x = 55; this.vx = Math.abs(this.vx) * 0.5; }
    if (this.x > gameWidth - 55) { this.x = gameWidth - 55; this.vx = -Math.abs(this.vx) * 0.5; }
    if (this.y < 55) { this.y = 55; this.vy = Math.abs(this.vy) * 0.5; }
    if (this.y > gameHeight - 55) { this.y = gameHeight - 55; this.vy = -Math.abs(this.vy) * 0.5; }

    // Hạt phản lực plasma tím neon phía sau khi lao đi
    if (Math.random() < 0.18 && window.fxManager) {
      const trailX = this.x - Math.cos(this.angle) * (this.radius + 3);
      const trailY = this.y - Math.sin(this.angle) * (this.radius + 3);
      window.fxManager.spawnParticle(trailX, trailY, -this.vx * 0.16 + (Math.random() - 0.5) * 0.5, -this.vy * 0.16 + (Math.random() - 0.5) * 0.5, 2.2, "#c084fc", 0.08, "spark");
    }

    if (nearestTarget && nearestDist <= 550) {
      this.angle = Math.atan2(nearestTarget.y - this.y, nearestTarget.x - this.x);

      // Đánh cận chiến túi bụi khi va chạm (Flurry of EMP Strikes)
      const touchDist = this.radius + (nearestTarget.radius || 15) + 3;
      if (nearestDist <= touchDist && this.ramCooldown <= 0) {
        this.ramCooldown = 400; // Đánh dồn dập
        nearestTarget.takeDamage(this.ramDamage, this.owner);
        this.takeDamage(12); // Lính mất rất ít máu khi húc
        if (window.soundEngine && window.soundEngine.playHit) {
          window.soundEngine.playHit(false);
        }
        if (window.fxManager) {
          window.fxManager.spawnShockwave(this.x, this.y, 46, "#c084fc", 5);
          window.fxManager.spawnText(this.x, this.y - 14, `💥 -${this.ramDamage}`, "#facc15", 13, true);
          for (let s = 0; s < 6; s++) {
            const a = (s / 6) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
            const spd = Math.random() * 3.5 + 2;
            window.fxManager.spawnParticle(this.x, this.y, Math.cos(a) * spd, Math.sin(a) * spd, 2.8, "#38bdf8", 0.08, "spark");
          }
        }
        // Giật lùi dội ngược lại (Recoil push)
        const pushAngle = Math.atan2(this.y - nearestTarget.y, this.x - nearestTarget.x);
        this.vx += Math.cos(pushAngle) * 4.5;
        this.vy += Math.sin(pushAngle) * 4.5;
      }
    } else {
      // Hướng mặt theo dòng vận tốc khi lượn bay
      if (Math.hypot(this.vx, this.vy) > 0.25) {
        this.angle = Math.atan2(this.vy, this.vx);
      } else {
        this.angle = this.team === "LEFT" ? 0 : Math.PI;
      }
    }

    // Bắn đạn phi châm plasma tím neon (Plasma Needles) tầm xa
    this.fireTimer += dt;
    if (this.fireTimer >= this.attackInterval && nearestTarget && nearestDist <= 600) {
      this.fireTimer = 0;
      if (bulletsArray) {
        // Cân bằng sát thương: baseDamage + 0.4% Max HP mục tiêu (~58 DMG trên tướng 6500 HP, nhỉnh hơn bầy dơi)
        let totalDamage = this.baseDamage;
        if (nearestTarget.maxHp) {
          const isBoss = !!(nearestTarget.isTitanBoss || nearestTarget.isAlpha);
          const cap = isBoss ? (this.army.cfg.bossPercentCap || 70) : (this.army.cfg.normalPercentCap || 100);
          const pctDmg = Math.min(cap, Math.round(nearestTarget.maxHp * (this.army.cfg.percentDamage || 0.004)));
          totalDamage += pctDmg;
        }

        const b = new Bullet(
          this.x + Math.cos(this.angle) * (this.radius + 8),
          this.y + Math.sin(this.angle) * (this.radius + 8),
          Math.cos(this.angle) * 8.8,
          Math.sin(this.angle) * 8.8,
          totalDamage,
          this.color,
          this.owner || this
        );
        b.radius = 4.2;
        b.isPlasmaNeedle = true;
        bulletsArray.push(b);
        if (window.soundEngine && window.soundEngine.playLaser) {
          window.soundEngine.playLaser(this.team === "LEFT");
        }
      }
    }
  }

  draw(ctx) {
    if (!this.isAlive || !this.isSpawned) return;
    const scale = this.spawnAnim;
    if (scale <= 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Bóng đổ của lính loang dần trên đất theo độ cao trồi lên
    ctx.beginPath();
    ctx.ellipse(0, this.radius * 0.75, this.radius * scale * 1.05, this.radius * scale * 0.38, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(15, 23, 42, ${0.22 * Math.min(1, scale)})`;
    ctx.fill();

    ctx.scale(scale, scale);
    const isFlashing = this.flashWhiteTimer > 0;

    // Xoay theo hướng nhìn
    ctx.save();
    ctx.rotate(this.angle);

    // ========================================================================
    // VẼ CHI TIẾT THEO 3 BIẾN THỂ BINH CHỦNG
    // ========================================================================

    if (this.variant === "FLAG_BEARER") {
      // 1. CHỈ HUY CỜ HIỆU (Flag Bearer)
      // a. Ống xả phản lực
      ctx.fillStyle = isFlashing ? "#ffffff" : "#1e293b";
      ctx.fillRect(-this.radius - 3, -3.5, 4, 7);
      ctx.fillStyle = "#c084fc";
      ctx.fillRect(-this.radius - 5, -2, 2.5, 4);

      // b. Nòng pháo đôi mạ vàng kim
      ctx.fillStyle = isFlashing ? "#ffffff" : "#475569";
      ctx.fillRect(0, -4.5, 14, 2.5);
      ctx.fillRect(0, 2, 14, 2.5);
      ctx.fillStyle = isFlashing ? "#ffffff" : "#fbbf24";
      ctx.fillRect(12, -4.5, 2.5, 2.5);
      ctx.fillRect(12, 2, 2.5, 2.5);

      // c. Thân giáp Bát Giác Chỉ Huy
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const hx = Math.cos(a) * this.radius;
        const hy = Math.sin(a) * this.radius;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.fillStyle = isFlashing ? "#ffffff" : this.color;
      ctx.fill();
      ctx.strokeStyle = isFlashing ? "#ffffff" : "#fbbf24"; // Viền vàng kim chỉ huy
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // d. Kính ngắm Holographic Visor
      ctx.fillStyle = isFlashing ? "#ffffff" : "#0f172a";
      ctx.fillRect(1, -2.5, 7, 5);
      ctx.fillStyle = isFlashing ? "#ffffff" : "#38bdf8";
      ctx.fillRect(2.5, -1.5, 5, 3);

      // e. Lá Cờ Chiến Trận Phất Phới Trên Lưng (Waving War Banner)
      ctx.save();
      const wave = Math.sin(this.flagWave) * 4.5;
      // Cán cờ vươn cao
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-4, -6);
      ctx.lineTo(-10, -22);
      ctx.stroke();

      // Lá cờ phất phới theo gió
      ctx.beginPath();
      ctx.moveTo(-10, -22);
      ctx.lineTo(-24 + wave * 0.4, -22 + wave);
      ctx.lineTo(-18 + wave * 0.3, -16 + wave * 0.5);
      ctx.lineTo(-24 + wave * 0.4, -10);
      ctx.lineTo(-7, -13);
      ctx.closePath();
      ctx.fillStyle = this.team === "LEFT" ? "#00d2ff" : "#ff2a6d";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Ngôi sao vàng trên cờ
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(-14 + wave * 0.2, -16 + wave * 0.4, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

    } else if (this.variant === "SPEAR_RUSHER") {
      // 2. CHIẾN BINH TAY GIÁO LAO NHANH (Spear Rusher)
      // a. Động cơ phản lực tăng áp đôi
      ctx.fillStyle = isFlashing ? "#ffffff" : "#0f172a";
      ctx.fillRect(-this.radius - 4, -4, 4.5, 3);
      ctx.fillRect(-this.radius - 4, 1, 4.5, 3);
      ctx.fillStyle = "#38bdf8"; // Ngọn lửa plasma xanh neon
      ctx.fillRect(-this.radius - 6, -3.5, 2.5, 2);
      ctx.fillRect(-this.radius - 6, 1.5, 2.5, 2);

      // b. 2 Mũi Thương/Giáo Năng Lượng Nhọn Hoắt (Dual Energy Lances)
      ctx.fillStyle = isFlashing ? "#ffffff" : "#c084fc";
      ctx.beginPath();
      ctx.moveTo(4, -6);
      ctx.lineTo(this.radius + 8, -5);
      ctx.lineTo(4, -3.5);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(4, 3.5);
      ctx.lineTo(this.radius + 8, 5);
      ctx.lineTo(4, 6);
      ctx.closePath();
      ctx.fill();

      // c. Thân hình khí động học mũi tên vát nhọn
      ctx.beginPath();
      ctx.moveTo(this.radius + 2, 0);
      ctx.lineTo(2, this.radius);
      ctx.lineTo(-this.radius, this.radius * 0.75);
      ctx.lineTo(-this.radius + 2, 0);
      ctx.lineTo(-this.radius, -this.radius * 0.75);
      ctx.lineTo(2, -this.radius);
      ctx.closePath();
      ctx.fillStyle = isFlashing ? "#ffffff" : this.color;
      ctx.fill();
      ctx.strokeStyle = isFlashing ? "#ffffff" : "#38bdf8";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // d. Kính ngắm tiêm kích
      ctx.fillStyle = isFlashing ? "#ffffff" : "#38bdf8";
      ctx.beginPath();
      ctx.arc(3, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();

    } else {
      // 3. THIẾT GIÁP HỘ VỆ (Heavy Brute / Tank)
      // a. Ống xả bọc thép nặng
      ctx.fillStyle = isFlashing ? "#ffffff" : "#0f172a";
      ctx.fillRect(-this.radius - 4, -5.5, 5, 11);
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(-this.radius - 6, -3.5, 2.5, 7);

      // b. 2 Nòng Pháo Hạng Nặng Cỡ Lớn
      ctx.fillStyle = isFlashing ? "#ffffff" : "#1e293b";
      ctx.fillRect(0, -6, 13, 3.8);
      ctx.fillRect(0, 2.2, 13, 3.8);
      ctx.fillStyle = isFlashing ? "#ffffff" : "#f59e0b";
      ctx.fillRect(10.5, -6, 3, 3.8);
      ctx.fillRect(10.5, 2.2, 3, 3.8);

      // c. Giáp vai bọc thép dày (Reinforced Pauldrons)
      ctx.fillStyle = isFlashing ? "#ffffff" : "#334155";
      ctx.fillRect(-5, -this.radius - 2.5, 10, 3.5);
      ctx.fillRect(-5, this.radius - 1, 10, 3.5);

      // d. Thân giáp Bát Giác Hạng Nặng Khổng Lồ
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const hx = Math.cos(a) * this.radius;
        const hy = Math.sin(a) * this.radius;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.fillStyle = isFlashing ? "#ffffff" : this.color;
      ctx.fill();
      ctx.strokeStyle = isFlashing ? "#ffffff" : (this.team === "LEFT" ? "#0284c7" : "#be123c");
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // e. Lõi năng lượng ngực phát sáng (Core Reactor Glow)
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = isFlashing ? "#ffffff" : "#facc15";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();

    // Thanh máu mini
    const barW = this.radius * 1.5;
    const barH = 2.5;
    const barX = -barW / 2;
    const barY = -this.radius - 7;
    const hpPct = Math.max(0, this.hp / this.maxHp);

    ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
    ctx.fillRect(barX - 0.5, barY - 0.5, barW + 1, barH + 1);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(barX, barY, barW * hpPct, barH);

    ctx.restore();
  }
}

class CloneArmy {
  constructor(startX, startY, team, owner, config, gameHeight = 900) {
    this.startX = startX;
    this.startY = startY;
    this.team = team;
    this.owner = owner;
    this.color = owner ? owner.color : (team === "LEFT" ? "#00d2ff" : "#ff2a6d");
    this.accentColor = "#a855f7"; // Tím neon Divine Fingers

    const cfg = (config && config.balance && config.balance.gifts && config.balance.gifts.divineFingers) || {};
    this.cfg = cfg;
    this.minionCount = cfg.minionCount || 8; // 8 lính đặc nhiệm (1 Cờ hiệu, 4 Tay giáo, 3 Tay to)
    this.minionHp = cfg.minionHp || 380;
    this.duration = cfg.duration || 60000; // Tồn tại 1 phút (60 giây), sau đó tự tan biến
    this.speed = cfg.speed || 3.4;
    this.baseDamage = cfg.baseDamage || 32;
    this.ramDamage = cfg.ramDamage || 85;
    this.staggerMs = cfg.staggerMs || 200;

    this.lifeTime = 0;
    this.isAlive = true;
    this.portalAlpha = 1.0;
    this.portalRuneAngle = 0;
    this.portalPulse = 0;

    // Phân chia làn đường phủ toàn sân
    this.minions = new Array(this.minionCount);
    const usableH = gameHeight - 160;
    const stepY = usableH / Math.max(1, this.minionCount - 1);

    for (let i = 0; i < this.minionCount; i++) {
      const targetY = 80 + i * stepY + (Math.random() - 0.5) * 24;
      const delay = i * this.staggerMs;
      this.minions[i] = new CloneMinion(this, i, startX, startY, targetY, delay);
    }

    if (window.fxManager) {
      window.fxManager.spawnShockwave(startX, startY, 95, this.accentColor, 7);
      window.fxManager.spawnShockwave(startX, startY, 55, "#ffffff", 10);
    }

    // Cache mục tiêu chiến đấu chung cho toàn quân đoàn (150ms)
    this._sharedBestTarget = null;
    this._sharedTargetTimer = 150;
  }

  // Quét mục tiêu tối ưu cho cả quân đoàn
  _findBestTarget(enemies, shapes) {
    let nearestTarget = null;
    let nearestDistSq = Infinity; // Quét toàn bản đồ không giới hạn cự ly
    let refX = this.startX;
    let refY = this.startY;
    if (this.minions && this.minions[0] && this.minions[0].isAlive) {
      refX = this.minions[0].x;
      refY = this.minions[0].y;
    }

    // 1. TUYỆT ĐỐI ƯU TIÊN TƯỚNG ĐỊCH
    if (enemies && enemies.length > 0) {
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e || !e.isAlive || (e.hp !== undefined && e.hp <= 0)) continue;
        const dx = e.x - refX;
        const dy = e.y - refY;
        const distSq = dx * dx + dy * dy;
        if (distSq < nearestDistSq) {
          nearestDistSq = distSq;
          nearestTarget = e;
        }
      }
    }

    if (nearestTarget) return nearestTarget;

    // 2. CHỈ KHI HẾT SẠCH ĐỊCH MỚI QUÉT SANG KHỐI TÀI NGUYÊN SHAPES
    if (shapes && shapes.length > 0) {
      let nearestShapeDistSq = Infinity;
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        if (!s || !s.isAlive || (s.hp !== undefined && s.hp <= 0)) continue;
        const dx = s.x - refX;
        const dy = s.y - refY;
        const distSq = dx * dx + dy * dy;
        if (distSq < nearestShapeDistSq) {
          nearestShapeDistSq = distSq;
          nearestTarget = s;
        }
      }
    }
    return nearestTarget;
  }

  // Thu hồi / tan biến cưỡng bức khi bị quá tải số lượng hoặc kết thúc trận
  forceExpire() {
    this.isAlive = false;
    this.portalAlpha = 0;
    if (this.minions) {
      for (let i = 0; i < this.minions.length; i++) {
        const m = this.minions[i];
        if (m && m.isAlive) {
          m.hp = 0;
          m.isAlive = false;
          m.onDestroyed();
        }
      }
    }
  }

  update(dt, enemies, shapes, gameWidth, gameHeight, bulletsArray) {
    if (!this.isAlive) return;

    this.lifeTime += dt;
    this.portalRuneAngle += dt * 0.003;
    if (this.portalPulse > 0) {
      this.portalPulse = Math.max(0, this.portalPulse - dt / 220);
    }

    // Vòng phép mờ dần sau khi đã bung hết quân (sau ~2.5s)
    const summonPhase = (this.minionCount * this.staggerMs) + 600;
    if (this.lifeTime > summonPhase) {
      this.portalAlpha = Math.max(0, 1 - (this.lifeTime - summonPhase) / 1200);
    }

    // Hạt năng lượng Runes bay bốc lên từ trận pháp dưới đất (Rising Runic Motes)
    if (this.portalAlpha > 0.15 && Math.random() < 0.35 && window.fxManager) {
      const rx = this.startX + (Math.random() - 0.5) * 62;
      const ry = this.startY + (Math.random() - 0.5) * 26;
      window.fxManager.spawnParticle(rx, ry, (Math.random() - 0.5) * 0.8, -Math.random() * 2.5 - 1.0, 2.2, "#c084fc", 0.05, "spark");
    }

    // Cập nhật mục tiêu chung (150ms throttle)
    this._sharedTargetTimer = (this._sharedTargetTimer || 0) + dt;
    const isTargetValid = this._sharedBestTarget && this._sharedBestTarget.isAlive;
    if (!isTargetValid || this._sharedTargetTimer >= 150) {
      this._sharedTargetTimer = 0;
      this._sharedBestTarget = this._findBestTarget(enemies, shapes);
    }

    // Nếu chủ nhân tử trận hoặc hết thời gian 1 phút, toàn bộ quân đoàn tan biến
    const ownerDead = this.owner && !this.owner.isAlive;
    const timeExpired = this.lifeTime >= this.duration;
    if (ownerDead || timeExpired) {
      for (let i = 0; i < this.minions.length; i++) {
        const m = this.minions[i];
        if (m && m.isAlive) {
          m.hp = 0;
          m.isAlive = false;
          m.onDestroyed();
        }
      }
    }

    // CloneArmy tiếp tục duy trì trận hình cho đến khi toàn bộ lính bị tiêu diệt và đốm sáng tan hết
    let anyAlive = false;
    const now = Date.now();
    for (let i = 0; i < this.minions.length; i++) {
      const m = this.minions[i];
      m.update(dt, enemies, shapes, gameWidth, gameHeight, bulletsArray, now);
      if (m.isAlive || (m.soulMotes && m.soulMotes.length > 0)) {
        anyAlive = true;
      }
    }

    if (!anyAlive && this.portalAlpha <= 0) {
      this.isAlive = false;
    }
  }

  drawPortal(ctx) {
    if (this.portalAlpha <= 0) return;

    // Giai đoạn 1: Một vòng phép sáng vẽ lên mặt đất, các ký tự runes xoay quanh mép và bừng sáng dần
    const rampAlpha = Math.min(1, this.lifeTime / 450); // Bừng sáng dần trong 450ms đầu
    const curAlpha = this.portalAlpha * rampAlpha;

    // Sóng xung kích quang học khi có lính trồi lên (Portal Warp Pulse)
    if (this.portalPulse > 0) {
      ctx.save();
      ctx.globalAlpha = curAlpha * this.portalPulse * 0.88;
      ctx.translate(this.startX, this.startY);
      ctx.scale(1, 0.45);
      ctx.beginPath();
      ctx.arc(0, 0, 54 + (1 - this.portalPulse) * 28, 0, Math.PI * 2);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3.5 * this.portalPulse;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 40, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(192, 132, 252, 0.45)";
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = curAlpha;
    ctx.translate(this.startX, this.startY);

    // Vòng ma thuật phối cảnh elip mặt đất (Isometric Ground Circle)
    ctx.scale(1, 0.45);
    ctx.rotate(this.portalRuneAngle);

    // 1. Vành đai ngoài phát sáng
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.strokeStyle = this.accentColor;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // 2. Ký tự Runes cổ ngữ xoay quanh mép bừng sáng
    const runeCount = 8;
    for (let r = 0; r < runeCount; r++) {
      const ra = (r / runeCount) * Math.PI * 2;
      const rx = Math.cos(ra) * 50;
      const ry = Math.sin(ra) * 50;

      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(ra + Math.PI / 2);
      ctx.strokeStyle = (r % 2 === 0) ? "#fef08a" : "#ffffff";
      ctx.lineWidth = 1.6;

      // Vẽ ký hiệu Rune hình học cổ
      ctx.beginPath();
      if (r % 3 === 0) {
        ctx.moveTo(-3, -3); ctx.lineTo(0, 3); ctx.lineTo(3, -3); // Delta
      } else if (r % 3 === 1) {
        ctx.strokeRect(-2.5, -2.5, 5, 5); // Diamond
      } else {
        ctx.moveTo(0, -3.5); ctx.lineTo(0, 3.5); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); // Cross
      }
      ctx.stroke();
      ctx.restore();
    }

    // 3. Vòng phụ đứt đoạn vàng kim
    ctx.beginPath();
    ctx.setLineDash([7, 6]);
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.strokeStyle = "#fef08a"; // Kim sắc
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.setLineDash([]);

    // 4. Ma trận sao 6 cánh cổ trận ở tâm
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const x = Math.cos(a) * 32;
      const y = Math.sin(a) * 32;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.restore();

    // 5. Cột thiên quang chiếu từ trời xuống đất (Celestial Vertical Light Pillar)
    if (curAlpha > 0.2) {
      ctx.save();
      const beamAlpha = curAlpha * (0.45 + this.portalPulse * 0.45);
      ctx.globalAlpha = Math.min(1, beamAlpha);
      const grad = ctx.createLinearGradient(this.startX, this.startY, this.startX, this.startY - 85);
      grad.addColorStop(0, this.accentColor);
      grad.addColorStop(0.35, "rgba(254, 240, 138, 0.35)");
      grad.addColorStop(0.7, "rgba(192, 132, 252, 0.2)");
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(this.startX - 22, this.startY - 85, 44, 85);
      ctx.restore();
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;
    this.drawPortal(ctx);
    for (let i = 0; i < this.minions.length; i++) {
      this.minions[i].draw(ctx);
    }
  }
}

if (typeof window !== "undefined") {
  window.CloneMinion = CloneMinion;
  window.CloneArmy = CloneArmy;
}
if (typeof global !== "undefined") {
  global.CloneMinion = CloneMinion;
  global.CloneArmy = CloneArmy;
}
