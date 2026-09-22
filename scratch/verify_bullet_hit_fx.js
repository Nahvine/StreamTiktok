// Test verification for bullet hit FX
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
  fillText: () => {},
  measureText: (txt) => ({ width: 40 }),
  globalAlpha: 1,
  fillStyle: "#fff",
  strokeStyle: "#fff",
  lineWidth: 1
};

// Setup globals
global.window = global;
global.soundEngine = {
  playHit: () => {},
  playShapePop: () => {}
};

require("../js/particles.js");
require("../js/core/bullet.js");

console.log("Testing FXManager.spawnBulletHit...");
const fx = global.fxManager;
assert(typeof fx.spawnBulletHit === "function", "spawnBulletHit must exist on fxManager");

const startActiveParticles = fx.activeParticleCount;
const startActiveShockwaves = fx.activeShockwaveCount;

// Normal bullet hit
fx.spawnBulletHit(100, 100, Math.PI / 4, "#0284c7", false, false);
assert(fx.activeParticleCount > startActiveParticles, "Particles should be activated for bullet hit");
assert(fx.activeShockwaveCount > startActiveShockwaves, "Shockwave ripple should be activated for bullet hit");

// Rose turret hit
const prevPetalCount = fx.activeParticleCount;
fx.spawnBulletHit(150, 150, 0, "#f43f5e", true, false);
assert(fx.activeParticleCount > prevPetalCount, "Rose turret should spawn petal + sparks");

// Test update & draw
fx.update(16.66);
fx.draw(mockCtx);

console.log("Testing Bullet collision trigger...");
const enemy = {
  x: 50,
  y: 50,
  radius: 15,
  isAlive: true,
  takeDamage: function(dmg) {
    this.damageTaken = dmg;
  }
};

const bullet = new Bullet(48, 48, 5, 5, 25, "#38bdf8", null);
bullet.update(16.66, [enemy], [], [], []);

assert(!bullet.isAlive, "Bullet should be dead after hitting enemy");
assert.strictEqual(enemy.damageTaken, 25, "Enemy should take 25 damage");

console.log("ALL TESTS PASSED SUCCESSFULLY!");
