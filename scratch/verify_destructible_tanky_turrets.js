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
  measureText: () => ({ width: 50 }),
  setLineDash: () => {},
  drawImage: () => {},
  globalAlpha: 1,
  fillStyle: "#fff",
  strokeStyle: "#fff",
  lineWidth: 1
};

global.window = global;
global.avatarManager = { getAvatar: () => null };
global.soundEngine = {
  playTurretShot: () => {},
  playLevelUp: () => {}
};

require("../js/particles.js");
require("../js/core/bullet.js");
require("../js/core/unit.js");
require("../js/skills/sentry-turret.js");

console.log("1. Testing SentryTurret robust base HP (3500 HP)...");
const owner = { name: "ProTank", team: "LEFT", color: "#00d2ff" };
const turret = new SentryTurret(200, 200, "LEFT", owner, {});

assert.strictEqual(turret.maxHp, 3500, "Base MaxHP should be 3500");
assert.strictEqual(turret.hp, 3500, "Base HP should be 3500");

console.log("2. Testing Bonus HP and heal per rose donated (+500 HP/rose)...");
turret.takeDamage(1000);
assert.strictEqual(turret.hp, 2500, "HP should be 2500 after 1000 damage");

turret.addRoseBuff(2, []);
assert.strictEqual(turret.maxHp, 4500, "MaxHP should increase to 4500 (+1000 for 2 roses)");
assert.strictEqual(turret.hp, 3500, "HP should heal to 3500 (+1000 heal for 2 roses)");

console.log("3. Testing Bullet collision against enemy Turret...");
const bullet = new Bullet(198, 198, 5, 0, 50, "#ff2a6d", { team: "RIGHT" });
const initialTurretHp = turret.hp;
const initialShield = turret.shield;

bullet.update(16.66, [], [], [], [], [turret]);

assert(!bullet.isAlive, "Bullet must be consumed upon hitting turret");
assert(turret.shield < initialShield || turret.hp < initialTurretHp, "Turret must take damage from bullet");

console.log("4. Testing Turret Destruction on lethal damage...");
turret.takeDamage(99999);
assert.strictEqual(turret.hp, 0, "Turret HP should be 0");
assert.strictEqual(turret.isAlive, false, "Turret must be dead after lethal damage");

console.log("5. Testing Unit targeting priority against enemy turrets...");
const mockConfig = {
  team1: { color: "#00d2ff", secondaryColor: "#0072ff", accentColor: "#38bdf8" },
  team2: { color: "#ff2a6d", secondaryColor: "#9b00e8", accentColor: "#fb7185" },
  balance: { unitBaseRadius: 26, unitBaseHp: 1000, unitBaseAttack: 40, attackRange: 4000, attackInterval: 1200, bulletSpeed: 16 }
};
const shooter = new Unit("u1", "EnemySniper", "RIGHT", 100, 200, mockConfig);
const liveTurret = new SentryTurret(120, 200, "LEFT", owner, {});

const targetResult = shooter._findBestTarget([], [], [], [], [liveTurret]);
assert.strictEqual(targetResult.target, liveTurret, "Unit should target enemy turret when in range");

console.log("6. Testing HP bar rendering on active turret...");
liveTurret.draw(mockCtx);

console.log("ALL DESTRUCTIBLE TURRET & TANKY HP TESTS PASSED!");
