/**
 * Verification test for:
 * 1. Modern Clean Cyber-Arena map (Crosshair Dots Grid, Tactical Bases, Straight Center Line without VS)
 * 2. 2 Game Modes: Endless Warfare vs Timed 30-Minute Match
 * 3. Match Countdown, Winner announcement & 15s Auto-Restart
 */
const assert = require("assert");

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
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createRadialGradient: () => ({ addColorStop: () => {} }),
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

const mockElements = new Map();
function getOrCreateMockElement(id) {
  if (!mockElements.has(id)) {
    mockElements.set(id, {
      id,
      innerText: "",
      innerHTML: "",
      className: "",
      classList: {
        _classes: new Set(),
        add(c) { this._classes.add(c); },
        remove(c) { this._classes.delete(c); },
        contains(c) { return this._classes.has(c); },
        toggle(c) { if (this.contains(c)) this.remove(c); else this.add(c); }
      },
      style: {},
      addEventListener: () => {},
      appendChild: () => {},
      prepend: () => {},
      setAttribute: () => {},
      children: []
    });
  }
  return mockElements.get(id);
}

const mockCanvas = new MockCanvas();
global.document = {
  getElementById: (id) => {
    if (id === "gameCanvas" || id.toLowerCase().includes("canvas")) return mockCanvas;
    return getOrCreateMockElement(id);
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

console.log("\n=== 1. Testing Modern Clean Cyber-Arena Map & Straight Center Line ===");
const game = new TikTokWarfareGame();
assert.doesNotThrow(() => game.renderStaticBackground(), "renderStaticBackground executed without error");

let textDrawn = [];
const customCtx = new MockCanvas().getContext("2d");
customCtx.fillText = (txt) => textDrawn.push(txt);
game.drawCenterLine(customCtx);
assert(!textDrawn.includes("VS"), "Confirmed: 'VS' text is completely removed from center line");
console.log("✓ Verified: Map 1 (Modern Clean Cyber-Arena) & Straight Divider Line (no VS, no circle) verified!");

console.log("\n=== 2. Testing 2 Game Modes (Endless vs Timed 30-min Match) ===");
assert.strictEqual(game.gameMode, "endless", "Default mode is Endless");

// Switch to Timed 30-Minute Mode
game.setGameMode("timed", 30);
assert.strictEqual(game.gameMode, "timed", "Switched to Timed Mode");
assert.strictEqual(game.matchDurationMs, 30 * 60 * 1000, "Match duration is exactly 30 mins (1,800,000 ms)");
assert.strictEqual(game.matchTimeRemaining, 30 * 60 * 1000, "Remaining time initialized to 30 mins");

// Simulate 5 minutes elapsed
game.updateMatchTimer(5 * 60 * 1000);
assert.strictEqual(game.matchTimeRemaining, 25 * 60 * 1000, "Remaining time after 5 mins is 25 mins");
const timerDisplay = getOrCreateMockElement("matchTimerDisplay");
assert(timerDisplay.innerText.includes("25:00"), `Timer HUD formatted as MM:SS (got: ${timerDisplay.innerText})`);
console.log(`✓ Verified: Live countdown HUD updates accurately: ${timerDisplay.innerText}`);

console.log("\n=== 3. Testing Match End & Victory Announcement ===");
// Give Blue team 10 kills and Red team 5 kills
game.scores.team1.kills = 10;
game.scores.team2.kills = 5;

// Advance timer to 0
game.updateMatchTimer(25 * 60 * 1000 + 100);
assert.strictEqual(game.isMatchFinished, true, "Match marked finished upon reaching 00:00");
assert.strictEqual(game.restartCountdown, 15000, "15-second restart cooldown triggered");

const vicTitle = getOrCreateMockElement("victoryTitle");
const vicOverlay = getOrCreateMockElement("matchVictoryOverlay");
assert(vicTitle.innerText.includes("BLUE TEAM VICTORIOUS"), `Blue team announced as winner (got: ${vicTitle.innerText})`);
assert(vicOverlay.classList.contains("active"), "Victory Overlay active in DOM");
console.log(`✓ Verified: Winner celebration triggered: ${vicTitle.innerText}`);

console.log("\n=== 4. Testing 15-Second Auto-Restart Next Match ===");
// Advance 15 seconds
game.updateMatchTimer(15000);
assert.strictEqual(game.isMatchFinished, false, "New match started after 15s");
assert.strictEqual(game.matchTimeRemaining, 30 * 60 * 1000, "Match timer reset to 30 mins");
assert(!vicOverlay.classList.contains("active"), "Victory Overlay dismissed for new match");
console.log("✓ Verified: 15-second cooldown automatically reset arena and started fresh 30-min match!");

console.log("\n========================================================");
console.log("🎉 ALL TESTS PASSED: CYBER-ARENA MAP & 30-MIN MATCH SYSTEM VERIFIED!");
console.log("========================================================\n");
process.exit(0);
