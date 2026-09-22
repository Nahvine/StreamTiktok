/**
 * Automated Verification Script for Striker Class Implementation
 */

const assert = require("assert");

// 1. Load config
const TikTokGameConfig = require("../keybinds.config.js");
console.log("✔ Config loaded successfully.");

const strikerCfg = TikTokGameConfig.balance.classes.striker;
assert(strikerCfg, "Striker config must exist");
assert.strictEqual(strikerCfg.hpMultiplier, 0.85, "HP multiplier must be 0.85");
assert.strictEqual(strikerCfg.atkMultiplier, 0.78, "ATK multiplier must be 0.78");
assert.strictEqual(strikerCfg.attackCooldownMs, 442, "Cooldown must be 442ms");
assert.strictEqual(strikerCfg.speedMultiplier, 1.6, "Speed multiplier must be 1.6");
assert.strictEqual(strikerCfg.tier3.bladeSkirmisher.passive.percentHpPerHit, 0.02, "Blade passive must be 2% MaxHP");
console.log("✔ Phase 1 Config assertions passed.");

// 2. Load classes and mock environment
global.window = {
  fxManager: {
    spawnText: () => {},
    spawnShockwave: () => {},
    spawnExplosion: () => {},
    spawnParticle: () => {},
    triggerShake: () => {},
    spawnSpeechBubble: () => {}
  },
  soundEngine: {
    playLevelUp: () => {},
    playShoot: () => {},
    playLaserFire: () => {},
    playMegaNuke: () => {},
    playSwoosh: () => {},
    playShapePop: () => {}
  },
  avatarManager: {
    getAvatar: () => ({})
  },
  ProgressionSystem: {
    getBaseHp: () => 12500,
    getHpGainOnLevelUp: (hp) => Math.round(hp * 0.05),
    getAttackGainOnLevelUp: (atk) => Math.round(atk * 1.04),
    getXpNeeded: () => 1000
  }
};

const { GatlingGunner } = require("../js/classes/gatling-gunner.js");
const { BladeSkirmisher } = require("../js/classes/blade-skirmisher.js");
const { Bullet } = require("../js/core/bullet.js");
const { Unit } = require("../js/core/unit.js");

global.GatlingGunner = GatlingGunner;
global.BladeSkirmisher = BladeSkirmisher;
global.window.GatlingGunner = GatlingGunner;
global.window.BladeSkirmisher = BladeSkirmisher;

// 3. Test Unit instantiation & Striker Evolution (Tier 2)
const unit = new Unit("u1", "Player1", "LEFT", 100, 100, TikTokGameConfig);
assert.strictEqual(unit.classType, "basic");
unit.level = 15;
unit.evolveToClass("striker");
assert.strictEqual(unit.classType, "striker");
assert.strictEqual(unit.getClassName(), "STRIKER");
assert.strictEqual(unit.attackInterval, 442);
assert.strictEqual(unit.speed, 1.15 * 1.6);
assert.strictEqual(unit.canEvolveToTier3, false); // Level 15 cannot evolve to Tier 3 yet
console.log("✔ Phase 2 Tier 2 Striker Evolution passed.");

// 4. Test Tier 3 Evolution Unlock at Lv 45
unit.level = 44;
unit.onLevelUp();
assert.strictEqual(unit.level, 45);
assert.strictEqual(unit.canEvolveToTier3, true, "Unit at Lv 45 should have canEvolveToTier3 = true");
console.log("✔ Tier 3 unlock at Lv 45 passed.");

// 5. Test Gatling Gunner Sub-Branch
unit.evolveToBranch("gatling_gunner");
assert.strictEqual(unit.tier3Branch, "gatling_gunner");
assert.strictEqual(unit.getClassName(), "GATLING GUNNER");

// Heat Stack testing
for (let i = 0; i < 5; i++) {
  GatlingGunner.onHit(unit);
}
assert.strictEqual(unit.gatlingHeatStacks, 1, "5 hits should equal 1 stack");

const effInterval = GatlingGunner.getEffectiveAttackInterval(unit);
assert.strictEqual(effInterval, Math.round(442 * 0.95), "1 stack = -5% CD");

// Overdrive active
GatlingGunner.triggerOverdrive(unit);
assert.strictEqual(unit.overdriveActive, true);
const odInterval = GatlingGunner.getEffectiveAttackInterval(unit);
assert(odInterval < effInterval, "Overdrive should drastically reduce attack interval");
console.log("✔ Gatling Gunner Heat & Overdrive passed.");

// 6. Test Blade Skirmisher Sub-Branch & 2% MaxHP
const bladeUnit = new Unit("u2", "Player2", "LEFT", 100, 100, TikTokGameConfig);
bladeUnit.level = 45;
bladeUnit.evolveToClass("striker");
bladeUnit.evolveToBranch("blade_skirmisher");
assert.strictEqual(bladeUnit.tier3Branch, "blade_skirmisher");
assert.strictEqual(bladeUnit.getClassName(), "BLADE SKIRMISHER");

const dummyEnemy = new Unit("e1", "Enemy", "RIGHT", 200, 200, TikTokGameConfig);
dummyEnemy.maxHp = 10000;
dummyEnemy.hp = 10000;

const bonusDmg = BladeSkirmisher.calcDamage(bladeUnit, dummyEnemy);
assert.strictEqual(bonusDmg, 200, "2% of 10000 MaxHP should be 200 DMG");

// Strafe Dash
BladeSkirmisher.triggerStrafeDash(bladeUnit);
assert.strictEqual(bladeUnit.isDashing, true);
assert.strictEqual(bladeUnit.dashInvincible, true);

// While dashing, enemy attack deals 0 (DODGE)
const initialHp = bladeUnit.hp;
bladeUnit.takeDamage(500, dummyEnemy);
assert.strictEqual(bladeUnit.hp, initialHp, "While dashing, damage should be avoided");

// After dash bonus window
BladeSkirmisher.update(bladeUnit, 350); // Dash ended (300ms) but bonus window remains (800ms)
assert.strictEqual(bladeUnit.isDashing, false);
assert(bladeUnit.dashBonusWindowTimer > 0, "Bonus window should remain active");

const bonusDmgAfterDash = BladeSkirmisher.calcDamage(bladeUnit, dummyEnemy);
assert(bonusDmgAfterDash > 200, "Bonus window should add +25% ATK");
console.log("✔ Blade Skirmisher Passive & Dash passed.");

// 7. Test Tier 4 Rage System & Ultimate
bladeUnit.level = 75;
bladeUnit.onLevelUp();
assert.strictEqual(bladeUnit.rageUnlocked, true, "At Lv 75+, rage should be unlocked");

bladeUnit.gainRage(100);
assert.strictEqual(bladeUnit.rageMeter, 100);
assert.strictEqual(bladeUnit.ultimateReady, true);

// Unleash Blade Ultimate
BladeSkirmisher.triggerUltimate(bladeUnit, [dummyEnemy]);
assert.strictEqual(bladeUnit.ultimateReady, false);
assert.strictEqual(bladeUnit.rageMeter, 0);
console.log("✔ Tier 4 Rage & Ultimate system passed.");

console.log("\n=================================");
console.log("🎉 ALL STRIKER CLASS TESTS PASSED!");
console.log("=================================");
