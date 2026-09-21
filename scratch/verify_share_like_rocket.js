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
    if (id === "megaBanner") return { classList: { remove: () => {}, add: () => {} } };
    if (id === "megaBannerText") return { innerText: "" };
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

window.soundEngine = new SoundEngine();

console.log("\n=== 2. Testing Share Live -> Money Gun (Cluster Bomb) ===");
const game = new TikTokWarfareGame();
const leftUnit = game.spawnUnit("LEFT", "PlayerLeft");
const rightUnit = game.spawnUnit("RIGHT", "PlayerRight");

// Verify share event triggers Money Gun (bombs array gets populated)
const initialBombs = game.bombs.length;
game.handleIncomingTikTokEvent({
  type: "share",
  user: { id: "u_left_1", name: "PlayerLeft", avatar: "" }
});
assert(game.bombs.length > initialBombs, "Share event must spawn Money Gun ClusterBombs");
console.log(`✓ Share Live triggered Money Gun: Spawned ${game.bombs.length - initialBombs} cluster bombs`);

console.log("\n=== 3. Testing 100 Likes -> Donut Laser Trigger ===");
const initialLasers = game.lasers.length;
// Send 40 likes -> No laser yet
game.handleIncomingTikTokEvent({
  type: "like",
  count: 40,
  user: { id: "u_left_1", name: "PlayerLeft", avatar: "" }
});
assert.strictEqual(game.lasers.length, initialLasers, "40 likes should not trigger Donut laser yet");

// Send 60 more likes (total 100) -> Donut Laser triggers
game.handleIncomingTikTokEvent({
  type: "like",
  count: 60,
  user: { id: "u_left_1", name: "PlayerLeft", avatar: "" }
});
assert(game.lasers.length > initialLasers, "100 cumulative likes must trigger Donut Orbital Laser");
console.log(`✓ 100 Likes accumulated triggered Donut Laser (Lasers active: ${game.lasers.length})`);

console.log("\n=== 4. Testing Tier 4 Gift -> Rose Rocket Barrage (Replaces Universe) ===");
const initialRockets = game.rockets.length;
game.triggerGiftFromUnit(leftUnit, 4, "Rocket");
assert(game.rockets.length >= initialRockets + 4, "Tier 4 gift must spawn Rose Rocket Barrage (4 rockets)");
console.log(`✓ Tier 4 Gift triggered Rose Rocket Barrage: ${game.rockets.length - initialRockets} rockets active`);

console.log("\n=== 5. Testing Humanized Comment Evolution ===");
leftUnit.level = 4;
leftUnit.canEvolve = true;
game.handleUserComment(leftUnit, "1");
assert.strictEqual(leftUnit.classType, "tanker", "Comment '1' must evolve unit to Tanker");
console.log(`✓ Humanized class selection '1' evolved to: ${leftUnit.getClassName()}`);

console.log("\n========================================================");
console.log("🎉 ALL TESTS PASSED: SHARE (MONEY GUN), 100 LIKES (DONUT), ROCKET BARRAGE VERIFIED!");
console.log("========================================================\n");
process.exit(0);
