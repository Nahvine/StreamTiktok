const assert = require("assert");
const fs = require("fs");
const vm = require("vm");

global.window = global;
global.window.innerWidth = 1920;
global.window.innerHeight = 1080;
global.window.addEventListener = () => {};
global.requestAnimationFrame = () => {};
global.performance = { now: () => Date.now() };
global.Image = class { constructor() { this.onload = null; this.src = ""; } };

class MockCanvasContext {
  save() {} restore() {} translate() {} rotate() {} scale() {} setTransform() {} clip() {}
  clearRect() {} beginPath() {} closePath() {} moveTo() {} lineTo() {}
  roundRect() {} arc() {} ellipse() {} stroke() {} fill() {}
  fillRect() {} strokeRect() {} rect() {} drawImage() {} setLineDash() {}
  fillText() {} measureText() { return { width: 50 }; }
  quadraticCurveTo() {} bezierCurveTo() {}
  createLinearGradient() { return { addColorStop: () => {} }; }
  createRadialGradient() { return { addColorStop: () => {} }; }
}

class MockCanvas {
  constructor(w = 1920, h = 1080) { this.width = w; this.height = h; this.style = {}; }
  getContext() { return new MockCanvasContext(); }
  getBoundingClientRect() { return { left: 0, top: 0, width: this.width, height: this.height }; }
  addEventListener() {}
}

global.document = {
  getElementById: (id) => {
    if (id === 'gameCanvas' || (id && id.toLowerCase().includes('canvas'))) {
      return new MockCanvas(1920, 1080);
    }
    return {
      innerText: '',
      style: {},
      classList: { add: () => {}, remove: () => {}, toggle: () => {} },
      addEventListener: () => {},
      appendChild: () => {},
      prepend: () => {},
      children: []
    };
  },
  createElement: (tag) => {
    if (tag === 'canvas') return new MockCanvas(140, 140);
    return { style: {}, appendChild: () => {}, addEventListener: () => {} };
  },
  addEventListener: () => {}
};
global.OffscreenCanvas = MockCanvas;

function loadScript(path) {
  const code = fs.readFileSync(path, "utf8");
  vm.runInThisContext(code, { filename: path });
}

loadScript("./keybinds.config.js");
loadScript("./js/audio/combat-audio.js");
loadScript("./js/audio/skill-audio.js");
loadScript("./js/audio/gift-audio.js");
loadScript("./js/audio.js");
loadScript("./js/avatars.js");
loadScript("./js/particles.js");
loadScript("./js/core/polygon.js");
loadScript("./js/core/bullet.js");
loadScript("./js/unit/unit-targeting.js");
loadScript("./js/unit/unit-progression.js");
loadScript("./js/unit/unit-combat.js");
loadScript("./js/unit/unit-weapons.js");
loadScript("./js/unit/unit-statuses.js");
loadScript("./js/unit/unit-renderer.js");
loadScript("./js/unit/unit-movement.js");
loadScript("./js/core/unit.js");
loadScript("./js/game.js");

console.log("=== Testing King Render & Z-Sort ===");

const game = window.tiktokGame || new window.TikTokWarfareGame();
global.game = game;

// Find or create units
const blueUnit = game.spawnUnit("LEFT", "KingBlue", "tanker");
const redUnit = game.spawnUnit("RIGHT", "KingRed", "sniper");
const regularUnit = game.spawnUnit("LEFT", "Grunt", "basic");

blueUnit.isTeamKing = true;
blueUnit.level = 15;
blueUnit.pulseAngle = 1.2;

redUnit.isTeamKing = true;
redUnit.level = 20;
redUnit.pulseAngle = 2.4;

regularUnit.isTeamKing = false;
regularUnit.level = 3;

const ctx = new MockCanvasContext();

assert.doesNotThrow(() => {
  blueUnit.draw(ctx);
  redUnit.draw(ctx);
  regularUnit.draw(ctx);
}, "Drawing king and regular units must execute cleanly");

console.log("✓ King and normal unit draw() execute cleanly with full canvas context");

// Verify game.draw() sorts kings to the top layer
assert.doesNotThrow(() => {
  game.draw();
}, "game.draw() should execute cleanly");

const lastUnits = game.sortedUnits.slice(-2);
const kingsInLast = lastUnits.filter(u => u.isTeamKing);
assert.strictEqual(kingsInLast.length, 2, "Both Team Kings must be at the very end of sortedUnits for top-layer rendering");

console.log("✓ Z-sorting in game.draw() places Team Kings at the very top rendering layer");
console.log("✨ ALL KING VISUAL & LAYER TESTS PASSED! ✨");
