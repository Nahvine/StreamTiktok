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

class MockElement {
  constructor(id = "") {
    this.id = id;
    this.children = [];
    this.style = {};
    this.classList = {
      add: () => {},
      remove: () => {},
      toggle: () => {}
    };
  }
  appendChild(child) {
    this.children.push(child);
  }
  prepend(child) {
    this.children.unshift(child);
  }
  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx !== -1) this.children.splice(idx, 1);
  }
  get firstChild() {
    return this.children[0] || null;
  }
  get lastChild() {
    return this.children[this.children.length - 1] || null;
  }
}

const mockTopGiftAnnouncer = new MockElement("topGiftAnnouncer");
const mockEventFeed = new MockElement("eventFeed");

global.document = {
  readyState: "complete",
  getElementById: (id) => {
    if (id === "gameCanvas") return mockCanvasInstance;
    if (id === "topGiftAnnouncer") return mockTopGiftAnnouncer;
    if (id === "eventFeed") return mockEventFeed;
    if (id === "megaBanner") return new MockElement("megaBanner");
    if (id === "megaBannerText") return new MockElement("megaBannerText");
    if (id === "bossHpFill") return { style: { width: "100%" } };
    return null;
  },
  createElement: (tag) => {
    if (tag === "canvas") {
      return new MockCanvas(1600, 900);
    }
    const el = new MockElement(tag);
    return el;
  },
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

console.log("=== 1. Loading scripts & configs ===");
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

console.log("\n=== 2. Testing Tier D Flat Damage Verification ===");
const cfg = window.TikTokGameConfig;
const tier1Cfg = cfg.balance.gifts.tier1;
const tier2Cfg = cfg.balance.gifts.tier2;
const commentCfg = cfg.balance.commentSkill;

assert.strictEqual(tier1Cfg.tier, "D", "Rose Turret must be Tier D");
assert.strictEqual(tier1Cfg.percentDamage, undefined, "Tier 1 Rose Turret must NOT have % max HP damage");
assert.strictEqual(tier2Cfg.tier, "D", "Donut Laser must be Tier D");
assert.strictEqual(tier2Cfg.percentDamage, undefined, "Tier 2 Donut Laser must NOT have % max HP damage");
assert.strictEqual(commentCfg.percentDamage, undefined, "Comment Shockwave must NOT have % max HP damage");
console.log("✓ Verified: All Tier D skills deal flat damage only (no % max HP)");

console.log("\n=== 3. Testing Team Shield Comment Counting (100 'Shield' comments) ===");
const game = new TikTokWarfareGame();
const leftUnit = game.spawnUnit("LEFT", "BlueKnight");
const rightUnit = game.spawnUnit("RIGHT", "RedWarrior");

assert.strictEqual(game.teamShieldProgress.LEFT, 0, "Blue team shield counter starts at 0");
assert.strictEqual(game.teamShieldProgress.RIGHT, 0, "Red team shield counter starts at 0");

// Blue team comments "shield" 50 times
for (let i = 0; i < 50; i++) {
  game.handleUserComment(leftUnit, "shield");
}
assert.strictEqual(game.teamShieldProgress.LEFT, 50, "Blue team has 50 shield comments");
assert.strictEqual(game.teamShieldProgress.RIGHT, 0, "Red team counter is independent and still 0");

// Red team comments "shield" 30 times
for (let i = 0; i < 30; i++) {
  game.handleUserComment(rightUnit, "Shield");
}
assert.strictEqual(game.teamShieldProgress.LEFT, 50, "Blue team unchanged at 50");
assert.strictEqual(game.teamShieldProgress.RIGHT, 30, "Red team has 30 shield comments");

// Blue team comments 50 more times (reaches 100) -> Activates Shield!
for (let i = 0; i < 50; i++) {
  game.handleUserComment(leftUnit, "shield");
}
assert.strictEqual(game.teamShieldProgress.LEFT, 0, "Blue team counter resets after reaching 100");
assert(leftUnit.shield > 0, "Blue unit received Aegis Shield");
assert.strictEqual(rightUnit.shield || 0, 0, "Red unit did NOT receive shield");
console.log(`✓ Verified: 100 'Shield' comments from Blue Team activated Team Shield (Shield value: ${leftUnit.shield})`);

console.log("\n=== 4. Testing Notification & Announcer Formatting ===");
game.showTopGiftAnnouncement("VanhStreamer", "Corgi", "Phun Lửa + Vũng Cháy", 2);
assert(mockTopGiftAnnouncer.children.length > 0, "Gift announcement pill spawned in DOM");
const pill = mockTopGiftAnnouncer.children[0];
assert(pill.innerHTML.includes("VanhStreamer"), "Pill contains username");
assert(pill.innerHTML.includes("Phun Lửa + Vũng Cháy"), "Pill contains skill desc");
console.log("✓ Verified: Announcement pill formatted cleanly with humanized structure");

console.log("\n========================================================");
console.log("🎉 ALL CHECKS PASSED: TIER D FLAT DAMAGE, 100 SHIELD COMMENTS & NOTIFICATIONS VERIFIED!");
console.log("========================================================\n");
process.exit(0);
