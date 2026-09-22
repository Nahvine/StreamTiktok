/**
 * UNIT COMBAT & HEALTH SYSTEM
 * Sát thương, phòng ngự, Khiên bảo hộ (Shield), Hồi máu (Heal),
 * Cơ chế tử trận (onDeath), phân phối XP hạ gục (Killer & Assists) và bùa Thợ Săn (Hunter Alliance).
 */

const UnitCombat = {
  // Xử lý khi có mạng hạ gục (Ghi nhận kill streak)
  onKillEnemy(victim = null) {
    this.kills++;
  },

  // Nhận sát thương từ đòn đánh / đạn pháo / kỹ năng
  takeDamage(amount, attacker = null) {
    if (!this.isAlive) return;

    // Miễn nhiễm sát thương khi đang Strafe Dash (Blade Skirmisher)
    if (this.isDashing && this.dashInvincible) {
      window.fxManager?.spawnText(this.x, this.y - 12, "DODGE!", "#22d3ee", 13, true);
      return;
    }

    let finalAmount = amount;

    // Kích hoạt Passive Máu Nóng (+2% MaxHP) & Dash Bonus nếu kẻ tấn công là Blade Skirmisher
    if (attacker && attacker.tier3Branch === "blade_skirmisher" && window.BladeSkirmisher) {
      finalAmount += window.BladeSkirmisher.calcDamage(attacker, this);
    }

    // Giáp sắt đỡ đòn của Class TANKER (Giảm 35% sát thương nhận vào)
    if (this.damageReduction > 0) {
      finalAmount *= (1 - this.damageReduction);
    }

    // CƠ CHẾ CÂN BẰNG: LIÊN MINH THỢ SĂN (HUNTER ALLIANCE BUFF)
    // Khi đánh Boss: Đòn đánh từ thợ săn được tăng 50% sát thương để phá giáp Boss!
    if (this.isTitanBoss && attacker && attacker.team !== this.team) {
      finalAmount *= 1.5;
      // Nếu Boss đang ở Phase Cuồng Nộ (< 50% máu), Boss nhận thêm 20% sát thương nữa
      if (this.isEnraged) {
        finalAmount *= 1.2;
      }
      // Thưởng kinh nghiệm trực tiếp cho thợ săn khi bắn trúng Boss để thợ săn nhanh tiến hóa nòng pháo
      if (attacker.gainXp) {
        attacker.gainXp(15);
      }
    }

    // Tích nộ cho kẻ tấn công (Striker Tier 4)
    if (attacker && attacker.gainRage && attacker.team !== this.team) {
      attacker.gainRage(finalAmount / 100);
    }

    let remainingDamage = finalAmount;
    if (this.shield > 0) {
      if (this.shield >= remainingDamage) {
        this.shield -= remainingDamage;
        remainingDamage = 0;
        window.fxManager.spawnText(this.x, this.y - 10, `SHIELD -${Math.round(finalAmount)}`, "#0284c7", 13);
      } else {
        remainingDamage -= this.shield;
        this.shield = 0;
      }
    }

    if (remainingDamage > 0) {
      this.hp -= remainingDamage;

      // Tích nộ khi nhận sát thương (Striker Tier 4)
      if (this.gainRage) {
        this.gainRage(remainingDamage / 150);
      }

      // Ghi nhận sát thương hỗ trợ (Damage Contributors cho cơ chế Assist)
      if (attacker && attacker !== this && attacker.team !== this.team && attacker.isAlive) {
        const prev = this.damageContributors.get(attacker);
        this.damageContributors.set(attacker, {
          damage: (prev ? prev.damage : 0) + remainingDamage,
          lastTime: Date.now()
        });
      }

      // Cập nhật thanh máu Boss trực tiếp nếu đây là Titan Boss
      if (this.isTitanBoss) {
        const bossFill = document.getElementById("bossHpFill");
        if (bossFill) {
          bossFill.style.width = `${Math.max(0, (this.hp / this.maxHp) * 100)}%`;
        }

        // Kích hoạt Boss Phase 2 (Cuồng Nộ - Enrage khi máu dưới 50%)
        if (!this.isEnraged && this.hp <= this.maxHp * 0.5) {
          this.isEnraged = true;
          if (window.game) {
            window.game.onBossEnrage(this);
          }
        }
      }

      const isHunterHit = this.isTitanBoss && attacker && attacker.team !== this.team;
      const isCrit = Math.random() < 0.25 || isHunterHit;
      const displayDamage = Math.round(remainingDamage);
      const color = isCrit ? "#e11d48" : "#334155";
      window.fxManager.spawnText(
        this.x,
        this.y - 12,
        isHunterHit ? `BOSS HUNTER! -${displayDamage}` : (isCrit ? `CRIT! -${displayDamage}` : `-${displayDamage}`),
        color,
        isCrit ? 16 : 13,
        isCrit
      );

      window.fxManager.spawnParticle(
        this.x,
        this.y,
        (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 4,
        3,
        this.color,
        0.05,
        "spark"
      );

      // Âm thanh trúng đạn giòn tan vui tai
      if (window.soundEngine && window.soundEngine.playHit) {
        window.soundEngine.playHit(isCrit);
      }
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.isAlive = false;
      this.onDeath(attacker);
    }
  },

  // Xử lý khi hy sinh trên chiến trường
  onDeath(killer) {
    window.soundEngine.playExplosion(this.isTitanBoss ? 2.6 : 1.5);
    window.fxManager.spawnExplosion(this.x, this.y, this.isTitanBoss ? 80 : 45, this.color, [4, 10]);
    window.fxManager.spawnShockwave(this.x, this.y, this.isTitanBoss ? 180 : 90, this.color, 8);
    window.fxManager.triggerShake(this.isTitanBoss ? 16 : 6, 350);

    if (this.isTitanBoss && window.game) {
      window.game.onTitanBossDefeated(this, killer);
    }

    // Hủy ngay lập tức toàn bộ tháp pháo tự hành Sentry Turret của người này khi chết
    if (typeof window !== "undefined" && window.game && window.game.turrets) {
      for (let i = 0; i < window.game.turrets.length; i++) {
        const t = window.game.turrets[i];
        if (t && t.owner === this && t.isAlive) {
          if (window.fxManager) {
            window.fxManager.spawnText(t.x, t.y - 25, "⚡ OFFLINE", "#94a3b8", 12, true);
            window.fxManager.spawnShockwave(t.x, t.y, 45, "#64748b", 3);
          }
          t.destroy();
        }
      }
    }

    // PHÂN BỔ KINH NGHIỆM & HỖ TRỢ (KILLER 50%, ASSISTERS 35%, 15% SINK)
    const totalTargetXp = window.ProgressionSystem ? window.ProgressionSystem.getTargetKillXp(this) : (this.isTitanBoss ? 3500 : (150 + this.level * 25));
    const killerXp = Math.round(totalTargetXp * 0.50);

    // Thưởng Killer
    if (killer && killer.isAlive) {
      killer.onKillEnemy(this);
      killer.gainXp(killerXp, 'KILL');
      window.fxManager.spawnText(
        killer.x,
        killer.y - killer.radius - 28,
        `+${killerXp} XP [KILL]`,
        "#fbbf24",
        15,
        true
      );
    }

    // Lọc danh sách người hỗ trợ (Assisters) trong 8 giây gần nhất
    const now = Date.now();
    const xpCfg = (typeof window !== "undefined" && window.KEYBINDS_CONFIG && window.KEYBINDS_CONFIG.balance && window.KEYBINDS_CONFIG.balance.xp) ||
                  (typeof window !== "undefined" && window.ProgressionSystem && window.ProgressionSystem.CONFIG && window.ProgressionSystem.CONFIG.xpSharing) || {};
    const minAssistDmg = this.maxHp * (xpCfg.assistMinDamagePercent || 0.05);
    const validAssisters = [];

    for (const [attacker, record] of this.damageContributors.entries()) {
      if (
        attacker &&
        attacker.isAlive &&
        attacker !== killer &&
        (!killer || attacker.team === killer.team) &&
        record.damage >= minAssistDmg &&
        (now - record.lastTime) <= (xpCfg.assistWindowMs || 8000)
      ) {
        validAssisters.push({ attacker, damage: record.damage });
      }
    }

    // Cơ chế phân bổ quỹ hỗ trợ co giãn (5% - 40%)
    const assistCount = validAssisters.length;
    if (assistCount > 0) {
      const scaling = xpCfg.assistScaling || { 1: 0.20, 2: 0.30, 3: 0.40 };
      const scalingRatio = (assistCount === 1) ? scaling[1] :
                           ((assistCount === 2) ? scaling[2] : scaling[3]);
      const assistPool = totalTargetXp * scalingRatio;
      const assistXpPerUnit = Math.max(10, Math.round(assistPool / assistCount));

      for (let i = 0; i < assistCount; i++) {
        const { attacker } = validAssisters[i];
        attacker.assists = (attacker.assists || 0) + 1;
        attacker.gainXp(assistXpPerUnit, 'ASSIST');
        if (attacker.gainRage) {
          attacker.gainRage(2); // +2 Nộ mỗi lần hỗ trợ hạ gục
        }
        window.fxManager.spawnText(
          attacker.x,
          attacker.y - attacker.radius - 28,
          `+${assistXpPerUnit} XP [ASSIST]`,
          "#c084fc",
          14,
          true
        );
      }
    }

    this.damageContributors.clear();
  },

  // Kích hoạt khiên năng lượng hấp thụ sát thương
  applyShield(amount, durationMs = 5000) {
    this.shield = Math.min(this.shield + amount, this.maxHp * 0.8);
    this.shieldTimer = durationMs;
    window.fxManager.spawnText(this.x, this.y - 10, `+SHIELD ${amount}`, "#0284c7", 14, true);
    window.fxManager.spawnShockwave(this.x, this.y, this.radius * 1.8, "#0284c7", 5);
  },

  // Hồi phục sinh lực (Heal)
  heal(amount) {
    const healed = Math.min(amount, this.maxHp - this.hp);
    if (healed > 0) {
      this.hp += healed;
      window.fxManager.spawnText(this.x, this.y - 10, `+HEAL ${healed}`, "#16a34a", 14);
      window.fxManager.spawnParticle(this.x, this.y, 0, -2, 4, "#16a34a", 0.03, "circle");
    }
  }
};

if (typeof window !== "undefined") window.UnitCombat = UnitCombat;
if (typeof global !== "undefined") global.UnitCombat = UnitCombat;
if (typeof module !== "undefined" && module.exports) module.exports = UnitCombat;
if (typeof window !== "undefined" && window.Unit) Object.assign(window.Unit.prototype, UnitCombat);
if (typeof global !== "undefined" && global.Unit) Object.assign(global.Unit.prototype, UnitCombat);
