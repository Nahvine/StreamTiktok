/**
 * STRIKER SUB-BRANCH: GATLING GUNNER (Tier 3 - Lv 45+)
 * ----------------------------------------------------
 * Nòng xoay liên thanh bão lửa:
 * - Passive [Nòng Nóng]: Bắn trúng 5 viên liên tiếp tích 1 tầng (-5% Cooldown, tối đa 5 tầng = -25% CD). Ngừng bắn 1s reset.
 * - Active [Overdrive]: Tăng 1.8x tốc độ bắn trong 3s (giảm 30% dame mỗi viên để cân bằng).
 * - Ultimate [Mưa Đạn Tổng Lực] (Tier 4 - Lv 75+): 4s xả đạn không cooldown + 15% chí mạng x2 sát thương.
 */

class GatlingGunner {
  static getCfg(unit) {
    return unit?.config?.balance?.classes?.striker?.tier3?.gatlingGunner || {
      passive: { hitsToStack: 5, cdReductionPerStack: 0.05, maxStacks: 5, coolDownDelayMs: 1000 },
      active: { durationMs: 3000, fireRateMultiplier: 1.8, dmgMultiplier: 0.7, cooldownMs: 8000 }
    };
  }

  static getUltCfg(unit) {
    return unit?.config?.balance?.classes?.striker?.tier4?.gatlingUltimate || {
      durationMs: 4000,
      critChance: 0.15,
      critMultiplier: 2.0
    };
  }

  /**
   * Gọi khi Gatling Gunner bắn trúng mục tiêu (player / clone / swarm / shape / boss)
   */
  static onHit(unit) {
    if (!unit || !unit.isAlive) return;
    const cfg = this.getCfg(unit).passive;
    unit.gatlingConsecutiveHits = (unit.gatlingConsecutiveHits || 0) + 1;
    unit.gatlingLastHitTime = Date.now();

    const neededHits = cfg.hitsToStack || 5;
    const maxStacks = cfg.maxStacks || 5;

    if (unit.gatlingConsecutiveHits >= neededHits) {
      unit.gatlingConsecutiveHits = 0;
      const currentStacks = unit.gatlingHeatStacks || 0;
      if (currentStacks < maxStacks) {
        unit.gatlingHeatStacks = currentStacks + 1;
        // Hiệu ứng nhiệt bốc lên nhẹ nhàng
        if (window.fxManager) {
          const color = unit.gatlingHeatStacks >= 5 ? "#ef4444" : "#f59e0b";
          window.fxManager.spawnParticle(unit.x, unit.y - unit.radius, (Math.random() - 0.5) * 2, -2, 3, color, 0.1, "spark");
          if (unit.gatlingHeatStacks === maxStacks) {
            window.fxManager.spawnText(unit.x, unit.y - unit.radius - 20, "MAX HEAT!", "#ef4444", 12, true);
          }
        }
      }
    }
  }

  /**
   * Cập nhật trạng thái nhiệt & Overdrive / Ultimate mỗi frame
   */
  static update(unit, dt) {
    if (!unit || !unit.isAlive) return;
    const cfg = this.getCfg(unit);
    const now = Date.now();

    // 1. Kiểm tra nguội nòng (Cooldown delay)
    const coolDownDelay = cfg.passive.coolDownDelayMs || 1000;
    if (unit.gatlingHeatStacks > 0 && (now - (unit.gatlingLastHitTime || 0)) > coolDownDelay) {
      unit.gatlingHeatStacks = 0;
      unit.gatlingConsecutiveHits = 0;
    }

    // 2. Cập nhật Overdrive Timer
    if (unit.overdriveTimer > 0) {
      unit.overdriveTimer -= dt;
      if (unit.overdriveTimer <= 0) {
        unit.overdriveTimer = 0;
        unit.overdriveActive = false;
      } else {
        // Particle bốc lửa khi Overdrive
        if (Math.random() < 0.3 && window.fxManager) {
          window.fxManager.spawnParticle(
            unit.x + (Math.random() - 0.5) * unit.radius,
            unit.y + (Math.random() - 0.5) * unit.radius,
            (Math.random() - 0.5) * 3,
            (Math.random() - 0.5) * 3,
            2.5,
            "#f97316",
            0.12,
            "spark"
          );
        }
      }
    }

    // 3. Cập nhật Gatling Ultimate Timer
    if (unit.gatlingUltTimer > 0) {
      unit.gatlingUltTimer -= dt;
      if (unit.gatlingUltTimer <= 0) {
        unit.gatlingUltTimer = 0;
        unit.gatlingUltActive = false;
      } else {
        // Particle rực lửa cuồng bạo
        if (Math.random() < 0.5 && window.fxManager) {
          window.fxManager.spawnParticle(
            unit.x + (Math.random() - 0.5) * unit.radius * 1.5,
            unit.y + (Math.random() - 0.5) * unit.radius * 1.5,
            (Math.random() - 0.5) * 4,
            (Math.random() - 0.5) * 4,
            3.5,
            "#ef4444",
            0.15,
            "spark"
          );
        }
      }
    }

    // 4. Cooldown kỹ năng chủ động
    if (unit.overdriveCdTimer > 0) {
      unit.overdriveCdTimer -= dt;
      if (unit.overdriveCdTimer < 0) unit.overdriveCdTimer = 0;
    }
  }

  /**
   * Tính attack interval thực tế của Gatling Gunner (áp dụng stacks + overdrive + ult)
   */
  static getEffectiveAttackInterval(unit) {
    if (unit.gatlingUltActive) {
      return 110; // Cực nhanh liên xạ trong 4s Ultimate
    }
    const baseInterval = unit.attackInterval || 442;
    const cfg = this.getCfg(unit);
    const heatRed = (unit.gatlingHeatStacks || 0) * (cfg.passive.cdReductionPerStack || 0.05); // max 0.25
    let interval = baseInterval * (1 - heatRed);

    if (unit.overdriveActive) {
      interval = interval / (cfg.active.fireRateMultiplier || 1.8);
    }
    return Math.max(90, Math.round(interval));
  }

  /**
   * Tính sát thương đầu ra
   */
  static calcBulletDamage(unit) {
    let dmg = unit.attack;
    const cfg = this.getCfg(unit);
    const ultCfg = this.getUltCfg(unit);

    if (unit.overdriveActive) {
      dmg *= (cfg.active.dmgMultiplier || 0.7);
    }

    let isCrit = false;
    if (unit.gatlingUltActive) {
      if (Math.random() < (ultCfg.critChance || 0.15)) {
        dmg *= (ultCfg.critMultiplier || 2.0);
        isCrit = true;
      }
    }
    return { damage: Math.round(dmg), isCrit };
  }

  /**
   * Kích hoạt Active: Overdrive
   */
  static triggerOverdrive(unit) {
    if (!unit || !unit.isAlive) return false;
    if (unit.overdriveCdTimer > 0) {
      if (window.fxManager) {
        window.fxManager.spawnText(unit.x, unit.y - unit.radius - 14, `CD: ${Math.ceil(unit.overdriveCdTimer / 1000)}s`, "#94a3b8", 11);
      }
      return false;
    }

    const cfg = this.getCfg(unit).active;
    unit.overdriveActive = true;
    unit.overdriveTimer = cfg.durationMs || 3000;
    unit.overdriveCdTimer = cfg.cooldownMs || 8000;

    if (window.soundEngine) window.soundEngine.playLaserFire?.();
    if (window.fxManager) {
      window.fxManager.spawnShockwave(unit.x, unit.y, unit.radius * 2.5, "#f97316", 8);
      window.fxManager.spawnText(unit.x, unit.y - unit.radius - 30, "⚡ OVERDRIVE!", "#f97316", 15, true);
    }
    return true;
  }

  /**
   * Kích hoạt Ultimate: Mưa Đạn Tổng Lực
   */
  static triggerUltimate(unit) {
    if (!unit || !unit.isAlive || !unit.ultimateReady) return false;
    const ultCfg = this.getUltCfg(unit);

    unit.ultimateReady = false;
    unit.rageMeter = 0;
    unit.gatlingUltActive = true;
    unit.gatlingUltTimer = ultCfg.durationMs || 4000;
    unit.gatlingHeatStacks = 5; // Lập tức max nhiệt

    if (window.soundEngine) window.soundEngine.playMegaNuke?.();
    if (window.fxManager) {
      window.fxManager.spawnShockwave(unit.x, unit.y, 220, "#ef4444", 12);
      window.fxManager.spawnExplosion(unit.x, unit.y, 45, "#f59e0b", [4, 10]);
      window.fxManager.triggerShake(14, 600);
      window.fxManager.spawnText(unit.x, unit.y - unit.radius - 36, "🔥 MƯA ĐẠN TỔNG LỰC!", "#ef4444", 17, true);
    }
    if (window.game) {
      window.game.pushNotification(`🔥 ${unit.name} UNLEASHED GATLING ULTIMATE [MƯA ĐẠN TỔNG LỰC]!`, "#ef4444");
    }
    return true;
  }
}

if (typeof window !== "undefined") window.GatlingGunner = GatlingGunner;
if (typeof global !== "undefined") global.GatlingGunner = GatlingGunner;
if (typeof module !== "undefined" && module.exports) module.exports = { GatlingGunner };
