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
  createLinearGradient() { return { addColorStop: () => {} }; }
  createRadialGradient() { return { addColorStop: () => {} }; }
}

class MockCanvas {
  constructor(w = 1920, h = 1080) { this.width = w; this.height = h; this.style = {}; }
  getContext() { return new MockCanvasContext(); }
  getBoundingClientRect() { return { left: 0, top: 0, width: this.width, height: this.height }; }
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
loadScript("./js/core/bullet.js");
loadScript("./js/unit/unit-targeting.js");
loadScript("./js/unit/unit-progression.js");
loadScript("./js/unit/unit-combat.js");
loadScript("./js/unit/unit-weapons.js");
loadScript("./js/unit/unit-statuses.js");
loadScript("./js/unit/unit-movement.js");
loadScript("./js/unit/unit-renderer.js");
loadScript("./js/core/unit.js");
loadScript("./js/core/polygon.js");
loadScript("./js/gifts/rocket.js");
loadScript("./js/gifts/laser-beam.js");
loadScript("./js/gifts/cluster-bomb.js");
loadScript("./js/gifts/mega-nuke.js");
loadScript("./js/skills/sentry-turret.js");
loadScript("./js/skills/crescent-wave.js");
loadScript("./js/skills/flying-swarm.js");
loadScript("./js/skills/clone-army.js");
loadScript("./js/game.js");

console.log("=== 1. Testing Team King Logic ===");
const game = new TikTokWarfareGame();
global.game = game;
window.game = game;

// Spawn 6 units for LEFT team at base state (Level 1, 0 XP, 0 kills)
for (let i = 1; i <= 6; i++) {
  game.spawnUnit("LEFT", `Player_L${i}`);
}
assert.strictEqual(game.units.filter(u => u.team === "LEFT").length, 6);

// Update game loop: NO ONE should be King because all are base Level 1 with 0 XP!
game.update(16.66);
const leftUnits = game.units.filter(u => u.team === "LEFT");
const kingsAtStart = leftUnits.filter(u => u.isTeamKing);
assert.strictEqual(kingsAtStart.length, 0, "No king should be assigned when all players are at default Level 1 with 0 XP");
console.log("✓ Test 1A: No King arbitrarily assigned at start with 5 base units");

// Player 3 gains 50 XP
leftUnits[2].gainXp(50);
game.update(16.66);
assert.strictEqual(leftUnits[2].isTeamKing, true, "Player with earned XP should receive Team King crown");
assert.strictEqual(leftUnits.filter(u => u.isTeamKing).length, 1, "Only 1 King per team");
console.log("✓ Test 1B: Player who earned XP becomes King");

// Player 5 levels up to Level 2 (higher than Player 3)
leftUnits[4].setLevel(2);
game.update(16.66);
assert.strictEqual(leftUnits[4].isTeamKing, true, "Player with highest Level should take over King crown");
assert.strictEqual(leftUnits[2].isTeamKing, false, "Previous lower-level player loses crown");
console.log("✓ Test 1C: Higher level player takes over the King crown");

// Player 5 dies -> crown shifts to next highest (Player 3)
leftUnits[4].isAlive = false;
game.update(16.66);
assert.strictEqual(leftUnits[2].isTeamKing, true, "Next highest living player with progress inherits King crown upon death");
console.log("✓ Test 1D: Living next-highest inherits crown on death");

console.log("\n=== 2. Testing Uncapped Clone Army (Hand Heart 100 Coins / Divine Fingers) ===");
const caller = leftUnits[0];
for (let i = 0; i < 6; i++) {
  game.triggerCloneArmyFromUnit(caller);
}
const activeArmies = game.cloneArmies.filter(a => a.isAlive && a.team === "LEFT");
assert.strictEqual(activeArmies.length, 6, "All 6 summoned clone armies must stay alive simultaneously (uncapped from 2)");
console.log(`✓ Test 2: Uncapped Clone Armies verified (${activeArmies.length} active armies, no premature expire at 2)`);

console.log("\n=== 3. Testing Uncapped Flying Swarms (Finger Heart / Perfume) ===");
for (let i = 0; i < 6; i++) {
  game.triggerSwarmFromUnit(caller);
}
const activeSwarms = game.swarms.filter(s => s.isAlive && s.team === "LEFT");
assert.strictEqual(activeSwarms.length, 6, "All 6 summoned swarms must stay alive simultaneously (uncapped from 2)");
console.log(`✓ Test 3: Uncapped Flying Swarms verified (${activeSwarms.length} active swarms, no premature expire at 2)`);

console.log("\n✨ ALL TESTS FOR TEAM KING & UNCAPPED SUMMONS PASSED 100%! ✨");
process.exit(0);
