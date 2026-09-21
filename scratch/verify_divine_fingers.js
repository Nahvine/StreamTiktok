const assert = require("assert");
const fs = require("fs");
const path = require("path");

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
  body: { classList: { toggle: () => {}, add: () => {}, remove: () => {} } }
};
global.OffscreenCanvas = MockCanvas;

// Mock fxManager
global.window.fxManager = {
  spawnShockwave: () => {},
  spawnDustImpulse: () => {},
  spawnText: () => {},
  spawnParticle: () => {},
  spawnExplosion: () => {},
  triggerShake: () => {},
  shakeOffset: { x: 0, y: 0 }
};

// Mock audio context
global.window.AudioContext = class {
  constructor() {
    this.currentTime = 0;
    this.state = "running";
    this.destination = {};
  }
  createOscillator() {
    return {
      type: "sine",
      frequency: {
        setValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {}
      },
      connect: () => {},
      start: () => {},
      stop: () => {}
    };
  }
  createGain() {
    return {
      gain: {
        setValueAtTime: () => {},
        linearRampToValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {}
      },
      connect: () => {}
    };
  }
  createBiquadFilter() {
    return {
      type: "bandpass",
      frequency: {
        setValueAtTime: () => {},
        linearRampToValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {}
      },
      Q: { setValueAtTime: () => {} },
      connect: () => {}
    };
  }
  createBuffer() {
    return {
      getChannelData: () => new Float32Array(1000)
    };
  }
  createBufferSource() {
    return {
      buffer: null,
      connect: () => {},
      start: () => {}
    };
  }
  resume() {}
};

const vm = require("vm");
function loadScript(filePath) {
  const code = fs.readFileSync(filePath, "utf8");
  vm.runInThisContext(code, { filename: filePath });
}

// Load scripts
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
loadScript(path.resolve(__dirname, "../js/game.js"));

console.log("--- 1. Testing Config & Audio Setup ---");
const cfg = window.TikTokGameConfig || require("../keybinds.config.js");
assert(cfg, "Config must be loaded");
assert.strictEqual(cfg.team1.keybinds.giftDivineFingers, "3", "Team 1 giftDivineFingers keybind must be 3");
assert.strictEqual(cfg.team2.keybinds.giftDivineFingers, "4", "Team 2 giftDivineFingers keybind must be 4");

const dCfg = cfg.balance.gifts.divineFingers;
assert(dCfg, "divineFingers gift balance config must exist");
assert.strictEqual(dCfg.minionCount, 8, "Must summon 8 minions");
assert.strictEqual(dCfg.minionHp, 380, "Minion HP must be 380");
assert.strictEqual(dCfg.duration, 60000, "Duration must be 60s (1 minute)");
assert.strictEqual(dCfg.baseDamage, 32, "Minion bullet damage must be 32");
assert.strictEqual(dCfg.ramDamage, 85, "Ram damage must be 85");
console.log("Config validated: 8 minions, 380 HP base, 32 bullet / 85 ram, 60s duration, keybinds 3 & 4");

// Test playPop in soundEngine
let popPlayed = false;
const origPop = window.soundEngine.playPop;
window.soundEngine.playPop = function() {
  popPlayed = true;
  origPop.apply(this, arguments);
};
window.soundEngine.playPop();
assert.strictEqual(popPlayed, true, "playPop must be callable and synthesize audio");
console.log("SoundEngine.playPop() verified");

console.log("\n--- 2. Testing CloneArmy & CloneMinion Mechanics ---");
const mockOwner = {
  name: "MasterSummoner",
  team: "LEFT",
  color: "#00d2ff",
  radius: 26,
  x: 200,
  y: 450,
  isAlive: true,
  triggerCastAnimation: (type, color) => {
    mockOwner.lastCast = type;
  }
};

const army = new window.CloneArmy(240, 450, "LEFT", mockOwner, cfg, 900);
assert.strictEqual(army.minions.length, 8, "CloneArmy should initialize with 8 minions");
assert.strictEqual(army.isAlive, true, "CloneArmy is alive");
assert.strictEqual(army.minions[0].isSpawned, false, "First minion starts unspawned before delay");
assert.strictEqual(army.minions[7].spawnDelay, 7 * 200, "8th minion has 1400ms stagger delay");

// Simulate time to let all minions emerge
army.update(1600, [], [], 1600, 900, []);
assert.strictEqual(army.minions[0].isSpawned, true, "Minion 0 fully emerged and spawned");
assert.strictEqual(army.minions[7].isSpawned, true, "Minion 7 fully emerged and spawned");
console.log("Staggered emergence verified across all 8 minions");

console.log("\n--- 3. Testing Fire Division & Bullet Collision ---");
// An enemy bullet fired towards minion
const enemyOwner = { name: "Enemy", team: "RIGHT", color: "#ff2a6d" };
const targetMinion = army.minions[0];
targetMinion.x = 400;
targetMinion.y = 400;
targetMinion.isSpawned = true;
targetMinion.isAlive = true;
const initialHp = targetMinion.hp;

const bullet = new Bullet(395, 400, 2, 0, 80, "#ff2a6d", enemyOwner);
const enemyClones = [targetMinion];
bullet.update(16, [], [], [], enemyClones);

assert.strictEqual(bullet.isAlive, false, "Bullet should collide with clone and be destroyed");
assert(targetMinion.hp < initialHp, "Clone minion took damage from bullet (absorbed fire)");
assert.strictEqual(initialHp - targetMinion.hp, 80, "Damage dealt matches bullet damage");
console.log(`Bullet absorbed by minion! HP: ${initialHp} -> ${targetMinion.hp}. Drawing enemy fire verified.`);

console.log("\n--- 4. Testing Crescent Wave Counter Mechanics ---");
// Crescent wave slices through clone minions
const wave = new CrescentWave(350, 400, 0, 300, "#ff2a6d", enemyOwner);
const m1 = army.minions[1];
m1.x = 380;
m1.y = 400;
m1.isSpawned = true;
m1.isAlive = true;
const m1InitialHp = m1.hp;

wave.update(16, [], [], [], [m1]);
assert(m1.hp < m1InitialHp, "Crescent wave hit minion");
assert(m1InitialHp - m1.hp >= 180, "Crescent wave deals 180+ sweep damage to minion");
console.log(`Crescent wave counter sweep mechanics verified (dealt ${m1InitialHp - m1.hp} AoE sweep damage)`);

console.log("\n--- 5. Testing Game Integration & Gift Recognition ---");
// Initialize TikTokWarfareGame
const canvasMock = {
  getContext: () => ({
    save: () => {},
    restore: () => {},
    beginPath: () => {},
    arc: () => {},
    fill: () => {},
    stroke: () => {},
    fillRect: () => {},
    clearRect: () => {},
    drawImage: () => {},
    translate: () => {},
    rotate: () => {},
    scale: () => {},
    setTransform: () => {},
    createLinearGradient: () => ({ addColorStop: () => {} }),
    measureText: () => ({ width: 20 }),
    fillText: () => {}
  }),
  width: 1600,
  height: 900,
  style: {}
};

const game = new TikTokWarfareGame(canvasMock, cfg);
assert.strictEqual(game.cloneArmies.length, 0, "Initial clone armies empty");

// Add donor unit
const u = game.spawnUnit("LEFT", "StreamerFan");
u.isAlive = true;

// Test handleUserGift with various gift names
game.handleUserGift(u, { giftName: "Divine Fingers" });
assert.strictEqual(game.cloneArmies.length, 1, "Divine Fingers should spawn a clone army");
assert.strictEqual(game.scores.team1.gifts, 1, "Team 1 gifts incremented");

game.handleUserGift(u, { giftName: "ngón tay thần" });
assert.strictEqual(game.cloneArmies.length, 2, "Vietnamese gift name recognized");

game.handleUserGift(u, { giftName: "divinefinger" });
assert.strictEqual(game.cloneArmies.length, 3, "Singular / variant recognized");

// Test keybinds
game.handleKeyAction("3");
assert.strictEqual(game.cloneArmies.length, 4, "Key 3 spawned Blue clone army");
assert.strictEqual(game.cloneArmies[3].team, "LEFT", "Spawned on LEFT team");

game.handleKeyAction("4");
assert.strictEqual(game.cloneArmies.length, 5, "Key 4 spawned Red clone army");
assert.strictEqual(game.cloneArmies[4].team, "RIGHT", "Spawned on RIGHT team");

// Test update loop partition and compaction
game.update(16, performance.now());
assert(game.leftClones.length > 0, "leftClones array populated during game loop");
assert(game.rightClones.length > 0, "rightClones array populated during game loop");
console.log(`Update loop processed: ${game.leftClones.length} left clones, ${game.rightClones.length} right clones`);

// Test resetGame
game.resetGame();
assert.strictEqual(game.cloneArmies.length, 0, "resetGame cleared cloneArmies");
assert.strictEqual(game.leftClones.length, 0, "resetGame cleared leftClones");
assert.strictEqual(game.rightClones.length, 0, "resetGame cleared rightClones");
console.log("resetGame cleans up all clone army states");

console.log("\nALL VERIFICATION CHECKS PASSED SUCCESSFULLY!");
process.exit(0);
