const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const path = require('path');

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
  createElement: () => new MockCanvas(140, 140)
};
global.OffscreenCanvas = MockCanvas;

function loadScript(filePath) {
  const code = fs.readFileSync(filePath, 'utf8');
  vm.runInThisContext(code, { filename: filePath });
}

loadScript(path.resolve(__dirname, '../keybinds.config.js'));
loadScript(path.resolve(__dirname, '../js/audio.js'));
loadScript(path.resolve(__dirname, '../js/avatars.js'));
loadScript(path.resolve(__dirname, '../js/particles.js'));
loadScript(path.resolve(__dirname, '../js/core/bullet.js'));
loadScript(path.resolve(__dirname, '../js/core/unit.js'));
loadScript(path.resolve(__dirname, '../js/core/polygon.js'));
loadScript(path.resolve(__dirname, '../js/gifts/rocket.js'));
loadScript(path.resolve(__dirname, '../js/gifts/laser-beam.js'));
loadScript(path.resolve(__dirname, '../js/gifts/cluster-bomb.js'));
loadScript(path.resolve(__dirname, '../js/gifts/mega-nuke.js'));
loadScript(path.resolve(__dirname, '../js/skills/sentry-turret.js'));
loadScript(path.resolve(__dirname, '../js/skills/crescent-wave.js'));
loadScript(path.resolve(__dirname, '../js/skills/flying-swarm.js'));
loadScript(path.resolve(__dirname, '../js/skills/clone-army.js'));

const cfg = global.TikTokGameConfig;

console.log('====================================================');
console.log('TIKTOK LIVE WARFARE — GAME OVERVIEW & SPEC TEST SUITE');
console.log('====================================================');

// ------------------------------------------------------------------
// 1. XP CURVE & MILESTONES (Section 2 of TASK_GOAL_XP_AND_ASSIST & 6.1)
// ------------------------------------------------------------------
console.log('\n[1] Testing Level Curve xpNeeded(L) = 120 + L*30 + floor(L^2.15 * 5)...');
const dummyUnit = new Unit(1, "TestHero", "LEFT", 100, 100, cfg);

assert.strictEqual(dummyUnit.getXpNeeded(1), 155, "Level 1 XP must be 155");
console.log('  ✓ Level 1: ' + dummyUnit.getXpNeeded(1) + ' XP (Expected: 155)');

assert.ok(Math.abs(dummyUnit.getXpNeeded(15) - 2260) <= 5, "Level 15 XP must be ~2260");
console.log('  ✓ Level 15: ' + dummyUnit.getXpNeeded(15) + ' XP (Expected: ~2260)');

const lv30 = dummyUnit.getXpNeeded(30);
assert.strictEqual(lv30, 8515, "Level 30 XP matches formula 8515");
console.log('  ✓ Level 30: ' + lv30 + ' XP');

const lv99 = dummyUnit.getXpNeeded(99);
assert.strictEqual(lv99, 100720, "Level 99->100 XP matches formula 100,720 (~101,000)");
console.log('  ✓ Level 99 -> 100: ' + lv99 + ' XP (~101,000)');

// ------------------------------------------------------------------
// 2. STRICT UNIT SIZING (Section 5.1 of GAME_OVERVIEW.md)
// ------------------------------------------------------------------
console.log('\n[2] Testing Strict Unit Size Constraints (26px, 28px max, 54px boss)...');
const u = new Unit(2, "Sizer", "LEFT", 100, 100, cfg);
assert.strictEqual(u.radius, 26, "Default radius must be 26px");

// Level 1-99
u.level = 15;
u.onKillEnemy(false);
assert.strictEqual(u.targetRadius, 26, "Level 15 radius must remain 26px");

u.level = 98;
u.onKillEnemy(false);
assert.strictEqual(u.level, 99);
assert.strictEqual(u.targetRadius, 26, "Level 99 radius must remain 26px");

// Level 100
u.level = 99;
u.onKillEnemy(false);
assert.strictEqual(u.level, 100);
assert.strictEqual(u.targetRadius, 28, "Level 100 radius must be 28px");

// Classes must NOT inflate unit radius
u.level = 10;
u.evolveToClass("tanker");
assert.strictEqual(u.targetRadius, 26, "Tanker must maintain 26px radius (no bulging)");
u.evolveToClass("destroyer");
assert.strictEqual(u.targetRadius, 26, "Destroyer must maintain 26px radius (no bulging)");

// Titan Boss
u.mutateToTitanBoss();
assert.ok(Math.abs(u.targetRadius - 54.6) < 1.0, "Titan Boss must be giant (R ~ 54px)");
console.log('  ✓ Regular unit R=26px, Lv100 R=28px, Boss R=' + Math.round(u.targetRadius) + 'px passed.');

// ------------------------------------------------------------------
// 3. TARGET KILL & ASSIST DISTRIBUTION (Section 3 of TASK_GOAL_XP_AND_ASSIST)
// ------------------------------------------------------------------
console.log('\n[3] Testing Target Kill & Assist Scaling (Killer 40%, Assisters 20%-40%, Sink 20%)...');

function testCombatKill(victimLevel, assisterCount) {
  const killer = new Unit(10, "Killer", "LEFT", 100, 100, cfg);
  let killerGained = 0;
  const origKillerGainXp = killer.gainXp.bind(killer);
  killer.gainXp = function(amount, reason) {
    killerGained += amount;
    return origKillerGainXp(amount, reason);
  };

  const victim = new Unit(20, "Victim", "RIGHT", 200, 200, cfg);
  victim.level = victimLevel;
  victim.maxHp = 1000;
  victim.hp = 1000;

  const assisters = [];
  const assisterGained = [];
  for (let i = 0; i < assisterCount; i++) {
    const a = new Unit(30 + i, "Assister_" + i, "LEFT", 120, 120, cfg);
    assisters.push(a);
    let gained = 0;
    const origGain = a.gainXp.bind(a);
    a.gainXp = function(amount, reason) {
      gained += amount;
      return origGain(amount, reason);
    };
    assisterGained.push(() => gained);
    // Deal 10% maxHp (> 5% threshold)
    victim.takeDamage(100, a);
  }

  // Killer finishes off victim
  victim.takeDamage(1000, killer);

  const totalTargetXp = 160 + victimLevel * 40;
  const expectedKillerXp = Math.round(totalTargetXp * 0.40);
  assert.strictEqual(killerGained, expectedKillerXp, `Killer must get 40% = ${expectedKillerXp}`);

  if (assisterCount === 0) {
    // 0 assisters
  } else if (assisterCount === 1) {
    const expectedAssistXp = Math.floor(totalTargetXp * 0.20);
    assert.strictEqual(assisterGained[0](), expectedAssistXp, "1 Assister gets exactly 20%");
    assert.strictEqual(assisters[0].assists, 1);
  } else if (assisterCount === 2) {
    const expectedAssistXp = Math.floor((totalTargetXp * 0.30) / 2);
    assert.strictEqual(assisterGained[0](), expectedAssistXp, "2 Assisters get 15% each");
    assert.strictEqual(assisterGained[1](), expectedAssistXp, "2 Assisters get 15% each");
  } else {
    const expectedAssistXp = Math.floor((totalTargetXp * 0.40) / assisterCount);
    for (let i = 0; i < assisterCount; i++) {
      assert.strictEqual(assisterGained[i](), expectedAssistXp, `>=3 Assisters get floor(40% / N) each`);
    }
  }
}

testCombatKill(10, 0);
console.log('  ✓ 0 Assisters: Killer gets 40%, 60% sink.');
testCombatKill(10, 1);
console.log('  ✓ 1 Assister: Killer gets 40%, Assister gets 20%, 40% sink.');
testCombatKill(10, 2);
console.log('  ✓ 2 Assisters: Killer gets 40%, each assister gets 15% (30% pool), 30% sink.');
testCombatKill(10, 4);
console.log('  ✓ 4 Assisters: Killer gets 40%, each assister gets 10% (40% pool), 20% sink.');

// ------------------------------------------------------------------
// 4. DIEP.IO SHAPES & ALPHA PENTAGON (Section 4 of TASK_GOAL_XP_AND_ASSIST)
// ------------------------------------------------------------------
console.log('\n[4] Testing Diep Shapes XP & Alpha Pentagon 60/40 Split...');
const sq = new PolygonShape(1, "square", 0, 0);
assert.strictEqual(sq.xp, 25, "Square must be 25 XP");

const tri = new PolygonShape(2, "triangle", 0, 0);
assert.strictEqual(tri.xp, 55, "Triangle must be 55 XP");

const pent = new PolygonShape(3, "pentagon", 0, 0);
assert.strictEqual(pent.xp, 150, "Pentagon must be 150 XP");

const alpha = new PolygonShape(4, "alpha", 0, 0);
assert.strictEqual(alpha.xp, 850, "Alpha Pentagon must be 850 XP");

// Test Alpha Pentagon 60% killer and 40% assisters
const alphaKiller = new Unit(50, "AlphaKiller", "LEFT", 100, 100, cfg);
let akGained = 0;
alphaKiller.gainXp = (amt) => { akGained += amt; };

const alphaHelper = new Unit(51, "AlphaHelper", "LEFT", 100, 100, cfg);
let ahGained = 0;
alphaHelper.gainXp = (amt) => { ahGained += amt; };

alpha.takeDamage(500, alphaHelper);
alpha.takeDamage(4000, alphaKiller);

assert.strictEqual(akGained, 510, "Alpha Killer must get 60% = 510 XP");
assert.strictEqual(ahGained, 340, "Alpha Helper must get 40% = 340 XP");
console.log('  ✓ Shapes: Square 25 XP, Triangle 55 XP, Pentagon 150 XP.');
console.log('  ✓ Alpha Pentagon 850 XP: Killer gets 510 XP (60%), Helper gets 340 XP (40%).');

// ------------------------------------------------------------------
// 5. TITAN BOSS XP REWARDS (Section 4.5 of TASK_GOAL_XP_AND_ASSIST)
// ------------------------------------------------------------------
console.log('\n[5] Testing Titan Boss XP (4000 Total: 1600 Killer, max 1600 Assisters, 15 per hit)...');
const boss = new Unit(60, "NemesisBoss", "RIGHT", 500, 500, cfg);
boss.mutateToTitanBoss();

const hunter = new Unit(70, "HunterA", "LEFT", 450, 450, cfg);
let hunterTotalXp = 0;
hunter.gainXp = (amt) => { hunterTotalXp += amt; };

boss.takeDamage(600, hunter);
assert.ok(hunterTotalXp >= 15, "Hitting Titan Boss directly awards 15 XP to hunter");

// Destroy Titan Boss
const bossKiller = new Unit(71, "HunterKiller", "LEFT", 450, 450, cfg);
let bkTotalXp = 0;
bossKiller.gainXp = (amt) => { bkTotalXp += amt; };

boss.takeDamage(20000, bossKiller);

assert.strictEqual(bkTotalXp, 15 + 1600, "Titan Boss Killer gets 15 on-hit + 40% of 4000 (1600 XP) = 1615 XP");
assert.strictEqual(hunterTotalXp, 15 + 800, "1 Assister on Boss gets 15 on-hit + 20% of 4000 (800 XP) = 815 XP");
console.log('  ✓ Titan Boss: 15 XP per hit, 1600 XP to killer, 800 XP to single assister verified.');

// ------------------------------------------------------------------
// 6. KEYBINDS & SYSTEM INTEGRITY
// ------------------------------------------------------------------
console.log('\n[6] Testing Keybinds Configuration...');
assert.strictEqual(cfg.team1.keybinds.giftBracelet, "z", "Team 1 Bracelet bound to Z");
assert.strictEqual(cfg.team2.keybinds.giftBracelet, "l", "Team 2 Bracelet bound to L");
assert.strictEqual(cfg.team1.keybinds.giftFingerHeart, "v", "Team 1 Heart bound to V");
assert.strictEqual(cfg.team2.keybinds.giftFingerHeart, "n", "Team 2 Heart bound to N");
assert.strictEqual(cfg.team2.keybinds.like, "p", "Team 2 Like bound to P");
assert.strictEqual(cfg.team2.keybinds.share, "o", "Team 2 Share bound to O");
console.log('  ✓ Keybindings match GAME_OVERVIEW.md specifications.');

console.log('\n====================================================');
console.log('🎉 ALL GAME OVERVIEW & SPEC CHECKS PASSED 100%!');
console.log('====================================================\n');
