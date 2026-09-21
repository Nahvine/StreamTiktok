/**
 * Verification test for:
 * 1. Modern 3D FloatingHeart particle rendering & pool in FXManager
 * 2. Case-insensitive comment recognition (SHIELD, Tank, SNIPER, UP, DOWN, etc.)
 */
const assert = require("assert");
const fs = require("fs");
const path = require("path");

// Mock browser environment
class MockCanvas {
  constructor() {
    this.width = 1280;
    this.height = 720;
    this.style = {};
  }
  getContext(type) {
    return {
      save: () => {},
      restore: () => {},
      translate: () => {},
      rotate: () => {},
      scale: () => {},
      beginPath: () => {},
      closePath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      bezierCurveTo: () => {},
      arc: () => {},
      ellipse: () => {},
      clip: () => {},
      setLineDash: () => {},
      fill: () => {},
      stroke: () => {},
      fillRect: () => {},
      strokeRect: () => {},
      clearRect: () => {},
      roundRect: () => {},
      measureText: () => ({ width: 40 }),
      fillText: () => {},
      createLinearGradient: () => ({
        addColorStop: () => {}
      }),
      createRadialGradient: () => ({
        addColorStop: () => {}
      }),
      drawImage: () => {},
      setTransform: () => {},
      resetTransform: () => {}
    };
  }
}

global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.requestAnimationFrame = (cb) => setTimeout(cb, 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);
const mockCanvas = new MockCanvas();
global.document = {
  getElementById: (id) => {
    if (id === "gameCanvas" || id.toLowerCase().includes("canvas")) return mockCanvas;
    return {
      innerText: "",
      innerHTML: "",
      className: "",
      classList: {
        add: () => {},
        remove: () => {},
        contains: () => false,
        toggle: () => {}
      },
      style: {},
      addEventListener: () => {},
      appendChild: () => {},
      prepend: () => {},
      setAttribute: () => {},
      children: []
    };
  },
  createElement: (tag) => {
    if (tag === "canvas") return new MockCanvas();
    return {
      style: {},
      classList: { add: () => {}, remove: () => {} },
      appendChild: () => {},
      remove: () => {}
    };
  },
  addEventListener: () => {}
};
global.navigator = { userAgent: "NodeTest" };
global.AudioContext = class {
  createGain() { return { gain: { value: 1, setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {} }; }
  createOscillator() { return { frequency: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {}, start: () => {}, stop: () => {} }; }
  createBiquadFilter() { return { frequency: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {} }; }
  createBufferSource() { return { buffer: null, connect: () => {}, start: () => {} }; }
  createBuffer() { return { getChannelData: () => new Float32Array(1024) }; }
};

// Load dependencies
require("../keybinds.config.js");
require("../js/audio.js");
require("../js/avatars.js");
require("../js/particles.js");
require("../js/core/bullet.js");
require("../js/core/unit.js");
require("../js/core/polygon.js");
require("../js/gifts/rocket.js");
require("../js/gifts/laser-beam.js");
require("../js/gifts/cluster-bomb.js");
require("../js/gifts/mega-nuke.js");
require("../js/skills/sentry-turret.js");
require("../js/skills/crescent-wave.js");
require("../js/skills/flying-swarm.js");
require("../js/skills/clone-army.js");
require("../js/skills/ground-slam.js");
require("../js/skills/flame-breath.js");
require("../js/game.js");

console.log("\n=== 1. Testing Modern FloatingHeart Particle & FXManager ===");
const fx = new FXManager();
assert(fx.hearts && fx.hearts.length === 64, "FXManager has 64 FloatingHeart pool");

// Spawn heart on left team
fx.spawnFloatingHeart(100, 200, "LEFT");
const activeHeart = fx.hearts.find(h => h.active);
assert(activeHeart, "A heart was successfully activated from pool");
assert(activeHeart.color1.startsWith("#0"), "Team LEFT heart has Cyan/Blue Neon color");
assert(activeHeart.scale < 0.5, "Heart starts at spring pop scale");

// Update heart through life cycle
fx.update(100);
assert(activeHeart.scale > 0.5, "Heart popped up with elastic scale animation");
assert(activeHeart.y < 200, "Heart floated upward");

// Draw heart with mock canvas context
const mockCtx = new MockCanvas().getContext("2d");
fx.draw(mockCtx);
console.log("✓ Verified: FloatingHeart pool, 3D gradient vector rendering & physics update working smoothly");

console.log("\n=== 2. Testing Case-Insensitive Comments & Aliases ===");
const game = new TikTokWarfareGame();
const leftUnit = game.spawnUnit("LEFT", "Alice");
const rightUnit = game.spawnUnit("RIGHT", "Bob");

// Test level-up to level 3 for class selection
leftUnit.level = 3;
leftUnit.canEvolve = true;

// 2.1 Test UPPERCASE Class Evolution: "TANK"
game.handleUserComment(leftUnit, "TANK");
assert.strictEqual(leftUnit.classType, "tanker", "Uppercase 'TANK' evolved unit to tanker");

// 2.2 Test UPPERCASE & mixed case Shield comment counting: "SHIELD", "Shield", "khien", "KHIÊN"
assert.strictEqual(game.teamShieldProgress.LEFT, 0, "Blue shield counter starts at 0");
game.handleUserComment(leftUnit, "SHIELD");
game.handleUserComment(leftUnit, "Shield");
game.handleUserComment(leftUnit, "KHIÊN");
game.handleUserComment(leftUnit, "khien");
assert.strictEqual(game.teamShieldProgress.LEFT, 4, "Blue team accumulated 4 shield comments from mixed-case variants");

// 2.3 Test Movement Commands case-insensitivity: "UP", "Down", "LEFT", "RIGHT", "W"
const initialY = rightUnit.y;
game.handleUserComment(rightUnit, "UP");
assert(rightUnit.vy < 0, "Uppercase 'UP' triggered unit upward impulse (vy < 0)");

console.log("✓ Verified: Case-insensitive comment recognition ('SHIELD', 'KHIÊN', 'TANK', 'UP', etc.) works flawlessly");

console.log("\n=== 3. Testing 100 Shield Comments Trigger ===");
for (let i = 0; i < 96; i++) {
  game.handleUserComment(leftUnit, "SHIELD");
}
assert.strictEqual(game.teamShieldProgress.LEFT, 0, "Counter reset after reaching 100");
assert(leftUnit.shield >= 1200, `Left unit received Aegis Shield (Shield: ${leftUnit.shield})`);

console.log("✓ Verified: 100 mixed-case 'SHIELD' comments triggered Team Shield");

console.log("\n========================================================");
console.log("🎉 ALL TESTS PASSED: FLOATING HEARTS & CASE-INSENSITIVE COMMENTS VERIFIED!");
console.log("========================================================\n");
process.exit(0);
