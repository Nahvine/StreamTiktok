/**
 * UNIT PROGRESSION & EVOLUTION SYSTEM
 * Cấp độ 1 - 100, 8 bậc quân hàm công nghệ (Level Tiers),
 * Phân nhánh nghề nghiệp Class (Tier 2 / Tier 3), Nộ chiến đấu (Rage) & Đột biến Titan Boss.
 */

const UnitProgression = {
  // Lấy dữ liệu 8 bậc tiến hóa ngoại trang công nghệ (15 / 30 / 45 / 60 / 75 / 90 / 100)
  getLevelTierData(lvl = this.level) {
    if (lvl === this.level && this._cachedTierData) return this._cachedTierData;
    const l = Math.max(1, Math.min(100, lvl || 1));
    const UnitClass = (typeof Unit !== "undefined") ? Unit : this.constructor;
    let data;
    if (l >= 100) {
      data = UnitClass.TIER_TRANSCENDENT || (UnitClass.TIER_TRANSCENDENT = Object.freeze({ tier: 8, name: "Transcendent", code: "TRANSCENDENT", badgeBg: "#d97706", badgeBorder: "#ffffff", drones: 4, laserMatrix: true, thrusters: true, sideArmor: true, pauldron: true, coreGlow: true, cyberCrown: false, astralShimmer: true, apexCrest: true }));
    } else if (l >= 90) {
      data = UnitClass.TIER_MYTHIC || (UnitClass.TIER_MYTHIC = Object.freeze({ tier: 7, name: "Mythic", code: "MYTHIC", badgeBg: "#9f1239", badgeBorder: "#f43f5e", drones: 3, laserMatrix: true, thrusters: true, sideArmor: true, pauldron: true, coreGlow: true, cyberCrown: true, astralShimmer: false, apexCrest: false }));
    } else if (l >= 75) {
      data = UnitClass.TIER_LEGENDARY || (UnitClass.TIER_LEGENDARY = Object.freeze({ tier: 6, name: "Legendary", code: "LEGENDARY", badgeBg: "#5b21b6", badgeBorder: "#c084fc", drones: 3, laserMatrix: false, thrusters: true, sideArmor: true, pauldron: true, coreGlow: true, cyberCrown: false, astralShimmer: false, apexCrest: false }));
    } else if (l >= 60) {
      data = UnitClass.TIER_ELITE || (UnitClass.TIER_ELITE = Object.freeze({ tier: 5, name: "Elite", code: "ELITE", badgeBg: "#065f46", badgeBorder: "#34d399", drones: 2, laserMatrix: false, thrusters: true, sideArmor: true, pauldron: true, coreGlow: false, cyberCrown: false, astralShimmer: false, apexCrest: false }));
    } else if (l >= 45) {
      data = UnitClass.TIER_COMMANDER || (UnitClass.TIER_COMMANDER = Object.freeze({ tier: 4, name: "Commander", code: "COMMANDER", badgeBg: "#854d0e", badgeBorder: "#fde047", drones: 1, laserMatrix: false, thrusters: true, sideArmor: true, pauldron: false, coreGlow: false, cyberCrown: false, astralShimmer: false, apexCrest: false }));
    } else if (l >= 30) {
      data = UnitClass.TIER_WARRIOR || (UnitClass.TIER_WARRIOR = Object.freeze({ tier: 3, name: "Warrior", code: "WARRIOR", badgeBg: "#334155", badgeBorder: "#e2e8f0", drones: 0, laserMatrix: false, thrusters: true, sideArmor: true, pauldron: false, coreGlow: false, cyberCrown: false, astralShimmer: false, apexCrest: false }));
    } else if (l >= 15) {
      data = UnitClass.TIER_VANGUARD || (UnitClass.TIER_VANGUARD = Object.freeze({ tier: 2, name: "Vanguard", code: "VANGUARD", badgeBg: "#b45309", badgeBorder: "#fbbf24", drones: 0, laserMatrix: false, thrusters: false, sideArmor: true, pauldron: false, coreGlow: false, cyberCrown: false, astralShimmer: false, apexCrest: false }));
    } else {
      data = UnitClass.TIER_ROOKIE || (UnitClass.TIER_ROOKIE = Object.freeze({ tier: 1, name: "Rookie", code: "ROOKIE", badgeBg: "#475569", badgeBorder: "#94a3b8", drones: 0, laserMatrix: false, thrusters: false, sideArmor: false, pauldron: false, coreGlow: false, cyberCrown: false, astralShimmer: false, apexCrest: false }));
    }
    if (lvl === this.level) {
      this._cachedTierData = data;
    }
    return data;
  },

  // Đặt cấp độ trực tiếp (Dùng cho UI HUD Test & Sync Level 1 - 100)
  setLevel(newLevel, playFx = true) {
    const targetLvl = Math.max(1, Math.min(100, Math.round(newLevel)));
    const oldLvl = this.level;
    this.level = targetLvl;
    if (oldLvl !== targetLvl) this._cachedTierData = null;

    // QUY TẮC KÍCH THƯỚC NGHIÊM NGẶT:
    // Tướng thường luôn giữ kích thước chuẩn (26px, cấp 100 nhích nhẹ lên 28px). Tuyệt đối không phình to như Boss!
    if (this.isTitanBoss) {
      this.targetRadius = this.baseRadius * 2.1;
    } else {
      this.targetRadius = (this.level >= 100) ? (this.baseRadius + 2) : this.baseRadius;
    }

    // Cân bằng máu và sát thương theo cấp độ
    const baseHp = this.config?.balance?.unitBaseHp || 6500;
    const baseAtk = this.config?.balance?.unitBaseAttack || 130;
    this.maxHp = Math.round(baseHp + (this.level - 1) * 90);
    this.hp = Math.min(this.maxHp, Math.max(100, this.hp + (this.level - oldLvl) * 80));
    this.attack = Math.round(baseAtk + (this.level - 1) * 3.5);

    if (playFx && oldLvl !== targetLvl) {
      window.soundEngine?.playLevelUp();
      const tierData = this.getLevelTierData(this.level);
      window.fxManager?.spawnText(this.x, this.y - this.radius - 22, `${tierData.code} LV.${this.level}!`, tierData.badgeBorder, 16, true);
      window.fxManager?.spawnShockwave(this.x, this.y, this.radius * 2.2, tierData.badgeBg, 6);
    }
  },

  // Tiến hóa sang Class nghề nghiệp do chính chủ comment lựa chọn
  evolveToClass(newClass) {
    if (!this.isAlive) return;
    this.isTitanBoss = false;
    this.level = Math.max(this.level, 3);
    const type = (newClass || "").toLowerCase();

    const standardRadius = (this.level >= 100) ? (this.baseRadius + 2) : this.baseRadius;
    if (type === "tanker" || type === "tank" || type === "1") {
      this.classType = "tanker";
      this.maxHp = Math.round(this.maxHp * 1.75);
      this.hp = this.maxHp;
      this.damageReduction = 0.35; // Giảm 35% sát thương nhận vào
      this.targetRadius = standardRadius; // Chuẩn mực R=26px, tuyệt đối không phình to
      this.attack = Math.round(this.attack * 0.95);
      this.attackInterval = 900;
    } else if (type === "sniper" || type === "2") {
      this.classType = "sniper";
      this.attack = Math.round(this.attack * 2.2); // Sát thương cao gấp 2.2 lần
      this.attackRange = 4000;
      this.attackInterval = 1300;
      this.maxHp = Math.round(this.maxHp * 0.85);
      this.hp = Math.min(this.hp, this.maxHp);
      this.targetRadius = standardRadius;
    } else if (type === "support" || type === "sp" || type === "3") {
      this.classType = "support";
      this.maxHp = Math.round(this.maxHp * 1.25);
      this.hp = this.maxHp;
      this.shield = 1000;
      this.attackInterval = 780;
      this.targetRadius = standardRadius;
    } else if (type === "destroyer" || type === "4") {
      this.classType = "destroyer";
      this.attack = Math.round(this.attack * 2.75); // Đại bác công phá cực mạnh
      this.attackInterval = 1450;
      this.targetRadius = standardRadius; // Chuẩn mực R=26px, tuyệt đối không phình to
    } else if (type === "striker" || type === "twin" || type === "5" || type === "fast" || type === "xadan" || type === "song nong" || type === "song nòng") {
      this.classType = "striker";
      this.attackInterval = 442; // CD 442ms chuẩn Striker Dossier
      this.attack = Math.round(this.attack * 0.78);
      this.maxHp = Math.round(this.maxHp * 0.85);
      this.hp = Math.min(this.hp, this.maxHp);
      this.speed = (this.config?.balance?.unitBaseSpeed || 1.15) * 1.6;
      this.attackRange = 1600;
      this.damageReduction = 0;
      this.targetRadius = standardRadius;
      this.canEvolveToTier3 = (this.level >= 45 && !this.tier3Branch);
      if (this.level >= 75) this.rageUnlocked = true;
    } else {
      return;
    }

    this.canEvolve = false;
    window.soundEngine.playLevelUp();
    window.fxManager.spawnShockwave(this.x, this.y, 160, this.color, 8);
    window.fxManager.spawnExplosion(this.x, this.y, 35, this.color, [3, 8]);
    window.fxManager.spawnText(this.x, this.y - this.radius - 28, `EVOLVED: ${this.getClassName()}!`, "#f59e0b", 16, true);

    if (window.game) {
      window.game.pushNotification(`⚔️ ${this.name} chose class [${this.getClassName()}]!`, this.color);
    }
  },

  // Tiến hóa sang Nhánh phụ Tier 3 (Gatling Gunner / Blade Skirmisher)
  evolveToBranch(branch) {
    if (!this.isAlive) return;
    const b = (branch || "").toLowerCase().replace(/[\s-]/g, "_");
    if (b !== "gatling_gunner" && b !== "gatling" && b !== "blade_skirmisher" && b !== "blade") return;

    const finalBranch = (b === "gatling" || b === "gatling_gunner") ? "gatling_gunner" : "blade_skirmisher";
    this.tier3Branch = finalBranch;
    this.canEvolveToTier3 = false;
    if (this.level >= 75) this.rageUnlocked = true;

    window.soundEngine?.playLevelUp();
    const isGatling = finalBranch === "gatling_gunner";
    const branchColor = isGatling ? "#f59e0b" : "#06b6d4";
    const branchTitle = isGatling ? "GATLING GUNNER" : "BLADE SKIRMISHER";

    window.fxManager?.spawnShockwave(this.x, this.y, 200, branchColor, 10);
    window.fxManager?.spawnExplosion(this.x, this.y, 45, branchColor, [4, 10]);
    window.fxManager?.spawnText(this.x, this.y - this.radius - 32, `SUB-CLASS: ${branchTitle}!`, branchColor, 16, true);

    if (window.game) {
      window.game.pushNotification(`⚡ ${this.name} evolved to Tier 3 [${branchTitle}]!`, branchColor);
    }
  },

  // Nạp điểm nộ chiến đấu (Rage Meter)
  gainRage(amount) {
    if (!this.isAlive || !this.rageUnlocked || this.ultimateReady) return;
    const prev = this.rageMeter;
    this.rageMeter = Math.min(this.rageMax, this.rageMeter + amount);
    if (this.rageMeter >= this.rageMax && prev < this.rageMax) {
      this.ultimateReady = true;
      this.rageMeter = this.rageMax;
      window.soundEngine?.playLaserFire?.();
      window.fxManager?.spawnText(this.x, this.y - this.radius - 28, "⚡ ULTIMATE READY!", "#fbbf24", 14, true);
    }
  },

  // Đột biến thành TITAN BOSS
  mutateToTitanBoss() {
    this.isTitanBoss = true;
    this.targetRadius = this.baseRadius * 2.1;
    this.maxHp = 11500;
    this.hp = this.maxHp;
    this.attack = Math.round(this.attack * 1.35);
    this.bossNovaTimer = 0;
    this.isEnraged = false;
    this.bossSlowTimer = 0;

    window.soundEngine.playMegaNuke();
    window.fxManager.spawnShockwave(this.x, this.y, 250, "#f59e0b", 12);
    window.fxManager.spawnExplosion(this.x, this.y, 60, "#f59e0b", [5, 12]);
    window.fxManager.triggerShake(16, 700);

    if (window.game) {
      window.game.onUnitMutatedToBoss(this);
    }
  },

  // Lượng kinh nghiệm cần thiết để lên cấp tiếp theo
  getXpNeeded(lvl = this.level) {
    if (window.ProgressionSystem) {
      return window.ProgressionSystem.getXpNeeded(lvl);
    }
    const l = Math.max(1, Math.min(99, lvl || 1));
    return Math.round(180 + l * 45 + Math.pow(l, 2.25) * 6);
  },

  // Tăng điểm kinh nghiệm
  gainXp(amount, reason = "") {
    if (!this.isAlive || this.level >= 100) return;
    this.xp += amount;
    let needed = this.getXpNeeded(this.level);
    while (this.xp >= needed && this.level < 100) {
      this.xp -= needed;
      this.onLevelUp(); // Thăng cấp tuần tự chuẩn theo lượng XP đạt được
      needed = this.getXpNeeded(this.level);
    }
  },

  // Xử lý thăng cấp khi thanh kinh nghiệm đạt 100%
  onLevelUp() {
    this.level = Math.min(100, this.level + 1);
    this._cachedTierData = null;

    if (this.isTitanBoss) {
      const hpGain = 500;
      this.maxHp += 300;
      this.hp = Math.min(this.maxHp, this.hp + hpGain);
      this.attack = Math.min(260, this.attack + 3);
    } else {
      this.targetRadius = (this.level >= 100) ? (this.baseRadius + 2) : this.baseRadius;
      const hpGain = window.ProgressionSystem ? window.ProgressionSystem.getHpGainOnLevelUp(this.maxHp) : Math.round(this.maxHp * 0.05);
      this.maxHp += hpGain;
      this.hp = Math.min(this.maxHp, this.hp + hpGain);
      this.attack = window.ProgressionSystem ? window.ProgressionSystem.getAttackGainOnLevelUp(this.attack) : Math.round(this.attack * 1.04);

      // Mở khóa phân nhánh Class theo bình luận khi đạt cấp 15 trở lên
      if (this.classType === "basic" && this.level >= 15 && !this.canEvolve) {
        this.canEvolve = true;
        window.fxManager.spawnText(this.x, this.y - this.radius - 36, "CLASS READY! CHOOSE 1-5", "#fbbf24", 14, true);
        if (window.game) {
          window.game.pushNotification(`✨ ${this.name} unlocked Class Evolution! Chat 1-5 to choose!`, this.color);
        }
      }

      // Mở khóa phân nhánh Tier 3 (Lv 45) cho Striker
      if (this.classType === "striker" && this.level >= 45 && !this.tier3Branch && !this.canEvolveToTier3) {
        this.canEvolveToTier3 = true;
        window.fxManager?.spawnText(this.x, this.y - this.radius - 36, "TIER 3 READY! Chat 'gatling' or 'blade'", "#fbbf24", 14, true);
        if (window.game) {
          window.game.pushNotification(`✨ ${this.name} unlocked Tier 3 Evolution! Chat 'gatling' or 'blade'!`, this.color);
        }
      }

      // Mở khóa Tier 4 RAGE ULTIMATE (Lv 75)
      if (this.classType === "striker" && this.level >= 75 && !this.rageUnlocked) {
        this.rageUnlocked = true;
        window.fxManager?.spawnText(this.x, this.y - this.radius - 40, "👑 RAGE ULTIMATE UNLOCKED!", "#ec4899", 15, true);
        if (window.game) {
          window.game.pushNotification(`👑 ${this.name} unlocked Tier 4 RAGE ULTIMATE!`, "#ec4899");
        }
      }
    }

    window.soundEngine.playLevelUp();
    const tierData = this.getLevelTierData(this.level);
    const rankTitle = this.isTitanBoss ? "TITAN BOSS" : (tierData.code || this.getClassName() || "UNIT");
    window.fxManager.spawnText(this.x, this.y - this.radius - 20, `${rankTitle} LV.${this.level}!`, tierData.badgeBorder || "#d97706", 16, true);
    window.fxManager.spawnShockwave(this.x, this.y, this.radius * 2.2, tierData.badgeBg || "#f59e0b", 6);
    window.fxManager.spawnExplosion(this.x, this.y, 25, tierData.badgeBorder || "#f59e0b", [3, 7]);
  }
};

if (typeof window !== "undefined") window.UnitProgression = UnitProgression;
if (typeof global !== "undefined") global.UnitProgression = UnitProgression;
if (typeof module !== "undefined" && module.exports) module.exports = UnitProgression;
if (typeof window !== "undefined" && window.Unit) Object.assign(window.Unit.prototype, UnitProgression);
if (typeof global !== "undefined" && global.Unit) Object.assign(global.Unit.prototype, UnitProgression);
