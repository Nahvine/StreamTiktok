/**
 * PARTICLE & VISUAL FX ENGINE (LIGHT MODE COMPLIANT)
 * Tối ưu hóa hiệu năng cao 60-120 FPS.
 * Bao gồm: Particle Pool, Floating Text, Speech Bubbles (Bong bóng thoại),
 * Hex Shield, Muzzle Flash, Shockwaves & Screen Shake.
 */

class Particle {
  constructor() {
    this.active = false;
    this._activeSlot = -1;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.size = 2;
    this.color = "#000";
    this.alpha = 1;
    this.decay = 0.02;
    this.shape = "circle"; // "circle", "spark", "smoke", "dust"
  }

  init(x, y, vx, vy, size, color, decay, shape = "circle") {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.size = size;
    this.color = color;
    this.decay = decay;
    this.alpha = 1;
    this.shape = shape;
    this.active = true;
  }

  update(dt) {
    if (!this.active) return;
    this.x += this.vx * (dt / 16.66);
    this.y += this.vy * (dt / 16.66);
    if (this.shape === "casing") {
      this.vy += 0.16 * (dt / 16.66); // Gravity pull on ejected casing
      this.angle = (this.angle || 0) + (this.spin || 0.2) * (dt / 16.66);
    }
    this.alpha -= this.decay * (dt / 16.66);
    if (this.alpha <= 0) {
      this.active = false;
    }
  }

  draw(ctx) {
    if (!this.active || this.alpha <= 0) return;
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.fillStyle = this.color;

    if (this.shape === "circle") {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.shape === "spark") {
      ctx.lineWidth = this.size;
      ctx.strokeStyle = this.color;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x - this.vx * 2.2, this.y - this.vy * 2.2);
      ctx.stroke();
    } else if (this.shape === "smoke" || this.shape === "dust") {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size * (2 - this.alpha), 0, Math.PI * 2);
      ctx.fill();
    } else if (this.shape === "petal") {
      // Cánh hoa hồng bay lượn mềm mại
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle || 0);
      ctx.beginPath();
      if (ctx.ellipse) {
        ctx.ellipse(0, 0, this.size * 1.6, this.size * 0.9, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
      }
      ctx.fillStyle = this.color;
      ctx.fill();
      ctx.restore();
    } else if (this.shape === "casing") {
      // Vỏ đạn đồng/vàng kim văng ra, xoay tròn lộn nhào trong không gian
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle || 0);
      ctx.fillStyle = this.color || "#f59e0b";
      ctx.fillRect(-this.size, -this.size * 0.45, this.size * 2, this.size * 0.9);
      // Ánh kim loại phản chiếu lấp lánh
      ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
      ctx.fillRect(-this.size * 0.6, -this.size * 0.45, this.size * 1.2, this.size * 0.3);
      ctx.restore();
    }
  }
}

class FloatingText {
  constructor() {
    this.active = false;
    this._activeSlot = -1;
    this.x = 0;
    this.y = 0;
    this.text = "";
    this.color = "#0f172a";
    this.fontSize = 14;
    this.alpha = 1;
    this.vy = -1.2;
    this.scale = 1;
  }

  init(x, y, text, color = "#0f172a", fontSize = 14, isBig = false) {
    this.x = x + (Math.random() * 20 - 10);
    this.y = y + (Math.random() * 8 - 4);
    this.text = text;
    this.color = color;
    this.fontSize = fontSize;
    this.alpha = 1;
    this.vy = isBig ? -2.2 : -1.3;
    this.scale = isBig ? 1.3 : 1;
    this.active = true;
  }

  update(dt) {
    if (!this.active) return;
    this.y += this.vy * (dt / 16.66);
    this.alpha -= 0.022 * (dt / 16.66);
    if (this.alpha <= 0) {
      this.active = false;
    }
  }

  draw(ctx) {
    if (!this.active || this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.font = `bold ${Math.round(this.fontSize * this.scale)}px 'Inter', sans-serif`;
    ctx.textAlign = "center";

    // Viền sáng nhẹ tương phản siêu nhanh (Không dùng shadowBlur gây lag CPU)
    ctx.fillStyle = "#ffffff";
    ctx.fillText(this.text, this.x + 1, this.y + 1);

    ctx.fillStyle = this.color;
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
}

class SpeechBubble {
  constructor() {
    this.active = false;
    this._activeSlot = -1;
    this.targetUnit = null;
    this.text = "";
    this.alpha = 1;
    this.lifeTime = 0;
    this.maxLifeTime = 2200; // ms
  }

  init(targetUnit, text) {
    this.targetUnit = targetUnit;
    this.text = text.length > 28 ? text.substring(0, 25) + "..." : text;
    this.alpha = 1;
    this.lifeTime = 0;
    this.active = true;
  }

  update(dt) {
    if (!this.active || !this.targetUnit || !this.targetUnit.isAlive) {
      this.active = false;
      return;
    }
    this.lifeTime += dt;
    if (this.lifeTime >= this.maxLifeTime) {
      this.alpha -= 0.05 * (dt / 16.66);
      if (this.alpha <= 0) {
        this.active = false;
      }
    }
  }

  draw(ctx) {
    if (!this.active || !this.targetUnit) return;

    const x = this.targetUnit.x;
    const y = this.targetUnit.y - this.targetUnit.radius - 32;

    ctx.globalAlpha = Math.max(0, this.alpha);

    ctx.font = "600 12px 'Inter', sans-serif";
    const textWidth = ctx.measureText(this.text).width;
    const paddingX = 10;
    const bubbleWidth = Math.max(48, textWidth + paddingX * 2);
    const bubbleHeight = 24;
    const bx = x - bubbleWidth / 2;
    const by = y - bubbleHeight;
    const radius = 8;

    // Bóng đổ hình học tốc độ cao (thay thế shadowBlur)
    ctx.fillStyle = "rgba(15, 23, 42, 0.08)";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by + 2, bubbleWidth, bubbleHeight, radius);
    else ctx.rect(bx, by + 2, bubbleWidth, bubbleHeight);
    ctx.fill();

    // Thân bong bóng thoại màu trắng ngọc trai
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, bubbleWidth, bubbleHeight, radius);
    else ctx.rect(bx, by, bubbleWidth, bubbleHeight);
    ctx.fill();

    // Mũi nhọn trỏ xuống
    ctx.beginPath();
    ctx.moveTo(x - 5, by + bubbleHeight);
    ctx.lineTo(x, by + bubbleHeight + 5);
    ctx.lineTo(x + 5, by + bubbleHeight);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    // Viền màu phe
    ctx.strokeStyle = this.targetUnit.color || "#0284c7";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, bubbleWidth, bubbleHeight, radius);
    else ctx.rect(bx, by, bubbleWidth, bubbleHeight);
    ctx.stroke();

    // Nội dung chữ bình luận sắc nét
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.text, x, by + bubbleHeight / 2);
  }
}

/**
 * Hiển thị thông báo chiến đấu nhanh dạng Free Fire (0.5s) khi nhận lệnh di chuyển
 * (Turn Up, Turn Down, Turn Left, Turn Right), bay lên nhanh và biến mất sau 500ms,
 * không phải bong bóng thoại chat.
 */
class CombatIndicator {
  constructor() {
    this.active = false;
    this._activeSlot = -1;
    this.x = 0;
    this.y = 0;
    this.text = "";
    this.color = "#38bdf8";
    this.alpha = 1;
    this.vy = -3.2;
    this.scale = 1.35;
    this.life = 0;
    this.maxLife = 500; // 0.5 giây chính xác
  }

  init(x, y, direction, teamColor = "#38bdf8") {
    this.x = x;
    this.y = y;
    let label = "TURN UP";
    let badgeColor = "#38bdf8";

    if (direction === "up") {
      label = "TURN UP";
      badgeColor = "#38bdf8";
    } else if (direction === "down") {
      label = "TURN DOWN";
      badgeColor = "#f59e0b";
    } else if (direction === "left") {
      label = "TURN LEFT";
      badgeColor = "#06b6d4";
    } else if (direction === "right") {
      label = "TURN RIGHT";
      badgeColor = "#ec4899";
    }

    this.text = label;
    this.color = badgeColor;
    this.alpha = 1;
    this.scale = 1.35;
    this.vy = -2.8;
    this.life = 0;
    this.maxLife = 500; // 500ms (0.5s)
    this.active = true;
  }

  update(dt) {
    if (!this.active) return;
    this.life += dt;
    const progress = this.life / this.maxLife;
    if (progress >= 1) {
      this.active = false;
      return;
    }

    // Gia tốc bay lên và giảm dần mượt mà theo chuẩn combat float
    this.y += this.vy * (dt / 16.66);
    this.vy *= 0.94;

    // Hiệu ứng nảy giật punchy: từ 1.35x thu về 1.0x trong 120ms đầu
    if (this.life < 120) {
      this.scale = 1.35 - (this.life / 120) * 0.35;
    } else {
      this.scale = 1.0;
    }

    // Giữ rõ nét trong 60% thời gian đầu, 40% còn lại mờ dần biến mất
    if (progress > 0.6) {
      this.alpha = 1 - (progress - 0.6) / 0.4;
    } else {
      this.alpha = 1;
    }
  }

  draw(ctx) {
    if (!this.active || this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.translate(this.x, this.y);
    ctx.scale(this.scale, this.scale);

    ctx.font = "900 12px 'Inter', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const textWidth = ctx.measureText(this.text).width;
    const padX = 8;
    const padY = 4;
    const bw = textWidth + padX * 2;
    const bh = 20;
    const bx = -bw / 2;
    const by = -bh / 2;

    // Hộp hiển thị dạng badge game bắn súng tương phản cao
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 6);
    else ctx.rect(bx, by, bw, bh);
    ctx.fill();

    ctx.strokeStyle = this.color;
    ctx.lineWidth = 1.5;
    if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 6);
    else ctx.rect(bx, by, bw, bh);
    ctx.stroke();

    // Chữ màu trắng sắc nét dễ nhìn trên nền canvas sáng
    ctx.fillStyle = "#ffffff";
    ctx.fillText(this.text, 0, 0);

    ctx.restore();
  }
}

/**
 * Thông báo cường hóa kỹ năng / buff trên đầu tướng (kéo dài ~3s),
 * bám dính theo vị trí tướng khi di chuyển.
 */
class BuffNotification {
  constructor() {
    this.active = false;
    this._activeSlot = -1;
    this.x = 0;
    this.y = 0;
    this.targetUnit = null;
    this.text = "";
    this.color = "#fb7185";
    this.alpha = 1;
    this.scale = 1;
    this.life = 0;
    this.maxLife = 3000; // 3.0 giây
  }

  init(targetUnit, text, color = "#fb7185", durationMs = 3000) {
    this.targetUnit = targetUnit;
    this.x = targetUnit ? targetUnit.x : 0;
    this.y = targetUnit ? (targetUnit.y - (targetUnit.radius || 26) - 38) : 0;
    this.text = text;
    this.color = color;
    this.alpha = 1;
    this.scale = 1.25;
    this.life = 0;
    this.maxLife = durationMs;
    this.active = true;
  }

  update(dt) {
    if (!this.active) return;
    if (this.targetUnit && this.targetUnit.isAlive) {
      this.x = this.targetUnit.x;
      this.y = this.targetUnit.y - (this.targetUnit.radius || 26) - 38;
    }
    this.life += dt;
    const progress = this.life / this.maxLife;
    if (progress >= 1) {
      this.active = false;
      return;
    }

    if (this.life < 140) {
      this.scale = 1.25 - (this.life / 140) * 0.25;
    } else {
      this.scale = 1.0;
    }

    if (progress > 0.7) {
      this.alpha = 1 - (progress - 0.7) / 0.3;
    } else {
      this.alpha = 1;
    }
  }

  draw(ctx) {
    if (!this.active || this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.translate(this.x, this.y);
    ctx.scale(this.scale, this.scale);

    ctx.font = "bold 11px 'Inter', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const textWidth = ctx.measureText(this.text).width;
    const padX = 10;
    const padY = 4;
    const bw = textWidth + padX * 2;
    const bh = 22;
    const bx = -bw / 2;
    const by = -bh / 2;

    // Badge Material 3
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 6);
    else ctx.fillRect(bx, by, bw, bh);

    ctx.strokeStyle = this.color;
    ctx.lineWidth = 1.5;
    if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 6);
    else ctx.strokeRect(bx, by, bw, bh);

    ctx.fillStyle = "#ffffff";
    ctx.fillText(this.text, 0, 0);

    ctx.restore();
  }
}

class Shockwave {
  constructor() {
    this.active = false;
    this._activeSlot = -1;
    this.x = 0;
    this.y = 0;
    this.radius = 0;
    this.maxRadius = 150;
    this.color = "#0284c7";
    this.lineWidth = 4;
    this.speed = 8;
  }

  init(x, y, maxRadius, color = "#0284c7", speed = 8) {
    this.x = x;
    this.y = y;
    this.radius = 8;
    this.maxRadius = maxRadius;
    this.color = color;
    this.speed = speed;
    this.lineWidth = 4;
    this.active = true;
  }

  update(dt) {
    if (!this.active) return;
    this.radius += this.speed * (dt / 16.66);
    if (this.radius >= this.maxRadius) {
      this.active = false;
    }
  }

  draw(ctx) {
    if (!this.active) return;
    const progress = this.radius / this.maxRadius;
    const alpha = Math.max(0, 1 - progress);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = Math.max(1, this.lineWidth * (1 - progress * 0.7));
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

class SlashEffect {
  constructor() {
    this.active = false;
    this._activeSlot = -1;
    this.x = 0;
    this.y = 0;
    this.angle = 0;
    this.length = 24;
    this.color = "#f43f5e";
    this.coreColor = "#ffffff";
    this.life = 0;
    this.maxLife = 140; // 140ms
    this.arcSpread = 0.35;
  }

  init(x, y, angle = 0, length = 22, color = "#f43f5e", durationMs = 140) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.length = length;
    this.color = color;
    this.coreColor = "#ffffff";
    this.life = 0;
    this.maxLife = durationMs;
    this.arcSpread = 0.32 + Math.random() * 0.15;
    this.active = true;
  }

  update(dt) {
    if (!this.active) return;
    this.life += dt;
    if (this.life >= this.maxLife) {
      this.active = false;
    }
  }

  draw(ctx) {
    if (!this.active) return;
    const progress = Math.min(1, this.life / this.maxLife);
    const alpha = Math.max(0, 1 - Math.pow(progress, 1.8));

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.globalAlpha = alpha;

    const len = this.length * (0.85 + progress * 0.3);
    const halfLen = len / 2;

    // Vết chém xé vector hiện đại (Vết cào/răng nanh neon)
    // 1. Thân chém chính viền neon
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.moveTo(-halfLen, -2);
    ctx.quadraticCurveTo(0, this.arcSpread * halfLen, halfLen, 0);
    ctx.quadraticCurveTo(0, -this.arcSpread * halfLen * 0.4, -halfLen, -2);
    ctx.fill();

    // 2. Lõi sáng trắng siêu nét (Minimal Neon Core) & vệt cào phụ
    ctx.strokeStyle = this.coreColor;
    ctx.lineWidth = Math.max(0.7, 1.6 * (1 - progress));
    ctx.beginPath();
    ctx.moveTo(-halfLen * 0.75, -0.5);
    ctx.quadraticCurveTo(0, this.arcSpread * halfLen * 0.5, halfLen * 0.75, 0);
    ctx.stroke();

    // 3. Vết cào phụ song song (Double-fang slash)
    ctx.strokeStyle = this.color;
    ctx.lineWidth = Math.max(0.6, 1.1 * (1 - progress));
    ctx.beginPath();
    ctx.moveTo(-halfLen * 0.6, 3.5);
    ctx.quadraticCurveTo(0, 3.5 + this.arcSpread * halfLen * 0.4, halfLen * 0.6, 4.5);
    ctx.stroke();

    ctx.restore();
  }
}


class FloatingHeart {
  constructor() {
    this.active = false;
    this._activeSlot = -1;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.size = 18;
    this.color1 = "#ff2a6d";
    this.color2 = "#ff758c";
    this.alpha = 1;
    this.scale = 0.4;
    this.wobbleAngle = 0;
    this.wobbleSpeed = 0.08;
    this.wobbleAmp = 1.2;
    this.rotation = 0;
    this.rotSpeed = 0;
    this.life = 0;
    this.maxLife = 900;
  }

  init(x, y, team = "LEFT") {
    this.x = x + (Math.random() - 0.5) * 16;
    this.y = y - 10;
    this.vx = (Math.random() - 0.5) * 1.8;
    this.vy = -(Math.random() * 2.2 + 2.5); // Pop lên trên dứt khoát
    this.size = Math.random() * 6 + 15; // 15 - 21px
    
    // Gradient màu sắc hiện đại chuẩn TikTok Live / Cyberpunk theo phe
    if (team === "LEFT") {
      if (Math.random() > 0.5) {
        this.color1 = "#0284c7"; // Xanh Cyan Neon
        this.color2 = "#38bdf8";
      } else {
        this.color1 = "#0ea5e9";
        this.color2 = "#7dd3fc";
      }
    } else {
      if (Math.random() > 0.5) {
        this.color1 = "#f43f5e"; // Hồng / Đỏ Ruby
        this.color2 = "#fb7185";
      } else {
        this.color1 = "#ff2a6d"; // Neon Pink
        this.color2 = "#ff758c";
      }
    }

    this.alpha = 1;
    this.scale = 0.35; // Bắt đầu nhỏ và pop phóng to đàn hồi
    this.wobbleAngle = Math.random() * Math.PI * 2;
    this.wobbleSpeed = Math.random() * 0.08 + 0.06;
    this.wobbleAmp = Math.random() * 1.5 + 0.8;
    this.rotation = (Math.random() - 0.5) * 0.35;
    this.rotSpeed = (Math.random() - 0.5) * 0.035;
    this.life = 0;
    this.maxLife = Math.random() * 300 + 750; // 750 - 1050ms
    this.active = true;
  }

  update(dt) {
    if (!this.active) return;
    this.life += dt;
    const progress = this.life / this.maxLife;
    if (progress >= 1) {
      this.active = false;
      return;
    }

    const frameStep = dt / 16.66;
    this.wobbleAngle += this.wobbleSpeed * frameStep;
    this.x += (this.vx + Math.sin(this.wobbleAngle) * this.wobbleAmp) * frameStep;
    this.y += this.vy * frameStep;
    this.vy *= Math.pow(0.975, frameStep); // Giảm tốc bay mượt mà
    this.rotation += this.rotSpeed * frameStep;

    // Pop scale animation: 0 -> 140ms phóng to 1.35x rồi đàn hồi về 1.0x
    if (this.life < 140) {
      this.scale = 0.35 + (this.life / 140) * 1.0; // 0.35 -> 1.35
    } else if (this.life < 260) {
      this.scale = 1.35 - ((this.life - 140) / 120) * 0.35; // 1.35 -> 1.0
    } else {
      this.scale = 1.0 + (progress - 0.26) * 0.15; // Phình nhẹ lúc tan biến
    }

    // Alpha mờ dần từ 45% thời lượng cuối
    if (progress > 0.45) {
      this.alpha = 1 - (progress - 0.45) / 0.55;
    } else {
      this.alpha = 1;
    }
  }

  draw(ctx) {
    if (!this.active || this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.scale(this.scale, this.scale);

    const r = this.size;
    const s = r / 16;

    // 1. Quầng sáng aura nhẹ
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.fillStyle = this.color2;
    ctx.globalAlpha = Math.max(0, this.alpha * 0.25);
    ctx.fill();

    ctx.globalAlpha = Math.max(0, this.alpha);

    // 2. Trái tim vector hiện đại chuẩn (Bézier curves mượt mà)
    ctx.beginPath();
    ctx.moveTo(0, s * 4);
    ctx.bezierCurveTo(-s * 6.5, -s * 5, -s * 14, s * 3.5, 0, s * 14.5);
    ctx.bezierCurveTo(s * 14, s * 3.5, s * 6.5, -s * 5, 0, s * 4);
    ctx.closePath();

    // 3. Đổ màu chuẩn TikTok Live
    ctx.fillStyle = this.color1;
    ctx.fill();

    // 4. Viền sắc nét tinh tế
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = Math.max(1, s * 1.2);
    ctx.stroke();

    // 5. Điểm bóng phản quang thủy tinh 3D (Gloss highlight) ở tai trái tim
    ctx.beginPath();
    ctx.ellipse(-s * 4.2, s * 1.2, s * 3.6, s * 1.8, -Math.PI / 3.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
    ctx.fill();

    // 6. Ngôi sao/đốm sáng lấp lánh nhỏ ở đỉnh phải
    ctx.beginPath();
    ctx.arc(s * 3.5, s * 2.5, s * 1.1, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    ctx.restore();
  }
}

class FXManager {
  constructor() {
    this.particlePoolSize = 900;
    this.particles = Array.from({ length: this.particlePoolSize }, () => new Particle());
    this.activeParticles = new Int32Array(this.particlePoolSize);
    this.activeParticleCount = 0;
    this.nextParticleIdx = 0;

    this.textPoolSize = 150;
    this.texts = Array.from({ length: this.textPoolSize }, () => new FloatingText());
    this.activeTexts = new Int32Array(this.textPoolSize);
    this.activeTextCount = 0;
    this.nextTextIdx = 0;

    this.combatFloatPoolSize = 40;
    this.combatFloats = Array.from({ length: this.combatFloatPoolSize }, () => new CombatIndicator());
    this.activeCombatFloats = new Int32Array(this.combatFloatPoolSize);
    this.activeCombatFloatCount = 0;
    this.nextCombatFloatIdx = 0;

    this.bubblePoolSize = 40;
    this.bubbles = Array.from({ length: this.bubblePoolSize }, () => new SpeechBubble());
    this.activeBubbles = new Int32Array(this.bubblePoolSize);
    this.activeBubbleCount = 0;
    this.nextBubbleIdx = 0;

    this.shockwavePoolSize = 30;
    this.shockwaves = Array.from({ length: this.shockwavePoolSize }, () => new Shockwave());
    this.activeShockwaves = new Int32Array(this.shockwavePoolSize);
    this.activeShockwaveCount = 0;
    this.nextShockwaveIdx = 0;

    this.heartPoolSize = 64;
    this.hearts = Array.from({ length: this.heartPoolSize }, () => new FloatingHeart());
    this.activeHearts = new Int32Array(this.heartPoolSize);
    this.activeHeartCount = 0;
    this.nextHeartIdx = 0;

    this.slashPoolSize = 60;
    this.slashes = Array.from({ length: this.slashPoolSize }, () => new SlashEffect());
    this.activeSlashes = new Int32Array(this.slashPoolSize);
    this.activeSlashCount = 0;
    this.nextSlashIdx = 0;

    this.buffNotificationPoolSize = 30;
    this.buffNotifications = Array.from({ length: this.buffNotificationPoolSize }, () => new BuffNotification());
    this.activeBuffNotifications = new Int32Array(this.buffNotificationPoolSize);
    this.activeBuffNotificationCount = 0;
    this.nextBuffNotificationIdx = 0;

    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.shakeOffset = { x: 0, y: 0 };
  }

  _activateParticle(idx) {
    const p = this.particles[idx];
    if (p._activeSlot === -1) {
      p._activeSlot = this.activeParticleCount;
      this.activeParticles[this.activeParticleCount++] = idx;
    }
  }

  _activateText(idx) {
    const t = this.texts[idx];
    if (t._activeSlot === -1) {
      t._activeSlot = this.activeTextCount;
      this.activeTexts[this.activeTextCount++] = idx;
    }
  }

  _activateCombatFloat(idx) {
    const cf = this.combatFloats[idx];
    if (cf._activeSlot === -1) {
      cf._activeSlot = this.activeCombatFloatCount;
      this.activeCombatFloats[this.activeCombatFloatCount++] = idx;
    }
  }

  _activateBuffNotification(idx) {
    const bn = this.buffNotifications[idx];
    if (bn._activeSlot === -1) {
      bn._activeSlot = this.activeBuffNotificationCount;
      this.activeBuffNotifications[this.activeBuffNotificationCount++] = idx;
    }
  }

  _activateBubble(idx) {
    const b = this.bubbles[idx];
    if (b._activeSlot === -1) {
      b._activeSlot = this.activeBubbleCount;
      this.activeBubbles[this.activeBubbleCount++] = idx;
    }
  }

  _activateShockwave(idx) {
    const sw = this.shockwaves[idx];
    if (sw._activeSlot === -1) {
      sw._activeSlot = this.activeShockwaveCount;
      this.activeShockwaves[this.activeShockwaveCount++] = idx;
    }
  }

  _activateHeart(idx) {
    const h = this.hearts[idx];
    if (h._activeSlot === -1) {
      h._activeSlot = this.activeHeartCount;
      this.activeHearts[this.activeHeartCount++] = idx;
    }
  }

  _activateSlash(idx) {
    const sl = this.slashes[idx];
    if (sl._activeSlot === -1) {
      sl._activeSlot = this.activeSlashCount;
      this.activeSlashes[this.activeSlashCount++] = idx;
    }
  }

  // Thông báo buff nhỏ gọn trên đầu tướng kéo dài 3s
  spawnBuffNotification(targetUnit, text, color = "#fb7185", durationMs = 3000) {
    const idx = this.nextBuffNotificationIdx;
    const bn = this.buffNotifications[idx];
    bn.init(targetUnit, text, color, durationMs);
    this._activateBuffNotification(idx);
    this.nextBuffNotificationIdx = (idx + 1) % this.buffNotificationPoolSize;
  }

  spawnParticle(x, y, vx, vy, size, color, decay, shape = "circle") {
    const idx = this.nextParticleIdx;
    const p = this.particles[idx];
    p.init(x, y, vx, vy, size, color, decay, shape);
    this._activateParticle(idx);
    this.nextParticleIdx = (idx + 1) % this.particlePoolSize;
  }

  spawnExplosion(x, y, count = 25, color = "#ea580c", sizeRange = [2, 6]) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6 + 1.5;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const size = Math.random() * (sizeRange[1] - sizeRange[0]) + sizeRange[0];
      const decay = Math.random() * 0.025 + 0.015;
      this.spawnParticle(x, y, vx, vy, size, color, decay, Math.random() > 0.4 ? "spark" : "circle");
    }
  }

  spawnSmokeTrail(x, y, color = "rgba(148, 163, 184, 0.4)") {
    const vx = (Math.random() - 0.5) * 0.8;
    const vy = (Math.random() - 0.5) * 0.8;
    this.spawnParticle(x, y, vx, vy, Math.random() * 4 + 2, color, 0.04, "smoke");
  }

  spawnRosePetalTrail(x, y, color = "#f43f5e") {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 1.5 + 0.5;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed + 0.6; // Bay lượn rơi nhẹ xuống
    const idx = this.nextParticleIdx;
    const p = this.particles[idx];
    p.init(x, y, vx, vy, Math.random() * 3 + 3, color, 0.035, "petal");
    p.angle = Math.random() * Math.PI * 2;
    this._activateParticle(idx);
    this.nextParticleIdx = (idx + 1) % this.particlePoolSize;
  }

  spawnRoseBlossomExplosion(x, y, damage = 350) {
    // 1. Sóng chấn đôi nở hoa (Hồng & Vàng kim)
    this.spawnShockwave(x, y, 95, "#f43f5e", 8);
    this.spawnShockwave(x, y, 60, "#fbbf24", 10);

    // 2. Bung cánh hoa hồng tỏa tròn đa hướng
    const petalColors = ["#f43f5e", "#fb7185", "#fda4af", "#e11d48", "#ff2a6d"];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const spd = Math.random() * 4.5 + 2;
      const vx = Math.cos(a) * spd;
      const vy = Math.sin(a) * spd;
      const c = petalColors[Math.floor(Math.random() * petalColors.length)];
      const idx = this.nextParticleIdx;
      const p = this.particles[idx];
      p.init(x, y, vx, vy, Math.random() * 4 + 3.5, c, 0.02, "petal");
      p.angle = a;
      this._activateParticle(idx);
      this.nextParticleIdx = (idx + 1) % this.particlePoolSize;
    }

    // 3. Tia lửa vàng kim lấp lánh
    this.spawnExplosion(x, y, 16, "#fbbf24", [2, 5]);

    // 4. Số sát thương hoa hồng bay lên phong cách Free Fire
    this.spawnText(x, y - 20, `🌹 -${Math.round(damage)}`, "#e11d48", 16, true);
  }

  spawnDustImpulse(x, y, dirAngle, color = "rgba(148, 163, 184, 0.6)") {
    for (let i = 0; i < 5; i++) {
      const angle = dirAngle + Math.PI + (Math.random() - 0.5) * 0.9;
      const speed = Math.random() * 3 + 1;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      this.spawnParticle(x, y, vx, vy, Math.random() * 4 + 2, color, 0.06, "dust");
    }
  }

  // Vỏ đạn văng ra từ tháp pháo tự hành
  spawnShellCasing(x, y, ejectAngle, color = "#f59e0b") {
    const speed = Math.random() * 2.8 + 2.2;
    const spread = (Math.random() - 0.5) * 0.35;
    const a = ejectAngle + spread;
    const vx = Math.cos(a) * speed;
    const vy = Math.sin(a) * speed - 1.2; // Độ nảy nhẹ lên trên
    const idx = this.nextParticleIdx;
    const p = this.particles[idx];
    p.init(x, y, vx, vy, 4, color, 0.024, "casing");
    p.angle = Math.random() * Math.PI * 2;
    p.spin = (Math.random() - 0.5) * 0.4 + (Math.random() > 0.5 ? 0.25 : -0.25);
    this._activateParticle(idx);
    this.nextParticleIdx = (idx + 1) % this.particlePoolSize;
  }

  spawnText(x, y, text, color = "#0f172a", fontSize = 14, isBig = false) {
    const idx = this.nextTextIdx;
    const t = this.texts[idx];
    t.init(x, y, text, color, fontSize, isBig);
    this._activateText(idx);
    this.nextTextIdx = (idx + 1) % this.textPoolSize;
  }

  // Thông báo di chuyển nhanh Free Fire 0.5s (Turn Up, Turn Down, Turn Left, Turn Right)
  spawnDirectionBadge(x, y, direction, color = "#0284c7") {
    const idx = this.nextCombatFloatIdx;
    const cf = this.combatFloats[idx];
    cf.init(x, y, direction, color);
    this._activateCombatFloat(idx);
    this.nextCombatFloatIdx = (idx + 1) % this.combatFloatPoolSize;
  }

  spawnSpeechBubble(targetUnit, text) {
    const idx = this.nextBubbleIdx;
    const b = this.bubbles[idx];
    b.init(targetUnit, text);
    this._activateBubble(idx);
    this.nextBubbleIdx = (idx + 1) % this.bubblePoolSize;
  }

  spawnShockwave(x, y, maxRadius, color = "#0284c7", speed = 8) {
    const idx = this.nextShockwaveIdx;
    const sw = this.shockwaves[idx];
    sw.init(x, y, maxRadius, color, speed);
    this._activateShockwave(idx);
    this.nextShockwaveIdx = (idx + 1) % this.shockwavePoolSize;
  }

  spawnFloatingHeart(x, y, team = "LEFT") {
    const idx = this.nextHeartIdx;
    const h = this.hearts[idx];
    h.init(x, y, team);
    this._activateHeart(idx);
    this.nextHeartIdx = (idx + 1) % this.heartPoolSize;

    // 1-2 hạt lấp lánh (sparkles) bay tỏa xung quanh trái tim
    const sparkColor = team === "LEFT" ? "#7dd3fc" : "#fda4af";
    this.spawnParticle(
      x + (Math.random() - 0.5) * 14,
      y - 12 + (Math.random() - 0.5) * 8,
      (Math.random() - 0.5) * 2.2,
      -Math.random() * 2 - 0.8,
      Math.random() * 2 + 1.5,
      sparkColor,
      0.035,
      "circle"
    );
  }

  // Hiệu ứng cắn xé (Bite Slash FX) cho Perfume / Flying Swarm
  spawnBiteSlash(x, y, angle = 0, color = "#f43f5e") {
    // 1. Vết chém xé chính
    const idx = this.nextSlashIdx;
    const sl = this.slashes[idx];
    const slashAngle = angle + (Math.random() - 0.5) * 0.4;
    sl.init(x, y, slashAngle, 20 + Math.random() * 8, color, 130 + Math.random() * 40);
    this._activateSlash(idx);
    this.nextSlashIdx = (idx + 1) % this.slashPoolSize;

    // 2. Mảnh văng năng lượng sắc cạnh (Cyber gore / energy sparks)
    for (let i = 0; i < 2; i++) {
      const spd = Math.random() * 3.5 + 1.5;
      const sparkAngle = slashAngle + Math.PI / 2 + (Math.random() - 0.5) * 1.2;
      this.spawnParticle(
        x + (Math.random() - 0.5) * 6,
        y + (Math.random() - 0.5) * 6,
        Math.cos(sparkAngle) * spd,
        Math.sin(sparkAngle) * spd,
        Math.random() * 1.8 + 1.2,
        Math.random() > 0.4 ? "#ffffff" : color,
        0.055,
        "spark"
      );
    }
  }

  // Hiệu ứng va chạm đạn tối giản, tinh tế, nảy tia phản xạ siêu nhẹ (Vector Reflection Sparks & Micro Shockwave)
  spawnBulletHit(x, y, bulletAngle, color = "#0284c7", isRose = false, isPlasma = false) {
    const reflectAngle = bulletAngle + Math.PI;

    // 1. Vòng sóng va chạm siêu nhỏ (Micro Impact Ripple: 12px, tắt nhanh 3-4 frame)
    this.spawnShockwave(x, y, 12, color || "#0284c7", 3.2);

    // 2. Tia lửa phản xạ sắc nhọn nảy nhẹ ngược hướng đạn (LOD tự thích ứng khi mật độ chiến trường đông > 150 đơn vị)
    const isCrowded = (typeof window !== "undefined" && window.game && window.game.units && window.game.units.length > 150);
    const sparkCount = isPlasma ? (isCrowded ? 2 : 3) : (isRose ? (isCrowded ? 1 : 2) : (isCrowded ? 1 : 2));
    for (let i = 0; i < sparkCount; i++) {
      const a = reflectAngle + (Math.random() - 0.5) * 0.65;
      const spd = Math.random() * 0.9 + 0.5; // Nảy nhẹ, phạm vi ngắn gọn
      const isCore = (i === 0);
      this.spawnParticle(
        x,
        y,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        isCore ? 1.2 : 0.9,
        isCore ? "#ffffff" : (color || "#38bdf8"),
        0.08,
        "spark"
      );
    }

    // 3. Vụn cánh hoa rơi nhẹ đặc trưng cho trụ Rose Turret theo màu chiến đội
    if (isRose) {
      const pAngle = reflectAngle + (Math.random() - 0.5) * 1.0;
      const pSpd = Math.random() * 0.8 + 0.5;
      const idx = this.nextParticleIdx;
      const p = this.particles[idx];
      p.init(x, y, Math.cos(pAngle) * pSpd, Math.sin(pAngle) * pSpd + 0.2, 2.2, color || "#00d2ff", 0.055, "petal");
      p.angle = Math.random() * Math.PI * 2;
      this._activateParticle(idx);
      this.nextParticleIdx = (idx + 1) % this.particlePoolSize;
    }
  }

  // Hiệu ứng vòng cung vung kiếm xuất chiêu (Blade Cast Slash Arc)
  spawnBladeCastArc(x, y, angle = 0, color = "#0284c7", glowColor = "#67e8f9") {
    // 1. Vết chém vòng cung chính quét nhanh trước mặt
    const idx = this.nextSlashIdx;
    const sl = this.slashes[idx];
    sl.init(x, y, angle, 65, glowColor, 120);
    this._activateSlash(idx);
    this.nextSlashIdx = (idx + 1) % this.slashPoolSize;

    // 2. Vệt chém đôi đối xứng tạo cảm giác vung tay có lực
    const idx2 = this.nextSlashIdx;
    const sl2 = this.slashes[idx2];
    sl2.init(x - Math.cos(angle) * 8, y - Math.sin(angle) * 8, angle + 0.15, 80, color, 140);
    this._activateSlash(idx2);
    this.nextSlashIdx = (idx + 1) % this.slashPoolSize;

    // 3. Tia lửa khí vung chém
    for (let i = 0; i < 4; i++) {
      const spd = Math.random() * 4.5 + 2.5;
      const sparkAngle = angle + (Math.random() - 0.5) * 0.9;
      this.spawnParticle(
        x + Math.cos(angle) * 12,
        y + Math.sin(angle) * 12,
        Math.cos(sparkAngle) * spd,
        Math.sin(sparkAngle) * spd,
        Math.random() * 2.5 + 1.5,
        glowColor,
        0.045,
        "spark"
      );
    }
  }

  // Hiệu ứng nuốt chửng kết liễu hoa thị (Radial Devour Slash Burst)
  spawnDevourRadialBurst(x, y, color = "#f43f5e") {
    const slashCount = 5;
    for (let i = 0; i < slashCount; i++) {
      const angle = (i / slashCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const idx = this.nextSlashIdx;
      const sl = this.slashes[idx];
      sl.init(
        x + Math.cos(angle) * 8,
        y + Math.sin(angle) * 8,
        angle + Math.PI / 2,
        26 + Math.random() * 8,
        color,
        170 + Math.random() * 40
      );
      this._activateSlash(idx);
      this.nextSlashIdx = (idx + 1) % this.slashPoolSize;
    }
    this.spawnShockwave(x, y, 65, color, 7.5);
  }

  spawnDamageNumber(x, y, amount) {
    this.spawnText(x, y - 20, `-${Math.round(amount)}`, "#e11d48", 16, true);
  }

  triggerShake(intensity = 7, durationMs = 220) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(this.shakeDuration, durationMs);
  }

  update(dt) {
    // 1. Particles (Dense active list)
    for (let k = 0; k < this.activeParticleCount; k++) {
      const idx = this.activeParticles[k];
      const p = this.particles[idx];
      p.update(dt);
      if (!p.active) {
        p._activeSlot = -1;
        const lastIdx = this.activeParticles[--this.activeParticleCount];
        if (k < this.activeParticleCount) {
          this.activeParticles[k] = lastIdx;
          this.particles[lastIdx]._activeSlot = k;
          k--;
        }
      }
    }

    // 2. Texts
    for (let k = 0; k < this.activeTextCount; k++) {
      const idx = this.activeTexts[k];
      const t = this.texts[idx];
      t.update(dt);
      if (!t.active) {
        t._activeSlot = -1;
        const lastIdx = this.activeTexts[--this.activeTextCount];
        if (k < this.activeTextCount) {
          this.activeTexts[k] = lastIdx;
          this.texts[lastIdx]._activeSlot = k;
          k--;
        }
      }
    }

    // 3. Combat Indicators
    for (let k = 0; k < this.activeCombatFloatCount; k++) {
      const idx = this.activeCombatFloats[k];
      const cf = this.combatFloats[idx];
      cf.update(dt);
      if (!cf.active) {
        cf._activeSlot = -1;
        const lastIdx = this.activeCombatFloats[--this.activeCombatFloatCount];
        if (k < this.activeCombatFloatCount) {
          this.activeCombatFloats[k] = lastIdx;
          this.combatFloats[lastIdx]._activeSlot = k;
          k--;
        }
      }
    }

    // 4. Bubbles
    for (let k = 0; k < this.activeBubbleCount; k++) {
      const idx = this.activeBubbles[k];
      const b = this.bubbles[idx];
      b.update(dt);
      if (!b.active) {
        b._activeSlot = -1;
        const lastIdx = this.activeBubbles[--this.activeBubbleCount];
        if (k < this.activeBubbleCount) {
          this.activeBubbles[k] = lastIdx;
          this.bubbles[lastIdx]._activeSlot = k;
          k--;
        }
      }
    }

    // 5. Shockwaves
    for (let k = 0; k < this.activeShockwaveCount; k++) {
      const idx = this.activeShockwaves[k];
      const sw = this.shockwaves[idx];
      sw.update(dt);
      if (!sw.active) {
        sw._activeSlot = -1;
        const lastIdx = this.activeShockwaves[--this.activeShockwaveCount];
        if (k < this.activeShockwaveCount) {
          this.activeShockwaves[k] = lastIdx;
          this.shockwaves[lastIdx]._activeSlot = k;
          k--;
        }
      }
    }

    // 6. Hearts
    for (let k = 0; k < this.activeHeartCount; k++) {
      const idx = this.activeHearts[k];
      const h = this.hearts[idx];
      h.update(dt);
      if (!h.active) {
        h._activeSlot = -1;
        const lastIdx = this.activeHearts[--this.activeHeartCount];
        if (k < this.activeHeartCount) {
          this.activeHearts[k] = lastIdx;
          this.hearts[lastIdx]._activeSlot = k;
          k--;
        }
      }
    }

    // 7. Slashes (Bite Slash effects)
    for (let k = 0; k < this.activeSlashCount; k++) {
      const idx = this.activeSlashes[k];
      const sl = this.slashes[idx];
      sl.update(dt);
      if (!sl.active) {
        sl._activeSlot = -1;
        const lastIdx = this.activeSlashes[--this.activeSlashCount];
        if (k < this.activeSlashCount) {
          this.activeSlashes[k] = lastIdx;
          this.slashes[lastIdx]._activeSlot = k;
          k--;
        }
      }
    }

    // 8. Buff Notifications (~3s floating pill HUD)
    for (let k = 0; k < this.activeBuffNotificationCount; k++) {
      const idx = this.activeBuffNotifications[k];
      const bn = this.buffNotifications[idx];
      bn.update(dt);
      if (!bn.active) {
        bn._activeSlot = -1;
        const lastIdx = this.activeBuffNotifications[--this.activeBuffNotificationCount];
        if (k < this.activeBuffNotificationCount) {
          this.activeBuffNotifications[k] = lastIdx;
          this.buffNotifications[lastIdx]._activeSlot = k;
          k--;
        }
      }
    }

    if (this.shakeDuration > 0) {
      this.shakeDuration -= dt;
      this.shakeOffset.x = (Math.random() * 2 - 1) * this.shakeIntensity;
      this.shakeOffset.y = (Math.random() * 2 - 1) * this.shakeIntensity;
      if (this.shakeDuration <= 0) {
        this.shakeOffset.x = 0;
        this.shakeOffset.y = 0;
        this.shakeIntensity = 0;
      }
    }
  }

  draw(ctx) {
    ctx.save();
    for (let k = 0; k < this.activeShockwaveCount; k++) {
      this.shockwaves[this.activeShockwaves[k]].draw(ctx);
    }
    for (let k = 0; k < this.activeParticleCount; k++) {
      this.particles[this.activeParticles[k]].draw(ctx);
    }
    for (let k = 0; k < this.activeSlashCount; k++) {
      this.slashes[this.activeSlashes[k]].draw(ctx);
    }
    for (let k = 0; k < this.activeTextCount; k++) {
      this.texts[this.activeTexts[k]].draw(ctx);
    }
    for (let k = 0; k < this.activeCombatFloatCount; k++) {
      this.combatFloats[this.activeCombatFloats[k]].draw(ctx);
    }
    for (let k = 0; k < this.activeBubbleCount; k++) {
      this.bubbles[this.activeBubbles[k]].draw(ctx);
    }
    for (let k = 0; k < this.activeHeartCount; k++) {
      this.hearts[this.activeHearts[k]].draw(ctx);
    }
    for (let k = 0; k < this.activeBuffNotificationCount; k++) {
      this.buffNotifications[this.activeBuffNotifications[k]].draw(ctx);
    }
    ctx.restore();
  }
}

if (typeof window !== "undefined") {
  window.FloatingHeart = FloatingHeart;
  window.FXManager = FXManager;
  window.fxManager = new FXManager();
}
if (typeof global !== "undefined") {
  global.FloatingHeart = FloatingHeart;
  global.FXManager = FXManager;
  if (!global.fxManager) global.fxManager = new FXManager();
}
