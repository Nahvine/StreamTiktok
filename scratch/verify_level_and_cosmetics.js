const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

// Mock browser objects
global.window = global;
global.window.innerWidth = 1920;
global.window.innerHeight = 1080;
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
  constructor(w = 100, h = 100) { this.width = w; this.height = h; }
  getContext() { return new MockCanvasContext(); }
}

global.document = {
  getElementById: () => null,
  createElement: (t) => new MockCanvas(140, 140)
};
global.OffscreenCanvas = MockCanvas;

function loadScript(path) {
  const code = fs.readFileSync(path, 'utf8');
  vm.runInThisContext(code, { filename: path });
}

loadScript('./keybinds.config.js');
loadScript('./js/audio.js');
loadScript('./js/avatars.js');
loadScript('./js/particles.js');
loadScript('./js/core/bullet.js');
loadScript('./js/core/unit.js');
loadScript('./js/core/polygon.js');
loadScript('./js/gifts/rocket.js');
loadScript('./js/gifts/laser-beam.js');
loadScript('./js/gifts/cluster-bomb.js');
loadScript('./js/gifts/mega-nuke.js');
loadScript('./js/skills/sentry-turret.js');
loadScript('./js/skills/crescent-wave.js');
loadScript('./js/skills/flying-swarm.js');
loadScript('./js/skills/clone-army.js');

console.log('Testing 7-Tier Level Cosmetics and Size Rules...');

const cfg = window.TikTokGameConfig;
const unit = new Unit('u1', 'Player1', 'LEFT', 100, 100, cfg);

// 1. Kiểm tra kích thước ban đầu
assert.strictEqual(unit.radius, 26, 'Unit initial radius should be 26px');
assert.strictEqual(unit.targetRadius, 26, 'Unit initial targetRadius should be 26px');

// 2. Kiểm tra dữ liệu các mốc tiến hóa ngoại trang (15/30/45/60/75/90/100)
const t1 = unit.getLevelTierData(1);
assert.strictEqual(t1.tier, 1, 'Lv 1 should be Tier 1 Rookie');
assert.strictEqual(t1.drones, 0, 'Lv 1 should have 0 drones');
assert.strictEqual(t1.sideArmor, false, 'Lv 1 should not have side armor');

const t15 = unit.getLevelTierData(15);
assert.strictEqual(t15.tier, 2, 'Lv 15 should be Tier 2 Vanguard');
assert.strictEqual(t15.sideArmor, true, 'Lv 15 should have side armor');
assert.strictEqual(t15.thrusters, false, 'Lv 15 should not have thrusters yet');

const t30 = unit.getLevelTierData(30);
assert.strictEqual(t30.tier, 3, 'Lv 30 should be Tier 3 Warrior');
assert.strictEqual(t30.thrusters, true, 'Lv 30 should have dual thrusters');

const t45 = unit.getLevelTierData(45);
assert.strictEqual(t45.tier, 4, 'Lv 45 should be Tier 4 Commander');
assert.strictEqual(t45.drones, 1, 'Lv 45 should have 1 drone bit');

const t60 = unit.getLevelTierData(60);
assert.strictEqual(t60.tier, 5, 'Lv 60 should be Tier 5 Elite');
assert.strictEqual(t60.drones, 2, 'Lv 60 should have 2 drone bits');
assert.strictEqual(t60.pauldron, true, 'Lv 60 should have angular pauldrons');

const t75 = unit.getLevelTierData(75);
assert.strictEqual(t75.tier, 6, 'Lv 75 should be Tier 6 Legendary');
assert.strictEqual(t75.drones, 3, 'Lv 75 should have 3 drone bits');
assert.strictEqual(t75.coreGlow, true, 'Lv 75 should have core reactor glow');

const t90 = unit.getLevelTierData(90);
assert.strictEqual(t90.tier, 7, 'Lv 90 should be Tier 7 Mythic');
assert.strictEqual(t90.drones, 3, 'Lv 90 should have 3 drone bits');
assert.strictEqual(t90.laserMatrix, true, 'Lv 90 should have laser matrix');
assert.strictEqual(t90.cyberCrown, true, 'Lv 90 should have cyber crown');

const t100 = unit.getLevelTierData(100);
assert.strictEqual(t100.tier, 8, 'Lv 100 should be Tier 8 Transcendent');
assert.strictEqual(t100.drones, 4, 'Lv 100 should have 4 drone bits');
assert.strictEqual(t100.astralShimmer, true, 'Lv 100 should have astral shimmer');
assert.strictEqual(t100.apexCrest, true, 'Lv 100 should have apex crest');

console.log('✅ Level Tier Configurations match all 7 requirements perfectly!');

// 3. Kiểm tra quy tắc kích thước nghiêm ngặt (Không được phình to như boss)
[1, 15, 30, 45, 60, 75, 90].forEach(lvl => {
  unit.setLevel(lvl, false);
  assert.strictEqual(unit.targetRadius, 26, `At Level ${lvl}, targetRadius must be 26px (not giant!)`);
});

unit.setLevel(100, false);
assert.strictEqual(unit.targetRadius, 28, 'At Level 100 MAX, targetRadius should be 28px (subtle +2px only)');

// Kiểm tra Titan Boss giữ kích thước to độc quyền
const boss = new Unit('b1', 'Boss1', 'RIGHT', 500, 500, cfg);
boss.mutateToTitanBoss();
assert.ok(boss.targetRadius >= 50, `Titan Boss targetRadius must be >= 50px (got ${boss.targetRadius})`);

console.log('✅ Size constraint verified: Regular units remain compact (26-28px), only Boss is giant (54px)!');

// 4. Kiểm tra render context mock không bị lỗi
const mockCtx = new MockCanvasContext();

[1, 15, 30, 45, 60, 75, 90, 100].forEach(lvl => {
  unit.setLevel(lvl, false);
  unit.draw(mockCtx);
});
console.log('✅ draw and drawLevelCosmetics run with 0 errors across all 8 tiers!');

console.log('🎉 ALL AUTOMATED TESTS PASSED SUCCESSFULLY!');
