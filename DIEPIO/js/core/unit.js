/**
 * ENTITIES SYSTEM (LIGHT MODE & MECHA SPRITES)
 * Viewer Mecha Champions, Shells, Missiles, Satellite Lasers, Cluster Bombs, Super Nuke.
 *
 * Core Unit class orchestrator. Subsystems are modularized into js/unit/:
 * - js/unit/unit-targeting.js   : Thuật toán quét và chấm điểm mục tiêu
 * - js/unit/unit-progression.js   : Bậc quân hàm 8 Tier, Level, Tiến hóa Class & Titan Boss
 * - js/unit/unit-combat.js        : Nhận sát thương, Hạ gục, Khiên giáp, Hồi máu
 * - js/unit/unit-weapons.js       : Hệ thống hỏa lực đa nòng, Gatling, Plasma Skirmisher
 * - js/unit/unit-statuses.js      : Hệ thống trạng thái Buff/Debuff
 * - js/unit/unit-movement.js      : Quán tính bồng bềnh Diep.io, Update loop, Xả Like & Passive Shot
 * - js/unit/unit-renderer.js      : Render Mecha, Cột thiên quang, Ma pháp trận, Vương miện King
 */

class Unit {
  constructor(id, name, team, x, y, config, avatarUrl = null) {
    this.id = id;
    this.name = name;
    this.team = team; // "LEFT" or "RIGHT"
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;

    const teamCfg = team === "LEFT" ? config.team1 : config.team2;
    this.color = teamCfg.color;
    this.secondaryColor = teamCfg.secondaryColor;
    this.accentColor = teamCfg.accentColor;

    this.baseRadius = config.balance.unitBaseRadius || 26;
    this.radius = this.baseRadius;
    this.targetRadius = this.baseRadius;

    this.maxHp = (typeof window !== "undefined" && window.ProgressionSystem) ? window.ProgressionSystem.getBaseHp() : (config?.balance?.unitBaseHp || 12500);
    this.hp = this.maxHp;
    this.shield = 0;
    this.shieldTimer = 0;

    this.attack = config.balance.unitBaseAttack || 130;
    this.speed = config.balance.unitBaseSpeed || 1.15;
    this.attackRange = config.balance.attackRange || 2400;
    this.attackInterval = config.balance.attackInterval || 850;
    this.lastAttackTime = Date.now() + Math.random() * 500;
    this.nextPassiveShotDelay = 2500 + Math.random() * 1000;

    this.level = 1;
    this.xp = 0;
    this.kills = 0;
    this.assists = 0;
    this.damageContributors = new Map();
    this.isAlive = true;

    // Góc quay thân xe và nòng pháo
    this.facingAngle = team === "LEFT" ? 0 : Math.PI;
    this.turretAngle = this.facingAngle;
    this.manualAimTimer = 0;

    // Avatar cache
    if (typeof window !== "undefined" && window.avatarManager) {
      this.avatar = window.avatarManager.getAvatar(this.name, this.color, avatarUrl);
    } else {
      this.avatar = null;
    }

    this.pulseAngle = Math.random() * Math.PI * 2;
    this.config = config;

    // Vật lý bồng bềnh Diep.io
    this.friction = 0.92;
    this.hoverSpeed = 0.35 + Math.random() * 0.25;
    this.hoverSeed = Math.random() * 100;
    this._targetResult = { target: null, targetDistSq: Infinity };
    this._cachedTierData = null;

    // Cơ chế Vua của Phe & Titan Boss
    this.isTeamKing = false;
    this.isTitanBoss = false;
    this.bossNovaTimer = 0;

    // Hiệu ứng thi triển kỹ năng
    this.castAuraTimer = 0;
    this.castAuraMax = 550;
    this.castAuraColor = null;
    this.castAuraRuneAngle = 0;
    this.castScale = 1.0;

    // Hàng đợi tim thời gian thực
    this.likeQueue = 0;
    this.likeFireInterval = 65;
    this.lastLikeFireTime = 0;

    // Hệ thống tiến hóa Class & Nhánh
    this.classType = "basic";
    this.canEvolve = false;
    this.canEvolveToTier3 = false;
    this.tier3Branch = null;
    this.rageUnlocked = false;
    this.rageMeter = 0;
    this.rageMax = 100;
    this.ultimateReady = false;

    // Trạng thái Gatling Gunner & Blade Skirmisher
    this.gatlingHeatStacks = 0;
    this.gatlingConsecutiveHits = 0;
    this.gatlingLastHitTime = 0;
    this.overdriveActive = false;
    this.overdriveTimer = 0;
    this.overdriveCdTimer = 0;
    this.gatlingUltActive = false;
    this.gatlingUltTimer = 0;

    this.isDashing = false;
    this.dashInvincible = false;
    this.dashTimer = 0;
    this.dashBonusWindowTimer = 0;
    this.dashCdTimer = 0;
    this.afterimages = [];

    this.damageReduction = 0;
    this.healAuraTimer = 0;
    this.flashWhiteTimer = 0;
    this.hitStopTimer = 0;

    // Hệ thống trạng thái Buff / Debuff
    this.statuses = new Map();

    // Cache mục tiêu chiến đấu
    this._cachedTarget = null;
    this._targetCacheTimer = Math.random() * 150;
  }

  // Kích hoạt hiệu ứng thi triển skill khi dùng gift
  triggerCastAnimation(type = "generic", color = null, duration = null, donorName = "", avatar = null) {
    const isRose = (type === "rose");
    const isHeart = (type === "finger_heart" || type === "heart");
    const isFingers = (type === "divine_fingers");
    const isGlasses = (type === "sunglasses");
    const dur = duration || (isRose ? 1000 : (isHeart ? 1200 : (isFingers ? 1400 : (isGlasses ? 1200 : 1600))));
    this.castAuraTimer = dur;
    this.castAuraMax = dur;
    this.castType = type;
    this.castAuraColor = color || (isRose ? "#fb7185" : (isHeart ? "#f43f5e" : (isFingers ? "#a855f7" : (isGlasses ? "#f59e0b" : (type === "bracelet" ? "#06b6d4" : this.color)))));
    this.castScale = isRose ? 1.15 : (isHeart ? 1.25 : (isFingers ? 1.3 : (isGlasses ? 1.35 : 1.42)));
    this.castDonorName = donorName || this.name;
    this.castDonorAvatar = avatar || this.avatar;
  }

  // Tên phân hạng tiến hóa xe tăng
  getClassName() {
    if (this.isTitanBoss) return "TITAN BOSS";
    if (this.tier3Branch === "gatling_gunner") return "GATLING GUNNER";
    if (this.tier3Branch === "blade_skirmisher") return "BLADE SKIRMISHER";
    if (this.classType === "striker" || this.classType === "twin") return "STRIKER";
    if (this.classType === "tanker") return "TANKER";
    if (this.classType === "sniper") return "SNIPER";
    if (this.classType === "support") return "SUPPORT";
    if (this.classType === "destroyer") return "DESTROYER";
    if (this.level >= 10) return "Overlord";
    if (this.level >= 7) return "Destroyer";
    if (this.level >= 5) return "Triplet";
    if (this.level >= 3) return "Twin";
    return "";
  }
}

// ============================================================================
// TỰ ĐỘNG NẠP VÀ KẾT HỢP CÁC PHÂN HỆ UNIT (UNIVERSAL DUAL-ENVIRONMENT MOUNT)
// ============================================================================
(function autoMountUnitSubmodules() {
  // 1. Môi trường Node.js (CommonJS, REPL, hoặc VM context)
  let fsModule = null;
  let pathModule = null;

  if (typeof require !== "undefined") {
    try {
      pathModule = require("path");
      fsModule = require("fs");
    } catch (e) {}
  }
  if (!fsModule && typeof process !== "undefined" && typeof process.getBuiltinModule === "function") {
    try {
      fsModule = process.getBuiltinModule("fs");
      pathModule = process.getBuiltinModule("path");
    } catch (e) {}
  }

  if (fsModule && pathModule) {
    try {
      const candidates = [
        typeof __dirname !== "undefined" ? pathModule.resolve(__dirname, "../unit") : null,
        typeof __dirname !== "undefined" ? pathModule.resolve(__dirname, "js/unit") : null,
        typeof __dirname !== "undefined" ? pathModule.resolve(__dirname, "../js/unit") : null,
        typeof process !== "undefined" && process.cwd ? pathModule.resolve(process.cwd(), "js/unit") : null
      ].filter(Boolean);

      let unitDir = null;
      for (const cand of candidates) {
        if (fsModule.existsSync(pathModule.resolve(cand, "unit-targeting.js"))) {
          unitDir = cand;
          break;
        }
      }

      if (unitDir) {
        const subFiles = [
          "unit-targeting.js",
          "unit-progression.js",
          "unit-combat.js",
          "unit-weapons.js",
          "unit-statuses.js",
          "unit-movement.js",
          "unit-renderer.js"
        ];

        for (const file of subFiles) {
          const fullPath = pathModule.resolve(unitDir, file);
          let loaded = false;
          if (typeof require === "function") {
            try {
              const mod = require(fullPath);
              if (mod) {
                Object.assign(Unit.prototype, mod);
                loaded = true;
              }
            } catch (err) {}
          }
          if (!loaded) {
            const code = fsModule.readFileSync(fullPath, "utf8");
            const fn = new Function("window", "global", "module", "exports", "Unit", code);
            const mockModule = { exports: {} };
            fn(typeof window !== "undefined" ? window : global, typeof global !== "undefined" ? global : window, mockModule, mockModule.exports, Unit);
            if (mockModule.exports) Object.assign(Unit.prototype, mockModule.exports);
          }
        }
      }
    } catch (e) {
      console.error("Unit submodule auto-mount error:", e);
    }
  }

  // 2. Môi trường Trình duyệt (Window Globals qua thẻ script)
  if (typeof window !== "undefined") {
    if (window.UnitTargeting) Object.assign(Unit.prototype, window.UnitTargeting);
    if (window.UnitProgression) Object.assign(Unit.prototype, window.UnitProgression);
    if (window.UnitCombat) Object.assign(Unit.prototype, window.UnitCombat);
    if (window.UnitWeapons) Object.assign(Unit.prototype, window.UnitWeapons);
    if (window.UnitStatuses) Object.assign(Unit.prototype, window.UnitStatuses);
    if (window.UnitMovement) Object.assign(Unit.prototype, window.UnitMovement);
    if (window.UnitRenderer) Object.assign(Unit.prototype, window.UnitRenderer);
  }
})();

if (typeof window !== "undefined") window.Unit = Unit;
if (typeof global !== "undefined") global.Unit = Unit;
if (typeof module !== "undefined" && module.exports) module.exports = { Unit };
