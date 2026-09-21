/**
 * ============================================================================
 * TIA ĐIỆN TĨNH (STATIC ZAP / STATIC ARC) — KỸ NĂNG TỰ DO TIER D (FREE COMMENT)
 * ============================================================================
 * - Kích hoạt bằng bình luận: "zap", "set", "sét", "dien", "điện", "electric", "shock", "e"
 * - Sắc sảo, công nghệ hiện đại chuẩn Cyber-Tech Cyan / White.
 * - Sát thương vặt chuẩn Tier D (85 - 130 DMG) — Không gây choáng/tê liệt, không nảy lan rộng.
 * - Tụ sáng 100ms ➔ Bắn tia điện zic-zac sắc lẹm ➔ Chạm cái "tách" lóe sáng rồi để lại dư ảnh mờ.
 * - Biến thể đặc biệt (30% xác suất): Phóng nhánh rẽ phụ cực nhỏ "liếm" sang 1 địch đứng sát bên (sát thương rất nhẹ).
 */

class StaticZap {
  /**
   * @param {number} startX
   * @param {number} startY
   * @param {Unit} owner
   * @param {number} damage
   */
  constructor(startX, startY, owner = null, damage = 110) {
    this.startX = startX;
    this.startY = startY;
    this.owner = owner;
    this.color = (owner && owner.team === "LEFT") ? "#00f0ff" : "#38bdf8";
    this.coreColor = "#ffffff";
    this.glowColor = "#06b6d4";

    this.damage = damage || 110;
    this.range = 460; // Tầm bắn tầm trung
    this.isAlive = true;

    // Giai đoạn: 0: Charge tụ sáng (100ms), 1: Zap phóng điện (140ms), 2: Fade dư ảnh (120ms)
    this.phase = 0; 
    this.timer = 0;
    this.chargeDuration = 95;   // ms
    this.activeDuration = 140;  // ms
    this.fadeDuration = 120;    // ms

    this.target = null;
    this.targetX = 0;
    this.targetY = 0;

    // Phân nhánh phụ (30% cơ hội liếm sang mục tiêu thứ 2 sát bên)
    this.hasFork = Math.random() < 0.30;
    this.forkTarget = null;
    this.forkTargetX = 0;
    this.forkTargetY = 0;
    this.forkSegments = [];

    // Các điểm gãy zic-zac của tia điện chính
    this.segments = [];
    this.sparkCrackles = [];

    this.hasDealtDamage = false;

    // Khởi tạo các tia con lách tách lúc tụ sáng
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.random() * 0.5;
      const len = Math.random() * 9 + 5;
      this.sparkCrackles.push({
        x1: 0,
        y1: 0,
        x2: Math.cos(a) * len,
        y2: Math.sin(a) * len,
        alpha: Math.random() * 0.7 + 0.3
      });
    }

    if (window.soundEngine && window.soundEngine.playStaticZap) {
      window.soundEngine.playStaticZap();
    }
  }

  // Tìm mục tiêu địch gần nhất trong tầm
  findTarget(enemies = [], shapes = [], enemySwarms = [], enemyClones = []) {
    let closest = null;
    let closestDistSq = this.range * this.range;

    const checkList = (list) => {
      if (!list || list.length === 0) return;
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        if (!e || !e.isAlive) continue;
        const dx = e.x - this.startX;
        const dy = e.y - this.startY;
        const dSq = dx * dx + dy * dy;
        if (dSq < closestDistSq) {
          closestDistSq = dSq;
          closest = e;
        }
      }
    };

    checkList(enemies);
    checkList(enemyClones);
    if (enemySwarms && enemySwarms.length > 0) {
      enemySwarms.forEach(s => {
        if (s && s.isAlive && s.creatures) checkList(s.creatures);
      });
    }
    checkList(shapes);

    return closest;
  }

  // Tạo các đốt zic-zac phóng điện sắc nét
  generateSegments(x1, y1, x2, y2, jitter = 12, numSteps = 7) {
    const points = [{ x: x1, y: y1 }];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(4, Math.min(10, Math.floor(dist / 35)));

    const nx = -dy / (dist || 1);
    const ny = dx / (dist || 1);

    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const baseX = x1 + dx * t;
      const baseY = y1 + dy * t;
      // Độ lệch zic-zac ngẫu nhiên vuông góc với đường bắn
      const offset = (Math.random() - 0.5) * 2 * jitter * (1 - Math.abs(t - 0.5) * 0.8);
      points.push({
        x: baseX + nx * offset,
        y: baseY + ny * offset
      });
    }

    points.push({ x: x2, y: y2 });
    return points;
  }

  update(dt, enemies = [], shapes = [], enemySwarms = [], enemyClones = []) {
    if (!this.isAlive) return;

    this.timer += dt;

    // Giai đoạn 0: Tụ sáng đầu nguồn
    if (this.phase === 0) {
      if (this.owner && this.owner.isAlive) {
        // Cập nhật vị trí bám theo nòng súng của tướng
        const forwardOffset = this.owner.radius * 0.9;
        this.startX = this.owner.x + Math.cos(this.owner.turretAngle) * forwardOffset;
        this.startY = this.owner.y + Math.sin(this.owner.turretAngle) * forwardOffset;
      }

      if (this.timer >= this.chargeDuration) {
        this.phase = 1;
        this.timer = 0;

        // Khóa mục tiêu và tạo đường zic-zac
        this.target = this.findTarget(enemies, shapes, enemySwarms, enemyClones);
        if (this.target && this.target.isAlive) {
          this.targetX = this.target.x;
          this.targetY = this.target.y;
        } else {
          // Nếu không có địch trong tầm, phóng 1 tia ngắn ra phía trước nòng súng
          const aimAngle = this.owner ? this.owner.turretAngle : 0;
          this.targetX = this.startX + Math.cos(aimAngle) * 260;
          this.targetY = this.startY + Math.sin(aimAngle) * 260;
        }

        this.segments = this.generateSegments(this.startX, this.startY, this.targetX, this.targetY, 14);

        // Xử lý nhánh rẽ phụ (30% cơ hội)
        if (this.hasFork && this.target) {
          let secondTarget = null;
          let secondDistSq = 160 * 160; // Chỉ liếm sang địch trong phạm vi 160px
          const checkSecond = (list) => {
            if (!list) return;
            for (let i = 0; i < list.length; i++) {
              const e = list[i];
              if (!e || !e.isAlive || e === this.target) continue;
              const d2 = (e.x - this.targetX) ** 2 + (e.y - this.targetY) ** 2;
              if (d2 < secondDistSq) {
                secondDistSq = d2;
                secondTarget = e;
              }
            }
          };
          checkSecond(enemies);
          checkSecond(enemyClones);
          checkSecond(shapes);

          if (secondTarget) {
            this.forkTarget = secondTarget;
            this.forkTargetX = secondTarget.x;
            this.forkTargetY = secondTarget.y;
            this.forkSegments = this.generateSegments(this.targetX, this.targetY, this.forkTargetX, this.forkTargetY, 8, 4);
          } else {
            this.hasFork = false;
          }
        }
      }
    } 
    // Giai đoạn 1: Phóng điện & Gây sát thương
    else if (this.phase === 1) {
      if (!this.hasDealtDamage) {
        this.hasDealtDamage = true;

        // Gây sát thương mục tiêu chính
        if (this.target && this.target.isAlive) {
          this.target.takeDamage(this.damage, this.owner);
          if (this.target.flashWhiteTimer !== undefined) {
            this.target.flashWhiteTimer = 60; // Nháy trắng vi mô
          }
        }

        // Gây sát thương nhánh phụ liếm nhẹ (40% dmg)
        if (this.forkTarget && this.forkTarget.isAlive) {
          this.forkTarget.takeDamage(Math.round(this.damage * 0.40), this.owner);
          if (this.forkTarget.flashWhiteTimer !== undefined) {
            this.forkTarget.flashWhiteTimer = 40;
          }
        }

        // Hiệu ứng hạt chớp điện tại điểm chạm
        if (window.fxManager && window.fxManager.spawnParticle) {
          // Điểm va chạm chính
          for (let p = 0; p < 7; p++) {
            const a = Math.random() * Math.PI * 2;
            const spd = Math.random() * 4 + 2;
            window.fxManager.spawnParticle(
              this.targetX,
              this.targetY,
              Math.cos(a) * spd,
              Math.sin(a) * spd,
              Math.random() * 2.5 + 1.5,
              p % 2 === 0 ? "#ffffff" : "#38bdf8",
              0.06,
              "spark"
            );
          }

          // Điểm chạm phụ (nếu có)
          if (this.forkTarget) {
            for (let p = 0; p < 3; p++) {
              const a = Math.random() * Math.PI * 2;
              const spd = Math.random() * 2.5 + 1;
              window.fxManager.spawnParticle(
                this.forkTargetX,
                this.forkTargetY,
                Math.cos(a) * spd,
                Math.sin(a) * spd,
                2,
                "#67e8f9",
                0.08,
                "spark"
              );
            }
          }
        }

        // Chữ sát thương Tier D nhỏ gọn
        if (window.fxManager && window.fxManager.spawnText && this.target) {
          window.fxManager.spawnText(this.targetX, this.targetY - 18, `⚡ -${Math.round(this.damage)}`, "#38bdf8", 13, true);
        }
      }

      if (this.timer >= this.activeDuration) {
        this.phase = 2;
        this.timer = 0;
      }
    } 
    // Giai đoạn 2: Dư ảnh mờ dần và kết thúc
    else if (this.phase === 2) {
      if (this.timer >= this.fadeDuration) {
        this.isAlive = false;
      }
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;

    ctx.save();

    // 1. Vẽ giai đoạn tụ sáng (Charge Node)
    if (this.phase === 0) {
      const chargeProgress = Math.min(1, this.timer / this.chargeDuration);
      const radius = 3 + chargeProgress * 3.5;

      // Hào quang xanh cyan
      ctx.beginPath();
      ctx.arc(this.startX, this.startY, radius + 4, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(6, 182, 212, 0.45)";
      ctx.fill();

      // Tâm sáng trắng
      ctx.beginPath();
      ctx.arc(this.startX, this.startY, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 10;
      ctx.fill();

      // Vài tia lách tách nhỏ quanh đầu nòng
      ctx.strokeStyle = "#a5f3fc";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < this.sparkCrackles.length; i++) {
        const sp = this.sparkCrackles[i];
        ctx.globalAlpha = sp.alpha * chargeProgress;
        ctx.beginPath();
        ctx.moveTo(this.startX + sp.x1, this.startY + sp.y1);
        ctx.lineTo(this.startX + sp.x2 * chargeProgress, this.startY + sp.y2 * chargeProgress);
        ctx.stroke();
      }
    }

    // 2. Vẽ tia điện zic-zac (Active & Fade Phase)
    if (this.phase >= 1 && this.segments.length > 1) {
      const alpha = this.phase === 1 ? 1.0 : Math.max(0, 1 - (this.timer / this.fadeDuration));
      ctx.globalAlpha = alpha;

      // Hàm vẽ đường nối các điểm zic-zac
      const drawPolyline = (points, width, strokeColor, shadowBlur = 0, shadowCol = null) => {
        if (!points || points.length < 2) return;
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
          ctx.lineTo(points[i].x, points[i].y);
        }
        ctx.lineWidth = width;
        ctx.strokeStyle = strokeColor;
        ctx.lineCap = "round";
        ctx.lineJoin = "bevel";
        if (shadowBlur > 0 && shadowCol) {
          ctx.shadowColor = shadowCol;
          ctx.shadowBlur = shadowBlur;
        } else {
          ctx.shadowBlur = 0;
        }
        ctx.stroke();
      };

      // Lớp 1: Hào quang ngoài cùng (Outer Cyan Aura)
      drawPolyline(this.segments, 7.5, "rgba(6, 182, 212, 0.35)", 12, "#06b6d4");

      // Lớp 2: Thân tia điện xanh điện quang sắc nét (Electric Blue Stream)
      drawPolyline(this.segments, 3.2, "#38bdf8", 8, "#38bdf8");

      // Lớp 3: Lõi năng lượng trắng sáng (Core Pure White)
      drawPolyline(this.segments, 1.4, "#ffffff", 4, "#ffffff");

      // Vẽ nhánh phụ liếm sang địch thứ hai (nếu có)
      if (this.hasFork && this.forkSegments.length > 1) {
        drawPolyline(this.forkSegments, 4.5, "rgba(6, 182, 212, 0.25)", 6, "#06b6d4");
        drawPolyline(this.forkSegments, 2.0, "#67e8f9", 4, "#67e8f9");
        drawPolyline(this.forkSegments, 0.9, "#ffffff");
      }

      // Điểm chạm lóe sáng (Impact Flash Node)
      if (this.phase === 1) {
        ctx.beginPath();
        ctx.arc(this.targetX, this.targetY, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "#38bdf8";
        ctx.shadowBlur = 14;
        ctx.fill();

        if (this.hasFork && this.forkTarget) {
          ctx.beginPath();
          ctx.arc(this.forkTargetX, this.forkTargetY, 4, 0, Math.PI * 2);
          ctx.fillStyle = "#a5f3fc";
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }
}

if (typeof window !== "undefined") window.StaticZap = StaticZap;
if (typeof global !== "undefined") global.StaticZap = StaticZap;
if (typeof module !== "undefined" && module.exports) module.exports = StaticZap;
