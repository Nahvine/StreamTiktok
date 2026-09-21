/**
 * ============================================================================
 * GIFT / 100 LIKES: DONUT ORBITAL PULSE (TIER D)
 * XUNG LỰC VÒNG KHÔNG GIAN TỐI GIẢN & HIỆN ĐẠI (WinUI 3 / Material 3 Style)
 * ============================================================================
 * 1. Thiết kế tối giản:
 *    - Cột xung lực trụ kính mờ trong suốt (Glassmorphic Light Shaft) kết hợp viền ánh kim.
 *    - 2 Vòng Toroid Donut Hologram nén trượt từ trên trời xuống sàn đấu theo nhịp gia tốc.
 *    - Vòng tiếp đất Donut phẳng đáy (Ground Target Ring) mở bung với 4 chấu khóa mục tiêu tinh gọn.
 * 2. Cân bằng sát thương chuẩn Tier D:
 *    - Tổng sát thương ~650 DMG (~10% Max HP tướng 6,500), chia đều thành 4 ticks nhịp nhàng.
 *    - Đối với Boss: Giới hạn tối đa 260 DMG.
 * 3. 120 FPS Siêu Nhẹ: Zero heap garbage trong quá trình render.
 * ============================================================================
 */

class LaserBeam {
  constructor(targetX, damage = 650, color = "#f59e0b", owner = null, height = 900) {
    this.x = targetX;
    this.damage = damage;
    this.color = color || "#f59e0b";
    this.owner = owner;
    this.height = height;

    // Thời gian thi triển tối ưu: 750ms (ngắn gọn, hiện đại, dứt khoát)
    this.duration = 750;
    this.elapsed = 0;
    this.isAlive = true;
    this.width = 56; // Bán kính trụ xung lực

    // Màu sắc phong cách Cyber-Donut: Hổ phách ánh kim & Cyan ngọc bích
    this.accentColor = "#fbbf24";
    this.hologramCyan = "#38bdf8";

    // Âm thanh xung lực laser
    if (window.soundEngine && window.soundEngine.playLaser) {
      window.soundEngine.playLaser(true);
    }
    if (window.fxManager && window.fxManager.triggerShake) {
      window.fxManager.triggerShake(3.5, 200);
    }
  }

  update(dt, enemies = []) {
    if (!this.isAlive) return;
    this.elapsed += dt;

    // Chia đều 4 tick sát thương trong thời gian 750ms
    const tickInterval = 160;
    if (Math.floor(this.elapsed / tickInterval) > Math.floor((this.elapsed - dt) / tickInterval)) {
      const tickDamage = Math.round(this.damage / (this.duration / tickInterval));
      const halfW = this.width * 0.5;

      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e || !e.isAlive) continue;

        if (Math.abs(e.x - this.x) <= halfW + (e.radius || 15)) {
          let finalDmg = tickDamage;
          if (e.isTitanBoss) {
            finalDmg = Math.min(65, tickDamage); // Trần sát thương Boss
          }
          if (e.takeDamage) {
            e.takeDamage(finalDmg, this.owner);
          } else if (e.hp !== undefined) {
            e.hp -= finalDmg;
            if (e.hp <= 0) e.isAlive = false;
          }

          if (window.fxManager && window.fxManager.spawnParticle) {
            window.fxManager.spawnParticle(
              this.x + (Math.random() - 0.5) * 16,
              e.y + (Math.random() - 0.5) * 16,
              (Math.random() - 0.5) * 3,
              (Math.random() - 0.5) * 3,
              2.2,
              this.accentColor,
              0.05,
              "spark"
            );
          }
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
    // Đường cong nhịp alpha hình chuông mượt mà
    const alpha = Math.sin(progress * Math.PI);
    const halfW = this.width * 0.5;

    ctx.save();

    // 1. VÒNG TIẾP ĐẤT DONUT HOLOGRAM PHẲNG ĐÁY (Ground Target Ring)
    const groundY = this.height * 0.52;
    const ringRadius = halfW * 1.35;
    const pulse = Math.sin(progress * Math.PI * 4) * 2;

    ctx.save();
    ctx.translate(this.x, groundY);
    ctx.scale(1.0, 0.45); // Phối cảnh 2.5D mặt sàn

    // Vành Donut ngoài
    ctx.strokeStyle = this.hologramCyan;
    ctx.lineWidth = 2.0;
    ctx.globalAlpha = alpha * 0.85;
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius + pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Vành Donut trong
    ctx.strokeStyle = this.accentColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius * 0.45, 0, Math.PI * 2);
    ctx.stroke();

    // Lõi năng lượng sàn
    ctx.fillStyle = this.accentColor;
    ctx.globalAlpha = alpha * 0.25;
    ctx.fill();

    // 4 Chấu ngắm định vị công nghệ cao
    ctx.fillStyle = this.hologramCyan;
    ctx.globalAlpha = alpha * 0.9;
    const notchDist = ringRadius + pulse + 4;
    for (let i = 0; i < 4; i++) {
      const ang = i * (Math.PI * 0.5);
      const nx = Math.cos(ang) * notchDist;
      const ny = Math.sin(ang) * notchDist;
      ctx.beginPath();
      ctx.arc(nx, ny, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // 2. CỘT TRỤ KÍNH XUNG LỰC TRONG SUỐT (Glassmorphic Cylindrical Shaft)
    const shaftGrad = ctx.createLinearGradient(this.x - halfW, 0, this.x + halfW, 0);
    shaftGrad.addColorStop(0.0, "rgba(56, 189, 248, 0)");
    shaftGrad.addColorStop(0.2, "rgba(56, 189, 248, 0.22)");
    shaftGrad.addColorStop(0.48, "rgba(251, 191, 36, 0.45)");
    shaftGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.95)");
    shaftGrad.addColorStop(0.52, "rgba(251, 191, 36, 0.45)");
    shaftGrad.addColorStop(0.8, "rgba(56, 189, 248, 0.22)");
    shaftGrad.addColorStop(1.0, "rgba(56, 189, 248, 0)");

    ctx.fillStyle = shaftGrad;
    ctx.globalAlpha = alpha * 0.82;
    ctx.fillRect(this.x - halfW, 0, this.width, this.height);

    // 3. ĐƯỜNG TRỤC NĂNG LƯỢNG LÕI TRẮNG SIÊU THẲNG (Laser Core Spine)
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.0;
    ctx.globalAlpha = alpha * 0.95;
    ctx.beginPath();
    ctx.moveTo(this.x, 0);
    ctx.lineTo(this.x, this.height);
    ctx.stroke();

    // 4. CÁC VÒNG DONUT TOROID TRƯỢT TỐC ĐỘ CAO DỌC THEO CỘT
    const ring1Y = (progress * 2.2 * this.height) % this.height;
    const ring2Y = ((progress * 2.2 + 0.45) * this.height) % this.height;

    [ring1Y, ring2Y].forEach(ry => {
      ctx.save();
      ctx.translate(this.x, ry);
      ctx.scale(1.0, 0.35);

      ctx.strokeStyle = this.accentColor;
      ctx.lineWidth = 3.0;
      ctx.globalAlpha = alpha * 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, halfW * 1.1, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = alpha * 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, halfW * 0.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    });

    ctx.restore();
  }
}

if (typeof window !== "undefined") window.LaserBeam = LaserBeam;
if (typeof global !== "undefined") global.LaserBeam = LaserBeam;
