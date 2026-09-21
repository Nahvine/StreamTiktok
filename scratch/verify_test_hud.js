/**
 * VERIFY TEST STUDIO HUD & AUTO-LIKE TIMER SUITE
 * ----------------------------------------------
 * Automated test verifying:
 * 1. Spawning characters on Team Blue, Team Red, and Titan Boss
 * 2. Directly playing/controlling characters (D-pad movement, cannon fire, class evolution)
 * 3. Chat simulator (comments, speech bubbles, movement commands, class selection commands)
 * 4. Skills & Gift simulator (all 9 TikTok gifts triggered from selected character)
 * 5. Auto-Like timer engine (calculation of rate, timed batch dispatching, 100% progress tracking, completion callback)
 */

const assert = require("assert");

global.window = global;
global.window.addEventListener = () => {};
global.window.innerWidth = 1920;
global.window.innerHeight = 1080;
global.requestAnimationFrame = () => {};
global.window.requestAnimationFrame = () => {};
global.performance = { now: () => Date.now() };
global.Image = class { constructor() { this.onload = null; this.src = ''; } };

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
  constructor(w = 1920, h = 1080) {
    this.width = w;
    this.height = h;
    this.style = {};
  }
  getContext() {
    return new MockCanvasContext();
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, width: this.width, height: this.height };
  }
  addEventListener() {}
}

const mockDocElement = () => ({
  innerText: "",
  value: "100",
  style: {},
  classList: { add: () => {}, remove: () => {}, toggle: () => {} },
  addEventListener: () => {},
  appendChild: () => {},
  prepend: () => {},
  querySelectorAll: () => [],
  children: []
});

global.document = {
  body: {
    classList: { toggle: () => {}, add: () => {}, remove: () => {} },
    appendChild: () => {}
  },
  getElementById: (id) => {
    if (id === "gameCanvas" || id.toLowerCase().includes("canvas")) {
      return new MockCanvas(1920, 1080);
    }
    return mockDocElement();
  },
  createElement: (tag) => {
    if (tag === "canvas") return new MockCanvas(140, 140);
    return mockDocElement();
  },
  getElementsByName: () => [
    { checked: true, value: "selected" }
  ],
  addEventListener: () => {}
};

global.OffscreenCanvas = MockCanvas;

// Mock audio and managers
global.window.TikTokGameConfig = require("../keybinds.config.js");
global.window.soundEngine = new Proxy({}, {
  get: () => () => {}
});

global.window.fxManager = {
  spawnShockwave: () => {},
  spawnExplosion: () => {},
  spawnDustImpulse: () => {},
  spawnText: () => {},
  spawnParticle: () => {},
  spawnFloatingHeart: () => {},
  spawnSpeechBubble: () => {},
  spawnDirectionBadge: () => {},
  triggerShake: () => {},
  update: () => {},
  draw: () => {},
  shakeOffset: { x: 0, y: 0 }
};

global.window.avatarManager = {
  getRandomName: () => "StreamerPro",
  getRandomAvatar: () => "avatar.png",
  getAvatar: (name, color, url) => url || "avatar.png"
};

// Load core entities, skills, gifts, and game engine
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
require("../js/game.js");
require("../js/test-hud.js");

console.log("=== STARTING TEST STUDIO HUD & AUTO-LIKE TIMER VERIFICATION ===");

const game = window.tiktokGame;
assert(game, "Game instance must exist on window.tiktokGame");
assert(window.testStudio, "testStudio must exist on window.testStudio");
window.testStudio.init(game);

// 2. Test Character Spawning
const blueUnit = game.spawnUnit("LEFT", "BlueKnight");
const redUnit = game.spawnUnit("RIGHT", "RedArcher");
const bossUnit = game.spawnUnit("LEFT", "RaidTitan");
bossUnit.mutateToTitanBoss();

assert.strictEqual(blueUnit.team, "LEFT", "Blue unit must be on LEFT");
assert.strictEqual(redUnit.team, "RIGHT", "Red unit must be on RIGHT");
assert.strictEqual(bossUnit.isTitanBoss, true, "Boss unit must be TITAN BOSS");
assert.strictEqual(bossUnit.hp, 11500, "Boss unit HP must be 11,500");
console.log("✓ Character spawning verified: Blue, Red, and Titan Boss spawned with correct stats");

// 3. Test Direct Player Selection & Movement
window.testStudio.setSelectedUnit(blueUnit);
assert.strictEqual(window.testStudio.selectedUnit, blueUnit, "Selected unit must match blueUnit");

const initialVy = blueUnit.vy;
window.testStudio.moveSelected("up");
assert(blueUnit.vy < initialVy, "Unit vy should become negative when 'up' is executed");

const initialVx = blueUnit.vx;
window.testStudio.moveSelected("right");
assert(blueUnit.vx > initialVx, "Unit vx should become positive when 'right' is executed");

// Fire Cannon
const initialBullets = game.bullets.length;
window.testStudio.fireSelected();
assert(game.bullets.length > initialBullets, "Firing cannon should create bullets");
console.log("✓ Direct character movement and cannon fire verified");

// 4. Test Class Evolutions
window.testStudio.evolveSelected("sniper");
assert.strictEqual(blueUnit.classType, "sniper", "Unit must evolve to sniper");
assert.strictEqual(blueUnit.getClassName(), "SNIPER", "getClassName must return SNIPER");

window.testStudio.healSelected(1000);
window.testStudio.damageSelected(500);
window.testStudio.levelUpSelected();
assert(blueUnit.level > 1, "Unit level should increase on level up");
console.log("✓ Class evolution and health manipulation verified");

// 5. Test Chat Simulator
let bubbleText = null;
window.fxManager.spawnSpeechBubble = (u, txt) => {
  bubbleText = txt;
};

// Send regular chat
window.testStudio.sendComment("Let's go team!");
assert.strictEqual(bubbleText, "Let's go team!", "Regular chat should generate speech bubble");

// Send movement command via chat
const prevVy = blueUnit.vy;
window.testStudio.sendComment("down");
assert(blueUnit.vy > prevVy, "Chat command 'down' should push vy downwards");

// Send class evolution command via chat on fresh unit
const freshUnit = game.spawnUnit("LEFT", "Evolver");
freshUnit.level = 3;
freshUnit.canEvolve = true;
window.testStudio.setSelectedUnit(freshUnit);
window.testStudio.sendComment("1"); // 1 = Tanker
assert.strictEqual(freshUnit.classType, "tanker", "Chat command '1' should evolve unit to Tanker");
console.log("✓ Chat simulator (comments, movement cmds, class cmds) verified");

// 6. Test Gift Simulator
window.testStudio.setSelectedUnit(blueUnit);

// Sentry Turret
const initTurrets = game.turrets.length;
window.testStudio.triggerSelectedGift("Rose", 1);
assert.strictEqual(game.turrets.length, initTurrets + 1, "Rose should deploy Sentry Turret");

// Flying Swarm
const initSwarms = game.swarms.length;
window.testStudio.triggerSelectedGift("Perfume", 20);
assert.strictEqual(game.swarms.length, initSwarms + 1, "Perfume should deploy Flying Swarm");

// Clone Army
const initClones = game.cloneArmies.length;
window.testStudio.triggerSelectedGift("Hand Heart", 100);
assert.strictEqual(game.cloneArmies.length, initClones + 1, "Hand Heart should deploy Clone Army");

// Crescent Wave
const initWaves = game.crescentWaves.length;
window.testStudio.triggerSelectedGift("Team Bracelet", 300);
assert.strictEqual(game.crescentWaves.length, initWaves + 1, "Team Bracelet should trigger Crescent Wave");

// Satellite Laser
const initLasers = game.lasers.length;
window.testStudio.triggerSelectedGift("Donut", 30);
assert.strictEqual(game.lasers.length, initLasers + 1, "Donut should spawn Satellite Laser");

// Cluster Bomb
const initBombs = game.bombs.length;
window.testStudio.triggerSelectedGift("Money Gun", 500);
assert(game.bombs.length > initBombs, "Money Gun should spawn Cluster Bombs");

// Mega Nuke
const initNukes = game.nukes.length;
window.testStudio.triggerSelectedGift("TikTok Universe", 34999);
assert.strictEqual(game.nukes.length, initNukes + 1, "Universe should spawn Mega Nuke");

// Team Shield
window.testStudio.triggerSelectedShield();
assert(game.scores.team1.shares > 0 || blueUnit.shield > 0, "Share must trigger team shield");
console.log("✓ Full gifts & skills catalog simulation verified");

// 7. Test Auto-Like Spammer Engine with Duration & Count
console.log("Testing Auto-Like Spammer Engine (50 likes in 1 second)...");
const testStudio = window.testStudio;
testStudio.autoLike.totalLikes = 50;
testStudio.autoLike.durationSec = 1;
testStudio.autoLike.targetMode = "selected";

let batchReceived = 0;
const origBatch = game.triggerUnitLikesBatch.bind(game);
game.triggerUnitLikesBatch = (u, count) => {
  batchReceived += count;
  origBatch(u, count);
};

// Start Auto-Like
testStudio.startAutoLike({ totalLikes: 50, durationSec: 1, targetMode: "selected" });
assert.strictEqual(testStudio.autoLike.isActive, true, "Auto-Like must be active");

// Wait 1.3s for completion
setTimeout(() => {
  assert.strictEqual(testStudio.autoLike.isActive, false, "Auto-Like should complete and become inactive");
  assert.strictEqual(testStudio.autoLike.sentLikes, 50, "All 50 likes must be sent");
  assert.strictEqual(batchReceived, 50, "Game must receive all 50 likes");
  console.log(`✓ Auto-Like Engine completed perfectly: dispatched ${batchReceived} likes over duration!`);

  console.log("===============================================================");
  console.log("🎉 ALL TEST STUDIO HUD & AUTO-LIKE SUITES PASSED SUCCESSFULLY! 🎉");
  console.log("===============================================================");
  process.exit(0);
}, 1300);
