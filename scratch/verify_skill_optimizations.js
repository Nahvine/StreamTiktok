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
  createElement: () => ({
    width: 0,
    height: 0,
    getContext: () => new MockCanvasContext()
  }),
  body: { appendChild: () => {} }
};

class MockAudioContext {
  constructor() {
    this.currentTime = 0;
    this.sampleRate = 44100;
  }
  createOscillator() {
    return {
      type: "sine",
      frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {}, linearRampToValueAtTime: () => {} },
      connect: () => {},
      start: () => {},
      stop: () => {}
    };
  }
  createGain() {
    return {
      gain: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
      connect: () => {}
    };
  }
  createBuffer(channels, length, sampleRate) {
    return { getChannelData: () => new Float32Array(length) };
  }
  createBufferSource() {
    return { buffer: null, connect: () => {}, start: () => {}, stop: () => {} };
  }
}
global.AudioContext = MockAudioContext;
global.webkitAudioContext = MockAudioContext;
global.OffscreenCanvas = MockCanvas;

function loadScript(filePath) {
  const code = fs.readFileSync(filePath, "utf8");
  vm.runInThisContext(code, { filename: filePath });
}

loadScript(path.resolve(__dirname, "../keybinds.config.js"));
loadScript(path.resolve(__dirname, "../js/audio.js"));
loadScript(path.resolve(__dirname, "../js/avatars.js"));
loadScript(path.resolve(__dirname, "../js/particles.js"));
loadScript(path.resolve(__dirname, "../js/statuses/status-effect.js"));
loadScript(path.resolve(__dirname, "../js/statuses/burn-status.js"));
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
loadScript(path.resolve(__dirname, "../js/skills/static-zap.js"));
loadScript(path.resolve(__dirname, "../js/game.js"));

window.soundEngine = new SoundEngine();
window.fxManager = new FXManager();

console.log("=== 1. Testing FlameBreath cleanup & clone minion damage ===");
const cfg = window.TikTokGameConfig;
const caster = new Unit(1, "Caster", "LEFT", 100, 300, cfg);
const army = new CloneArmy(200, 300, "RIGHT", null, cfg, 900);
const enemyMinion = army.minions[0];
enemyMinion.isSpawned = true;
const initialHp = enemyMinion.hp;
const fb = new FlameBreath(caster, "LEFT", cfg, 1600, 900, "fire");

// Test cone sweep with flat clone minion array (leftClones/rightClones style)
fb.lifeTime = 1000;
fb.eruptionProgress = 1;
fb.sweepFlameCone([], [enemyMinion], []);
console.log("CloneMinion HP before/after flame cone:", initialHp, "->", enemyMinion.hp);
assert(enemyMinion.hp < initialHp, "CloneMinion must take damage from FlameBreath!");
console.log("✓ CloneMinion took damage successfully");

// Test cleanup
fb.puddleHitMap.set("test", 123);
fb.cleanup();
assert.strictEqual(fb.puddleHitMap.size, 0, "FlameBreath puddleHitMap must be cleared");
assert.strictEqual(fb.puddles.length, 0, "FlameBreath puddles must be emptied");
console.log("✓ FlameBreath.cleanup() cleared all internal maps and arrays");

console.log("\n=== 2. Testing SentryTurret target scan throttle ===");
const turret = new SentryTurret(300, 300, "LEFT", caster, cfg);
const enemy1 = new Unit(2, "Enemy1", "RIGHT", 400, 300, cfg);
const enemy2 = new Unit(3, "Enemy2", "RIGHT", 500, 300, cfg);
turret.update(16.66, [enemy1, enemy2], [], []);
assert.strictEqual(turret.target, enemy1, "SentryTurret should target nearest enemy1");
console.log("✓ SentryTurret acquired target:", turret.target.name);

// Verify target throttle: modify enemies array, short dt should not immediately rescan while target is alive
const enemyFar = new Unit(4, "EnemyFar", "RIGHT", 900, 300, cfg);
turret.update(16.66, [enemyFar], [], []);
assert.strictEqual(turret.target, enemy1, "SentryTurret must retain target while alive and dt < 250ms");
console.log("✓ SentryTurret scan throttled correctly");

console.log("\n=== 3. Testing StaticZap Swarm Search with for loop ===");
const swarm = new FlyingSwarm(350, 300, "RIGHT", enemy1, cfg);
const zap = new StaticZap(300, 300, caster, 100);
const zapTarget = zap.findTarget([], [], [swarm], []);
assert(zapTarget, "StaticZap must find creature in swarm");
console.log("✓ StaticZap target scan on swarms succeeded");

console.log("\n=== 4. Testing TikTokWarfareGame Eviction with 0 Allocation ===");
const game = new TikTokWarfareGame("gameCanvas");
const u1 = new Unit(5, "Tester", "LEFT", 100, 300, cfg);
game.units.push(u1);

// Spawn 3 swarms on LEFT team - oldest should expire
game.triggerSwarmFromUnit(u1);
game.triggerSwarmFromUnit(u1);
const firstSwarm = game.swarms[0];
game.triggerSwarmFromUnit(u1);
assert.strictEqual(firstSwarm.isAlive, false, "Oldest swarm must be expired on reaching limit 2");
console.log("✓ FlyingSwarm max 2 per team limit & eviction verified");

// Spawn 2 flame breaths on LEFT team - first one should be killed & cleaned up
game.triggerFlameBreathFromUnit(u1);
const firstFb = game.flameBreaths[0];
game.triggerFlameBreathFromUnit(u1);
assert.strictEqual(firstFb.isAlive, false, "Oldest flame breath must be killed");
assert.strictEqual(firstFb.flameHitMap.size, 0, "Oldest flame breath must be cleaned up");
console.log("✓ FlameBreath 1 per team limit & cleanup on eviction verified");

console.log("\n========================================================");
console.log("🎉 ALL SKILL OPTIMIZATION VERIFICATIONS PASSED 100%!");
console.log("========================================================");
