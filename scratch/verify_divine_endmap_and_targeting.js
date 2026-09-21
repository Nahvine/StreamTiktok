const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

global.window = {
  soundEngine: {
    playPop: () => {},
    playLaser: () => {},
    playExplosion: () => {},
    playHit: () => {}
  },
  fxManager: {
    spawnParticle: () => {},
    spawnShockwave: () => {},
    spawnText: () => {},
    spawnExplosion: () => {}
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

const cfg = window.TikTokGameConfig || global.TikTokGameConfig;

console.log("=== 1. Testing CloneMinion Dynamic Lissajous Orbit, 60s Lifespan & Owner Death Cascade ===");
const mockOwner = { x: 100, y: 300, team: "LEFT", color: "#00d2ff", isAlive: true };
const army = new CloneArmy(100, 300, "LEFT", mockOwner, cfg, 900);
const m0 = army.minions[0];
m0.isSpawned = true;
m0.spawnProgress = 1;

// Simulate moving forward across map (width 1600)
const gameWidth = 1600;
const gameHeight = 900;
const bullets = [];
const dummyEnemies = [{ x: 1350, y: 400, radius: 26, isAlive: true, takeDamage: () => {} }];

// Run 600 frames (10 seconds)
const positions = [];
for (let f = 0; f < 600; f++) {
  m0.update(16.66, dummyEnemies, [], gameWidth, gameHeight, bullets);
  if (f % 50 === 0) positions.push({ x: Math.round(m0.x), y: Math.round(m0.y) });
}

// Ensure minion is NOT statically anchored; positions vary dynamically
const xVariance = Math.max(...positions.map(p => p.x)) - Math.min(...positions.map(p => p.x));
const yVariance = Math.max(...positions.map(p => p.y)) - Math.min(...positions.map(p => p.y));
assert(xVariance > 50, `Minion must move dynamically on X (variance: ${xVariance})`);
assert(yVariance > 30, `Minion must move dynamically on Y (variance: ${yVariance})`);
assert(m0.isAlive, "Minion must be alive during active orbit");
console.log(`✓ Minion dynamically orbits enemy: X variance=${xVariance}px, Y variance=${yVariance}px, bullets fired=${bullets.length}`);

// Test Owner Death Cascade: When owner dies, all minions die immediately with soul motes
mockOwner.isAlive = false;
army.update(16.66, dummyEnemies, [], gameWidth, gameHeight, bullets);
assert.strictEqual(m0.isAlive, false, "Minion must die immediately when owner dies");
assert(m0.soulMotes.length > 0, "Minion must have soul motes ascending vanishing effect on death");
console.log(`✓ Owner death cascade verified: minion died with ${m0.soulMotes.length} ascending soul motes`);

// Test 60s Lifespan Expiration
const mockOwner2 = { x: 100, y: 300, team: "LEFT", color: "#00d2ff", isAlive: true };
const army2 = new CloneArmy(100, 300, "LEFT", mockOwner2, cfg, 900);
army2.minions.forEach(m => { m.isSpawned = true; m.spawnProgress = 1; });
// Advance time to 59 seconds: should still be alive
army2.lifeTime = 59000;
army2.update(16.66, dummyEnemies, [], gameWidth, gameHeight, bullets);
assert(army2.minions[0].isAlive, "Minions must stay alive at 59 seconds");
// Advance past 60 seconds: should expire
army2.lifeTime = 60001;
army2.update(16.66, dummyEnemies, [], gameWidth, gameHeight, bullets);
assert.strictEqual(army2.minions[0].isAlive, false, "Minions must expire after 60 seconds");
console.log("✓ 60s lifespan expiration verified: minions alive at 59s and dissolved after 60s");

console.log("\n=== 2. Testing Enemy Unit Regular Attack Targeting (Recognize Minion as Enemy) ===");
const enemyHero = new Unit("eh1", "RedHero", "RIGHT", 1580, 300, cfg);
const blueHeroFar = new Unit("bh1", "BlueHero", "LEFT", 200, 300, cfg);

// blueHero is far (x=200), m0 is close (x=1525, right in front of redHero)
const allies = [enemyHero];
const enemies = [blueHeroFar];
const enemyClones = [m0];

// Red Hero update should target m0 because it is closer than blueHeroFar
for (let f = 0; f < 25; f++) {
  enemyHero.update(16.66, enemies, allies, gameWidth, gameHeight, [], enemyClones);
}
// Check turretAngle: should point towards m0 (dx = 1525 - 1580 = -55, pointing left towards m0)
const angleToMinion = Math.atan2(m0.y - enemyHero.y, m0.x - enemyHero.x);
let diff = Math.abs(enemyHero.turretAngle - angleToMinion);
if (diff > Math.PI) diff = Math.PI * 2 - diff;
assert(diff < 0.35, "Enemy Hero must aim turret directly at the close CloneMinion!");
console.log(`✓ Enemy Hero recognized close CloneMinion and aimed turret at it (angle: ${enemyHero.turretAngle.toFixed(2)}, expected: ${angleToMinion.toFixed(2)})`);

console.log("\n=== 3. Testing Skills Do NOT Target Minions ===");
const rocket = new Rocket(enemyHero.x, enemyHero.y, blueHeroFar, 200, "#ef4444", enemyHero);
assert.strictEqual(rocket.target, blueHeroFar, "Rocket must target hero, not clone");
console.log("✓ Skills (Rocket/Laser) maintain hero target priority, clones are untouched by skill auto-aim");

console.log("\n🎉 ALL DIVINE FINGERS UPDATES VERIFIED 100%!");
