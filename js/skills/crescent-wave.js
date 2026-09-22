/**
 * ============================================================================
 * KIẾM KHÍ LƯỠI LIỀM (CRESCENT BLADE WAVE) — Quà tặng "Team Bracelet"
 * ============================================================================
 * Đòn tầm xa cơ bản có "chất", xuyên thấu qua nhiều địch mà không biến mất.
 * Phóng ra lưỡi khí hình trăng lưỡi liềm bay ngang, để lại vệt trail mờ dần.
 * Mỗi địch trúng nháy trắng (flash white) + văng tia (sparks) + hit stop nhẹ 40ms.
 * Đường thẳng, tầm trung (range ~680px).
 */
class CrescentWave {
  constructor(x, y, angle, damage = 110, color = "#0284c7", owner = null) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.color = color;
    this.glowColor = color === "#3b82f6" ? "#93c5fd" : (color === "#ef4444" ? "#fca5a5" : "#67e8f9");
    this.owner = owner;

    const cfg = (window.TikTokGameConfig && window.TikTokGameConfig.balance && window.TikTokGameConfig.balance.gifts && window.TikTokGameConfig.balance.gifts.teamBracelet) || {};
    this.baseDamage = cfg.baseDamage !== undefined ? cfg.baseDamage : (damage || 110);
    this.percentDamage = cfg.percentDamage !== undefined ? cfg.percentDamage : 0.06;
    this.bossPercentCap = cfg.bossPercentCap !== undefined ? cfg.bossPercentCap : 750;
    this.damage = this.baseDamage;

    this.maxSpeed = 17.0;
    this.initialSpeed = 4.0;
    this.speed = this.initialSpeed;
    this.targetSpan = 320; // Độ sải cánh cung kiếm khí siêu rộng 320px
    this.initialSpan = 25; // Khởi đầu từ một tia kiếm nhỏ ở mũi vũ khí
    this.span = this.initialSpan;
    this.targetThickness = 50;
    this.initialThickness = 8;
    this.thickness = this.initialThickness;
    this.radius = 150;
    this.traveledDist = 0;
    this.maxRange = 4500;
    this.isAlive = true;
    this.hitEnemyIds = new Set();
    this.lifeTime = 0;
    this.expandDuration = 220; // 220ms: Quãng thời gian vung kiếm chém từ trên xuống rồi phóng bay thẳng

    // Góc chém vung kiếm xoay vòng (Arc Swing Rotation)
    // Team LEFT vung chém từ góc nghiêng -45° vuốt thẳng về 0°, RIGHT từ 135° vuốt về 180°
    this.swingOffsetAngle = (this.angle === 0 ? -0.75 : 0.75); // ~ -43 độ
    this.currentDrawAngle = this.angle + this.swingOffsetAngle;

    this.maxTrail = 22;
    this.trailBuf = new Array(this.maxTrail);
    for (let i = 0; i < this.maxTrail; i++) {
      this.trailBuf[i] = { x: 0, y: 0, angle: this.currentDrawAngle, span: this.span, thickness: this.thickness };
    }
    this.trailHead = 0;
    this.trailCount = 0;
    this.hitStopTimer = 0;

    if (window.soundEngine && window.soundEngine.playBladeSlash) {
      window.soundEngine.playBladeSlash();
    }
  }

  forEachTrail(cb) {
    for (let i = 0; i < this.trailCount; i++) {
      const idx = (this.trailHead - 1 - i + this.maxTrail) % this.maxTrail;
      cb(this.trailBuf[idx], i, this.trailCount);
    }
  }

  update(dt, enemies, shapes = [], enemySwarms = [], enemyClones = []) {
    if (!this.isAlive) return;

    // Hit stop nhẹ (40ms micro-pause) khi chém trúng địch
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    this.lifeTime += dt;

    // Giai đoạn 1: Động tác chém vung tay (Arc Swing Motion & Expansion)
    if (this.lifeTime <= this.expandDuration) {
      const progress = Math.min(1, this.lifeTime / this.expandDuration);
      // Ease-out cubic
      const ease = 1 - Math.pow(1 - progress, 3);
      this.span = this.initialSpan + (this.targetSpan - this.initialSpan) * ease;
      this.thickness = this.initialThickness + (this.targetThickness - this.initialThickness) * ease;
      this.speed = this.initialSpeed + (this.maxSpeed - this.initialSpeed) * ease;
      this.radius = this.span * 0.5;

      // Xoay góc vung chém quét hình vòng cung cực mượt về hướng bay chính
      const curSwingOffset = this.swingOffsetAngle * (1 - ease);
      this.currentDrawAngle = this.angle + curSwingOffset;
    } else {
      this.span = this.targetSpan;
      this.thickness = this.targetThickness;
      this.speed = this.maxSpeed;
      this.radius = 160;
      this.currentDrawAngle = this.angle;
    }

    // Ghi nhận vệt trail mờ dần phía sau (ring buffer không sinh rác GC)
    const slot = this.trailBuf[this.trailHead];
    slot.x = this.x;
    slot.y = this.y;
    slot.angle = this.currentDrawAngle;
    slot.span = this.span;
    slot.thickness = this.thickness;
    this.trailHead = (this.trailHead + 1) % this.maxTrail;
    if (this.trailCount < this.maxTrail) {
      this.trailCount++;
    }

    const moveStep = this.speed * (dt / 16.66);
    this.x += Math.cos(this.angle) * moveStep;
    this.y += Math.sin(this.angle) * moveStep;
    this.traveledDist += moveStep;

    if (this.traveledDist >= this.maxRange) {
      this.isAlive = false;
      return;
    }

    // Bụi kiếm khí lấp lánh dọc theo toàn bộ sải cánh kiếm khí
    if (Math.random() < 0.45 && window.fxManager) {
      const offsetSide = (Math.random() - 0.5) * this.span * 0.95;
      const px = this.x + Math.cos(this.currentDrawAngle + Math.PI / 2) * offsetSide;
      const py = this.y + Math.sin(this.currentDrawAngle + Math.PI / 2) * offsetSide;
      window.fxManager.spawnParticle(
        px,
        py,
        -Math.cos(this.currentDrawAngle) * (Math.random() * 3.2 + 1.8),
        -Math.sin(this.currentDrawAngle) * (Math.random() * 3.2 + 1.8),
        Math.random() * 3.5 + 2.0,
        this.glowColor,
        0.07,
        "spark"
      );
    }

    // Va chạm xuyên thấu qua các tướng đối phương
    const cx = this.x;
    const cy = this.y;
    const cr = this.radius;
    const cosA = Math.cos(this.angle);
    const sinA = Math.sin(this.angle);

    for (let i = 0; i < enemies.length; i++) {
      const enemy = enemies[i];
      if (!enemy.isAlive) continue;
      if (this.hitEnemyIds.has(enemy)) continue;

      const dx = enemy.x - cx;
      const dy = enemy.y - cy;
      const maxR = enemy.radius + cr;

      // Chiếu tọa độ theo hướng kiếm và phương vuông góc với cánh cung rộng
      const forwardDist = dx * cosA + dy * sinA;
      const perpDist = Math.abs(-dx * sinA + dy * cosA);

      const inRadius = (dx * dx + dy * dy <= maxR * maxR);
      const inBladeSweep = (Math.abs(forwardDist) <= (this.thickness * 1.5 + enemy.radius) &&
                            perpDist <= (this.span * 0.55 + enemy.radius));

      if (inRadius || inBladeSweep) {
        this.hitEnemyIds.add(enemy);

        // Gây sát thương: % Max HP + dame cố định nhỏ (vừa đủ bé lên người chơi)
        const targetMaxHp = enemy.maxHp || enemy.hp || 1000;
        const isBoss = !!(enemy.isTitanBoss || enemy.isAlpha);
        const percentCap = isBoss ? this.bossPercentCap : 1200;
        const percentDmg = Math.min(percentCap, Math.round(targetMaxHp * this.percentDamage));
        const finalDamage = this.baseDamage + percentDmg;

        enemy.takeDamage(finalDamage, this.owner);

        // Hiển thị chữ sát thương
        const pctText = Math.round(this.percentDamage * 100);
        window.fxManager.spawnText(
          enemy.x,
          enemy.y - enemy.radius - 18,
          `⚔️ -${finalDamage} (${pctText}% HP)`,
          "#f59e0b",
          14,
          true
        );

        // Nháy trắng kẻ địch (Flash White)
        enemy.flashWhiteTimer = 180;

        // Văng sóng chém kiếm khí lớn và vệt tia kiếm rực rỡ chữ X
        window.fxManager.spawnShockwave(enemy.x, enemy.y, 80, this.glowColor, 8);
        window.fxManager.spawnShockwave(enemy.x, enemy.y, 45, "#ffffff", 11);
        for (let k = 0; k < 18; k++) {
          const sparkAngle = this.angle + (Math.random() - 0.5) * 2.5 + Math.PI;
          const spd = Math.random() * 8.0 + 3.5;
          window.fxManager.spawnParticle(
            enemy.x,
            enemy.y,
            Math.cos(sparkAngle) * spd,
            Math.sin(sparkAngle) * spd,
            Math.random() * 4 + 3,
            this.glowColor,
            0.06,
            "spark"
          );
        }

        // Hit stop nhẹ 40ms tạo cảm giác chém cực đầm tay
        this.hitStopTimer = 40;
        enemy.hitStopTimer = 40;

        // Âm thanh chém ngọt lịm
        if (window.soundEngine && window.soundEngine.playBladeSlashHit) {
          window.soundEngine.playBladeSlashHit();
        }
      }
    }

    // KHẮC CHẾ BẦY DƠI: Quét kiếm khí diện rộng one-shot tiêu diệt sạch toàn bộ bầy dơi đối phương
    if (enemySwarms && enemySwarms.length > 0) {
      let batsKilledInSweep = 0;
      for (let sIdx = 0; sIdx < enemySwarms.length; sIdx++) {
        const swarm = enemySwarms[sIdx];
        if (!swarm || !swarm.isAlive || !swarm.creatures) continue;
        const creatures = swarm.creatures;
        for (let cIdx = 0; cIdx < creatures.length; cIdx++) {
          const c = creatures[cIdx];
          if (!c || !c.isAlive) continue;
          if (this.hitEnemyIds.has(c)) continue;

          const dx = c.x - cx;
          const dy = c.y - cy;
          const maxR = c.radius + cr;
          const forwardDist = dx * cosA + dy * sinA;
          const perpDist = Math.abs(-dx * sinA + dy * cosA);

          const inRadius = (dx * dx + dy * dy <= maxR * maxR);
          const inBladeSweep = (Math.abs(forwardDist) <= (this.thickness * 1.5 + c.radius) &&
                                perpDist <= (this.span * 0.55 + c.radius));

          if (inRadius || inBladeSweep) {
            this.hitEnemyIds.add(c);
            batsKilledInSweep++;
            // Dame kiếm khí 110 + % máu dơi > 100 HP -> One-shot dơi lập tức!
            const batDmg = Math.max(120, this.baseDamage + Math.round((c.maxHp || 100) * this.percentDamage));
            c.takeDamage(batDmg, this.owner);

            if (window.fxManager) {
              window.fxManager.spawnParticle(c.x, c.y, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, 3, this.glowColor, 0.08, "spark");
            }
          }
        }
      }
      if (batsKilledInSweep >= 2 && window.fxManager) {
        window.fxManager.spawnText(this.x, this.y - 35, `⚔️ TRẢM ${batsKilledInSweep} DƠI!`, "#67e8f9", 15, true);
      }
    }

    // KHẮC CHẾ LÍNH CLONE: Kiếm khí diện rộng 300px quét sạch bầy lính nhân bản đối phương
    if (enemyClones && enemyClones.length > 0) {
      let clonesKilledInSweep = 0;
      for (let cIdx = 0; cIdx < enemyClones.length; cIdx++) {
        const c = enemyClones[cIdx];
        if (!c || !c.isAlive || !c.isSpawned) continue;
        if (this.hitEnemyIds.has(c)) continue;

        const dx = c.x - cx;
        const dy = c.y - cy;
        const maxR = c.radius + cr;
        const forwardDist = dx * cosA + dy * sinA;
        const perpDist = Math.abs(-dx * sinA + dy * cosA);

        const inRadius = (dx * dx + dy * dy <= maxR * maxR);
        const inBladeSweep = (Math.abs(forwardDist) <= (this.thickness * 1.5 + c.radius) &&
                              perpDist <= (this.span * 0.55 + c.radius));

        if (inRadius || inBladeSweep) {
          this.hitEnemyIds.add(c);
          clonesKilledInSweep++;
          const cloneDmg = Math.max(180, this.baseDamage + Math.round((c.maxHp || 380) * this.percentDamage * 1.5));
          c.takeDamage(cloneDmg, this.owner);
          if (window.fxManager) {
            window.fxManager.spawnParticle(c.x, c.y, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, 3, this.glowColor, 0.08, "spark");
          }
        }
      }
      if (clonesKilledInSweep >= 2 && window.fxManager) {
        window.fxManager.spawnText(this.x, this.y - 48, `⚔️ TRẢM ${clonesKilledInSweep} CLONE!`, "#a855f7", 15, true);
      }
    }

    // Chém xuyên qua hoặc cọ xát vật cản Diep.io
    if (shapes && shapes.length > 0) {
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        if (!s.isAlive) continue;
        if (this.hitEnemyIds.has(s)) continue;

        const dx = s.x - cx;
        const dy = s.y - cy;
        const maxR = s.radius + cr;
        const forwardDist = dx * cosA + dy * sinA;
        const perpDist = Math.abs(-dx * sinA + dy * cosA);

        const inRadius = (dx * dx + dy * dy <= maxR * maxR);
        const inBladeSweep = (Math.abs(forwardDist) <= (this.thickness * 1.5 + s.radius) &&
                              perpDist <= (this.span * 0.55 + s.radius));

        if (inRadius || inBladeSweep) {
          this.hitEnemyIds.add(s);
          const shapeMaxHp = s.maxHp || s.hp || 400;
          const shapeDmg = Math.max(Math.round(this.damage * 0.8), Math.round(shapeMaxHp * 0.10));
          s.takeDamage(shapeDmg, this.owner);
          window.soundEngine.playShapePop();
          window.fxManager.spawnParticle(s.x, s.y, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, 4.5, s.color, 0.08, "spark");
        }
      }
    }
  }

  drawCrescent(ctx, w, thickness, color, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    // Đầu nhọn trên
    ctx.moveTo(0, -w / 2);
    // Cung ngoài lồi hướng về phía trước theo hướng bay
    ctx.quadraticCurveTo(thickness * 1.8, 0, 0, w / 2);
    // Cung trong lõm về phía sau
    ctx.quadraticCurveTo(-thickness * 0.45, 0, 0, -w / 2);
    ctx.closePath();
    ctx.fill();
  }

  draw(ctx) {
    if (!this.isAlive) return;

    // 1. Vẽ vệt trail mờ dần kéo dài phía sau (20 frame ghost wave qua circular buffer)
    const trailLen = this.trailCount;
    for (let i = 0; i < trailLen; i++) {
      const idx = (this.trailHead - 1 - i + this.maxTrail) % this.maxTrail;
      const t = this.trailBuf[idx];
      const ratio = 1 - (i + 1) / (trailLen + 1);
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.angle);
      this.drawCrescent(
        ctx,
        (t.span || this.span) * (0.8 + ratio * 0.2),
        (t.thickness || this.thickness) * (0.7 + ratio * 0.3),
        this.glowColor,
        ratio * 0.28
      );
      ctx.restore();
    }

    // 2. Vẽ lưỡi kiếm khí chính siêu hoành tráng (theo góc vung chém currentDrawAngle)
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.currentDrawAngle);

    // Hào quang năng lượng tỏa rộng ngoài cùng (Vùng xung kích chấn động)
    this.drawCrescent(ctx, this.span + 60, this.thickness + 32, this.glowColor, 0.18);
    // Hào quang thứ hai
    this.drawCrescent(ctx, this.span + 28, this.thickness + 16, this.glowColor, 0.45);
    // Thân lưỡi kiếm trăng khuyết năng lượng
    this.drawCrescent(ctx, this.span, this.thickness, this.color, 0.95);
    // Lõi cắt màu trắng sáng chói rực rỡ (White-hot core blade edge)
    this.drawCrescent(ctx, this.span * 0.92, this.thickness * 0.45, "#ffffff", 1.0);

    ctx.restore();
  }
}

if (typeof window !== "undefined") {
  window.CrescentWave = CrescentWave;
}

if (typeof global !== "undefined") global.CrescentWave = CrescentWave;
