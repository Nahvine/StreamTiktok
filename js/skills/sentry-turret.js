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
    this.duration = cfg.duration || 6500; // 6.5s (~5-8s)
    this.lifeTime = 0;
    this.isAlive = true;

    this.fireInterval = cfg.fireInterval || 220; // 220ms
    this.fireTimer = -160; // Delay nhỏ khi vừa tiếp đất (160ms)
    this.damage = cfg.damage || 65; // Sát thương chuẩn
    this.range = cfg.range || 6000; // Tầm bắn toàn bản đồ (Full Map-Wide Range)
    this.bulletSpeed = cfg.bulletSpeed || 11.5;

    // Thiết kế pháo đài cỡ lớn & Nòng đôi uy lực
    this.baseRadius = 36; // Bán kính thân tháp to đầm sộ (đường kính 72px)
    this.barrelLength = 44; // Chiều dài nòng pháo vươn xa
    this.barrelSpread = 8.5; // Khoảng cách song song giữa 2 nòng đạn đôi (17px tổng độ mở)
    this.recoil = 0; // Độ giật lùi nòng pháo (pixels)
    this.deployProgress = 0; // Hiệu ứng tiếp đất / triển khai mượt mà 0 -> 1

    // Góc nòng pháo & radar ngắm bắn
    this.turretAngle = team === "LEFT" ? 0 : Math.PI;
    this.targetAngle = this.turretAngle;

    this.pulse = 0;
    this.target = null;
    this._baseCanvas = null;
  }

  _getOrCreateBaseCanvas() {
    if (this._baseCanvas) return this._baseCanvas;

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
    return this._baseCanvas;
  }

  update(dt, enemies, shapes, gameBullets) {
    if (!this.isAlive) return;

    this.lifeTime += dt;
    this.pulse += 0.08;

    // Hiệu ứng tiếp đất ban đầu (240ms)
    if (this.deployProgress < 1) {
      this.deployProgress = Math.min(1, this.deployProgress + dt / 240);
    }

    // Hết thời gian tồn tại (~5-8s)
    if (this.lifeTime >= this.duration) {
      this.destroy();
      return;
    }

    // Hồi phục độ giật nòng pháo (Spring recovery mượt mà)
    if (this.recoil > 0) {
      this.recoil = Math.max(0, this.recoil - (dt / 16.66) * 1.8);
    }

    // Tìm kẻ địch gần nhất còn sống trên TOÀN BỘ BẢN ĐỒ
    let closestEnemy = null;
    let minDistSq = Infinity;

    for (let i = 0; i < enemies.length; i++) {
      const enemy = enemies[i];
      if (!enemy.isAlive) continue;
      const dx = enemy.x - this.x;
      const dy = enemy.y - this.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < minDistSq) {
        minDistSq = distSq;
        closestEnemy = enemy;
      }
    }

    this.target = closestEnemy;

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

    // Tự động bắn khi có mục tiêu và đến lượt chu kỳ nạp đạn (bắn đạn đôi liên tục)
    this.fireTimer += dt;
    if (this.fireTimer >= this.fireInterval && this.target && this.deployProgress >= 0.75) {
      this.fireTimer = 0;
      this.fire(gameBullets);
    }
  }

  /**
   * BẮN ĐẠN ĐÔI SONG SONG LIÊN TỤC (TWIN PARALLEL BARRAGE)
   * Thay vì bắn 1 tia đơn, tháp pháo phóng ra 2 viên đạn song song cùng một lúc từ 2 nòng súng riêng biệt
   */
  fire(gameBullets) {
    if (!gameBullets) return;

    // 1. Recoil giật lùi nòng pháo cực mạnh
    this.recoil = 11.0;

    const cosA = Math.cos(this.turretAngle);
    const sinA = Math.sin(this.turretAngle);
    const perpX = -sinA;
    const perpY = cosA;
    const effLen = this.barrelLength - this.recoil;
    const spread = this.barrelSpread; // Khoảng cách song song 8.5px từ tâm mỗi nòng

    // Vị trí đầu nòng 1 (Nòng trên / trái)
    const tip1X = this.x + cosA * effLen + perpX * (-spread);
    const tip1Y = this.y + sinA * effLen + perpY * (-spread);

    // Vị trí đầu nòng 2 (Nòng dưới / phải)
    const tip2X = this.x + cosA * effLen + perpX * spread;
    const tip2Y = this.y + sinA * effLen + perpY * spread;

    // Vận tốc đạn hướng thẳng về phía mục tiêu
    const vx = cosA * this.bulletSpeed;
    const vy = sinA * this.bulletSpeed;

    // 2. KHỞI TẠO 2 ĐƯỜNG ĐẠN SONG SONG CÙNG LÚC (BẮN ĐÔI)
    // Sát thương mỗi viên đạn: 70% dame gốc => Tổng 2 viên là 140% dame, cực kỳ bõ công và bắt mắt
    const dmgPerBullet = Math.max(35, Math.round(this.damage * 0.7));

    const bullet1 = new Bullet(tip1X, tip1Y, vx, vy, dmgPerBullet, "#fb7185", this.owner);
    bullet1.maxLifeTime = 8000; // Đạn bay xa xuyên suốt toàn bộ sân đấu không bị hủy sớm
    bullet1.pierceObstacles = true; // Bắn xuyên mọi vật cản/hình khối, đến thẳng tướng địch
    bullet1.isRoseTurretBullet = true;
    bullet1.radius = 5.0;

    const bullet2 = new Bullet(tip2X, tip2Y, vx, vy, dmgPerBullet, "#fb7185", this.owner);
    bullet2.maxLifeTime = 8000;
    bullet2.pierceObstacles = true;
    bullet2.isRoseTurretBullet = true;
    bullet2.radius = 5.0;

    gameBullets.push(bullet1, bullet2);

    // 3. Chớp nòng đôi (Dual muzzle flashes) & Vỏ đạn văng kép (Twin shell casings)
    if (window.fxManager) {
      // Tia chớp sáng rực ở đầu nòng 1
      window.fxManager.spawnParticle(tip1X, tip1Y, vx * 0.22, vy * 0.22, 6, "#ffffff", 0.18, "spark");
      window.fxManager.spawnParticle(tip1X, tip1Y, vx * 0.14, vy * 0.14, 8, this.color, 0.14, "circle");
      window.fxManager.spawnParticle(tip1X, tip1Y, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 3.5, "#fb7185", 0.08, "petal");

      // Tia chớp sáng rực ở đầu nòng 2
      window.fxManager.spawnParticle(tip2X, tip2Y, vx * 0.22, vy * 0.22, 6, "#ffffff", 0.18, "spark");
      window.fxManager.spawnParticle(tip2X, tip2Y, vx * 0.14, vy * 0.14, 8, this.color, 0.14, "circle");
      window.fxManager.spawnParticle(tip2X, tip2Y, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 3.5, "#fb7185", 0.08, "petal");

      // Vỏ đạn kim loại văng kép ra từ 2 buồng nạp đạn
      const sideAngle = this.turretAngle + (Math.PI * 0.5) * (this.team === "LEFT" ? 1 : -1);
      const eject1X = this.x + cosA * 14 + perpX * (-spread);
      const eject1Y = this.y + sinA * 14 + perpY * (-spread);
      const eject2X = this.x + cosA * 14 + perpX * spread;
      const eject2Y = this.y + sinA * 14 + perpY * spread;

      window.fxManager.spawnShellCasing(eject1X, eject1Y, sideAngle + (Math.random() - 0.5) * 0.35, "#fbbf24");
      window.fxManager.spawnShellCasing(eject2X, eject2Y, sideAngle + (Math.random() - 0.5) * 0.35, "#fbbf24");
    }

    // 4. Âm thanh bắn súng máy tháp pháo đôi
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
      window.fxManager.spawnShockwave(this.x, this.y, 55, "#fb7185", 4);
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;

    ctx.save();
    ctx.translate(this.x, this.y);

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
    ctx.strokeStyle = "#fb7185";
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // 2. Thân bệ tháp pháo & Chân đế thủy lực (Được cache tĩnh qua OffscreenCanvas để tối ưu hiệu năng vẽ)
    const baseCanvas = this._getOrCreateBaseCanvas();
    if (baseCanvas) {
      ctx.drawImage(baseCanvas, -70, -70);
    }

    // 3. Tinh thể năng lượng hồng phát sáng nhịp nhàng (Dynamic Reactor Core Glow)
    const coreR = 13;
    const pulseScale = 1 + Math.sin(this.pulse * 2.5) * 0.12;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, coreR * 0.9 * pulseScale, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(244, 63, 94, 0.35)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, coreR * 0.65 * pulseScale, 0, Math.PI * 2);
    ctx.fillStyle = "#fb7185";
    ctx.fill();
    ctx.restore();

    // 4. Vòng đếm ngược thời gian tồn tại (Material 3 Circular Life Ring)
    ctx.save();
    const remainingFraction = Math.max(0, 1 - this.lifeTime / this.duration);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, -Math.PI / 2, -Math.PI / 2 + remainingFraction * Math.PI * 2);
    ctx.strokeStyle = "rgba(244, 63, 94, 0.35)";
    ctx.lineWidth = 5.5;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, -Math.PI / 2, -Math.PI / 2 + remainingFraction * Math.PI * 2);
    ctx.strokeStyle = "#fb7185"; // Sắc hồng Rose
    ctx.lineWidth = 3.0;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();

    // 8. Tia ngắm Laser chiến thuật (Tactical Dual Laser Sights) khi đã khóa mục tiêu
    if (this.target && this.deployProgress >= 0.75) {
      ctx.save();
      ctx.rotate(this.turretAngle);
      const sightDist = 180;
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = "#fb7185";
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

    const recoilOffset = -this.recoil;
    const bLen = this.barrelLength; // 44px
    const spread = this.barrelSpread; // 8.5px

    // Hộp khóa nòng & Áo giáp bảo vệ thân súng (Armored Gun Housing / Breech)
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.0;
    ctx.fillRect(4 + recoilOffset, -14, 18, 28);
    ctx.strokeRect(4 + recoilOffset, -14, 18, 28);

    // Khe nhả vỏ đạn đôi (Twin Shell Ejection Ports)
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(8 + recoilOffset, -15, 8, 3);
    ctx.fillRect(8 + recoilOffset, 12, 8, 3);

    // NÒNG TRÊN (Upper Heavy Barrel)
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.6;
    ctx.fillRect(14 + recoilOffset, -spread - 2.8, bLen - 14, 5.6);
    ctx.strokeRect(14 + recoilOffset, -spread - 2.8, bLen - 14, 5.6);

    // NÒNG DƯỚI (Lower Heavy Barrel)
    ctx.fillRect(14 + recoilOffset, spread - 2.8, bLen - 14, 5.6);
    ctx.strokeRect(14 + recoilOffset, spread - 2.8, bLen - 14, 5.6);

    // Đầu chụp giảm giật / Ống hãm đầu nòng đôi (Dual Slotted Muzzle Brakes)
    ctx.fillStyle = this.color;
    ctx.fillRect(bLen - 5 + recoilOffset, -spread - 4.2, 5.5, 8.4);
    ctx.fillRect(bLen - 5 + recoilOffset, spread - 4.2, 5.5, 8.4);

    // Khe thoát khí phản lực đầu nòng
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(bLen - 3 + recoilOffset, -spread - 3, 2, 6);
    ctx.fillRect(bLen - 3 + recoilOffset, spread - 3, 2, 6);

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
    ctx.fillStyle = "#f43f5e";
    ctx.fill();

    ctx.restore();

    // 10. Bảng thông tin đếm ngược HUD hiện đại (Material 3 Modern Pill Badge)
    ctx.save();
    const remainingSec = Math.max(0, (this.duration - this.lifeTime) / 1000).toFixed(1);

    const badgeW = 78;
    const badgeH = 18;
    const badgeX = -badgeW / 2;
    const badgeY = -this.baseRadius - 26;

    // Nền mờ kính tối giản
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    if (ctx.roundRect) ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 5);
    else ctx.fillRect(badgeX, badgeY, badgeW, badgeH);

    ctx.strokeStyle = "#fb7185";
    ctx.lineWidth = 1.2;
    if (ctx.roundRect) ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 5);
    else ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);

    ctx.font = "bold 10px 'Inter', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(`🌹 ${remainingSec}s`, 0, badgeY + badgeH / 2);

    // Tên người tặng triển khai tháp pháo
    if (this.owner && this.owner.name) {
      ctx.font = "bold 9px 'Inter', sans-serif";
      ctx.fillStyle = this.color;
      ctx.fillText(this.owner.name, 0, badgeY - 8);
    }

    ctx.restore();

    ctx.restore();
  }
}

if (typeof window !== "undefined") {
  window.SentryTurret = SentryTurret;
}

if (typeof global !== "undefined") global.SentryTurret = SentryTurret;
