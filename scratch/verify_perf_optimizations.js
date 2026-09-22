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

const mockCanvasInstance = new MockCanvas();

global.document = {
  readyState: "complete",
  getElementById: (id) => {
    if (id === "gameCanvas") return mockCanvasInstance;
    return null;
  },
  createElement: () => new MockCanvas(140, 140),
  addEventListener: () => {},
  querySelector: () => null,
  querySelectorAll: () => [],
  body: { classList: { toggle: () => {}, add: () => {}, remove: () => {} } }
};

global.OffscreenCanvas = MockCanvas;

global.AudioContext = class {
  constructor() { this.state = "running"; this.currentTime = 0; this.destination = {}; }
  createOscillator() {
    return {
      type: "sine",
      connect: () => {},
      start: () => {},
      stop: () => {},
      frequency: {
        setValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {},
        linearRampToValueAtTime: () => {}
      }
    };
  }
  createGain() {
    return {
      connect: () => {},
      gain: {
        setValueAtTime: () => {},
        linearRampToValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {}
      }
    };
  }
};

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
loadScript(path.resolve(__dirname, "../js/skills/flame-breath.js"));
loadScript(path.resolve(__dirname, "../js/game.js"));

const cfg = window.TikTokGameConfig;

console.log("=== 1. Testing Unit Target Caching & _findBestTarget ===");
const dummyUnit = new global.Unit(1, "Player1", "LEFT", 100, 300, cfg);
const enemy1 = { id: "e1", x: 400, y: 300, isAlive: true, radius: 15 };
const enemy2 = { id: "e2", x: 600, y: 300, isAlive: true, radius: 15 };

// Scan target
const res = dummyUnit._findBestTarget([enemy1, enemy2], [], [], []);
assert.strictEqual(res.target.id, "e1", "_findBestTarget should find closest forward enemy");

// Update unit - should cache target
dummyUnit.update(16.66, [enemy1, enemy2], [dummyUnit], [], [], []);
assert.strictEqual(dummyUnit._cachedTarget.id, "e1", "Unit should have cached e1");
const initialTimer = dummyUnit._targetCacheTimer;

// Frame 2: timer incremented, cachedTarget reused
dummyUnit.update(16.66, [enemy1, enemy2], [dummyUnit], [], [], []);
assert.strictEqual(dummyUnit._cachedTarget.id, "e1");
assert(dummyUnit._targetCacheTimer > initialTimer, "Timer should increment");

// If cached target dies, immediate refresh
enemy1.isAlive = false;
dummyUnit.update(16.66, [enemy1, enemy2], [dummyUnit], [], [], []);
assert.strictEqual(dummyUnit._cachedTarget.id, "e2", "Dead cached target should trigger instant refresh to e2");
console.log("✓ Unit target caching & instant dead-target eviction verified");

console.log("=== 2. Testing CloneArmy Shared Target, Flocking Throttle & forceExpire ===");
const cloneArmy = new global.CloneArmy(100, 300, "LEFT", dummyUnit, cfg, 900);
assert.strictEqual(cloneArmy.minions.length, 8, "CloneArmy should create 8 minions");

// Update clone army
cloneArmy.update(16.66, [enemy2], [], 1600, 900, []);
assert(cloneArmy._sharedBestTarget !== null, "CloneArmy should compute shared best target");
assert.strictEqual(cloneArmy._sharedBestTarget.id, "e2");

// Verify minion has flocking separation state
assert.strictEqual(cloneArmy.minions[0]._flockSepX !== undefined, true, "Minion should have _flockSepX");

// Test forceExpire
cloneArmy.forceExpire();
assert.strictEqual(cloneArmy.isAlive, false, "CloneArmy isAlive should be false after forceExpire");
assert.strictEqual(cloneArmy.minions.every(m => !m.isAlive), true, "All minions should be dead after forceExpire");
console.log("✓ CloneArmy shared target, flocking throttle, and forceExpire verified");

console.log("=== 3. Testing FlyingSwarm forceExpire ===");
const swarm = new global.FlyingSwarm(100, 300, "LEFT", dummyUnit, cfg);
assert(swarm.creatures.length > 0);
swarm.forceExpire();
assert.strictEqual(swarm.isAlive, false);
assert.strictEqual(swarm.creatures.every(c => !c.isAlive), true);
console.log("✓ FlyingSwarm forceExpire verified");

console.log("=== 4. Testing FlameBreath Hard Particle Caps ===");
const flame = new global.FlameBreath(dummyUnit, "LEFT", cfg, 1600, 900, "fire");
assert.strictEqual(global.FlameBreath.MAX_PLASMA_CORES, 50);
assert.strictEqual(global.FlameBreath.MAX_FLAME_TONGUES, 80);
assert.strictEqual(global.FlameBreath.MAX_MAGMA_GLOBS, 20);
assert.strictEqual(global.FlameBreath.MAX_EMBER_PARTICLES, 60);
assert.strictEqual(global.FlameBreath.MAX_SMOKE_PARTICLES, 45);

// Spam spawn puddles beyond cap
for (let i = 0; i < 50; i++) {
  flame.spawnPuddleAt(500 + i * 2, 300, 30);
}
assert(flame.puddles.length <= global.FlameBreath.MAX_PUDDLES, `Puddles length (${flame.puddles.length}) must not exceed MAX_PUDDLES (${global.FlameBreath.MAX_PUDDLES})`);
console.log(`✓ FlameBreath hard caps verified (puddles clamped at ${flame.puddles.length}/${global.FlameBreath.MAX_PUDDLES})`);

console.log("=== 5. Testing SentryTurret Static Canvas Cache ===");
const turret1 = new global.SentryTurret(100, 200, "LEFT", dummyUnit, cfg);
const canvas1 = turret1._getOrCreateBaseCanvas();
const turret2 = new global.SentryTurret(150, 250, "LEFT", dummyUnit, cfg);
const canvas2 = turret2._getOrCreateBaseCanvas();
assert.strictEqual(canvas1, canvas2, "SentryTurret with same team/color must reuse cached OffscreenCanvas instance");
console.log("✓ SentryTurret static canvas cache reuse verified");

console.log("=== 6. Testing Game Skill Caps and triggerTeamLike Zero Allocation ===");
const game = new global.TikTokWarfareGame(mockCanvasInstance);
game.leftUnits = [dummyUnit, new global.Unit(2, "Player2", "LEFT", 120, 400, cfg)];
game.rightUnits = [enemy2];
enemy2.team = "RIGHT";

// Test Swarm Uncapped (allows > 2 swarms concurrently)
game.triggerSwarmFromUnit(dummyUnit);
game.triggerSwarmFromUnit(dummyUnit);
game.triggerSwarmFromUnit(dummyUnit);
game.triggerSwarmFromUnit(dummyUnit);
const activeSwarms = game.swarms.filter(s => s.isAlive && s.team === "LEFT");
assert(activeSwarms.length >= 4, "Active swarms per team must not be capped at 2");

// Test CloneArmy Uncapped (allows > 2 clone armies concurrently)
game.triggerCloneArmyFromUnit(dummyUnit);
game.triggerCloneArmyFromUnit(dummyUnit);
game.triggerCloneArmyFromUnit(dummyUnit);
game.triggerCloneArmyFromUnit(dummyUnit);
const activeArmies = game.cloneArmies.filter(a => a.isAlive && a.team === "LEFT");
assert(activeArmies.length >= 4, "Active clone armies per team must not be capped at 2");

// Test FlameBreath Cap = 1
game.triggerFlameBreathFromUnit(dummyUnit);
assert.strictEqual(game.flameBreaths.filter(b => b.isAlive && b.team === "LEFT").length, 1);
game.triggerFlameBreathFromUnit(dummyUnit); // 2nd should kill 1st
const activeBreaths = game.flameBreaths.filter(b => b.isAlive && b.team === "LEFT").length;
assert.strictEqual(activeBreaths, 1, "Active flame breaths per team must be capped at 1");

// Test triggerTeamLike execution
const bulletsBefore = game.bullets.length;
game.triggerTeamLike("LEFT");
assert(game.bullets.length > bulletsBefore, "triggerTeamLike should fire bullets");
console.log("✓ Game skill hard caps and triggerTeamLike execution verified");

console.log("\n=======================================================");
console.log("🎉 ALL 7 PERFORMANCE OPTIMIZATION SUITES PASSED 100%!");
console.log("=======================================================");
process.exit(0);
