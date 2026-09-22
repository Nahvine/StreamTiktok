const assert = require("assert");

// Mock Canvas Context
const mockCtx = {
  save: () => {},
  restore: () => {},
  beginPath: () => {},
  moveTo: () => {},
  lineTo: () => {},
  arc: () => {},
  stroke: () => {},
  fill: () => {},
  translate: () => {},
  rotate: () => {},
  scale: () => {},
  rect: () => {},
  roundRect: () => {},
  fillRect: () => {},
  strokeRect: () => {},
  fillText: () => {},
  measureText: () => ({ width: 50 }),
  setLineDash: () => {},
  drawImage: () => {},
  globalAlpha: 1,
  fillStyle: "#fff",
  strokeStyle: "#fff",
  lineWidth: 1
};

global.window = global;
global.soundEngine = {
  playTurretShot: () => {},
  playLevelUp: () => {}
};

require("../js/particles.js");
require("../js/core/bullet.js");
require("../js/skills/sentry-turret.js");

console.log("1. Testing Single Rose Sentry Turret Creation...");
const turret = new SentryTurret(100, 100, "LEFT", { name: "Player1", color: "#00d2ff" }, {});
assert.strictEqual(turret.rosesDonated, 1);
assert.strictEqual(turret.duration, 30000);
assert.strictEqual(turret.shield, 0);

console.log("2. Testing Continuous Rose Scaling (Tặng thêm 9 hoa -> Tổng 10 hoa)...");
const initDmg = turret.damage;
turret.addRoseBuff(9, []);

assert.strictEqual(turret.rosesDonated, 10, "Total roses should be 10");
assert.strictEqual(turret.duration, 30000 + 9 * 10000, "Duration should increase by 90,000ms (+90s)");
assert.strictEqual(turret.shield, 900, "Shield should increase by 900");
assert.strictEqual(turret.damage, initDmg + 9 * 1.5, "Damage should increase by 13.5");
assert(turret.instantBarrageQueue > 0, "Instant barrage queue should have bullets queued");

console.log("3. Testing Recoil & Spring Recovery...");
const bullets = [];
turret.deployProgress = 1.0;
turret.target = { x: 300, y: 100, isAlive: true };
turret.fire(bullets);

assert(bullets.length === 1, "Should fire 1 bullet");
assert(turret.bodyRecoil > 0, "Body recoil should be active after firing");
assert(turret.recoilLeft > 0 || turret.recoilRight > 0, "Barrel recoil should be active");

const initialBodyRecoil = turret.bodyRecoil;
turret.update(16.66, [], [], bullets);
assert(turret.bodyRecoil < initialBodyRecoil, "Body recoil should decay over time");

console.log("4. Testing Turret Rendering with HUD & Shield...");
turret.draw(mockCtx);

console.log("5. Testing Damage & Shield Absorption...");
turret.takeDamage(400);
assert.strictEqual(turret.shield, 500, "Shield should be reduced from 900 to 500");
assert.strictEqual(turret.hp, 8000, "HP should remain full while shield holds");

console.log("ALL VERIFICATION CHECKS PASSED!");
