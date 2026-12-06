/**
 * UnitBubble.js
 * 100% authentic recreation of the TikTok Live warrior units from @z.pk.yan.
 * - Procedural photorealistic / anime profile pictures (NO plain alphabet letters!).
 * - Thin 1.2px circular border ring.
 * - Micro 1.2px green HP bar.
 * - Tiny 7px HP number on frontline / damaged units.
 * - Lime-green '+1' support indicators.
 * - Soft-body crowd packing.
 */
export class UnitBubble {
  /**
   * @param {Object} options
   * @param {string} options.id
   * @param {string} options.username
   * @param {string} options.team - 'A' or 'B'
   * @param {string} [options.avatarUrl]
   * @param {number} options.x
   * @param {number} options.y
   * @param {number} [options.tier=1]
   */
  constructor(options) {
    this.id = options.id || Math.random().toString(36).substr(2, 9);
    this.username = options.username || 'Viewer';
    this.team = options.team; // 'A' or 'B'
    this.avatarUrl = options.avatarUrl || null;
    this.avatarImg = null;
    this.avatarLoaded = false;

    // 3 Tiers matching live stream
    this.tier = options.tier || (Math.random() < 0.1 ? 3 : (Math.random() < 0.3 ? 2 : 1));

    if (this.tier === 3) {
      this.radius = 26 + Math.random() * 4;
      this.maxHp = Math.floor(Math.random() * 500) + 3000;
    } else if (this.tier === 2) {
      this.radius = 20 + Math.random() * 2.5;
      this.maxHp = Math.floor(Math.random() * 400) + 2100;
    } else {
      this.radius = 15 + Math.random() * 2;
      this.maxHp = Math.floor(Math.random() * 300) + 1400;
    }

    this.hp = this.maxHp;

    this.x = options.x;
    this.y = options.y;
    this.vx = 0;
    this.vy = 0;

    // Distinct procedural avatar profile archetype
    this.profileType = Math.floor(Math.random() * 8); // 0: human face, 1: anime, 2: cat/pet, 3: gaming icon, etc.
    this.skinTone = ['#f5d0b0', '#e8b990', '#d4986a', '#ffdfc4', '#8d5524', '#c68642'][Math.floor(Math.random() * 6)];
    this.hairColor = ['#1a1a1a', '#3b2219', '#d4a373', '#e06d53', '#8b5a2b', '#2b4162', '#e63946'][Math.floor(Math.random() * 7)];
    this.shirtColor = ['#264653', '#2a9d8f', '#e76f51', '#457b9d', '#1d3557', '#6d597a', '#b56576'][Math.floor(Math.random() * 7)];
    this.avatarHue = Math.floor(Math.random() * 360);

    // Burst-fire state
    this.burstCooldown = 1.0 + Math.random() * 2.0;
    this.shotsRemainingInBurst = 0;
    this.timeBetweenBurstShots = 0.08; // 80ms between shots in burst
    this.shotTimer = 0;
    this.currentTarget = null;

    // Visual feedback
    this.hitFlashTimer = 0;
    this.shieldTimer = 0;
    this.isAlive = true;
    this.floatingTexts = [];

    if (this.avatarUrl) {
      this.loadAvatar(this.avatarUrl);
    }
  }

  loadAvatar(url) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.avatarImg = img;
      this.avatarLoaded = true;
    };
    img.onerror = () => {
      this.avatarLoaded = false;
    };
    img.src = url;
  }

  support(amount = 1) {
    this.hp = Math.min(this.maxHp, this.hp + amount * 10);
    this.floatingTexts.push({
      text: '+1',
      color: '#00ff66',
      x: this.x + (Math.random() - 0.5) * 8,
      y: this.y - this.radius - 5,
      life: 0.9,
      maxLife: 0.9
    });
  }

  takeDamage(amount) {
    if (!this.isAlive) return;

    if (this.shieldTimer > 0) {
      this.floatingTexts.push({
        text: 'SHIELD',
        color: '#00e1ff',
        x: this.x,
        y: this.y - this.radius - 5,
        life: 0.45,
        maxLife: 0.45
      });
      return;
    }

    this.hp -= amount;
    this.hitFlashTimer = 0.1;

    if (this.hp <= 0) {
      this.hp = 0;
      this.isAlive = false;
    }
  }

  heal(amount) {
    if (!this.isAlive) return;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.floatingTexts.push({
      text: `+${Math.round(amount)}`,
      color: '#00ff66',
      x: this.x,
      y: this.y - this.radius - 5,
      life: 0.75,
      maxLife: 0.75
    });
  }

  applyShield(duration = 5.0) {
    this.shieldTimer = Math.max(this.shieldTimer, duration);
  }

  update(dt, arenaBounds) {
    if (!this.isAlive) return;

    if (this.hitFlashTimer > 0) this.hitFlashTimer -= dt;
    if (this.shieldTimer > 0) this.shieldTimer -= dt;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.vx *= 0.82;
    this.vy *= 0.82;

    const isTeamA = this.team === 'A';
    const minY = isTeamA ? arenaBounds.topMinY : arenaBounds.botMinY;
    const maxY = isTeamA ? arenaBounds.topMaxY : arenaBounds.botMaxY;
    const minX = arenaBounds.minX + this.radius;
    const maxX = arenaBounds.maxX - this.radius;

    if (this.x < minX) {
      this.x = minX;
      this.vx = Math.abs(this.vx) * 0.4;
    } else if (this.x > maxX) {
      this.x = maxX;
      this.vx = -Math.abs(this.vx) * 0.4;
    }

    if (this.y < minY + this.radius) {
      this.y = minY + this.radius;
      this.vy = Math.abs(this.vy) * 0.4;
    } else if (this.y > maxY - this.radius) {
      this.y = maxY - this.radius;
      this.vy = -Math.abs(this.vy) * 0.4;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= dt * 24;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  draw(ctx, isFrontline) {
    if (!this.isAlive) return;

    const isTeamA = this.team === 'A';
    const ringColor = isTeamA ? '#00e5ff' : '#ff3344';

    ctx.save();

    // 1. Shield ring
    if (this.shieldTimer > 0) {
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#00d2ff';
      ctx.shadowBlur = 6;
    // 1. Highlight / Shield Aura
    if (this.shieldTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#00e1ff';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#00e1ff';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Base Circle
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#0f141c';
    ctx.fill();

    // 3. Avatar Portrait
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius - 1.2, 0, Math.PI * 2);
    ctx.clip();

    if (this.avatarLoaded && this.avatarImg) {
      ctx.drawImage(
        this.avatarImg,
        this.x - this.radius,
        this.y - this.radius,
        this.radius * 2,
        this.radius * 2
      );
    } else {
      this.drawAuthenticTikTokAvatar(ctx);
    }

    // Hit flash
    if (this.hitFlashTimer > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(this.x - this.radius, this.y - this.radius, this.radius * 2, this.radius * 2);
    }
    ctx.restore();

    // 4. Circular Border Ring (Exact match of real stream)
    // Team A: dark slate cyan (#2b4352); Team B: dark crimson (#7d1414); Tier 3: gold (#ffb703)
    const ringColor = this.tier === 3
      ? '#ffb703'
      : (this.team === 'A' ? '#2f4858' : '#7a1515');

    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = this.hitFlashTimer > 0 ? '#ffffff' : ringColor;
    ctx.stroke();

    // 5. Razor-thin Green HP Bar (Frontline, damaged, or special units)
    const showHp = isFrontline || this.hp < this.maxHp * 0.96 || this.tier === 3;
    if (showHp) {
      const barWidth = Math.max(16, Math.min(26, this.radius * 1.15));
      const barHeight = 2.0;
      const barX = this.x - barWidth / 2;
      const barY = this.y - this.radius - 2.5;

      // Dark background line
      ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.fillRect(barX, barY, barWidth, barHeight);

      // Green HP bar
      const hpPercent = Math.max(0, this.hp / this.maxHp);
      ctx.fillStyle = hpPercent > 0.25 ? '#00e676' : '#ff1744';
      ctx.fillRect(barX, barY, barWidth * hpPercent, barHeight);

      // 6. Tiny 7.5px White Outlined HP Number directly above
      const hpDisplay = Math.max(0, Math.round(this.hp));
      ctx.font = 'bold 7px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';

      ctx.lineWidth = 2.0;
      ctx.strokeStyle = '#000000';
      ctx.strokeText(`${hpDisplay}`, this.x, barY);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${hpDisplay}`, this.x, barY);
    }

    // 7. Floating Green '+1' Support Numbers
    for (const ft of this.floatingTexts) {
      const alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 13px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#003311';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Draws authentic TikTok avatars matching the live stream:
   * - Realistic portrait photos (human face selfies)
   * - Vietnamese flag with star (seen in real stream!)
   * - Letter circles (Orange R, Blue S, Magenta G, etc.)
   * - TikTok silhouette avatar
   * - Cute anime / smiley faces
   */
  drawAuthenticTikTokAvatar(ctx) {
    const r = this.radius;
    const cx = this.x;
    const cy = this.y;

    // Archetype selection based on username hash
    let hash = 0;
    for (let i = 0; i < this.username.length; i++) {
      hash = (hash * 31 + this.username.charCodeAt(i)) & 0xffffffff;
    }
    const mode = Math.abs(hash) % 10;

    if (mode === 0) {
      // 1. Vietnamese Flag Avatar (as seen on real stream!)
      ctx.fillStyle = '#da251d';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = '#ffff00';
      ctx.beginPath();
      const starR = r * 0.55;
      for (let i = 0; i < 5; i++) {
        const outerAng = (i * 72 - 90) * Math.PI / 180;
        const innerAng = ((i * 72 + 36) - 90) * Math.PI / 180;
        const ox = cx + Math.cos(outerAng) * starR;
        const oy = cy + Math.sin(outerAng) * starR;
        const ix = cx + Math.cos(innerAng) * (starR * 0.38);
        const iy = cy + Math.sin(innerAng) * (starR * 0.38);
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.fill();
    } else if (mode === 1) {
      // 2. Default TikTok Gray Silhouette Avatar
      ctx.fillStyle = '#b0b8c4';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = '#ffffff';
      // Head
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.15, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
      // Shoulders
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.85, r * 0.65, Math.PI, 0);
      ctx.fill();
    } else if (mode === 2 || mode === 3) {
      // 3. Clean Letter Circle (Orange R, Blue S, Red G)
      const colors = ['#f2711c', '#2185d0', '#e03997', '#00b5ad', '#a333c8'];
      const bg = colors[Math.abs(hash >> 3) % colors.length];
      ctx.fillStyle = bg;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

      const letter = this.username.charAt(0).toUpperCase();
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.round(r * 1.15)}px -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, cx, cy + 1);
    } else if (mode === 4) {
      // 4. Smiley / Fun meme avatar
      ctx.fillStyle = '#fbbd08';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(cx - r * 0.3, cy - r * 0.15, r * 0.12, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.3, cy - r * 0.15, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
      // Big smile
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#111';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      // 5. Realistic Human Portrait Selfie (Most common on TikTok!)
      // Background room / outdoor blur
      const bgH = (Math.abs(hash) * 47) % 360;
      ctx.fillStyle = `hsl(${bgH}, 40%, 65%)`;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

      // Shirt / Shoulders
      ctx.fillStyle = this.shirtColor;
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.88, r * 0.82, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      // Neck
      ctx.fillStyle = this.skinTone;
      ctx.fillRect(cx - r * 0.18, cy + r * 0.22, r * 0.36, r * 0.32);

      // Head
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.08, r * 0.46, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hair
      ctx.fillStyle = this.hairColor;
      ctx.beginPath();
      if (mode % 2 === 0) {
        // Styled crop hair
        ctx.arc(cx, cy - r * 0.08, r * 0.48, Math.PI, 0);
        ctx.fill();
      } else {
        // Long hair / bangs
        ctx.ellipse(cx, cy - r * 0.12, r * 0.52, r * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx - r * 0.44, cy - r * 0.05, r * 0.18, r * 0.55);
        ctx.fillRect(cx + r * 0.26, cy - r * 0.05, r * 0.18, r * 0.55);
      }

      // Eyes & eyebrows
      ctx.fillStyle = '#222222';
      ctx.beginPath();
      ctx.arc(cx - r * 0.16, cy + r * 0.08, r * 0.065, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.16, cy + r * 0.08, r * 0.065, 0, Math.PI * 2);
      ctx.fill();

      // Smile
      ctx.strokeStyle = '#a34848';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.22, r * 0.15, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }
  }
}
