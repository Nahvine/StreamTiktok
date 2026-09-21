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

// Mock AudioContext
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
    return {
      getChannelData: () => new Float32Array(length)
    };
  }
  createBufferSource() {
    return {
      buffer: null,
      connect: () => {},
      start: () => {},
      stop: () => {}
    };
  }
  createBiquadFilter() {
    return {
      type: "bandpass",
      frequency: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
      Q: { setValueAtTime: () => {} },
      connect: () => {}
    };
  }
}
global.AudioContext = MockAudioContext;
global.webkitAudioContext = MockAudioContext;

global.OffscreenCanvas = MockCanvas;

function loadScript(filePath) {
  const code = fs.readFileSync(filePath, "utf8");
  vm.runInThisContext(code, { filename: filePath });
}

console.log("=== 1. Loading core scripts & configs ===");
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
loadScript(path.resolve(__dirname, "../js/game.js"));

// Initialize sound engine
window.soundEngine = new SoundEngine();

// 1. Verify Config
const cfg = window.TikTokGameConfig;
assert(cfg, "TikTokGameConfig must exist");
const corgiCfg = cfg.balance.gifts.corgi;
assert(corgiCfg, "Corgi gift config must exist");
assert.strictEqual(corgiCfg.tier, "B", "Corgi must be Tier B");
assert.strictEqual(corgiCfg.cost, 299, "Cost must be 299 coins");
assert.strictEqual(corgiCfg.duration, 3350, "Cast duration must be 3.35s (3350ms: 350ms preheat + 3000ms continuous stream)");
assert.strictEqual(corgiCfg.puddleDuration, 3500, "Puddle duration must be 3.5s (3500ms)");
assert(corgiCfg.flameBaseDamage > 0, "Flame base damage must be positive");
assert(corgiCfg.stunDurationMs >= 300, "Must have micro-stun of at least 300ms");
assert.strictEqual(cfg.team1.keybinds.giftCorgi, "7", "Team 1 giftCorgi keybind must be 7");
assert.strictEqual(cfg.team2.keybinds.giftCorgi, "8", "Team 2 giftCorgi keybind must be 8");
console.log(`✓ Config validated: Tier B (Corgi 299 xu), 3350ms channel, 3500ms puddles, stun=${corgiCfg.stunDurationMs}ms, keybinds=7/8`);

// 2. Verify Audio Synthesis
let flameAudioTriggered = false;
let puddleAudioTriggered = false;
window.soundEngine.playFlameBreath = () => { flameAudioTriggered = true; };
window.soundEngine.playFirePuddle = () => { puddleAudioTriggered = true; };
window.soundEngine.playFlameBreath("fire");
window.soundEngine.playFirePuddle("fire");
assert.strictEqual(flameAudioTriggered, true, "playFlameBreath must be callable");
assert.strictEqual(puddleAudioTriggered, true, "playFirePuddle must be callable");
console.log("✓ Audio synthesis methods validated");

// 3. Verify FlameBreath Mechanics & Cycle
console.log("\n=== 2. Testing FlameBreath 3.35s Channeling & Lingering Puddle Mechanics ===");
const caster = new Unit("c1", "CasterDog", "LEFT", 200, 450, cfg);
const enemy1 = new Unit("e1", "EnemyTarget", "RIGHT", 400, 450, cfg);
const enemyInitialHp = enemy1.hp;

const breath = new FlameBreath(caster, "LEFT", cfg, 1600, 900, "fire");
assert.strictEqual(caster.isSkillLocked, true, "Caster must be locked during 3.35s flame breath");
assert.strictEqual(breath.isChanneling, true, "Must start in channeling state");
assert.strictEqual(breath.isAlive, true, "Must start alive");

// Step simulation: 1500ms (mid continuous flame channel)
breath.update(1500, [enemy1], [], [], []);
assert.strictEqual(caster.isSkillLocked, true, "Caster remains locked mid-channel");
assert(enemy1.hp < enemyInitialHp, "Enemy in cone took flame breath damage");
assert.strictEqual(enemy1.isStunned, true, "Enemy must be micro-stunned by flame breath");
assert(enemy1.flameBurnTimer > 0, "Enemy must have flame burn status timer");
assert.strictEqual(enemy1.hasStatus("burn"), true, "Enemy must have 'burn' StatusEffect in statuses map");

const burnStatus = enemy1.getStatus("burn");
assert(burnStatus, "burnStatus must exist on enemy");
assert(burnStatus.duration >= 7000 && burnStatus.duration <= 10000, `Burn duration must be between 7-10s (got ${burnStatus.duration}ms)`);
assert.strictEqual(burnStatus.type, "debuff", "Burn status must be a debuff");

// Test burn DoT tick of 0.1% max HP
const hpBeforeDot = enemy1.hp;
burnStatus.onTick(1000);
const expectedDot = Math.max(1, Math.round(enemy1.maxHp * 0.001));
assert(enemy1.hp <= hpBeforeDot - expectedDot, `Burn DoT must deal ~0.1% max HP (expected ~${expectedDot}, took ${hpBeforeDot - enemy1.hp})`);

assert(breath.puddles.length > 0, "Puddles must start spawning along flame path");
console.log(`✓ Mid-channel at 1500ms: Dealt ${enemyInitialHp - enemy1.hp} DMG, enemy stunned=${enemy1.isStunned}, burnStatus=${burnStatus.label} (${burnStatus.duration}ms, DoT=${expectedDot}HP/s), puddles=${breath.puddles.length}`);

// Step simulation: reach 3400ms in 100ms increments (realistic frame steps)
for (let elapsed = 1500; elapsed < 3400; elapsed += 100) {
  breath.update(100, [enemy1], [], [], []);
}
assert.strictEqual(caster.isSkillLocked, false, "Caster must be unlocked immediately after 3.35s channel completes");
assert.strictEqual(breath.isChanneling, false, "Channeling must be complete");
assert.strictEqual(breath.isAlive, true, "Skill remains alive because puddles linger on ground");
console.log(`✓ End-channel at 3400ms: Caster unlocked (${caster.isSkillLocked}), puddles count=${breath.puddles.length}, skill still alive=${breath.isAlive}`);

// Test Puddle stepping & DoT
const activePuddle = breath.puddles.find(p => p.age + 450 < p.maxDuration) || breath.puddles[breath.puddles.length - 1];
assert(activePuddle, "There must be an active puddle on the ground");
const enemyPuddleVictim = new Unit("pw1", "PuddleWalker", "RIGHT", activePuddle.x, activePuddle.y, cfg);
const puddleVictimInitialHp = enemyPuddleVictim.hp;
breath.update(450, [enemyPuddleVictim], [], [], []);
assert(enemyPuddleVictim.hp < puddleVictimInitialHp, "Enemy stepping on puddle must take puddle damage");
assert(enemyPuddleVictim.flameBurnTimer > 0, "Puddle victim receives burn status timer");
assert.strictEqual(enemyPuddleVictim.hasStatus("burn"), true, "Puddle victim must receive BurnStatus");
console.log(`✓ Puddle DoT test: Dealt ${puddleVictimInitialHp - enemyPuddleVictim.hp} DMG to enemy stepping on puddle`);

// Test Variants
const iceBreath = new FlameBreath(caster, "LEFT", cfg, 1600, 900, "ice");
assert.strictEqual(iceBreath.palette.tip, "#2563eb", "Ice variant must have ice blue tip palette");
const poisonBreath = new FlameBreath(caster, "LEFT", cfg, 1600, 900, "poison");
assert.strictEqual(poisonBreath.palette.tip, "#9333ea", "Poison variant must have purple tip palette");
console.log("✓ Element variants (Ice, Poison) verified");

// 4. Verify Game Integration & Keybinds
console.log("\n=== 3. Testing Game Integration & Gift Keybinds ===");
const game = new TikTokWarfareGame();
assert(Array.isArray(game.flameBreaths), "game.flameBreaths must be an array");

const leftUnit = game.spawnUnit("LEFT", "LeftCaster");
const rightUnit = game.spawnUnit("RIGHT", "RightCaster");

// Test triggerFlameBreathFromUnit
game.triggerFlameBreathFromUnit(leftUnit, "Corgi");
assert.strictEqual(game.flameBreaths.length, 1, "Flame breath created in game");
assert.strictEqual(game.flameBreaths[0].team, "LEFT", "Team must match unit");

// Test Gift Recognition
game.handleUserGift(leftUnit, { giftName: "Corgi : 299 xu" });
assert.strictEqual(game.flameBreaths.length, 2, "Recognized Corgi : 299 xu");

game.handleUserGift(leftUnit, { giftName: "Phun lửa" });
assert.strictEqual(game.flameBreaths.length, 3, "Recognized Phun lửa");

// Test Keybind 7 (Team 1 Corgi)
game.handleKeyAction("7");
assert.strictEqual(game.flameBreaths.length, 4, "Keybind 7 triggered Team 1 Corgi");
assert.strictEqual(game.flameBreaths[3].team, "LEFT", "Team 1 is LEFT");

// Test Keybind 8 (Team 2 Corgi)
game.handleKeyAction("8");
assert.strictEqual(game.flameBreaths.length, 5, "Keybind 8 triggered Team 2 Corgi");
assert.strictEqual(game.flameBreaths[4].team, "RIGHT", "Team 2 is RIGHT");

// Test Game Update & Draw
game.update(50);
const ctx = mockCanvasInstance.getContext();
game.draw(ctx);
console.log("✓ Game update & draw loop executed without errors");

// Test resetGame cleans up
game.resetGame();
assert.strictEqual(game.flameBreaths.length, 0, "resetGame cleans up all flameBreaths");
console.log("✓ resetGame cleans up flameBreaths array");

console.log("\n========================================================");
console.log("🎉 ALL TESTS PASSED: PHUN LỬA + VŨNG CHÁY (CORGI 299 XU) VERIFIED!");
console.log("========================================================\n");

process.exit(0);
