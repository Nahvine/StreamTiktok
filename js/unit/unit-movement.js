/**
 * UNIT MOVEMENT & UPDATE SYSTEM
 * Điều khiển di chuyển, quán tính bồng bềnh Diep.io, vòng lặp cập nhật vật lý,
 * ngắm nòng pháo mượt mà, xả đạn từ hàng đợi Like và nhịp bắn tự động.
 */

const UnitMovement = {
  // Điều khiển di chuyển Diep.io bồng bềnh theo bình luận (up, down, left, right)
  moveStep(direction) {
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
    if (window.fxManager && window.fxManager.spawnDustImpulse) {
      window.fxManager.spawnDustImpulse(this.x, this.y, dirAngle);
    }

    // Hiển thị thông báo chiến đấu nhanh dạng Free Fire (0.5s) thay vì bong bóng thoại chat
    if (window.fxManager && window.fxManager.spawnDirectionBadge) {
      window.fxManager.spawnDirectionBadge(this.x, this.y - this.radius - 14, direction, this.color);
    }
  },

  // Lấy khoảng thời gian xả đạn động theo dữ liệu thực nghiệm (Empirical Cadence: 15 tim ~ 1.73s ăn khớp 100% với tốc độ spam 1.6s - 1.8s)
  getDynamicLikeInterval() {
    if (this.likeQueue >= 25) return 70;  // Bão tim nhiều người (> 25 viên): xả siêu tốc 14.3 phát/giây
    if (this.likeQueue >= 10) return 100; // Đợt đầu batch 15 (10-15 viên): 10 phát/giây dồn dập
    if (this.likeQueue >= 4) return 125;  // Đợt giữa batch 15 (4-9 viên): 8 phát/giây chắc nhịp
    return 160;                           // 3 viên cuối (1-3 viên): 160ms giữ nhịp mượt để đón batch tiếp theo (1.6s-1.8s) nối liền 100%
  },

  update(dt, enemies, allies, width, height, shapes = [], enemyClones = [], enemySwarms = [], enemyTurrets = [], spatialGrid = null) {
    if (!this.isAlive) return null;

    // Cập nhật trạng thái Sub-branch của Striker (Gatling Gunner / Blade Skirmisher)
    if (this.tier3Branch === "gatling_gunner" && window.GatlingGunner) {
      window.GatlingGunner.update(this, dt);
    } else if (this.tier3Branch === "blade_skirmisher" && window.BladeSkirmisher) {
      window.BladeSkirmisher.update(this, dt);
    }

    // Cập nhật hệ thống trạng thái buff/debuff (thiêu đốt, chóng mặt, đóng băng...)
    this.updateStatuses(dt);

    // Hiệu ứng khựng đòn (Hit Stop 40ms) khi trúng kiếm khí
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return null;
    }
    if (this.flashWhiteTimer > 0) {
      this.flashWhiteTimer -= dt;
    }

    if (this.radius < this.targetRadius) {
      this.radius += (this.targetRadius - this.radius) * 0.05 * (dt / 16.66);
    }

    if (this.shieldTimer > 0) {
      this.shieldTimer -= dt;
      if (this.shieldTimer <= 0) this.shield = 0;
    }

    // Cập nhật trạng thái choáng (Stun) và hất tung trên không (Airborne knockback)
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      if (this.stunTimer <= 0) this.isStunned = false;
    }
    if (this.airborneTimer > 0) {
      this.airborneTimer -= dt;
      const p = Math.max(0, this.airborneTimer / (this.airborneMax || 650));
      this.elevationZ = Math.sin(p * Math.PI) * (this.airborneZ || 40);
      this.spinOffset = (1 - p) * (this.airborneSpin || (Math.PI * 2.2));
      if (this.airborneTimer <= 0) {
        this.elevationZ = 0;
        this.spinOffset = 0;
        // Rơi xuống nảy nhẹ 1 cái (rebound bounce)
        if (window.fxManager) {
          window.fxManager.spawnShockwave(this.x, this.y, 36, "#cbd5e1", 6);
          for (let p = 0; p < 4; p++) {
            window.fxManager.spawnParticle(this.x, this.y, (Math.random() - 0.5) * 2, -Math.random() * 1.5 - 0.5, 2.2, "#cbd5e1", 0.08, "spark");
          }
        }
      }
    } else {
      this.elevationZ = 0;
      this.spinOffset = 0;
    }

    // Cập nhật hiệu ứng thi triển kỹ năng (Cột thiên quang, Vòng ma pháp & Body Squash/Stretch)
    if (this.castAuraTimer > 0) {
      this.castAuraTimer -= dt;
      this.castAuraRuneAngle += 0.05 * (dt / 16.66);

      // Sinh bụi hạt năng lượng: Súng triệu hồi (rose) hạt nhỏ thanh thoát, Kiếm khí (bracelet) vút lên đỉnh trời
      const isRose = (this.castType === "rose");
      if (!isRose && Math.random() < 0.7) {
        const offsetR = (Math.random() - 0.5) * 200;
        if (window.fxManager) {
          window.fxManager.spawnParticle(
            this.x + offsetR,
            this.y + (Math.random() - 0.5) * 16,
            (Math.random() - 0.5) * 1.2,
            -(Math.random() * 4.5 + 3.0),
            Math.random() * 3.8 + 2.5,
            this.castAuraColor || this.color,
            0.04,
            "spark"
          );
        }
      } else if (isRose && Math.random() < 0.25) {
        const offsetR = (Math.random() - 0.5) * (this.radius * 1.8);
        if (window.fxManager) {
          window.fxManager.spawnParticle(
            this.x + offsetR,
            this.y,
            (Math.random() - 0.5) * 0.8,
            -Math.random() * 1.8 - 0.8,
            2.5,
            this.castAuraColor || this.color,
            0.06,
            "spark"
          );
        }
      }
    }
    if (this.castScale > 1.0) {
      this.castScale += (1.0 - this.castScale) * 0.09 * (dt / 16.66);
      if (this.castScale < 1.005) this.castScale = 1.0;
    }

    // Tìm mục tiêu chiến đấu (Sử dụng cache 150ms để tối ưu CPU khi có đông quái/lính)
    let target = null;
    let targetDistSq = Infinity;

    // Nếu đang được giữ góc ngắm thủ công (chuột click/hover), không để AI tự động giật đổi hướng
    if (this.manualAimTimer > 0) {
      this.manualAimTimer -= dt;
    } else {
      this._targetCacheTimer = (this._targetCacheTimer || 0) + dt;
      const cached = this._cachedTarget;
      const isCachedValid = cached && cached.isAlive && (cached.isSpawned === undefined || cached.isSpawned);

      if (!isCachedValid || this._targetCacheTimer >= 150) {
        const result = this._findBestTarget(enemies, enemyClones, enemySwarms, shapes, enemyTurrets);
        target = result.target;
        targetDistSq = result.targetDistSq;
        this._cachedTarget = target;
        this._targetCacheTimer = 0;
      } else {
        target = cached;
        const dx = target.x - this.x;
        const dy = target.y - this.y;
        targetDistSq = dx * dx + dy * dy;
      }

      // Góc ngắm mục tiêu chuẩn xác: nếu không có ai thì luôn hướng về tiền tuyến địch
      let targetAngle = this.facingAngle;
      if (target) {
        targetAngle = Math.atan2(target.y - this.y, target.x - this.x);
      }

      // Xoay nòng pháo mượt mà (Smooth Turret Lerp) chính xác về hướng mục tiêu
      let diff = targetAngle - this.turretAngle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.turretAngle += diff * Math.min(1, (dt / 16.66) * 0.28);
    }

    // CƠ CHẾ 1: GIẢM DẦN NẢY GIẬT CƠ KHÍ NÒNG PHÁO (RECOIL KICK DAMPING)
    if (this.recoilKick > 0) {
      this.recoilKick = Math.max(0, this.recoilKick - (dt / 16.66) * 1.4);
    }

    // VẬT LÝ BỒNG BỀNH DIEP.IO:
    // Ma sát trượt tắt dần vận tốc đẩy
    const curSpeedSq = this.vx * this.vx + this.vy * this.vy;
    if (curSpeedSq > 0.0001) {
      this.vx *= 0.88;
      this.vy *= 0.88;
    } else {
      this.vx = 0;
      this.vy = 0;
    }

    // CƠ CHẾ 2: DÒNG TRÔI HỮU CƠ CHẦM CHẬM BỒNG BỀNH (ORGANIC GENTLE DRIFT):
    // Mỗi nhân vật có dòng trôi rùa bò độc lập (0.22 - 0.36px/frame), lượn sóng mềm mại, không bao giờ xếp hàng máy móc
    if (this.driftAngle === undefined) {
      this.driftAngle = Math.random() * Math.PI * 2;
      this.driftSpeed = 0.22 + (Math.abs(this.hoverSeed || 0) % 0.14);
    }

    this.pulseAngle += 0.035;
    // Sóng bồng bềnh uốn lượn đổi hướng êm dịu (Smooth Brownian wave)
    this.driftAngle += Math.sin(this.pulseAngle * 0.75 + this.hoverSeed) * 0.022;

    // Đệm khí ven bờ & Phân bố không gian tự nhiên:
    // Uốn cong góc trôi mềm mại khi tiến gần biên, không dùng tường cứng dập tắt quán tính
    const isLeft = (this.team === "LEFT");
    const minX = isLeft ? 150 : width * 0.52;
    const maxX = isLeft ? width * 0.48 : width - 150;
    const minY = 130;
    const maxY = height - 120;

    if (this.x < minX) {
      this.driftAngle += (0 - this.driftAngle) * 0.12;
      this.vx += 0.12 * (dt / 16.66);
    } else if (this.x > maxX) {
      let targetA = Math.PI;
      let diff = targetA - this.driftAngle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.driftAngle += diff * 0.12;
      this.vx -= 0.12 * (dt / 16.66);
    }

    if (this.y < minY) {
      let targetA = Math.PI / 2;
      let diff = targetA - this.driftAngle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.driftAngle += diff * 0.12;
      this.vy += 0.10 * (dt / 16.66);
    } else if (this.y > maxY) {
      let targetA = -Math.PI / 2;
      let diff = targetA - this.driftAngle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.driftAngle += diff * 0.12;
      this.vy -= 0.10 * (dt / 16.66);
    }

    const driftVx = Math.cos(this.driftAngle) * this.driftSpeed;
    const driftVy = Math.sin(this.driftAngle) * this.driftSpeed;

    // TƯƠNG TÁC ĐẨY BONG BÓNG 2D MỀM MẠI (X + Y):
    // Giúp các nhân vật tự tản mác so le như bong bóng xà phòng, không chồng đè, không xếp thành 1 hàng
    if (spatialGrid) {
      let separationX = 0;
      let separationY = 0;
      const ux = this.x;
      const uy = this.y;
      const uRadius = this.radius;

      spatialGrid.queryCircle(ux, uy, 75, (ally) => {
        if (ally === this || !ally.isAlive || ally.team !== this.team) return false;
        const sepDistX = ux - ally.x;
        const sepDistY = uy - ally.y;
        const minDist = uRadius + ally.radius + 8;
        const sepDistSq = sepDistX * sepDistX + sepDistY * sepDistY;
        if (sepDistSq > 0 && sepDistSq < minDist * minDist) {
          const sepDist = Math.sqrt(sepDistSq);
          const factor = (minDist - sepDist) / minDist;
          separationX += (sepDistX / sepDist) * factor * 0.75;
          separationY += (sepDistY / sepDist) * factor * 0.75;
        }
        return false;
      });

      this.vx += separationX * 0.20;
      this.vy += separationY * 0.20;
    } else if (allies && allies.length > 1) {
      let separationX = 0;
      let separationY = 0;
      const ux = this.x;
      const uy = this.y;
      const uRadius = this.radius;
      for (let i = 0; i < allies.length; i++) {
        const ally = allies[i];
        if (ally === this || !ally.isAlive) continue;
        const sepDistX = ux - ally.x;
        if (sepDistX > 65 || sepDistX < -65) continue;
        const sepDistY = uy - ally.y;
        if (sepDistY > 65 || sepDistY < -65) continue;
        const minDist = uRadius + ally.radius + 8;
        const sepDistSq = sepDistX * sepDistX + sepDistY * sepDistY;
        if (sepDistSq > 0 && sepDistSq < minDist * minDist) {
          const sepDist = Math.sqrt(sepDistSq);
          const factor = (minDist - sepDist) / minDist;
          separationX += (sepDistX / sepDist) * factor * 0.75;
          separationY += (sepDistY / sepDist) * factor * 0.75;
        }
      }
      this.vx += separationX * 0.20;
      this.vy += separationY * 0.20;
    }

    // Gia tốc di chuyển (Thợ săn nhận bùa tăng 30% tốc độ khi có Boss để né đạn và bao vây)
    const isHunter = window.game && window.game.activeTitanBoss && window.game.activeTitanBoss.isAlive && this.team !== window.game.activeTitanBoss.team;
    const speedMult = (this.isTitanBoss && this.bossSlowTimer > 0) ? 0.65 : (isHunter ? 1.3 : 1.0);

    // Cơ chế Hào Quang Hồi Máu & Tiếp Sức của Class SUPPORT (Bán kính 160px)
    if (this.classType === "support") {
      this.healAuraTimer = (this.healAuraTimer || 0) + dt;
      if (this.healAuraTimer >= 1000 && allies) {
        this.healAuraTimer = 0;
        for (let i = 0; i < allies.length; i++) {
          const ally = allies[i];
          if (ally !== this && ally.isAlive) {
            const adx = ally.x - this.x;
            const ady = ally.y - this.y;
            if (adx * adx + ady * ady < 160 * 160) {
              ally.heal(90);
              if (window.fxManager) {
                window.fxManager.spawnParticle(ally.x, ally.y, (Math.random() - 0.5) * 2, -1.2, 4, "#10b981", 0.08, "spark");
              }
            }
          }
        }
      }
    }

    // Cập nhật tọa độ vị trí theo gia tốc trượt và dòng trôi bồng bềnh hữu cơ
    if (!this.isSkillLocked) {
      this.x += (this.vx * speedMult + driftVx) * (dt / 16.66);
      this.y += (this.vy * speedMult + driftVy) * (dt / 16.66);

      // Giữ vị trí trong vùng sân đấu rộng rãi
      const margin = this.radius + 14;
      this.x = Math.max(margin, Math.min(width - margin, this.x));
      this.y = Math.max(margin + 55, Math.min(height - margin - 25, this.y));
    }

    // Cơ chế phòng vệ tự động của Titan Boss: Sóng chấn đẩy lùi mỗi 8.5s
    if (this.isTitanBoss) {
      if (this.bossSlowTimer > 0) {
        this.bossSlowTimer -= dt;
      }
      this.bossNovaTimer += dt;
      if (this.bossNovaTimer >= 8500) {
        this.bossNovaTimer = 0;
        if (window.soundEngine && window.soundEngine.playShockwave) {
          window.soundEngine.playShockwave();
        }
        if (window.fxManager) {
          window.fxManager.spawnShockwave(this.x, this.y, 220, "#f59e0b", 9);
          window.fxManager.spawnText(this.x, this.y - this.radius - 28, "DEFENSIVE SHOCKWAVE!", "#f59e0b", 16, true);
        }
        if (enemies) {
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
    }

    const now = Date.now();

    // 1. 1 Like = 1 Fire Cannon: Xả đạn pháo chiến đấu từ hàng đợi Like (Co giãn quán tính thực nghiệm - Empirical Cadence)
    const curLikeInterval = this.getDynamicLikeInterval();
    if (this.likeQueue > 0 && now - this.lastLikeFireTime >= curLikeInterval) {
      this.lastLikeFireTime = now;
      this.lastLikeActivityTime = now;
      this.likeQueue--;
      const likeTarget = (target && target.isAlive) ? target : ((enemies && enemies.length > 0) ? enemies[0] : {
        x: this.team === "LEFT" ? width * 0.85 : width * 0.15,
        y: this.y,
        radius: 12,
        isAlive: true
      });
      const likeBullet = this.manualFire(likeTarget);
      if (window.fxManager && window.fxManager.spawnFloatingHeart) {
        window.fxManager.spawnFloatingHeart(this.x + (Math.random() - 0.5) * 16, this.y - this.radius, this.team);
      }
      return likeBullet;
    }

    // 2. Nhịp bắn tự động thả rông trên TỪNG CÁ NHÂN NGƯỜI CHƠI (Individual Passive Auto-Fire 2.5s - 3.5s)
    let curAttackInterval = (this.isTitanBoss && this.isEnraged) ? 620 : this.attackInterval;
    if (this.tier3Branch === "gatling_gunner" && window.GatlingGunner) {
      curAttackInterval = window.GatlingGunner.getEffectiveAttackInterval(this);
    }
    const isRecentLikeActivity = this.lastLikeActivityTime && (now - this.lastLikeActivityTime < 2500);
    if (isRecentLikeActivity) {
      curAttackInterval = Math.min(380, curAttackInterval);
    } else {
      // Khi không có like dồn, mỗi cá nhân tự đếm nhịp bắn ngẫu nhiên độc lập 2.5s - 3.5s
      curAttackInterval = this.nextPassiveShotDelay || (2500 + Math.random() * 1000);
    }

    if (!this.isStunned && now - this.lastAttackTime >= curAttackInterval) {
      this.lastAttackTime = now;
      this.nextPassiveShotDelay = 2500 + Math.random() * 1000; // Reset độ trễ ngẫu nhiên cho từng cá nhân

      // Nếu có mục tiêu (tướng địch, lính, trụ, hoặc khối Diep.io) -> bắn mục tiêu
      let fireTarget = target;
      // Nếu không có mục tiêu trong tầm -> bắn thẳng về phía chiến tuyến địch phía trước
      if (!fireTarget || !fireTarget.isAlive) {
        fireTarget = {
          x: this.team === "LEFT" ? width * 0.9 : width * 0.1,
          y: this.y + (Math.random() - 0.5) * 80,
          radius: 14,
          isAlive: true
        };
      }

      return this.manualFire(fireTarget);
    }

    return null;
  }
};

if (typeof window !== "undefined") window.UnitMovement = UnitMovement;
if (typeof global !== "undefined") global.UnitMovement = UnitMovement;
if (typeof module !== "undefined" && module.exports) module.exports = UnitMovement;
if (typeof window !== "undefined" && window.Unit) Object.assign(window.Unit.prototype, UnitMovement);
if (typeof global !== "undefined" && global.Unit) Object.assign(global.Unit.prototype, UnitMovement);
