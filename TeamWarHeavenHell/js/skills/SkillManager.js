/**
 * SkillManager.js
 * 100% authentic implementation of the 10 TikTok Live Gift Skills:
 * 1. MISSILE
 * 2. LEISURE
 * 3. BULLET STORM
 * 4. THUNDER BRIDGE
 * 5. Tornado
 * 6. FIRE LOTUS
 * 7. MURAD
 * 8. Dragon's Palm
 * 9. All combo
 * 10. All +1 WIN
 */
export class SkillManager {
  constructor(battleEngine) {
    this.engine = battleEngine;
    this.activeVortices = []; // For Tornado
    this.activeEffects = [];  // For animated visual overlays
    this.skillBanner = null;  // Floating skill activation banner
  }

  showSkillBanner(skillName, team) {
    this.skillBanner = {
      text: `${skillName.toUpperCase()}`,
      team,
      life: 1.4,
      maxLife: 1.4
    };
  }

  triggerSkill(skillKey, team) {
    const isTeamA = team === 'A';
    const targetTeam = isTeamA ? 'B' : 'A';
    const key = skillKey.toUpperCase().replace(/\s+/g, '_');

    this.showSkillBanner(skillKey, team);

    switch (key) {
      case 'MISSILE':
        this.castMissile(team, targetTeam);
        break;
      case 'LEISURE':
        this.castLeisure(team);
        break;
      case 'BULLET_STORM':
      case 'BULLETSTORM':
        this.castBulletStorm(team, targetTeam);
        break;
      case 'THUNDER_BRIDGE':
      case 'THUNDERBRIDGE':
        this.castThunderBridge(team, targetTeam);
        break;
      case 'TORNADO':
        this.castTornado(targetTeam);
        break;
      case 'FIRE_LOTUS':
      case 'FIRELOTUS':
        this.castFireLotus(targetTeam);
        break;
      case 'MURAD':
        this.castMurad(targetTeam);
        break;
      case "DRAGON'S_PALM":
      case 'DRAGON_PALM':
      case 'DRAGONSPALM':
        this.castDragonPalm(targetTeam);
        break;
      case 'ALL_COMBO':
      case 'ALLCOMBO':
        this.castAllCombo(team, targetTeam);
        break;
      case 'ALL_+1_WIN':
      case 'ALL_WIN':
      case 'WIN':
        this.castWin(team);
        break;
      default:
        console.warn(`Unknown skill: ${skillKey}`);
    }
  }

  // 1. MISSILE
  castMissile(team, targetTeam) {
    const targets = this.engine.getUnits(targetTeam);
    if (targets.length === 0) return;
    this.engine.sound.playLaser(team === 'A');
    this.engine.triggerScreenShake(0.5, 6);

    const spawnY = team === 'A' ? 70 : this.engine.height - 70;
    for (let i = 0; i < 7; i++) {
      setTimeout(() => {
        const randTarget = targets[Math.floor(Math.random() * targets.length)];
        const startX = 60 + Math.random() * (this.engine.width - 120);
        this.engine.spawnProjectile({
          team,
          x: startX,
          y: spawnY,
          targetX: randTarget ? randTarget.x : this.engine.width / 2,
          targetY: randTarget ? randTarget.y : (team === 'A' ? 900 : 300),
          targetUnit: randTarget,
          damage: 45,
          type: 'missile'
        });
      }, i * 110);
    }
  }

  // 2. LEISURE
  castLeisure(team) {
    const allies = this.engine.getUnits(team);
    this.engine.sound.playChime();
    this.engine.triggerScreenShake(0.2, 3);
    allies.forEach(u => {
      u.applyShield(6.0);
      u.heal(60);
    });
  }

  // 3. BULLET STORM
  castBulletStorm(team, targetTeam) {
    const targets = this.engine.getUnits(targetTeam);
    if (targets.length === 0) return;

    this.engine.triggerScreenShake(0.8, 5);
    const startY = team === 'A' ? this.engine.height * 0.45 : this.engine.height * 0.55;
    let count = 0;
    const interval = setInterval(() => {
      count++;
      if (count > 50 || !this.engine.running) {
        clearInterval(interval);
        return;
      }
      this.engine.sound.playLaser(team === 'A');
      const startX = 50 + Math.random() * (this.engine.width - 100);
      const randTarget = targets[Math.floor(Math.random() * targets.length)];
      const targetX = randTarget ? randTarget.x + (Math.random() - 0.5) * 40 : this.engine.width / 2;
      const targetY = randTarget ? randTarget.y : (team === 'A' ? 950 : 250);

      this.engine.spawnProjectile({
        team,
        x: startX,
        y: startY,
        targetX,
        targetY,
        damage: 15,
        type: 'gatling'
      });
    }, 35);
  }

  // 4. THUNDER BRIDGE
  castThunderBridge(team, targetTeam) {
    const enemies = this.engine.getUnits(targetTeam);
    if (enemies.length === 0) return;
    this.engine.sound.playThunder();
    this.engine.triggerScreenShake(0.6, 10);

    const chain = [];
    const pool = [...enemies];
    const chainCount = Math.min(12, pool.length);
    for (let i = 0; i < chainCount; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      const enemy = pool.splice(idx, 1)[0];
      chain.push(enemy);
      enemy.takeDamage(35);
    }

    this.activeEffects.push({
      type: 'lightning_chain',
      points: chain.map(u => ({ x: u.x, y: u.y })),
      life: 0.4,
      maxLife: 0.4
    });
  }

  // 5. TORNADO
  castTornado(targetTeam) {
    const isTargetA = targetTeam === 'A';
    const centerX = this.engine.width / 2 + (Math.random() - 0.5) * 80;
    const centerY = isTargetA ? this.engine.height * 0.32 : this.engine.height * 0.68;
    this.engine.triggerScreenShake(0.5, 4);

    this.activeVortices.push({
      x: centerX,
      y: centerY,
      targetTeam,
      radius: 130,
      duration: 5.5,
      angle: 0
    });
  }

  // 6. FIRE LOTUS
  castFireLotus(targetTeam) {
    const isTargetA = targetTeam === 'A';
    const cx = this.engine.width / 2 + (Math.random() - 0.5) * 60;
    const cy = isTargetA ? this.engine.height * 0.32 : this.engine.height * 0.68;

    this.activeEffects.push({
      type: 'fire_lotus',
      x: cx,
      y: cy,
      radius: 16,
      maxRadius: 140,
      life: 2.0,
      maxLife: 2.0,
      targetTeam
    });
  }

  // 7. MURAD
  castMurad(targetTeam) {
    const isTargetA = targetTeam === 'A';
    const minY = isTargetA ? 80 : this.engine.height / 2 + 30;
    const maxY = isTargetA ? this.engine.height / 2 - 30 : this.engine.height - 80;
    this.engine.triggerScreenShake(0.6, 7);

    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        this.engine.sound.playBladeSlash();
        const startX = Math.random() > 0.5 ? 20 : this.engine.width - 20;
        const endX = startX === 20 ? this.engine.width - 20 : 20;
        const y1 = minY + Math.random() * (maxY - minY);
        const y2 = minY + Math.random() * (maxY - minY);

        this.activeEffects.push({
          type: 'murad_slash',
          x1: startX,
          y1,
          x2: endX,
          y2,
          life: 0.28,
          maxLife: 0.28
        });

        const enemies = this.engine.getUnits(targetTeam);
        enemies.forEach(u => u.takeDamage(25));
      }, i * 130);
    }
  }

  // 8. DRAGON'S PALM
  castDragonPalm(targetTeam) {
    const isTargetA = targetTeam === 'A';
    const cx = this.engine.width / 2;
    const cy = isTargetA ? this.engine.height * 0.32 : this.engine.height * 0.68;

    this.engine.sound.playDragonRoar();
    this.engine.triggerScreenShake(1.0, 15);

    this.activeEffects.push({
      type: 'dragon_palm',
      x: cx,
      y: cy,
      life: 0.85,
      maxLife: 0.85,
      targetTeam
    });

    const enemies = this.engine.getUnits(targetTeam);
    enemies.forEach(u => {
      u.takeDamage(55);
      const dx = u.x - cx;
      const dy = u.y - cy;
      const d = Math.hypot(dx, dy) || 1;
      u.vx += (dx / d) * 10;
      u.vy += (dy / d) * 10;
    });
  }

  // 9. ALL COMBO
  castAllCombo(team, targetTeam) {
    this.castTornado(targetTeam);
    setTimeout(() => this.castBulletStorm(team, targetTeam), 300);
    setTimeout(() => this.castThunderBridge(team, targetTeam), 750);
    setTimeout(() => this.castMurad(targetTeam), 1300);
    setTimeout(() => this.castDragonPalm(targetTeam), 2000);
  }

  // 10. ALL +1 WIN
  castWin(team) {
    this.engine.sound.playVictory();
    this.engine.registerWin(team);

    for (let i = 0; i < 90; i++) {
      this.engine.particles.push({
        x: this.engine.width / 2 + (Math.random() - 0.5) * 120,
        y: this.engine.height / 2,
        vx: (Math.random() - 0.5) * 450,
        vy: (Math.random() - 0.5) * 450 - 180,
        color: ['#ffd700', '#00e1ff', '#ff3344', '#00ff66', '#ffffff'][Math.floor(Math.random() * 5)],
        size: Math.random() * 5 + 3,
        life: 2.5,
        maxLife: 2.5,
        gravity: 60
      });
    }
  }

  update(dt) {
    if (this.skillBanner) {
      this.skillBanner.life -= dt;
      if (this.skillBanner.life <= 0) this.skillBanner = null;
    }

    // Update Tornadoes
    for (let i = this.activeVortices.length - 1; i >= 0; i--) {
      const v = this.activeVortices[i];
      v.duration -= dt;
      v.angle += dt * 9;

      const enemies = this.engine.getUnits(v.targetTeam);
      enemies.forEach(u => {
        const dx = v.x - u.x;
        const dy = v.y - u.y;
        const dist = Math.hypot(dx, dy);
        if (dist < v.radius && dist > 5) {
          const pull = (1 - dist / v.radius) * 160 * dt;
          u.x += (dx / dist) * pull;
          u.y += (dy / dist) * pull;
          u.takeDamage(dt * 18);
        }
      });

      if (v.duration <= 0) this.activeVortices.splice(i, 1);
    }

    // Update Overlays
    for (let i = this.activeEffects.length - 1; i >= 0; i--) {
      const eff = this.activeEffects[i];
      eff.life -= dt;

      if (eff.type === 'fire_lotus') {
        const progress = 1 - eff.life / eff.maxLife;
        eff.radius = 16 + progress * (eff.maxRadius - 16);
        if (progress > 0.85 && !eff.detonated) {
          eff.detonated = true;
          this.engine.sound.playExplosion();
          this.engine.triggerScreenShake(0.5, 8);
          const enemies = this.engine.getUnits(eff.targetTeam);
          enemies.forEach(u => {
            if (Math.hypot(u.x - eff.x, u.y - eff.y) < eff.radius) {
              u.takeDamage(60);
            }
          });
        }
      }

      if (eff.life <= 0) this.activeEffects.splice(i, 1);
    }
  }

  draw(ctx) {
    // 1. Draw Tornadoes
    this.activeVortices.forEach(v => {
      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.rotate(v.angle);
      for (let r = 15; r < v.radius; r += 18) {
        ctx.strokeStyle = `rgba(180, 230, 255, ${0.45 - r / v.radius * 0.35})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 1.6);
        ctx.stroke();
      }
      ctx.restore();
    });

    // 2. Draw Active Effects
    this.activeEffects.forEach(eff => {
      ctx.save();
      const alpha = Math.max(0, eff.life / eff.maxLife);

      if (eff.type === 'lightning_chain') {
        ctx.strokeStyle = `rgba(0, 240, 255, ${alpha})`;
        ctx.lineWidth = 4;
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        for (let i = 0; i < eff.points.length - 1; i++) {
          const p1 = eff.points[i];
          const p2 = eff.points[i + 1];
          ctx.moveTo(p1.x, p1.y);
          const midX = (p1.x + p2.x) / 2 + (Math.random() - 0.5) * 20;
          const midY = (p1.y + p2.y) / 2 + (Math.random() - 0.5) * 20;
          ctx.lineTo(midX, midY);
          ctx.lineTo(p2.x, p2.y);
        }
        ctx.stroke();
      } else if (eff.type === 'murad_slash') {
        ctx.strokeStyle = `rgba(255, 230, 40, ${alpha})`;
        ctx.lineWidth = 6;
        ctx.shadowColor = '#ffbb00';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(eff.x1, eff.y1);
        ctx.lineTo(eff.x2, eff.y2);
        ctx.stroke();
      } else if (eff.type === 'dragon_palm') {
        ctx.fillStyle = `rgba(255, 150, 0, ${alpha * 0.4})`;
        ctx.strokeStyle = `rgba(255, 220, 80, ${alpha})`;
        ctx.lineWidth = 5;
        ctx.shadowColor = '#ff8800';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(eff.x, eff.y, 130 * (1 - alpha * 0.25), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (eff.type === 'fire_lotus') {
        ctx.strokeStyle = `rgba(255, 70, 20, ${alpha})`;
        ctx.lineWidth = 3.5;
        ctx.shadowColor = '#ff3300';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        for (let petal = 0; petal < 8; petal++) {
          const angle = (petal * Math.PI) / 4 + (1 - alpha) * 2.5;
          const px = eff.x + Math.cos(angle) * eff.radius;
          const py = eff.y + Math.sin(angle) * eff.radius;
          ctx.moveTo(eff.x, eff.y);
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      ctx.restore();
    });

    // 3. Draw Skill Banner Notification
    if (this.skillBanner) {
      ctx.save();
      const alpha = Math.min(1.0, this.skillBanner.life / (this.skillBanner.maxLife * 0.3));
      ctx.globalAlpha = Math.max(0, alpha);

      const bannerY = this.engine.height / 2;
      const isTeamA = this.skillBanner.team === 'A';

      ctx.fillStyle = isTeamA ? 'rgba(0, 180, 240, 0.85)' : 'rgba(230, 40, 60, 0.85)';
      ctx.fillRect(0, bannerY - 22, this.engine.width, 44);

      ctx.font = '900 16px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 6;
      ctx.fillText(`⚡ ${this.skillBanner.text} ⚡`, this.engine.width / 2, bannerY);

      ctx.restore();
    }
  }
}
