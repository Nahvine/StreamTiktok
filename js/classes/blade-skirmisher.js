/**
 * STRIKER SUB-BRANCH: BLADE SKIRMISHER (Tier 3 - Lv 45+)
 * ------------------------------------------------------
 * Cơ động tột đỉnh, luồn lách và trảm sát:
 * - Passive [Máu Nóng]: Đòn đánh gây thêm +2% MaxHP của đối thủ (cân bằng hoàn hảo).
 * - Active [Strafe Dash]: Lướt 180px trong 300ms (miễn nhiễm đạn thường). Đòn bắn trong 0.8s sau lướt +25% DMG.
 * - Ultimate [Xử Trảm] (Tier 4 - Lv 75+): Lướt chém liên hoàn tới 3 mục tiêu trong 400px, gây 8% MaxHP + 2.5x ATK. Hạ gục mục tiêu hồi ngay Strafe Dash.
 */

class BladeSkirmisher {
  static getCfg(unit) {
    return unit?.config?.balance?.classes?.striker?.tier3?.bladeSkirmisher || {
      passive: { percentHpPerHit: 0.02 },
      active: { dashDurationMs: 300, dashDistancePx: 180, bonusDmgAfterDash: 0.25, bonusWindowMs: 800, cooldownMs: 4000 }
    };
  }

  static getUltCfg(unit) {
    return unit?.config?.balance?.classes?.striker?.tier4?.bladeUltimate || {
      maxTargets: 3,
      dashRadius: 400,
      percentHpDmg: 0.08,
      resetActiveOnKill: true
    };
  }

  /**
   * Tính sát thương tăng thêm của Blade Skirmisher lên mục tiêu
   */
  static calcDamage(unit, target) {
    if (!unit || !unit.isAlive) return 0;
    const cfg = this.getCfg(unit);
    let bonusDmg = 0;

    // 1. Passive Máu Nóng: +2% MaxHP đối thủ
    if (target && target.maxHp) {
      const pct = cfg.passive.percentHpPerHit || 0.02;
      bonusDmg += target.maxHp * pct;
    }

    // 2. Bonus Dame sau khi Lướt (+25% ATK cơ bản nếu bắn trong cửa sổ 800ms)
    if (unit.dashBonusWindowTimer > 0) {
      const bonusRatio = cfg.active.bonusDmgAfterDash || 0.25;
      bonusDmg += unit.attack * bonusRatio;
    }

    return Math.round(bonusDmg);
  }

  /**
   * Cập nhật trạng thái lướt & cooldown mỗi frame
   */
  static update(unit, dt) {
    if (!unit || !unit.isAlive) return;

    // 1. Cập nhật trạng thái đang lướt (Dash Duration)
    if (unit.isDashing) {
      unit.dashTimer = (unit.dashTimer || 0) - dt;
      // Tạo bóng mờ (Afterimage ghost) trong khi lướt
      if (unit.afterimages && Math.random() < 0.6) {
        unit.afterimages.push({
          x: unit.x,
          y: unit.y,
          angle: unit.facingAngle,
          alpha: 0.65,
          color: unit.color
        });
      }

      if (unit.dashTimer <= 0) {
        unit.isDashing = false;
        unit.dashInvincible = false;
        unit.dashTimer = 0;
      }
    }

    // 2. Decay danh sách bóng mờ Afterimages
    if (unit.afterimages && unit.afterimages.length > 0) {
      for (let i = unit.afterimages.length - 1; i >= 0; i--) {
        const img = unit.afterimages[i];
        img.alpha -= (dt / 250);
        if (img.alpha <= 0) {
          unit.afterimages.splice(i, 1);
        }
      }
    }

    // 3. Cập nhật cửa sổ tăng sát thương sau lướt (800ms)
    if (unit.dashBonusWindowTimer > 0) {
      unit.dashBonusWindowTimer -= dt;
      if (unit.dashBonusWindowTimer < 0) unit.dashBonusWindowTimer = 0;
    }

    // 4. Cooldown kỹ năng Strafe Dash
    if (unit.dashCdTimer > 0) {
      unit.dashCdTimer -= dt;
      if (unit.dashCdTimer < 0) unit.dashCdTimer = 0;
    }
  }

  /**
   * Kích hoạt Active: Strafe Dash
   */
  static triggerStrafeDash(unit) {
    if (!unit || !unit.isAlive) return false;
    if (unit.dashCdTimer > 0) {
      if (window.fxManager) {
        window.fxManager.spawnText(unit.x, unit.y - unit.radius - 14, `CD: ${Math.ceil(unit.dashCdTimer / 1000)}s`, "#94a3b8", 11);
      }
      return false;
    }

    const cfg = this.getCfg(unit).active;
    unit.isDashing = true;
    unit.dashInvincible = true;
    unit.dashTimer = cfg.dashDurationMs || 300;
    unit.dashBonusWindowTimer = cfg.bonusWindowMs || 800;
    unit.dashCdTimer = cfg.cooldownMs || 4000;
    if (!unit.afterimages) unit.afterimages = [];

    // Tính vector lướt theo hướng đang nhìn hoặc né tránh
    const dist = cfg.dashDistancePx || 180;
    const angle = unit.turretAngle || unit.facingAngle || 0;

    // Lực đẩy gia tốc lướt mạnh mẽ
    const impulse = 18.0;
    unit.vx += Math.cos(angle) * impulse;
    unit.vy += Math.sin(angle) * impulse;

    if (window.soundEngine) window.soundEngine.playSwoosh?.();
    if (window.fxManager) {
      window.fxManager.spawnShockwave(unit.x, unit.y, unit.radius * 2.2, "#06b6d4", 8);
      window.fxManager.spawnText(unit.x, unit.y - unit.radius - 28, "💨 STRAFE DASH!", "#06b6d4", 15, true);
      // Vệt khói lướt
      for (let i = 0; i < 6; i++) {
        window.fxManager.spawnParticle(
          unit.x + (Math.random() - 0.5) * 10,
          unit.y + (Math.random() - 0.5) * 10,
          -Math.cos(angle) * (2 + Math.random() * 3),
          -Math.sin(angle) * (2 + Math.random() * 3),
          3,
          "#22d3ee",
          0.15,
          "spark"
        );
      }
    }
    return true;
  }

  /**
   * Kích hoạt Ultimate: Xử Trảm
   */
  static triggerUltimate(unit, enemies = [], game = null) {
    if (!unit || !unit.isAlive || !unit.ultimateReady) return false;
    const ultCfg = this.getUltCfg(unit);

    unit.ultimateReady = false;
    unit.rageMeter = 0;

    const maxTargets = ultCfg.maxTargets || 3;
    const radiusSq = (ultCfg.dashRadius || 400) * (ultCfg.dashRadius || 400);

    // Lọc và sắp xếp kẻ địch gần nhất
    const eligibleEnemies = (enemies || [])
      .filter(e => e && e.isAlive && e.team !== unit.team)
      .map(e => {
        const dx = e.x - unit.x;
        const dy = e.y - unit.y;
        return { enemy: e, distSq: dx * dx + dy * dy };
      })
      .filter(item => item.distSq <= radiusSq)
      .sort((a, b) => a.distSq - b.distSq)
      .slice(0, maxTargets);

    if (window.soundEngine) window.soundEngine.playMegaNuke?.();
    if (window.fxManager) {
      window.fxManager.spawnShockwave(unit.x, unit.y, 250, "#06b6d4", 12);
      window.fxManager.triggerShake(12, 500);
      window.fxManager.spawnText(unit.x, unit.y - unit.radius - 36, "🗡️ XỬ TRẢM!", "#06b6d4", 17, true);
    }

    if (eligibleEnemies.length === 0) {
      // Nếu không có kẻ địch nào trong tầm, chỉ lướt mạnh về phía trước
      unit.dashCdTimer = 0;
      this.triggerStrafeDash(unit);
      return true;
    }

    let anyKilled = false;
    let lastX = unit.x;
    let lastY = unit.y;

    eligibleEnemies.forEach((item, index) => {
      const target = item.enemy;
      const targetWasAlive = target.isAlive;

      // Tính sát thương: 8% MaxHP + 2.5x ATK cơ bản
      const pctDmg = (target.maxHp || 1000) * (ultCfg.percentHpDmg || 0.08);
      const baseDmg = (unit.attack || 130) * 2.5;
      const totalDmg = Math.round(pctDmg + baseDmg);

      // Gây sát thương sau một độ trễ nhỏ để tạo nhịp lướt chém liên hoàn
      setTimeout(() => {
        if (!target.isAlive) return;
        target.takeDamage(totalDmg, unit);

        // Hiệu ứng chém xoáy vệt kiếm khí năng lượng
        if (window.fxManager) {
          window.fxManager.spawnExplosion(target.x, target.y, 40, "#06b6d4", [4, 10]);
          window.fxManager.spawnText(target.x, target.y - 20, `-${totalDmg}`, "#22d3ee", 16, true);
        }

        if (targetWasAlive && !target.isAlive) {
          anyKilled = true;
          if (ultCfg.resetActiveOnKill) {
            unit.dashCdTimer = 0;
            if (window.fxManager) {
              window.fxManager.spawnText(unit.x, unit.y - unit.radius - 16, "⚡ DASH RESET!", "#34d399", 12, true);
            }
          }
        }
      }, index * 100);
    });

    if (game) {
      game.pushNotification(`🗡️ ${unit.name} EXECUTED BLADE ULTIMATE [XỬ TRẢM]!`, "#06b6d4");
    }
    return true;
  }
}

if (typeof window !== "undefined") window.BladeSkirmisher = BladeSkirmisher;
if (typeof global !== "undefined") global.BladeSkirmisher = BladeSkirmisher;
if (typeof module !== "undefined" && module.exports) module.exports = { BladeSkirmisher };
