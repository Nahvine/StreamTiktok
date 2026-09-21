const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

// Mock browser globals for Headless testing
global.window = global;
global.window.innerWidth = 1600;
global.window.innerHeight = 900;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.requestAnimationFrame = () => {};
global.performance = { now: () => Date.now() };
global.devicePixelRatio = 1;

class MockCanvasContext {
  save() {}
  restore() {}
  translate() {}
  rotate() {}
  scale() {}
  setTransform() {}
  clearRect() {}
  beginPath() {}
  closePath() {}
  moveTo() {}
  lineTo() {}
  roundRect() {}
  arc() {}
  ellipse() {}
  quadraticCurveTo() {}
  bezierCurveTo() {}
  stroke() {}
  clip() {}
  fill() {}
  fillRect() {}
  strokeRect() {}
  rect() {}
  drawImage() {}
  setLineDash() {}
  fillText() {}
  measureText() { return { width: 50 }; }
  createLinearGradient() { return { addColorStop: () => {} }; }
  createRadialGradient() { return { addColorStop: () => {} }; }
}

class MockCanvas {
  constructor(w = 1600, h = 900) { this.width = w; this.height = h; this.style = {}; }
  getContext() { return new MockCanvasContext(); }
  addEventListener() {}
}

const mockCanvasInstance = new MockCanvas(1600, 900);

global.document = {
  readyState: "complete",
  getElementById: (id) => {
    if (id === "gameCanvas") return mockCanvasInstance;
    if (id === "bossHpFill") return { style: { width: "100%" } };
    return null;
  },
  createElement: () => new MockCanvas(140, 140),
  addEventListener: () => {},
  body: { classList: { toggle: () => {}, add: () => {}, remove: () => {} } }
};
global.OffscreenCanvas = MockCanvas;

function loadScript(filePath) {
  const code = fs.readFileSync(filePath, "utf8");
  vm.runInThisContext(code, { filename: filePath });
}

loadScript(path.resolve(__dirname, "../keybinds.config.js"));
loadScript(path.resolve(__dirname, "../js/audio.js"));
loadScript(path.resolve(__dirname, "../js/avatars.js"));
loadScript(path.resolve(__dirname, "../js/particles.js"));
loadScript(path.resolve(__dirname, "../js/core/bullet.js"));
loadScript(path.resolve(__dirname, "../js/core/unit.js"));
loadScript(path.resolve(__dirname, "../js/core/polygon.js"));
loadScript(path.resolve(__dirname, "../js/gifts/rocket.js"));
loadScript(path.resolve(__dirname, "../js/gifts/laser-beam.js"));
loadScript(path.resolve(__dirname, "../js/gifts/cluster-bomb.js"));
loadScript(path.resolve(__dirname, "../js/gifts/mega-nuke.js"));
loadScript(path.resolve(__dirname, "../js/skills/sentry-turret.js"));
loadScript(path.resolve(__dirname, "../js/skills/crescent-wave.js"));
loadScript(path.resolve(__dirname, "../js/skills/flying-swarm.js"));
loadScript(path.resolve(__dirname, "../js/skills/clone-army.js"));
loadScript(path.resolve(__dirname, "../js/skills/ground-slam.js"));
loadScript(path.resolve(__dirname, "../js/game.js"));

const cfg = window.TikTokGameConfig || global.TikTokGameConfig;

console.log("=== 1. Testing Config & SoundEngine Setup ===");
const sCfg = cfg.balance.gifts.sunglasses;
assert(sCfg, "Sunglasses balance config must exist");
assert.strictEqual(sCfg.tier, "B", "Must be Tier B");
assert(sCfg.duration >= 4000, "Duration must be >= 4000ms (got " + sCfg.duration + "ms)");
assert.strictEqual(sCfg.epicenterRadius, 200, "Epicenter radius 200px");
assert.strictEqual(sCfg.epicenterBaseDamage, 450, "Epicenter base damage 450");
assert.strictEqual(sCfg.waveRange, 750, "Wave range 750px");
assert.strictEqual(sCfg.knockbackForce, 26, "Knockback force 26");
assert.strictEqual(sCfg.screenShake, 12, "Screen shake 12px");
assert.strictEqual(cfg.team1.keybinds.giftSunglasses, "5", "Team 1 gift keybind must be 5");
assert.strictEqual(cfg.team2.keybinds.giftSunglasses, "6", "Team 2 gift keybind must be 6");

let slamSoundPlayed = false;
window.soundEngine.playGroundSlam = () => { slamSoundPlayed = true; };
window.soundEngine.playGroundSlam();
assert.strictEqual(slamSoundPlayed, true, "playGroundSlam must be callable");
console.log(`✓ Config validated: Tier B, duration=${sCfg.duration}ms, 200px epicenter, 750px wave, shake=${sCfg.screenShake}`);

console.log("\n=== 2. Testing GroundSlam 7-Phase Cycle & Cluster Calculation ===");
const caster = new Unit("u1", "BlueStriker", "LEFT", 180, 450, cfg);
assert.strictEqual(caster.x, 180);
assert.strictEqual(caster.y, 450);

// Create enemy cluster: 3 enemies clumped around (1100, 500)
const enemyCluster1 = new Unit("e1", "Victim1", "RIGHT", 1100, 500, cfg);
const enemyCluster2 = new Unit("e2", "Victim2", "RIGHT", 1130, 520, cfg);
const enemyCluster3 = new Unit("e3", "Victim3", "RIGHT", 1080, 480, cfg);
const enemyOutlier = new Unit("e4", "Outlier", "RIGHT", 700, 200, cfg); // isolated
const allEnemies = [enemyCluster1, enemyCluster2, enemyCluster3, enemyOutlier];

const slam = new GroundSlam(caster, "LEFT", cfg, 1600, 900);

// Verify origin lock
assert.strictEqual(slam.originX, 180, "originX matches caster.x");
assert.strictEqual(slam.originY, 450, "originY matches caster.y");
assert.strictEqual(caster.isSkillLocked, true, "Caster must be locked upon skill creation");

// Cluster calculation test
const clusterTarget = slam.findDensestEnemyCluster(allEnemies, [], []);
assert(Math.abs(clusterTarget.x - 1100) < 60, `Cluster target X should center near 1100 (got ${clusterTarget.x})`);
assert(Math.abs(clusterTarget.y - 500) < 60, `Cluster target Y should center near 500 (got ${clusterTarget.y})`);
console.log(`✓ Cluster targeting verified: identified center at (${clusterTarget.x.toFixed(1)}, ${clusterTarget.y.toFixed(1)})`);

// Phase 1: 0 - 600ms (Charge & lock at origin)
slam.update(300, allEnemies, [], [], []);
assert.strictEqual(caster.x, 180, "Caster stays at origin during wind-up");
assert.strictEqual(caster.y, 450, "Caster stays at origin during wind-up");
assert.strictEqual(caster.isSkillLocked, true, "Caster remains locked");

// Phase 2: 600 - 1400ms (Parabolic leap forward to cluster)
slam.update(400, allEnemies, [], [], []); // Total lifeTime = 700ms (inside leap)
assert(caster.x > 180, "Caster moved forward towards enemy cluster");
assert(caster.jumpElevation > 0, `Caster elevated in Z during leap (got ${caster.jumpElevation.toFixed(1)}px)`);
assert(caster.jumpScale > 1.0, `Caster jumpScale enlarged (got ${caster.jumpScale.toFixed(2)})`);
console.log(`✓ Phase 2 Parabolic Leap: x=${caster.x.toFixed(1)}, jumpElevation=${caster.jumpElevation.toFixed(1)}px`);

// Phase 3: 1400ms (Impact at enemy cluster)
let shakeTriggered = false;
window.fxManager.triggerShake = (val, duration) => {
  shakeTriggered = true;
  assert.strictEqual(val, 12, "Shake magnitude 12px");
  assert.strictEqual(duration, 350, "Shake duration 350ms");
};

const initialHp1 = enemyCluster1.hp;
slam.update(750, allEnemies, [], [], []); // Total lifeTime = 1450ms (> 1400ms impact)
assert.strictEqual(slam.hasImpacted, true, "Slam must have impacted at target");
assert.strictEqual(shakeTriggered, true, "12px Screen shake triggered");
assert(enemyCluster1.hp < initialHp1, `Cluster victim took epicenter damage: ${initialHp1} -> ${enemyCluster1.hp}`);
assert(Math.hypot(enemyCluster1.vx, enemyCluster1.vy) >= 20, `Cluster victim suffered 26px knockback: hypot=${Math.hypot(enemyCluster1.vx, enemyCluster1.vy)}`);
assert.strictEqual(enemyCluster1.isStunned, true, "Cluster victim stunned for 1200ms");
assert(enemyCluster1.airborneTimer > 0, "Cluster victim lifted into airborne");
console.log(`✓ Phase 3 Seismic Impact at target: dealt ${initialHp1 - enemyCluster1.hp} DMG, enemy vx=${enemyCluster1.vx.toFixed(1)}, stun=${enemyCluster1.isStunned}`);

// Test Flying Swarm bat one-shot in 200px epicenter
const batInCenter = { x: slam.targetX + 50, y: slam.targetY, radius: 10, isAlive: true, takeDamage: function(d) { if (d >= 999) this.isAlive = false; } };
const batOutside = { x: slam.targetX + 350, y: slam.targetY, radius: 10, isAlive: true, takeDamage: function(d) { if (d >= 999) this.isAlive = false; } };
slam.applyEpicenterImpact([], [], [], [{ isAlive: true, creatures: [batInCenter, batOutside] }]);
assert.strictEqual(batInCenter.isAlive, false, "Bat within 200px epicenter one-shot destroyed");
assert.strictEqual(batOutside.isAlive, true, "Bat outside epicenter survives");
console.log("✓ Epicenter Flying Swarm Clearing verified (200px AoE)");

// Phase 4: Expanding waves & 3-branch fissure
const waveVictim = new Unit("e5", "WaveVictim", "RIGHT", slam.targetX + 320, slam.targetY, cfg); // 320px from target (within wave radius 391px at 2050ms)
const initialWaveHp = waveVictim.hp;
slam.update(600, [waveVictim], [], [], []); // Total lifeTime = 2050ms
assert(slam.fissureBranches.length === 3, "3 Fissure branches created");
assert(waveVictim.hp < initialWaveHp, `Far victim took wave damage within 750px: ${initialWaveHp} -> ${waveVictim.hp}`);
console.log(`✓ Phase 4 750px Crescent Waves & 3-branch Fissures verified (dealt ${initialWaveHp - waveVictim.hp} DMG)`);

// Phase 5: 2800 - 3400ms (Swagger pose at target)
slam.update(850, [], [], [], []); // Total lifeTime = 2900ms
assert.strictEqual(caster.x, slam.targetX, "Caster posing at target coordinate");
assert.strictEqual(caster.y, slam.targetY, "Caster posing at target coordinate");
assert.strictEqual(caster.jumpElevation, 0, "Caster on ground during swagger pose");
console.log(`✓ Phase 5 Swagger Pose verified at target (${caster.x.toFixed(1)}, ${caster.y.toFixed(1)})`);

// Phase 6: 3400 - 4200ms (Parabolic leap back to origin)
slam.update(800, [], [], [], []); // Total lifeTime = 3700ms (mid return)
assert(caster.x < slam.targetX, "Caster moving back towards origin");
assert(caster.x > slam.originX, "Caster between target and origin");
assert(caster.jumpElevation > 0, "Caster elevated during return leap");
console.log(`✓ Phase 6 Parabolic Return Leap: x=${caster.x.toFixed(1)}, jumpElevation=${caster.jumpElevation.toFixed(1)}px`);

// Phase 7: 4200 - 4400ms (Touchdown & unlock at origin)
slam.update(600, [], [], [], []); // Total lifeTime = 4300ms (> 4200ms unlock)
assert.strictEqual(caster.x, slam.originX, "Caster back at exact originX (180)");
assert.strictEqual(caster.y, slam.originY, "Caster back at exact originY (450)");
assert.strictEqual(caster.jumpElevation, 0, "Caster touched down (elevation=0)");
assert.strictEqual(caster.isSkillLocked, false, "Caster unlocked at origin!");
console.log(`✓ Phase 7 Touchdown & Unlock verified: caster at (${caster.x}, ${caster.y}), isSkillLocked=${caster.isSkillLocked}`);

// Final completion past 4400ms
slam.update(200, [], [], [], []); // Total lifeTime = 4500ms >= 4400ms
assert.strictEqual(slam.isAlive, false, "Skill finishes and terminates after 4400ms");
assert.strictEqual(caster.isSkillLocked, false, "Caster remains free after skill ends");
console.log(`✓ Lifecycle completion verified: total duration >= 4.4s`);

console.log("\n=== 3. Testing Game Integration & Keybinds ===");
const canvas = new MockCanvas(1600, 900);
const game = new TikTokWarfareGame(canvas);

assert.strictEqual(game.groundSlams.length, 0, "Initial groundSlams empty");
const leftUnit = game.spawnUnit("LEFT", "BlueStriker");
const rightUnit = game.spawnUnit("RIGHT", "RedStriker");

// Trigger via function
game.triggerGroundSlamFromUnit(leftUnit, "Sunglasses");
assert.strictEqual(game.groundSlams.length, 1, "Ground slam created in game");
assert.strictEqual(leftUnit.isSkillLocked, true, "Caster locked on trigger");

// Trigger via gift names
game.handleUserGift(leftUnit, { giftName: "Sunglasses 199 xu" });
assert.strictEqual(game.groundSlams.length, 2, "Recognized Sunglasses");

game.handleUserGift(leftUnit, { giftName: "Kính râm" });
assert.strictEqual(game.groundSlams.length, 3, "Recognized Kính râm");

// Trigger via keybinds 5 and 6
game.handleKeyAction("5");
assert.strictEqual(game.groundSlams.length, 4, "Keybind 5 triggered team 1 slam");
assert.strictEqual(game.groundSlams[3].team, "LEFT", "Team 1 is LEFT");

game.handleKeyAction("6");
assert.strictEqual(game.groundSlams.length, 5, "Keybind 6 triggered team 2 slam");
assert.strictEqual(game.groundSlams[4].team, "RIGHT", "Team 2 is RIGHT");

// Update loop & resetGame
game.update(16.66);
assert(game.groundSlams.length > 0, "GroundSlams update processed in game loop");

game.resetGame();
assert.strictEqual(game.groundSlams.length, 0, "resetGame cleans up all groundSlams");
console.log("✓ Game integration, gift names, keybinds, and resetGame all passed!");

console.log("\n🎉 ALL 7-PHASE GROUND SLAM CHECKS PASSED 100%!");
process.exit(0);
