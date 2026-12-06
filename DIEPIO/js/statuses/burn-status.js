/**
 * ============================================================================
 * BURN STATUS EFFECT (Hiệu Ứng Thiêu Đốt)
 * Dính khi trúng kỹ năng Phun Lửa Corgi (Tier B 299 xu).
 * ============================================================================
 * Đặc điểm:
 * - Thời gian: Ngẫu nhiên 7 - 10 giây (7000ms - 10000ms).
 * - Sát thương: 0.1% máu tối đa / 1 giây (nhẹ nhàng, cân bằng không phá game).
 * - Hiệu ứng hình ảnh:
 *   + Cực kỳ gọn đẹp, tinh tế, không làm rối màn hình hay che khuất tầm nhìn.
 *   + Hào quang nhiệt ấm áp ôm sát thân xe Mecha.
 *   + Các tàn lửa nhỏ (micro-embers) lơ lửng bốc nhẹ lên cao.
 *   + Biểu tượng ngọn lửa Vector tối giản đặt cạnh thanh máu, báo hiệu thời gian còn lại.
 *   + Tối ưu 120 FPS: Zero per-frame gradient allocation.
 */

class BurnStatus extends (typeof StatusEffect !== "undefined" ? StatusEffect : Object) {
  /**
   * @param {Unit} target - Mục tiêu bị thiêu đốt
   * @param {Unit|null} source - Caster thi triển kỹ năng Corgi
   * @param {object} options - Tùy chọn (duration, element...)
   */
  constructor(target, source = null, options = {}) {
    // Ngẫu nhiên từ 7.0 đến 10.0 giây nếu không chỉ định cụ thể
    const randomDuration = options.duration || (Math.floor(7000 + Math.random() * 3000));
    const element = options.element || "fire";

    super("burn", "Thiêu Đốt", "debuff", target, source, randomDuration, {
      tickInterval: 1000, // Tick 1 lần mỗi 1 giây
      ...options
    });

    this.element = element;
    this.setupPalette();

    // Hạt tàn lửa nhẹ nhàng bốc lên từ thân
    this.embers = [];
    this.lastEmberSpawn = 0;
  }

  setupPalette() {
    if (this.element === "ice") {
      this.palette = {
        glow: "rgba(56, 189, 248, 0.28)",
        aura: "#38bdf8",
        ember: "#7dd3fc",
        core: "#ffffff",
        badge: "#0284c7"
      };
    } else if (this.element === "poison") {
      this.palette = {
        glow: "rgba(168, 85, 247, 0.28)",
        aura: "#a855f7",
        ember: "#c084fc",
        core: "#fef08a",
        badge: "#7e22ce"
      };
    } else {
      // "fire" mặc định: Ánh lửa cam vàng ấm rực
      this.palette = {
        glow: "rgba(249, 115, 22, 0.32)",
        aura: "#f97316",
        ember: "#fbbf24",
        core: "#fef08a",
        badge: "#ea580c"
      };
    }
  }

  onApply() {
    // Tạo hiệu ứng bốc tàn lửa khởi đầu
    if (window.fxManager && this.target) {
      window.fxManager.spawnParticle(
        this.target.x,
        this.target.y,
        (Math.random() - 0.5) * 2,
        -Math.random() * 2 - 1,
        2.5,
        this.palette.aura,
        0.08,
        "spark"
      );
    }
  }

  onTick(tickDt) {
    if (!this.target || !this.target.isAlive) return;

    // Sát thương 0.1% Máu tối đa / 1 giây (tối thiểu 1 HP, tối đa 80 HP đối với tướng thường)
    let maxHp = this.target.maxHp || 6500;
    let percentDmg = maxHp * 0.001; // 0.1% max HP
    let finalDmg = Math.max(1, Math.round(percentDmg));

    // Cap đối với Titan Boss hoặc minion để không phá vỡ cân bằng
    if (this.target.isTitanBoss) {
      finalDmg = Math.min(35, finalDmg);
    } else {
      finalDmg = Math.min(50, finalDmg);
    }

    if (this.target.takeDamage) {
      this.target.takeDamage(finalDmg, this.source);
    } else if (this.target.hp !== undefined) {
      this.target.hp -= finalDmg;
      if (this.target.hp <= 0) this.target.isAlive = false;
    }

    // Hiệu ứng giật nhẹ của ngọn lửa thiêu đốt
    if (window.fxManager && Math.random() < 0.6) {
      const uR = this.target.radius || 24;
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * uR;
      window.fxManager.spawnParticle(
        this.target.x + Math.cos(angle) * r,
        this.target.y + Math.sin(angle) * r,
        (Math.random() - 0.5) * 1.5,
        -Math.random() * 2.2 - 0.8,
        2.2,
        this.palette.ember,
        0.06,
        "spark"
      );
    }
  }

  onExpire() {
    this.embers = [];
  }

  // Cập nhật các hạt tàn lửa bay bổng của hiệu ứng
  update(dt) {
    super.update(dt);
    if (this.isExpired || !this.target) return;

    const dtRatio = dt / 16.66;

    // Cập nhật vị trí các hạt ember
    let writeIdx = 0;
    for (let i = 0; i < this.embers.length; i++) {
      const e = this.embers[i];
      e.age += dt;
      e.x += e.vx * dtRatio;
      e.y += e.vy * dtRatio;
      e.alpha = Math.max(0, 1 - e.age / e.maxLife);
      if (e.age < e.maxLife) {
        this.embers[writeIdx++] = e;
      }
    }
    this.embers.length = writeIdx;

    // Tự sinh tàn lửa nhẹ nhàng (tối đa 4-6 hạt trên người để cực kỳ mượt và gọn)
    if (this.embers.length < 5 && Math.random() < 0.25) {
      const uR = (this.target.radius || 24) * 0.85;
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * uR;
      this.embers.push({
        x: this.target.x + Math.cos(angle) * dist,
        y: this.target.y + Math.sin(angle) * dist,
        vx: (Math.random() - 0.5) * 1.2,
        vy: -Math.random() * 1.8 - 0.9, // Bốc nhẹ lên cao
        size: Math.random() * 2.2 + 1.2,
        age: 0,
        maxLife: Math.random() * 500 + 400,
        alpha: 1.0
      });
    }
  }

  // ==========================================================================
  // RENDER HIỆU ỨNG THIÊU ĐỐT (GỌN ĐẸP, TINH TẾ & 120 FPS)
  // ==========================================================================
  draw(ctx) {
    if (this.isExpired || !this.target || !this.target.isAlive) return;

    const u = this.target;
    const uR = u.radius || 24;
    const progress = Math.max(0, this.remaining / this.duration);

    ctx.save();

    // 1. HÀO QUANG NHIỆT ÔM SÁT THÂN XE (SUBTLE WARM THERMAL AURA)
    const pulse = Math.sin(this.animPhase * 2.5) * 0.15 + 0.85;
    ctx.fillStyle = this.palette.glow;
    ctx.beginPath();
    ctx.arc(u.x, u.y, (uR + 4) * pulse, 0, Math.PI * 2);
    ctx.fill();

    // 2. VẼ CÁC HẠT TÀN LỬA (MICRO-EMBERS) BAY LÊN
    if (this.embers.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < this.embers.length; i++) {
        const e = this.embers[i];
        ctx.fillStyle = this.palette.ember;
        ctx.globalAlpha = e.alpha * 0.9;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. BADGE BIỂU TƯỢNG NGỌN LỬA TINH TẾ CẠNH THANH MÁU
    // Vị trí: Đặt bên trái thanh máu, hiển thị ngọn lửa vector + vòng đếm ngược nhỏ
    const barWidth = Math.max(46, uR * 2.2);
    const badgeX = u.x - barWidth / 2 - 10;
    const badgeY = u.y - uR - 1.5;

    // Vòng bo tròn mini của status badge
    ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Vòng tròn thời gian hồi (Duration countdown ring)
    ctx.strokeStyle = this.palette.badge;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, 6.5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * progress);
    ctx.stroke();

    // Icon ngọn lửa vector tối giản sắc nét
    ctx.fillStyle = this.palette.core;
    ctx.beginPath();
    ctx.moveTo(badgeX, badgeY - 4.2);
    ctx.quadraticCurveTo(badgeX + 3.2, badgeY - 1, badgeX + 2.2, badgeY + 2.5);
    ctx.quadraticCurveTo(badgeX, badgeY + 4.2, badgeX - 2.2, badgeY + 2.5);
    ctx.quadraticCurveTo(badgeX - 3.2, badgeY - 1, badgeX, badgeY - 4.2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

if (typeof window !== "undefined") {
  window.BurnStatus = BurnStatus;
}
if (typeof global !== "undefined") {
  global.BurnStatus = BurnStatus;
}
