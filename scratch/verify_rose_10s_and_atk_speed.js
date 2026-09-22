const assert = require("assert");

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
  measureText: () => ({ width: 60 }),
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

console.log("1. Testing BuffNotification pooling in FXManager...");
const fx = global.fxManager;
assert(typeof fx.spawnBuffNotification === "function", "spawnBuffNotification must exist");

const dummyUnit = { x: 200, y: 300, radius: 25, isAlive: true };
fx.spawnBuffNotification(dummyUnit, "⚡ +10s DURATION & +ATK SPEED!", "#fb7185", 3000);

assert.strictEqual(fx.activeBuffNotificationCount, 1);
const bn = fx.buffNotifications[fx.activeBuffNotifications[0]];
assert.strictEqual(bn.text, "⚡ +10s DURATION & +ATK SPEED!");
assert.strictEqual(bn.maxLife, 3000);

// Test update & draw
fx.update(16.66);
fx.draw(mockCtx);

console.log("2. Testing 10s per rose and Attack Speed buff in SentryTurret...");
const turret = new SentryTurret(100, 100, "LEFT", dummyUnit, {});
const initialDuration = turret.duration;
const initialInterval = turret.fireInterval;

turret.addRoseBuff(2, []);

assert.strictEqual(turret.duration, initialDuration + 20000, "Duration must increase by +20,000ms (+10s per rose)");
assert(turret.fireInterval < initialInterval, "fireInterval must decrease (higher attack speed)");
assert.strictEqual(turret.rosesDonated, 3, "Total roses should be 3");

console.log("3. Testing Subtle Bullet Hit FX (spawnBulletHit)...");
fx.spawnBulletHit(150, 150, Math.PI / 2, "#0284c7", false, false);
fx.update(16.66);
fx.draw(mockCtx);

console.log("ALL VERIFICATION CHECKS PASSED!");
