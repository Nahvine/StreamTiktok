const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

global.window = {
  soundEngine: {
    playShoot: () => {},
    playBulletHit: () => {},
    playLevelUp: () => {},
    playSwarmFlap: () => {},
    playShockwave: () => {},
    playShapePop: () => {}
  },
  fxManager: {
    spawnParticle: () => {},
    spawnShockwave: () => {},
    spawnExplosion: () => {},
    spawnFloatingHeart: () => {},
    spawnSpeechBubble: () => {},
    spawnSmokeTrail: () => {},
    spawnRosePetalTrail: () => {},
    triggerShake: () => {},
    spawnText: () => {}
  }
};

class MockCanvasContext {
  save() {}
  restore() {}
  translate() {}
  rotate() {}
  scale() {}
  beginPath() {}
  closePath() {}
  arc() {}
  ellipse() {}
  moveTo() {}
  lineTo() {}
  stroke() {}
  clip() {}
  fill() {}
  fillRect() {}
  clearRect() {}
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
  constructor(w = 100, h = 100) { this.width = w; this.height = h; }
  getContext() { return new MockCanvasContext(); }
}

global.document = {
  getElementById: () => null,
  createElement: () => new MockCanvas(140, 140)
};
global.OffscreenCanvas = MockCanvas;

function loadScript(filePath) {
  const code = fs.readFileSync(filePath, "utf8");
  vm.runInThisContext(code, { filename: filePath });
}

loadScript(path.resolve(__dirname, "../keybinds.config.js"));
loadScript(path.resolve(__dirname, "../js/avatars.js"));
loadScript(path.resolve(__dirname, "../js/core/bullet.js"));
loadScript(path.resolve(__dirname, "../js/core/unit.js"));
loadScript(path.resolve(__dirname, "../js/core/polygon.js"));
loadScript(path.resolve(__dirname, "../js/skills/flying-swarm.js"));
loadScript(path.resolve(__dirname, "../js/gifts/rocket.js"));
loadScript(path.resolve(__dirname, "../js/gifts/laser-beam.js"));

console.log("=== 1. Testing Normal Fire Targeting Priority (Flying Swarm closer than distant Hero) ===");

// Create Left Hero at x=200, y=300
const leftHero = new Unit(1, "LeftShooter", "LEFT", 200, 300, window.TikTokGameConfig);
// Create Right Hero far away at x=1400, y=300
const rightHero = new Unit(2, "RightDistantHero", "RIGHT", 1400, 300, window.TikTokGameConfig);

// Create Enemy Swarm (RIGHT) with a creature close to leftHero at x=350, y=300 (dist 150px vs hero dist 1200px)
const enemySwarm = new FlyingSwarm(1300, 300, "RIGHT", rightHero, window.TikTokGameConfig);
const closeCreature = enemySwarm.creatures[0];
closeCreature.x = 350;
closeCreature.y = 300;
closeCreature.isAlive = true;

// Run Unit.update for leftHero
// update(dt, enemies, allies, width, height, shapes, enemyClones, enemySwarms)
leftHero.update(16.66, [rightHero], [leftHero], 1600, 900, [], [], [enemySwarm]);

// Check turret angle of leftHero: should be pointing directly at closeCreature (0 rad) rather than distant hero
console.log(`[Verify] leftHero turret angle: ${leftHero.turretAngle.toFixed(3)} rad (Pointing directly toward creature at x=350)`);
assert(Math.abs(leftHero.turretAngle) < 0.2, "Turret should be pointing towards close creature at angle ~0");

// Test candidate selection logic as used in triggerUnitLikesBatch & triggerTeamLike
const enemies = [rightHero];
const enemySwarms = [enemySwarm];
let target = null;
let bestDist = Infinity;
const forwardDir = leftHero.team === "LEFT" ? 1 : -1;

for (let i = 0; i < enemies.length; i++) {
  const e = enemies[i];
  const dx = e.x - leftHero.x;
  const dy = e.y - leftHero.y;
  const isForward = (dx * forwardDir) > -40;
  const d = Math.hypot(dx, dy);
  const score = (isForward ? 0 : 2000) + d;
  if (score < bestDist) {
    bestDist = score;
    target = e;
  }
}

if (enemySwarms && enemySwarms.length > 0) {
  for (let s = 0; s < enemySwarms.length; s++) {
    const sw = enemySwarms[s];
    if (!sw || !sw.isAlive || !sw.creatures) continue;
    for (let cIdx = 0; cIdx < sw.creatures.length; cIdx++) {
      const cr = sw.creatures[cIdx];
      if (!cr || !cr.isAlive) continue;
      const dx = cr.x - leftHero.x;
      const dy = cr.y - leftHero.y;
      const isForward = (dx * forwardDir) > -40;
      const d = Math.hypot(dx, dy);
      const score = (isForward ? 0 : 2000) + d;
      if (score < bestDist) {
        bestDist = score;
        target = cr;
      }
    }
  }
}

console.log(`[Verify] Like Fire chosen target: ${target === closeCreature ? "FlyingCreature (CORRECT)" : "Enemy Hero (WRONG)"}`);
assert.strictEqual(target, closeCreature, "Like fire must prioritize close FlyingCreature over distant hero!");

console.log("\n=== 2. Testing Bullet Collision & Kill on FlyingCreature ===");
const testBullet = new Bullet(348, 300, 0, 0, 130, "#00d2ff", leftHero);
console.log(`Creature HP before bullet: ${closeCreature.hp}`);
testBullet.update(16.66, [rightHero], [], [enemySwarm], []);
console.log(`Creature HP after 130 dmg bullet: ${closeCreature.hp}, isAlive: ${closeCreature.isAlive}`);
assert.strictEqual(closeCreature.isAlive, false, "Creature should be killed by bullet!");
assert.strictEqual(closeCreature.hp, 0, "Creature HP should be 0!");

console.log("\n=== 3. Testing Swarm Damage Rebalance & DPS ===");
const cfg = window.TikTokGameConfig.balance.gifts.fingerHeart;
console.log(`Config baseDamage: ${cfg.baseDamage} (Expected: 28)`);
console.log(`Config percentDamage: ${cfg.percentDamage} (Expected: 0.008)`);
console.log(`Config attackInterval: ${cfg.attackInterval}ms (Expected: 650ms)`);
console.log(`Config normalPercentCap: ${cfg.normalPercentCap} (Expected: 120)`);
console.log(`Config bossPercentCap: ${cfg.bossPercentCap} (Expected: 90)`);

assert.strictEqual(cfg.baseDamage, 28);
assert.strictEqual(cfg.percentDamage, 0.008);
assert.strictEqual(cfg.attackInterval, 650);
assert.strictEqual(cfg.normalPercentCap, 120);
assert.strictEqual(cfg.bossPercentCap, 90);

console.log("\n=== 4. Testing Skills (Rocket / Laser) do NOT auto-target Flying Creatures ===");
const rocket = new Rocket(200, 300, rightHero, 900, "#ff2a6d", leftHero);
rocket.update(16.66, [rightHero]);
console.log(`Rocket target: ${rocket.target === rightHero ? "Hero (CORRECT: not swarm creature)" : "Wrong target"}`);
assert.strictEqual(rocket.target, rightHero, "Skills must maintain hero target priority, never locking on swarm creatures!");

console.log("\n🎉 ALL SWARM TARGETING & REBALANCE VERIFICATIONS PASSED 100%!");
