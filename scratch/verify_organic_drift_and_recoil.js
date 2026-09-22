const assert = require("assert");
const fs = require("fs");
const vm = require("vm");

// Mock browser environment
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
loadScript("./js/skills/sentry-turret.js");
loadScript("./js/skills/crescent-wave.js");
loadScript("./js/skills/flying-swarm.js");
loadScript("./js/skills/clone-army.js");
loadScript("./js/gifts/rocket.js");
loadScript("./js/gifts/laser-beam.js");
loadScript("./js/gifts/cluster-bomb.js");
loadScript("./js/gifts/mega-nuke.js");
loadScript("./js/game.js");

console.log("=== Testing Mechanism 1 + 2: Elastic Recoil Kick & Organic Gentle Drift ===");

const game = window.tiktokGame || new window.TikTokWarfareGame();
global.game = game;

// Spawn 50 Blue units and 50 Red units
const blueUnits = [];
const redUnits = [];
for (let i = 0; i < 50; i++) {
  blueUnits.push(game.spawnUnit("LEFT", `Blue_${i}`, i % 2 === 0 ? "destroyer" : "sniper"));
  redUnits.push(game.spawnUnit("RIGHT", `Red_${i}`, i % 2 === 0 ? "destroyer" : "sniper"));
}

console.log("Simulating 600 frames of continuous firing and organic drift...");

// Fire 1000s of shots and update physics
for (let frame = 0; frame < 600; frame++) {
  // Simulate frequent firing
  for (let i = 0; i < 10; i++) {
    const bUnit = blueUnits[Math.floor(Math.random() * blueUnits.length)];
    bUnit.manualFire({ x: 1500, y: bUnit.y, isAlive: true });
    
    const rUnit = redUnits[Math.floor(Math.random() * redUnits.length)];
    rUnit.manualFire({ x: 200, y: rUnit.y, isAlive: true });
  }

  // Update units
  for (let i = 0; i < game.units.length; i++) {
    const u = game.units[i];
    const allies = u.team === "LEFT" ? blueUnits : redUnits;
    const enemies = u.team === "LEFT" ? redUnits : blueUnits;
    u.update(16.66, enemies, allies, 1920, 1080);
  }
}

// Check positions
const blueNearLeftEdge = blueUnits.filter(u => u.x < 100).length;
const redNearRightEdge = redUnits.filter(u => u.x > 1820).length;

console.log(`Blue units dangerously stuck against left edge (<100px): ${blueNearLeftEdge} / 50`);
console.log(`Red units dangerously stuck against right edge (>1820px): ${redNearRightEdge} / 50`);

// In the previous bug, 100% of units would be stuck at the edge (< 40px)!
assert.strictEqual(blueNearLeftEdge, 0, "No Blue units should be permanently crushed against the left edge");
assert.strictEqual(redNearRightEdge, 0, "No Red units should be permanently crushed against the right edge");

// Verify that units are spread out naturally (variance in X and Y)
const blueXs = blueUnits.map(u => u.x);
const minBlueX = Math.min(...blueXs);
const maxBlueX = Math.max(...blueXs);
const spreadX = maxBlueX - minBlueX;
console.log(`Blue horizontal territory spread: ${minBlueX.toFixed(1)}px to ${maxBlueX.toFixed(1)}px (Span: ${spreadX.toFixed(1)}px)`);

assert(spreadX > 200, "Units must be organically spread across at least 200px of battlefield, not in a 1D line");

// Verify recoilKick springs back
const kicks = blueUnits.map(u => u.recoilKick || 0);
const maxKick = Math.max(...kicks);
assert(maxKick <= 8.0, "recoilKick must be clamped and spring smoothly");

console.log("✓ All units maintain organic floating dispersion, zero edge-clamping, zero straight-line alignment!");
console.log("✨ MECHANISM 1 + 2 TESTS PASSED 100%! ✨");
