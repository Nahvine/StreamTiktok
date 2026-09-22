/**
 * DEPLOYABLE SENTRY TURRET (TIER C / ROSE GIFT)
 * Tháp pháo tự hành triển khai: Sát thương thấp, kéo dài 5-8s, hiện diện liên tục.
 * Tự ngắm và bắn mục tiêu gần nhất; nòng xoay mượt mà theo góc mục tiêu;
 * Mỗi phát bắn có: chớp nòng (muzzle flash) + vỏ đạn văng (shell casing ejection) + recoil giật lùi.
 * Tái sử dụng class Bullet gắn lên vật thể đứng yên có bộ đếm thời gian.
 */
class SentryTurret {
  constructor(x, y, team, owner, config) {
    this.x = x;
    this.y = y;
    this.team = team; // "LEFT" | "RIGHT"
    this.owner = owner;
    this.color = owner ? owner.color : (team === "LEFT" ? "#00d2ff" : "#ff2a6d");
    this.secondaryColor = owner ? owner.secondaryColor : (team === "LEFT" ? "#0072ff" : "#9b00e8");
    this.accentColor = owner ? owner.accentColor : "#fb7185";

    const cfg = (config && config.balance && config.balance.gifts && config.balance.gifts.tier1) || {};
    this.duration = cfg.duration || 30000; // Tồn tại 30 giây (30,000ms)
    this.lifeTime = 0;
    this.isAlive = true;

    this.fireInterval = cfg.fireInterval !== undefined ? (cfg.fireInterval / 2) : 90; // 90ms nhịp bắn xen kẽ siêu nhanh
    this.fireTimer = -160; // Delay nhỏ khi vừa tiếp đất (160ms)
    this.damage = cfg.damage || 48; // Sát thương chuẩn ban đầu (48 DMG/viên)
    this.range = cfg.range || 6000; // Tầm bắn toàn bản đồ (Full Map-Wide Range)
    this.bulletSpeed = cfg.bulletSpeed || 12.0;

    // Thiết kế pháo đài cỡ lớn & Nòng đôi uy lực
    this.baseRadius = 36; // Bán kính thân tháp to đầm sộ (đường kính 72px)
    this.barrelLength = 44; // Chiều dài nòng pháo vươn xa
    this.barrelSpread = 8.5; // Khoảng cách song song giữa 2 nòng đạn đôi (17px tổng độ mở)
    this.recoilLeft = 0; // Độ giật lùi nòng trái (pixels)
    this.recoilRight = 0; // Độ giật lùi nòng phải (pixels)
    this.bodyRecoil = 0; // Độ giật nảy lùi nhẹ của cả khối trụ (pixels)
    this.fireBarrelSide = 0; // 0: Nòng Trái (Trên) | 1: Nòng Phải (Dưới) -> Xen kẽ liên tục
    this.deployProgress = 0; // Hiệu ứng tiếp đất / triển khai mượt mà 0 -> 1

    // Hệ thống Tích lũy Tuyến tính theo từng bông hoa (Per-Rose Continuous Scaling)
    this.rosesDonated = 1; // Số lượng hoa đã tích lũy vào trụ
    this.shield = 0; // Khiên chắn hấp thụ sát thương
    this.maxHp = 3500; // Máu tối đa của tháp pháo (Trâu và bền bỉ)
    this.hp = 3500; // Máu hiện tại
    this.radius = 36; // Bán kính va chạm vật lý
    this.instantBarrageQueue = 0; // Số viên đạn hoa hồng xả tức thì khi được tặng thêm hoa
    this.instantBarrageTimer = 0;

    // Góc nòng pháo & radar ngắm bắn
    this.turretAngle = team === "LEFT" ? 0 : Math.PI;
    this.targetAngle = this.turretAngle;

    this.pulse = 0;
    this.target = null;
    this._targetScanTimer = 0;
    this._baseCanvas = null;
  }

  // Tích lũy giá trị từng bông hoa (1 Rose = +10s, +500 MaxHP & Hồi máu, +ATK Speed, +100 Shield, +1.5 DMG)
  addRoseBuff(count = 1, gameBullets = null) {
    if (count <= 0) return;
    this.rosesDonated += count;
    this.maxHp += count * 500; // Mỗi hoa tăng thêm +500 Máu tối đa
    this.hp = Math.min(this.maxHp, this.hp + count * 500); // Hồi phục máu
    this.duration += count * 10000; // Mỗi 1 hoa +10 giây tồn tại
    this.fireInterval = Math.max(45, this.fireInterval - count * 4); // Buff tốc độ bắn (fire rate)
    this.shield += count * 100; // Mỗi 1 hoa +100 Shield
    this.damage += count * 1.5; // Mỗi 1 hoa +1.5 DMG/viên
    this.instantBarrageQueue = Math.min(30, (this.instantBarrageQueue || 0) + count * 2); // Tối đa 30 viên hàng đợi để giữ 60 FPS

    if (window.fxManager) {
      window.fxManager.spawnShockwave(this.x, this.y, 65, "#fb7185", 5);
      window.fxManager.spawnExplosion(this.x, this.y, 10, "#fb7185", [1.5, 3.5]);
    }
  }

  takeDamage(amount, attacker = null) {
    if (!this.isAlive) return;
    let rem = amount;
    if (this.shield > 0) {
      if (this.shield >= rem) {
        this.shield -= rem;
        rem = 0;
        if (window.fxManager) window.fxManager.spawnText(this.x, this.y - 20, `SHIELD -${Math.round(amount)}`, "#fb7185", 12);
      } else {
        rem -= this.shield;
        this.shield = 0;
      }
    }
    if (rem > 0) {
      this.hp = Math.max(0, this.hp - rem);
      if (window.fxManager) {
        window.fxManager.spawnText(this.x, this.y - 20, `-${Math.round(rem)}`, "#f43f5e", 13, false);
        window.fxManager.spawnParticle(this.x, this.y, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 2.5, "#fb7185", 0.08, "spark");
      }
      if (this.hp <= 0) {
        this.hp = 0;
        this.destroy();
      }
    }
  }

  _getOrCreateBaseCanvas() {
    if (!SentryTurret._canvasCache) {
      SentryTurret._canvasCache = new Map();
    }
    const cacheKey = `${this.team}_${this.color}_${this.secondaryColor}`;
    if (SentryTurret._canvasCache.has(cacheKey)) {
      return SentryTurret._canvasCache.get(cacheKey);
    }

    const size = 140;
    const half = size / 2;
    let canvas;
    if (typeof OffscreenCanvas !== "undefined") {
      canvas = new OffscreenCanvas(size, size);
    } else if (typeof document !== "undefined") {
      canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
    } else {
      return null;
    }
    const bCtx = canvas.getContext("2d");
    if (!bCtx) return null;

    bCtx.translate(half, half);
    const r = this.baseRadius; // 36px

    // 2. Bóng đổ bệ tháp pháo đậm đà có chiều sâu (Heavy Drop Shadow)
    bCtx.beginPath();
    bCtx.ellipse(0, 16, 48, 20, 0, 0, Math.PI * 2);
    bCtx.fillStyle = "rgba(15, 23, 42, 0.25)";
    bCtx.fill();

    // 3. 4 Chân đế chống đất thủy lực cỡ lớn (Heavy Hydraulic Outriggers)
    const legAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    for (let i = 0; i < legAngles.length; i++) {
      const a = legAngles[i];
      const legDist = r + 14; // 50px
      const lx = Math.cos(a) * legDist;
      const ly = Math.sin(a) * legDist;

      // Trụ xà thép chịu lực (Steel Girder)
      bCtx.beginPath();
      bCtx.moveTo(0, 0);
      bCtx.lineTo(lx, ly);
      bCtx.strokeStyle = "#334155";
      bCtx.lineWidth = 5.5;
      bCtx.lineCap = "round";
      bCtx.stroke();

      // Piston thủy lực sáng bóng ở giữa (Hydraulic Piston Rod)
      bCtx.beginPath();
      bCtx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
      bCtx.lineTo(Math.cos(a) * 36, Math.sin(a) * 36);
      bCtx.strokeStyle = "#94a3b8";
      bCtx.lineWidth = 2.5;
      bCtx.stroke();

      // Đệm chân đế kim loại lục giác gắn đất (Hex Footing Pad)
      bCtx.beginPath();
      bCtx.arc(lx, ly, 6.5, 0, Math.PI * 2);
      bCtx.fillStyle = "#0f172a";
      bCtx.fill();
      bCtx.strokeStyle = this.color;
      bCtx.lineWidth = 1.8;
      bCtx.stroke();

      // Chốt đinh tán chân đế
      bCtx.beginPath();
      bCtx.arc(lx, ly, 2.2, 0, Math.PI * 2);
      bCtx.fillStyle = "#cbd5e1";
      bCtx.fill();
    }

    // 4. Khối thân bệ bát giác bọc giáp kiên cố (Fortified Armored Chassis - r = 36)
    const sides = 8;
    bCtx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) bCtx.moveTo(px, py);
      else bCtx.lineTo(px, py);
    }
    bCtx.closePath();
    bCtx.fillStyle = "#1e293b"; // Giáp hợp kim titan tối màu
    bCtx.fill();
    bCtx.lineWidth = 3.2;
    bCtx.strokeStyle = this.color; // Viền neon màu chiến đội
    bCtx.stroke();

    // 8 Chốt tán thép chịu lực tại 8 góc bát giác (Corner Armor Rivets)
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const rx = Math.cos(a) * (r - 4.5);
      const ry = Math.sin(a) * (r - 4.5);
      bCtx.beginPath();
      bCtx.arc(rx, ry, 2.2, 0, Math.PI * 2);
      bCtx.fillStyle = "#cbd5e1";
      bCtx.fill();
      bCtx.strokeStyle = "#0f172a";
      bCtx.lineWidth = 0.8;
      bCtx.stroke();
    }

    // 5. Vành bi xoay mâm pháo cơ khí (Mechanical Bearing Ring & Gear Tracks)
    bCtx.beginPath();
    bCtx.arc(0, 0, r * 0.72, 0, Math.PI * 2); // ~26px
    bCtx.fillStyle = "#0f172a";
    bCtx.fill();
    bCtx.lineWidth = 1.8;
    bCtx.strokeStyle = "#475569";
    bCtx.stroke();

    // Rãnh bánh răng chịu lực
    const gearTeeth = 12;
    bCtx.strokeStyle = "#64748b";
    bCtx.lineWidth = 1.5;
    for (let i = 0; i < gearTeeth; i++) {
      const ga = (i / gearTeeth) * Math.PI * 2;
      bCtx.beginPath();
      bCtx.moveTo(Math.cos(ga) * (r * 0.62), Math.sin(ga) * (r * 0.62));
      bCtx.lineTo(Math.cos(ga) * (r * 0.72), Math.sin(ga) * (r * 0.72));
      bCtx.stroke();
    }

    // Lõi năng lượng ngoài tĩnh
    const coreR = 13;
    bCtx.beginPath();
    bCtx.arc(0, 0, coreR, 0, Math.PI * 2);
    bCtx.fillStyle = "#090d16";
    bCtx.fill();
    bCtx.lineWidth = 2;
    bCtx.strokeStyle = this.secondaryColor;
    bCtx.stroke();

    this._baseCanvas = canvas;
    SentryTurret._canvasCache.set(cacheKey, canvas);
    return canvas;
  }

  update(dt, enemies, shapes, gameBullets) {
    if (!this.isAlive) return;

    // Kiểm tra chủ sở hữu tháp pháo: Nếu chủ nhân chết, tháp pháo tự động nổ / hủy theo ngay lập tức
    if (this.owner && !this.owner.isAlive) {
      if (window.fxManager) {
        window.fxManager.spawnText(this.x, this.y - 25, "⚡ OFFLINE", "#94a3b8", 12, true);
        window.fxManager.spawnShockwave(this.x, this.y, 45, "#64748b", 3);
      }
      this.destroy();
      return;
    }

    this.lifeTime += dt;
    this.pulse += 0.08;

    // Hiệu ứng tiếp đất ban đầu (240ms)
    if (this.deployProgress < 1) {
      this.deployProgress = Math.min(1, this.deployProgress + dt / 240);
    }

    // Hết thời gian tồn tại
    if (this.lifeTime >= this.duration) {
      this.destroy();
      return;
    }

    // Hồi phục độ giật nòng pháo & độ giật nảy thân trụ (Spring recovery)
    if (this.bodyRecoil > 0) {
      this.bodyRecoil = Math.max(0, this.bodyRecoil - (dt / 16.66) * 0.35);
    }
    if (this.recoilLeft > 0) {
      this.recoilLeft = Math.max(0, this.recoilLeft - (dt / 16.66) * 1.5);
    }
    if (this.recoilRight > 0) {
      this.recoilRight = Math.max(0, this.recoilRight - (dt / 16.66) * 1.5);
    }

    // 1. Quét mục tiêu: Ưu tiên tướng địch trước. Khi hết sạch địch: tự động khóa bắn các khối Diep.io để farm exp
    this._targetScanTimer += dt;
    if (!this.target || !this.target.isAlive || (this.target.hp !== undefined && this.target.hp <= 0) || this._targetScanTimer >= 220) {
      this._targetScanTimer = 0;
      let bestTarget = null;
      let minDistSq = Infinity;

      // Bước 1: Quét tướng địch còn sống
      if (enemies && enemies.length > 0) {
        for (let i = 0; i < enemies.length; i++) {
          const enemy = enemies[i];
          if (!enemy.isAlive) continue;
          const dx = enemy.x - this.x;
          const dy = enemy.y - this.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < minDistSq) {
            minDistSq = distSq;
            bestTarget = enemy;
          }
        }
      }

      // Bước 2: Khi không còn tướng địch nào trên map -> Quét sang các khối tài nguyên / quái Diep.io (shapes)
      if (!bestTarget && shapes && shapes.length > 0) {
        let bestShapeDistSq = Infinity;
        for (let i = 0; i < shapes.length; i++) {
          const s = shapes[i];
          if (!s || !s.isAlive || (s.hp !== undefined && s.hp <= 0)) continue;
          const dx = s.x - this.x;
          const dy = s.y - this.y;
          const distSq = dx * dx + dy * dy;

          // Ưu tiên khối Alpha Pentagon / Pentagon lớn hoặc khối gần nhất
          const priorityBonus = s.isAlpha ? 350 : (s.sides === 5 ? 150 : 0);
          const effectiveDistSq = Math.max(0, distSq - priorityBonus * priorityBonus);

          if (effectiveDistSq < bestShapeDistSq) {
            bestShapeDistSq = effectiveDistSq;
            bestTarget = s;
          }
        }
      }

      this.target = bestTarget;
    }

    if (this.target) {
      this.targetAngle = Math.atan2(this.target.y - this.y, this.target.x - this.x);
    } else {
      // Góc ngắm mặc định hướng về phía chiến trường địch
      this.targetAngle = this.team === "LEFT" ? 0 : Math.PI;
    }

    // Xoay nòng pháo mượt mà theo mục tiêu (Smooth Lerp Angle)
    let diff = this.targetAngle - this.turretAngle;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    this.turretAngle += diff * Math.min(1, (dt / 16.66) * 0.22);

    // Xả đạn tức thì theo bão hoa (Instant Rose Barrage Queue)
    if (this.instantBarrageQueue > 0 && this.target && this.deployProgress >= 0.75) {
      this.instantBarrageTimer = (this.instantBarrageTimer || 0) + dt;
      if (this.instantBarrageTimer >= 50) {
        this.instantBarrageTimer = 0;
        this.instantBarrageQueue--;
        this.fire(gameBullets);
      }
    }

    // Tự động bắn khi có mục tiêu (tướng địch hoặc khối tài nguyên) và đến lượt chu kỳ nạp đạn
    this.fireTimer += dt;
    if (this.fireTimer >= this.fireInterval && this.target && this.deployProgress >= 0.75) {
      this.fireTimer = 0;
      this.fire(gameBullets);
    }
  }

  /**
   * BẮN XEN KẼ 2 NÒNG TRÁI - PHẢI (ALTERNATING TWIN GATLING FIRE)
   * Nhịp bắn dồn dập luân phiên: Trái -> Phải -> Trái -> Phải tạo cảm giác xả đạn máy uy lực
   */
  fire(gameBullets) {
    if (!gameBullets) return;

    const isLeft = (this.fireBarrelSide === 0);
    this.fireBarrelSide = (this.fireBarrelSide + 1) % 2; // Đảo nòng cho phát bắn kế tiếp

    // Kích hoạt recoil nòng vừa bắn (5.5px tinh tế) & recoil thân giật nhẹ lùi sau (1.6px)
    if (isLeft) {
      this.recoilLeft = 5.5;
    } else {
      this.recoilRight = 5.5;
    }
    this.bodyRecoil = 1.6;

    const cosA = Math.cos(this.turretAngle);
    const sinA = Math.sin(this.turretAngle);
    const perpX = -sinA;
    const perpY = cosA;
    const curRecoil = isLeft ? this.recoilLeft : this.recoilRight;
    const effLen = this.barrelLength - curRecoil;
    const spreadSign = isLeft ? -1 : 1;
    const spreadOffset = spreadSign * this.barrelSpread;

    // Vị trí đầu nòng bắn hiện tại
    const tipX = this.x + cosA * effLen + perpX * spreadOffset;
    const tipY = this.y + sinA * effLen + perpY * spreadOffset;

    // Vận tốc đạn hướng thẳng về phía mục tiêu
    const vx = cosA * this.bulletSpeed;
    const vy = sinA * this.bulletSpeed;

    // Sát thương mỗi viên đạn: Tích lũy theo số hoa donate (+1.5 DMG/hoa)
    const dmgPerBullet = Math.max(35, Math.round(this.damage));
    const bulletColor = this.color; // "#00d2ff" cho Phe Lam, "#ff2a6d" cho Phe Đỏ

    const bullet = new Bullet(tipX, tipY, vx, vy, dmgPerBullet, bulletColor, this.owner);
    bullet.maxLifeTime = 8000;
    bullet.pierceObstacles = true;
    bullet.isRoseTurretBullet = true;
    bullet.radius = 5.2;

    gameBullets.push(bullet);

    // Chớp nòng & Vỏ đạn văng riêng biệt theo nòng vừa bắn
    if (window.fxManager) {
      window.fxManager.spawnParticle(tipX, tipY, vx * 0.24, vy * 0.24, 6.5, "#ffffff", 0.18, "spark");
      window.fxManager.spawnParticle(tipX, tipY, vx * 0.15, vy * 0.15, 8.5, this.color, 0.14, "circle");
      window.fxManager.spawnParticle(tipX, tipY, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 3.5, this.color, 0.08, "spark");

      // Vỏ đạn văng ra từ bên hông nòng bắn
      const sideAngle = this.turretAngle + (Math.PI * 0.5) * (this.team === "LEFT" ? 1 : -1);
      const ejectX = this.x + cosA * 14 + perpX * spreadOffset;
      const ejectY = this.y + sinA * 14 + perpY * spreadOffset;

      window.fxManager.spawnShellCasing(ejectX, ejectY, sideAngle + (Math.random() - 0.5) * 0.35, "#fbbf24");
    }

    // Âm thanh bắn súng máy tháp pháo
    if (window.soundEngine) {
      window.soundEngine.playTurretShot();
    }
  }

  destroy() {
    this.isAlive = false;
    if (window.fxManager) {
      window.fxManager.spawnExplosion(this.x, this.y, 28, this.color, [3, 6]);
      window.fxManager.spawnParticle(this.x, this.y, 0, -1.2, 16, "rgba(148, 163, 184, 0.45)", 0.03, "smoke");
      window.fxManager.spawnParticle(this.x, this.y, (Math.random() - 0.5) * 3, -2.5, 5, "#fbbf24", 0.025, "casing");
      window.fxManager.spawnShockwave(this.x, this.y, 55, this.color, 4);
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;

    ctx.save();
    // Áp dụng độ giật nảy lùi thân trụ theo góc ngắm
    const cosA = Math.cos(this.turretAngle);
    const sinA = Math.sin(this.turretAngle);
    const drawX = this.x - cosA * this.bodyRecoil;
    const drawY = this.y - sinA * this.bodyRecoil;
    ctx.translate(drawX, drawY);

    const scale = this.deployProgress;
    ctx.scale(scale, scale);

    const r = this.baseRadius; // 36px

    // 1. Radar định vị quét mục tiêu toàn bản đồ (Global Radar Sweep Ring)
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2);
    ctx.strokeStyle = this.color;
    ctx.globalAlpha = 0.22 + Math.sin(this.pulse * 2) * 0.08;
    ctx.lineWidth = 1.3;
    ctx.setLineDash([5, 4]);
    ctx.stroke();

    // Tia quét radar xoay 360 độ
    const sweepAngle = this.pulse * 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(sweepAngle) * (r * 1.7), Math.sin(sweepAngle) * (r * 1.7));
    ctx.strokeStyle = this.color;
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // 1.5 Khiên chắn bảo vệ tháp pháo khi có Shield
    if (this.shield > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = "rgba(56, 189, 248, 0.12)";
      ctx.fill();
      ctx.restore();
    }

    // 2. Thân bệ tháp pháo & Chân đế thủy lực (Được cache tĩnh qua OffscreenCanvas để tối ưu hiệu năng vẽ)
    const baseCanvas = this._getOrCreateBaseCanvas();
    if (baseCanvas) {
      ctx.drawImage(baseCanvas, -70, -70);
    }

    // 3. Tinh thể năng lượng phát sáng nhịp nhàng theo màu phe (Dynamic Reactor Core Glow)
    const coreR = 13;
    const pulseScale = 1 + Math.sin(this.pulse * 2.5) * 0.12;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, coreR * 0.9 * pulseScale, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.globalAlpha = 0.35;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, coreR * 0.65 * pulseScale, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = 0.9;
    ctx.fill();
    ctx.restore();

    // 4. Vòng đếm ngược thời gian tồn tại (Material 3 Circular Life Ring)
    ctx.save();
    const remainingFraction = Math.max(0, 1 - this.lifeTime / this.duration);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, -Math.PI / 2, -Math.PI / 2 + remainingFraction * Math.PI * 2);
    ctx.strokeStyle = this.color;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 5.0;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, -Math.PI / 2, -Math.PI / 2 + remainingFraction * Math.PI * 2);
    ctx.strokeStyle = this.color;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();

    // 8. Tia ngắm Laser chiến thuật (Tactical Dual Laser Sights) khi đã khóa mục tiêu
    if (this.target && this.deployProgress >= 0.75) {
      ctx.save();
      ctx.rotate(this.turretAngle);
      const sightDist = 180;
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = this.color;
      ctx.globalAlpha = 0.3 + Math.sin(this.pulse * 3) * 0.12;
      ctx.lineWidth = 1.2;

      // Laser nòng trên
      ctx.beginPath();
      ctx.moveTo(this.barrelLength, -this.barrelSpread);
      ctx.lineTo(this.barrelLength + sightDist, -this.barrelSpread);
      ctx.stroke();

      // Laser nòng dưới
      ctx.beginPath();
      ctx.moveTo(this.barrelLength, this.barrelSpread);
      ctx.lineTo(this.barrelLength + sightDist, this.barrelSpread);
      ctx.stroke();
      ctx.restore();
    }

    // 9. Cụm mâm xoay & HỆ THỐNG PHÁO ĐÔI 2 NÒNG CỠ LỚN (Twin Autocannon Mount)
    ctx.save();
    ctx.rotate(this.turretAngle);

    const recoilL = -this.recoilLeft;
    const recoilR = -this.recoilRight;
    const bLen = this.barrelLength; // 44px
    const spread = this.barrelSpread; // 8.5px

    // Hộp khóa nòng & Áo giáp bảo vệ thân súng (Armored Gun Housing / Breech)
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.0;
    ctx.fillRect(4, -14, 18, 28);
    ctx.strokeRect(4, -14, 18, 28);

    // Khe nhả vỏ đạn đôi (Twin Shell Ejection Ports)
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(8, -15, 8, 3);
    ctx.fillRect(8, 12, 8, 3);

    // NÒNG TRÊN / TRÁI (Upper Heavy Barrel - Recoil Left)
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.6;
    ctx.fillRect(14 + recoilL, -spread - 2.8, bLen - 14, 5.6);
    ctx.strokeRect(14 + recoilL, -spread - 2.8, bLen - 14, 5.6);

    // NÒNG DƯỚI / PHẢI (Lower Heavy Barrel - Recoil Right)
    ctx.fillRect(14 + recoilR, spread - 2.8, bLen - 14, 5.6);
    ctx.strokeRect(14 + recoilR, spread - 2.8, bLen - 14, 5.6);

    // Đầu chụp giảm giật / Ống hãm đầu nòng đôi (Dual Slotted Muzzle Brakes)
    ctx.fillStyle = this.color;
    ctx.fillRect(bLen - 5 + recoilL, -spread - 4.2, 5.5, 8.4);
    ctx.fillRect(bLen - 5 + recoilR, spread - 4.2, 5.5, 8.4);

    // Khe thoát khí phản lực đầu nòng
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(bLen - 3 + recoilL, -spread - 3, 2, 6);
    ctx.fillRect(bLen - 3 + recoilR, spread - 3, 2, 6);

    // Mâm xoay trung tâm hình vòm (Armored Turret Dome)
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fillStyle = "#334155";
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = this.color;
    ctx.stroke();

    // Mắt cảm biến quang học ngắm bắn mục tiêu (Dual Optical Sensor Module)
    ctx.beginPath();
    ctx.arc(6, -4, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#0f172a";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(6, -4, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = this.color; // Cảm biến đội hình
    ctx.fill();

    // Đèn ngắm bắn hồng ngoại nhấp nháy đỏ/hồng (Tactical Diode)
    ctx.beginPath();
    ctx.arc(6, 4, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();

    ctx.restore();

    // 9.5. SỐ ĐẾM NGƯỢC THỜI GIAN TO RÕ NGAY CHÍNH GIỮA THÁP PHÁO (Huge Bold Countdown Number in Center)
    const remainingSec = Math.max(0, Math.ceil((this.duration - this.lifeTime) / 1000));
    ctx.save();
    // Đĩa đệm nền đen tròn ở tâm giúp số nổi bật cực nét trên mọi hiệu ứng/background
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = this.color;
    ctx.stroke();

    ctx.font = "900 15px 'Inter', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const secStr = `${remainingSec}`;
    if (ctx.strokeText) {
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 3.5;
      ctx.lineJoin = "round";
      ctx.strokeText(secStr, 0, 0.5);
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillText(secStr, 0, 0.5);
    ctx.restore();

    // 10. THANH MÁU & THÔNG TIN TRỤ RÕ RÀNG, SẮC NÉT (High-Contrast Sentry Health Bar & Owner Name)
    ctx.save();
    const hpBarW = 76;
    const hpBarH = 8;
    const hpBarX = -hpBarW / 2;
    const hpBarY = -this.baseRadius - 16;
    const currentHp = Math.max(0, Math.round(this.hp));
    const maxHp = Math.max(1, Math.round(this.maxHp || 3500));
    const hpPct = Math.max(0, Math.min(1, currentHp / maxHp));

    // Nền thanh máu viền đen tương phản cực cao (Diep.io / Material 3 High Contrast Dark Plate)
    ctx.fillStyle = "#0f172a";
    if (ctx.roundRect) ctx.roundRect(hpBarX - 1.5, hpBarY - 1.5, hpBarW + 3, hpBarH + 3, 3.5);
    else ctx.fillRect(hpBarX - 1.5, hpBarY - 1.5, hpBarW + 3, hpBarH + 3);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 1.2;
    if (ctx.roundRect) ctx.roundRect(hpBarX - 1.5, hpBarY - 1.5, hpBarW + 3, hpBarH + 3, 3.5);
    else ctx.strokeRect(hpBarX - 1.5, hpBarY - 1.5, hpBarW + 3, hpBarH + 3);

    // Vạch máu xanh / vàng / đỏ theo % (Đậm nét và nổi bật)
    if (hpPct > 0) {
      ctx.fillStyle = hpPct > 0.5 ? "#10b981" : (hpPct > 0.25 ? "#f59e0b" : "#ef4444");
      if (ctx.roundRect) ctx.roundRect(hpBarX, hpBarY, hpBarW * hpPct, hpBarH, 2.5);
      else ctx.fillRect(hpBarX, hpBarY, hpBarW * hpPct, hpBarH);
    }

    // Vạch khiên chắn Shield màu xanh ngọc (nếu có)
    if (this.shield > 0) {
      const shieldPct = Math.min(1, this.shield / 1000);
      ctx.fillStyle = "rgba(56, 189, 248, 0.9)";
      if (ctx.roundRect) ctx.roundRect(hpBarX, hpBarY, hpBarW * shieldPct, hpBarH * 0.6, 2);
      else ctx.fillRect(hpBarX, hpBarY, hpBarW * shieldPct, hpBarH * 0.6);
    }

    // Tên người sở hữu & số lượng hoa gọn gàng phía trên thanh máu
    const ownerName = (this.owner && this.owner.name) ? this.owner.name : (this.team === "LEFT" ? "Blue Sentry" : "Red Sentry");
    const labelText = this.rosesDonated > 1 ? `${ownerName} (x${this.rosesDonated})` : ownerName;

    ctx.font = "bold 10px 'Inter', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = this.color;
    if (ctx.strokeText) {
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.4;
      ctx.strokeText(labelText, 0, hpBarY - 4);
    }
    ctx.fillText(labelText, 0, hpBarY - 4);

    ctx.restore();

    ctx.restore();
  }
}

if (typeof window !== "undefined") {
  window.SentryTurret = SentryTurret;
}

if (typeof global !== "undefined") global.SentryTurret = SentryTurret;
