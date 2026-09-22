/**
 * ============================================================================
 * BẦY BAY (FLYING SWARM: DƠI / ONG / QUẠ) — Quà tặng "Finger Heart" (Tier B)
 * ============================================================================
 * Quấy rối, phủ kín địch — biến thể trên không của bầy nhện.
 * Đàn sinh vật bay theo quỹ đạo lượn sóng + nhiễu ngẫu nhiên, vỗ cánh,
 * tản ra rồi lao vào địch. Khi cả đàn phủ lên một địch thì che khuất
 * rồi tản ra để lộ địch đã ngã ("bị nuốt chửng"). Lan rộng, tầm trung (~680px).
 */
class FlyingCreature {
  constructor(swarm, index, startX, startY, baseAngle) {
    this.swarm = swarm;
    this.index = index;
    this.x = startX;
    this.y = startY;
    this.baseAngle = baseAngle;
    this.angle = baseAngle;

    // Quỹ đạo lượn sóng và nhiễu ngẫu nhiên
    this.wavePhase = (index / 16) * Math.PI * 2;
    this.waveFreq = 0.008 + (index % 4) * 0.002;
    this.waveAmp = 18 + (index % 5) * 4;
    this.noiseX = 0;
    this.noiseY = 0;
    this.noiseTimer = Math.random() * 200;

    // Vỗ cánh
    this.flapPhase = Math.random() * Math.PI * 2;
    this.flapSpeed = 0.35 + (index % 3) * 0.06;

    // Tốc độ và di chuyển
    this.speed = swarm.speed * (0.88 + Math.random() * 0.28);
    this.vx = 0;
    this.vy = 0;

    // Bán kính xoay quanh mục tiêu khi bu kín
    this.orbitAngle = (index / 16) * Math.PI * 2;
    this.orbitRadius = 7 + (index % 5) * 3.5;
    this.orbitSpeed = 0.09 + (index % 3) * 0.03;

    // Máy trạng thái: BURST -> SWOOP -> SMOTHER -> DEVOUR_BURST -> DISPERSE
    this.state = "BURST";
    this.stateTimer = 0;
    this.burstDuration = 320 + (index % 6) * 30; // 320ms - 470ms
    const spreadOffset = ((index - 7.5) / 8) * 0.95; // Phân tán cánh cung rộng
    this.burstAngle = baseAngle + spreadOffset;
    this.targetUnit = null;
    this.biteTimer = Math.random() * 150;
    this.lungeTimer = 0;
    this.alpha = 1.0;
    this.isAlive = true;

    // Cơ chế sinh tồn & bị bắn chết: 100 HP
    this.maxHp = (swarm.cfg && swarm.cfg.creatureHp) || 100;
    this.hp = this.maxHp;
    this.radius = 8.5; // Bán kính trúng đạn
    this.flashWhiteTimer = 0;
  }

  takeDamage(amount, attacker = null) {
    if (!this.isAlive || this.hp <= 0) return;
    this.hp -= amount;
    this.flashWhiteTimer = 75; // Chớp trắng khi trúng đạn

    if (this.hp <= 0) {
      this.hp = 0;
      this.isAlive = false;

      // Hiệu ứng dơi bị bắn hạ rụng rơi
      if (window.fxManager) {
        window.fxManager.spawnParticle(this.x, this.y, (Math.random() - 0.5) * 2.5, 1.5, 3.5, "#0f172a", 0.08, "spark");
        window.fxManager.spawnParticle(this.x, this.y, (Math.random() - 0.5) * 2, -1, 3, this.swarm.accentColor, 0.08, "spark");
      }
      if (window.soundEngine && window.soundEngine.playBulletHit) {
        window.soundEngine.playBulletHit();
      }
    }
  }

  update(dt, enemies, shapes) {
    if (!this.isAlive) return;

    if (this.flashWhiteTimer > 0) {
      this.flashWhiteTimer -= dt;
    }

    this.stateTimer += dt;
    this.flapPhase += this.flapSpeed * (dt / 16.66);

    // Cập nhật nhiễu ngẫu nhiên mô phỏng chuyển động sinh vật sống
    this.noiseTimer -= dt;
    if (this.noiseTimer <= 0) {
      this.noiseTimer = 120 + Math.random() * 120;
      this.noiseX = (Math.random() - 0.5) * 14;
      this.noiseY = (Math.random() - 0.5) * 14;
    }

    // Xử lý theo từng trạng thái
    switch (this.state) {
      case "BURST": {
        // Giai đoạn 1: Bắn tản ra hình cánh cung rộng từ người triệu hồi
        const burstSpd = this.speed * 1.35 * Math.max(0.3, 1 - this.stateTimer / this.burstDuration);
        this.x += Math.cos(this.burstAngle) * burstSpd * (dt / 16.66);
        this.y += Math.sin(this.burstAngle) * burstSpd * (dt / 16.66);
        this.angle = this.burstAngle;

        if (this.stateTimer >= this.burstDuration) {
          this.state = "SWOOP";
          this.stateTimer = 0;
        }
        break;
      }

      case "SWOOP": {
        // Giai đoạn 2: Lượn sóng nhấp nhô tìm kiếm và lao nhanh vào mục tiêu (TUYỆT ĐỐI ƯU TIÊN ĐỊCH)
        if (!this.targetUnit || !this.targetUnit.isAlive || this.targetUnit.hp <= 0 || (this.swarm._sharedBestTarget && this.targetUnit !== this.swarm._sharedBestTarget)) {
          this.targetUnit = this.swarm._sharedBestTarget;
        }

        // Nếu không còn mục tiêu nào (hết địch và hết cả khối tài nguyên): Giải tán bay lên trời
        if (!this.targetUnit) {
          this.state = "DISPERSE";
          this.stateTimer = 0;
          break;
        }

        let targetX = this.x + Math.cos(this.baseAngle) * 200;
        let targetY = this.y + Math.sin(this.baseAngle) * 200;

        if (this.targetUnit && this.targetUnit.isAlive) {
          targetX = this.targetUnit.x;
          targetY = this.targetUnit.y;
          const dx = targetX - this.x;
          const dy = targetY - this.y;
          const distSq = dx * dx + dy * dy;

          // Chuyển sang bu kín khi đã tiếp cận mục tiêu trong cự ly
          const contactRadius = (this.targetUnit.radius || 15) + 18;
          if (distSq <= contactRadius * contactRadius) {
            this.state = "SMOTHER";
            this.stateTimer = 0;
            break;
          }
        }

        // Quỹ đạo lượn sóng ngang trục tiến công
        const forwardAngle = Math.atan2(targetY - this.y, targetX - this.x);
        const perpX = -Math.sin(forwardAngle);
        const perpY = Math.cos(forwardAngle);
        const wave = Math.sin(this.wavePhase + this.stateTimer * this.waveFreq) * this.waveAmp;

        const desiredX = targetX + perpX * wave + this.noiseX;
        const desiredY = targetY + perpY * wave + this.noiseY;
        const moveAngle = Math.atan2(desiredY - this.y, desiredX - this.x);

        // Xoay hướng mượt mà
        let diff = moveAngle - this.angle;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        this.angle += diff * Math.min(1, 0.18 * (dt / 16.66));

        const spd = this.speed * (dt / 16.66);
        this.x += Math.cos(this.angle) * spd;
        this.y += Math.sin(this.angle) * spd;
        break;
      }

      case "SMOTHER": {
        // Giai đoạn 3: Phủ kín mục tiêu, quấy rối, rỉa máu và làm chậm
        const target = this.targetUnit;

        // Nếu đang bu vào khối Shape mà phát hiện tướng địch xuất hiện -> Rời bỏ shape ngay lập tức để chuyển sang tướng địch!
        if (target && !target.team && this.swarm._sharedBestTarget && this.swarm._sharedBestTarget.team) {
          this.targetUnit = this.swarm._sharedBestTarget;
          this.state = "SWOOP";
          this.stateTimer = 0;
          break;
        }

        // Nếu mục tiêu đã chết: Kích hoạt hiệu ứng "bị nuốt chửng" -> Tản bung ra để lộ xác địch / khối vỡ!
        if (!target || !target.isAlive || target.hp <= 0) {
          this.state = "DEVOUR_BURST";
          this.stateTimer = 0;
          this.devourAngle = this.orbitAngle + (Math.random() - 0.5) * 0.4;
          this.swarm.onTargetDevoured(target, this.x, this.y);
          break;
        }

        // Vỗ cánh cực nhanh tạo đám mây dơi đen/neon hỗn loạn che khuất mục tiêu
        this.flapSpeed = 0.52;
        this.orbitAngle += this.orbitSpeed * (dt / 16.66);

        // Snap-Lunge: Bổ nhào cắn giật tâm mục tiêu rồi nảy ra quỹ đạo
        let lungeOffset = 0;
        if (this.lungeTimer > 0) {
          this.lungeTimer -= dt;
          const lungeProgress = this.lungeTimer / 80;
          lungeOffset = Math.sin(lungeProgress * Math.PI) * 7.5; // Lunge 7.5px sâu vào tâm mục tiêu
        }

        // Vị trí bám kín xoay quanh mục tiêu
        const curRadius = Math.max(2, this.orbitRadius - lungeOffset);
        const targetOrbitX = target.x + Math.cos(this.orbitAngle) * curRadius + this.noiseX * 0.4;
        const targetOrbitY = target.y + Math.sin(this.orbitAngle) * (curRadius * 0.85) + this.noiseY * 0.4;

        // Bám dính sát mục tiêu
        this.x += (targetOrbitX - this.x) * Math.min(1, 0.32 * (dt / 16.66));
        this.y += (targetOrbitY - this.y) * Math.min(1, 0.32 * (dt / 16.66));
        this.angle = this.orbitAngle + Math.PI / 2;

        // Làm chậm tướng địch bị bu kín (Slow 20%)
        if (target.speedMult !== undefined) {
          target.speedMult = Math.min(target.speedMult, 0.80);
        }

        // Rỉa máu định kỳ: Đúng 1 giây / lần (0.4% maxHp + 10 dame cố định nhỏ)
        this.biteTimer += dt;
        if (this.biteTimer >= this.swarm.attackInterval) {
          this.biteTimer = 0;
          this.lungeTimer = 80; // Kích hoạt snap-lunge 80ms
          this.flashWhiteTimer = 45; // Nháy sáng dơi khi tung đòn cắn

          const targetMaxHp = target.maxHp || target.hp || 1000;
          const isBoss = !!(target.isTitanBoss || target.isAlpha);
          const percentCap = isBoss ? this.swarm.bossPercentCap : this.swarm.normalPercentCap;
          const percentDmg = Math.min(percentCap, Math.round(targetMaxHp * this.swarm.percentDamage));
          const totalDmg = this.swarm.baseDamage + percentDmg;

          target.takeDamage(totalDmg, this.swarm.owner);

          // Hiệu ứng cắn xé sắc bén (Bite Slash FX) & Cyber Gore
          if (window.fxManager && window.fxManager.spawnBiteSlash) {
            const slashAngle = this.orbitAngle + Math.PI + (Math.random() - 0.5) * 0.6;
            window.fxManager.spawnBiteSlash(
              (this.x + target.x) * 0.5,
              (this.y + target.y) * 0.5,
              slashAngle,
              this.swarm.accentColor || "#f43f5e"
            );
          } else if (window.fxManager) {
            window.fxManager.spawnParticle(this.x, this.y, (Math.random() - 0.5) * 2, -1, 3, "#f43f5e", 0.08, "spark");
          }
        }
        break;
      }

      case "DEVOUR_BURST": {
        // Giai đoạn 4: Nuốt chửng - Bầy bay bung tản ra ngoài để lộ địch đã ngã, sau đó chuyển hướng
        const scatterSpd = 9.5 * Math.max(0.15, 1 - this.stateTimer / 280);
        this.x += Math.cos(this.devourAngle) * scatterSpd * (dt / 16.66);
        this.y += Math.sin(this.devourAngle) * scatterSpd * (dt / 16.66);
        this.angle = this.devourAngle;

        if (this.stateTimer >= 260) {
          this.targetUnit = null; // Tìm mục tiêu sống mới (tướng khác hoặc khối tài nguyên)
          this.state = "SWOOP";
          this.stateTimer = 0;
        }
        break;
      }

      case "DISPERSE": {
        // Giai đoạn 5: Hết thời gian bầy đàn, dơi bay vút lên trời rồi mờ dần
        this.y -= 3.5 * (dt / 16.66);
        this.alpha = Math.max(0, this.alpha - 0.045 * (dt / 16.66));
        if (this.alpha <= 0) {
          this.isAlive = false;
        }
        break;
      }
    }
  }

  draw(ctx) {
    if (!this.isAlive || this.alpha <= 0) return;

    ctx.save();
    ctx.globalAlpha = this.alpha;

    // Chuyển hệ tọa độ tới thân sinh vật bay
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    const flap = Math.sin(this.flapPhase); // -1 .. 1
    const wingSpan = 11;
    const wingFlex = flap * 7.5; // Đập cánh theo góc nghiêng sống động
    const isFlashing = this.flashWhiteTimer > 0;
    const wingColor = isFlashing ? "#ffffff" : "#0f172a"; // Thân dơi bóng đêm hoặc chớp trắng
    const edgeColor = isFlashing ? "#ffffff" : this.swarm.accentColor; // Viền dạ quang Neon hồng Finger Heart (#f43f5e)

    // Cánh trái (Left Wing)
    ctx.beginPath();
    ctx.moveTo(1, -2);
    ctx.quadraticCurveTo(-3, -wingSpan * 0.7 + wingFlex * 0.3, -5, -wingSpan + wingFlex);
    ctx.quadraticCurveTo(-1, -wingSpan * 0.5 + wingFlex * 0.2, -4, -2);
    ctx.closePath();
    ctx.fillStyle = wingColor;
    ctx.fill();
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = 1.0;
    ctx.stroke();

    // Cánh phải (Right Wing)
    ctx.beginPath();
    ctx.moveTo(1, 2);
    ctx.quadraticCurveTo(-3, wingSpan * 0.7 - wingFlex * 0.3, -5, wingSpan - wingFlex);
    ctx.quadraticCurveTo(-1, wingSpan * 0.5 - wingFlex * 0.2, -4, 2);
    ctx.closePath();
    ctx.fillStyle = wingColor;
    ctx.fill();
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = 1.0;
    ctx.stroke();

    // Thân dơi khí động học (Aerodynamic Bat Torso)
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = isFlashing ? "#ffffff" : "#1e293b";
    ctx.fill();
    ctx.strokeStyle = isFlashing ? "#ffffff" : "#0f172a";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // 2 Mắt phát sáng neon đỏ/hồng (Glowing Neon Eyes)
    ctx.fillStyle = isFlashing ? "#ff0000" : "#fb7185";
    ctx.beginPath();
    ctx.arc(3.2, -1.2, 1.0, 0, Math.PI * 2);
    ctx.arc(3.2, 1.2, 1.0, 0, Math.PI * 2);
    ctx.fill();

    // Thanh máu mini khi bị trúng đạn (Micro HP bar)
    if (this.hp < this.maxHp) {
      ctx.rotate(-this.angle);
      const barW = 12;
      const barH = 2.2;
      const barX = -barW / 2;
      const barY = -12;
      const hpPct = Math.max(0, this.hp / this.maxHp);

      ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
      ctx.fillRect(barX - 0.5, barY - 0.5, barW + 1, barH + 1);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(barX, barY, barW * hpPct, barH);
    }

    ctx.restore();
  }
}

class FlyingSwarm {
  constructor(startX, startY, team, owner, config) {
    this.startX = startX;
    this.startY = startY;
    this.team = team;
    this.owner = owner;
    this.color = owner ? owner.color : (team === "LEFT" ? "#00d2ff" : "#ff2a6d");
    this.accentColor = "#f43f5e"; // Màu Finger Heart

    const cfg = (config && config.balance && config.balance.gifts && config.balance.gifts.fingerHeart) || {};
    this.cfg = cfg;
    this.duration = cfg.duration || 30000; // Tồn tại đúng 30 giây
    this.baseDamage = cfg.baseDamage !== undefined ? cfg.baseDamage : 28; // Cân bằng 28 dame cố định
    this.percentDamage = cfg.percentDamage !== undefined ? cfg.percentDamage : 0.008; // 0.8% Máu tối đa (~80 DMG/hit với tướng 6,500 HP)
    this.bossPercentCap = cfg.bossPercentCap !== undefined ? cfg.bossPercentCap : 90; // Trần Boss (28 + 90 = 118 DMG/bite)
    this.normalPercentCap = cfg.normalPercentCap !== undefined ? cfg.normalPercentCap : 120; // Trần tướng thường (28 + 120 = 148 DMG/bite)
    this.attackInterval = cfg.attackInterval || 650; // 650ms cắn 1 lần
    this.range = cfg.range || 680;
    this.speed = cfg.speed || 8.0;
    this.creatureCount = cfg.creatureCount || 16;

    this.lifeTime = 0;
    this.isAlive = true;
    this.lastDevourTarget = null;
    this.flapAudioCooldown = 0;
    this._targetCacheTimer = 0;
    this._sharedBestTarget = null;

    const baseAngle = team === "LEFT" ? 0 : Math.PI;

    // Khởi tạo trước đàn 16 sinh vật bay (Zero allocation trong update)
    this.creatures = new Array(this.creatureCount);
    for (let i = 0; i < this.creatureCount; i++) {
      this.creatures[i] = new FlyingCreature(this, i, startX, startY, baseAngle);
    }

    // Âm thanh vỗ cánh xuất chiêu
    if (window.soundEngine && window.soundEngine.playSwarmFlap) {
      window.soundEngine.playSwarmFlap();
    }
  }

  getBestTarget(x, y, enemies, shapes = []) {
    // 1. TUYỆT ĐỐI ƯU TIÊN TƯỚNG ĐỊCH TOÀN BẢN ĐỒ
    if (enemies && enemies.length > 0) {
      let bestEnemy = null;
      let minEnemyDistSq = Infinity;

      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e || !e.isAlive || (e.hp !== undefined && e.hp <= 0)) continue;

        const dx = e.x - x;
        const dy = e.y - y;
        const distSq = dx * dx + dy * dy;

        // Ưu tiên tướng địch gần bầy nhất (hoặc Titan Boss)
        const bossBonus = e.isTitanBoss ? 500 : 0;
        const effectiveDistSq = Math.max(0, distSq - bossBonus * bossBonus);

        if (effectiveDistSq < minEnemyDistSq) {
          minEnemyDistSq = effectiveDistSq;
          bestEnemy = e;
        }
      }

      // Nếu còn bất kỳ tướng địch nào sống trên toàn map, bắt buộc tấn công tướng địch!
      if (bestEnemy) return bestEnemy;
    }

    // 2. CHỈ KHI HẾT SẠCH KẺ ĐỊCH TRÊN MAP: Bầy dơi mới đi farm các khối tài nguyên / chướng ngại vật ở giữa map
    if (shapes && shapes.length > 0) {
      let closestShape = null;
      let closestDistSq = Infinity;

      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        if (!s || !s.isAlive || (s.hp !== undefined && s.hp <= 0)) continue;

        const dx = s.x - x;
        const dy = s.y - y;
        const distSq = dx * dx + dy * dy;

        // Khối Alpha / Pentagon hoặc khối gần nhất
        const priorityBonus = s.isAlpha ? 150 : (s.sides === 5 ? 80 : 0);
        const effectiveDistSq = Math.max(0, distSq - priorityBonus * priorityBonus);

        if (effectiveDistSq < closestDistSq) {
          closestDistSq = effectiveDistSq;
          closestShape = s;
        }
      }

      if (closestShape) {
        return closestShape;
      }
    }

    return null;
  }

  onTargetDevoured(target, x, y) {
    if (this.lastDevourTarget === target) return;
    this.lastDevourTarget = target;

    // Hiệu ứng "BỊ NUỐT CHỬNG!" kết liễu hoa thị sắc bén
    if (window.fxManager) {
      if (window.fxManager.spawnDevourRadialBurst) {
        window.fxManager.spawnDevourRadialBurst(x, y, this.accentColor || "#f43f5e");
      } else {
        window.fxManager.spawnShockwave(x, y, 70, "#f43f5e", 7);
      }
      window.fxManager.spawnExplosion(x, y, 16, "#1e293b", [2.5, 5]);
      window.fxManager.spawnText(x, y - 28, "🦇 NUỐT CHỬNG!", "#f43f5e", 15, true);
    }
    if (window.soundEngine && window.soundEngine.playSwarmDevour) {
      window.soundEngine.playSwarmDevour();
    }
  }

  forceExpire() {
    this.isAlive = false;
    if (this.creatures) {
      for (let i = 0; i < this.creatures.length; i++) {
        if (this.creatures[i].isAlive) {
          this.creatures[i].state = "DISPERSE";
          this.creatures[i].alpha = 0;
          this.creatures[i].isAlive = false;
        }
      }
    }
  }

  update(dt, enemies, shapes) {
    if (!this.isAlive) return;

    this.lifeTime += dt;

    // Cập nhật mục tiêu chung của cả đàn
    this._targetCacheTimer -= dt;
    const isTargetingShape = this._sharedBestTarget && !this._sharedBestTarget.team;
    const hasLivingEnemies = enemies && enemies.some(e => e && e.isAlive && (e.hp === undefined || e.hp > 0));

    // Nếu đang nhắm shape mà có tướng địch xuất hiện -> Cập nhật mục tiêu ngay không chờ timer!
    if (this._targetCacheTimer <= 0 || !this._sharedBestTarget || !this._sharedBestTarget.isAlive || (this._sharedBestTarget.hp !== undefined && this._sharedBestTarget.hp <= 0) || (isTargetingShape && hasLivingEnemies)) {
      let avgX = this.startX;
      let avgY = this.startY;
      let aliveCount = 0;
      if (this.creatures) {
        for (let i = 0; i < this.creatures.length; i++) {
          if (this.creatures[i].isAlive) {
            avgX += this.creatures[i].x;
            avgY += this.creatures[i].y;
            aliveCount++;
          }
        }
        if (aliveCount > 0) {
          avgX /= (aliveCount + 1);
          avgY /= (aliveCount + 1);
        }
      }

      this._sharedBestTarget = this.getBestTarget(avgX, avgY, enemies, shapes);
      this._targetCacheTimer = 180;
    }

    // Phát âm thanh vỗ cánh bầy đàn rào rào định kỳ (chia sẻ nhịp tối thiểu 350ms giữa các bầy để không nghẽn audio)
    this.flapAudioCooldown -= dt;
    if (this.flapAudioCooldown <= 0) {
      this.flapAudioCooldown = 750 + Math.random() * 200;
      const now = Date.now();
      if (!FlyingSwarm._lastFlapAudioTime || now - FlyingSwarm._lastFlapAudioTime >= 350) {
        FlyingSwarm._lastFlapAudioTime = now;
        if (window.soundEngine && window.soundEngine.playSwarmFlap) {
          window.soundEngine.playSwarmFlap();
        }
      }
    }

    // Nếu hết thời lượng tồn tại (5.5s), lệnh cho toàn bầy giải tán (DISPERSE)
    if (this.lifeTime >= this.duration) {
      for (let i = 0; i < this.creatures.length; i++) {
        if (this.creatures[i].state !== "DISPERSE") {
          this.creatures[i].state = "DISPERSE";
        }
      }
    }

    // Cập nhật từng cá thể trong đàn
    let anyAlive = false;
    for (let i = 0; i < this.creatures.length; i++) {
      const c = this.creatures[i];
      if (c.isAlive) {
        c.update(dt, enemies, shapes);
        if (c.isAlive) anyAlive = true;
      }
    }

    if (!anyAlive) {
      this.isAlive = false;
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;

    // 1. Batch render bóng đổ mặt đất (Ground Shadows) của cả đàn dơi trong 1 lần fill duy nhất
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.25)";
    ctx.beginPath();
    for (let i = 0; i < this.creatures.length; i++) {
      const c = this.creatures[i];
      if (c.isAlive && c.alpha > 0) {
        ctx.moveTo(c.x + 6, c.y + 20);
        ctx.ellipse(c.x, c.y + 20, 6, 2.5, 0, 0, Math.PI * 2);
      }
    }
    ctx.fill();
    ctx.restore();

    // 2. Render từng cá thể dơi
    for (let i = 0; i < this.creatures.length; i++) {
      this.creatures[i].draw(ctx);
    }
  }
}

if (typeof window !== "undefined") {
  window.FlyingCreature = FlyingCreature;
  window.FlyingSwarm = FlyingSwarm;
}
if (typeof global !== "undefined") {
  global.FlyingCreature = FlyingCreature;
  global.FlyingSwarm = FlyingSwarm;
}
