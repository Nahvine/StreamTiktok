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

    this.damageContributors = new Map();

    if (type === "square") {
      this.sides = 4;
      this.radius = 14;
      this.maxHp = 90;
      this.color = "#fbbf24"; // Vàng
      this.borderColor = "#d97706";
      this.xp = window.ProgressionSystem ? window.ProgressionSystem.getShapeXp("square") : 15;
    } else if (type === "triangle") {
      this.sides = 3;
      this.radius = 18;
      this.maxHp = 220;
      this.color = "#f87171"; // Đỏ san hô
      this.borderColor = "#dc2626";
      this.xp = window.ProgressionSystem ? window.ProgressionSystem.getShapeXp("triangle") : 35;
    } else if (type === "pentagon") {
      this.sides = 5;
      this.radius = 26;
      this.maxHp = 600;
      this.color = "#60a5fa"; // Lam
      this.borderColor = "#2563eb";
      this.xp = window.ProgressionSystem ? window.ProgressionSystem.getShapeXp("pentagon") : 85;
    } else if (type === "alpha") {
      this.sides = 5;
      this.radius = 65;
      this.maxHp = 3600;
      this.color = "#c084fc"; // Tím vương giả
      this.borderColor = "#7e22ce";
      this.xp = window.ProgressionSystem ? window.ProgressionSystem.getShapeXp("alphaPentagon", true) : 500;
    }
    this.hp = this.maxHp;
  }

  takeDamage(amount, attacker = null) {
    if (!this.isAlive) return;
    this.hp -= amount;

    // Ghi nhận sát thương hỗ trợ (Damage Contributors cho cơ chế Assist Khối Alpha)
    if (attacker && attacker.isAlive) {
      if (!this.damageContributors) this.damageContributors = new Map();
      const prev = this.damageContributors.get(attacker);
      this.damageContributors.set(attacker, {
        damage: (prev ? prev.damage : 0) + amount,
        lastTime: Date.now()
      });
    }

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

    if (this.isAlpha) {
      // KHỐI ALPHA KHỔNG LỒ (850 XP): Killer nhận 60% (510 XP), người phá cùng chia 40% (340 XP)
      const totalXp = this.xp; // 850
      const killerXp = Math.round(totalXp * 0.60); // 510 XP
      const assistPool = Math.round(totalXp * 0.40); // 340 XP

      if (killer && killer.isAlive) {
        killer.gainXp(killerXp, 'ALPHA_KILL');
        window.fxManager.spawnText(this.x, this.y - 18, `+${killerXp} XP [ALPHA KILL]`, "#fbbf24", 15, true);
      }

      // Lọc người hỗ trợ trong 8 giây gần nhất
      const now = Date.now();
      const validAssisters = [];
      if (this.damageContributors) {
        for (const [attacker, record] of this.damageContributors.entries()) {
          if (
            attacker &&
            attacker.isAlive &&
            attacker !== killer &&
            (!killer || attacker.team === killer.team) &&
            (now - record.lastTime) <= 8000
          ) {
            validAssisters.push(attacker);
          }
        }
      }

      const assistCount = validAssisters.length;
      if (assistCount > 0) {
        const assistXpPerUnit = Math.max(10, Math.floor(assistPool / assistCount));
        for (let i = 0; i < assistCount; i++) {
          const a = validAssisters[i];
          a.assists = (a.assists || 0) + 1;
          a.gainXp(assistXpPerUnit, 'ALPHA_ASSIST');
          window.fxManager.spawnText(a.x, a.y - a.radius - 22, `+${assistXpPerUnit} XP [ALPHA ASSIST]`, "#c084fc", 14, true);
        }
      }

      if (this.damageContributors) this.damageContributors.clear();

      // Kích hoạt buff đội hình Đại Trùm
      if (killer && window.game) {
        window.game.onAlphaDestroyed(killer);
      }
    } else {
      if (killer && killer.isAlive) {
        killer.gainXp(this.xp);
        window.fxManager.spawnText(this.x, this.y - 14, `+${this.xp} XP`, this.color, 14, true);
      }
      if (this.damageContributors) this.damageContributors.clear();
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

if (typeof window !== "undefined") window.PolygonShape = PolygonShape;
if (typeof global !== "undefined") global.PolygonShape = PolygonShape;
