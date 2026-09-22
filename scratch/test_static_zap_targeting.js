const assert = require('assert');

// Mock SoundEngine & FXManager
global.window = {
  soundEngine: { playStaticZap: () => {} },
  fxManager: { spawnParticle: () => {}, spawnText: () => {} }
};
global.StaticZap = require('../js/skills/static-zap.js');

console.log("=== Testing StaticZap Extended Range & Dynamic Targeting ===");

// 1. Kiểm tra tầm bắn mở rộng (range >= 800)
const zap = new global.StaticZap(100, 100);
assert(zap.range >= 800, `Range must be >= 800, got ${zap.range}`);
console.log(`✓ Range extended verified: ${zap.range}px`);

// 2. Kịch bản 1: Kẻ địch ở gần hơn chướng ngại vật (Enemy at dist 200, Shape at dist 300)
const enemy1 = { x: 300, y: 100, isAlive: true, takeDamage: () => {} };
const enemy2 = { x: 350, y: 100, isAlive: true, takeDamage: () => {} };
const shape1 = { x: 400, y: 100, isAlive: true, takeDamage: () => {} };

const targetWhenEnemyCloser = zap.findTarget([enemy1, enemy2], [shape1]);
assert.strictEqual(targetWhenEnemyCloser, enemy1, "Should target closest enemy when enemy is closer than shape");
console.log("✓ Enemy closer -> Targets Enemy first");

// Test Update phase 0 -> 1 fork logic when Enemy is primary
zap.phase = 0;
zap.timer = 100;
zap.update(16, [enemy1, enemy2], [shape1]);
assert.strictEqual(zap.target, enemy1, "Primary target is enemy1");
assert.strictEqual(zap.forkTarget, enemy2, "Chain arc should prioritize other enemy (enemy2)");
console.log("✓ Primary Enemy -> Chain arc branches to Enemy2");

// 3. Kịch bản 2: Chướng ngại vật ở gần hơn kẻ địch (Shape at dist 150, Enemy at dist 300)
const zap2 = new global.StaticZap(100, 100);
const closeShape = { x: 250, y: 100, isAlive: true, takeDamage: () => {} };
const distantEnemy1 = { x: 400, y: 100, isAlive: true, takeDamage: () => {} };
const distantEnemy2 = { x: 450, y: 100, isAlive: true, takeDamage: () => {} };

const targetWhenShapeCloser = zap2.findTarget([distantEnemy1, distantEnemy2], [closeShape]);
assert.strictEqual(targetWhenShapeCloser, closeShape, "Should target closest obstacle when obstacle is closer than enemy");
console.log("✓ Shape closer -> Targets Shape first");

// Test Update phase 0 -> 1 fork logic when Shape is primary
zap2.phase = 0;
zap2.timer = 100;
zap2.update(16, [distantEnemy1, distantEnemy2], [closeShape]);
assert.strictEqual(zap2.target, closeShape, "Primary target is closeShape");
assert.strictEqual(zap2.forkTarget, distantEnemy1, "Chain arc from shape should prioritize closest enemy (distantEnemy1)");
console.log("✓ Primary Shape -> Chain arc branches to Enemy!");

console.log("\n=======================================================");
console.log("🎉 ALL STATIC ZAP TARGETING & CHAIN ARC TESTS PASSED!");
console.log("=======================================================");
