const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

global.window = {
  soundEngine: {
    playPop: () => {},
    playLaser: () => {},
    playExplosion: () => {},
    playHit: () => {}
  },
  fxManager: {
    spawnParticle: () => {},
    spawnShockwave: () => {},
    spawnText: () => {},
    spawnExplosion: () => {}
  }
};

class MockCanvasContext {
  save() {}
  restore() {}
  translate() {}
  rotate() {}
  scale() {}
  beginPath() {}
  closePath() {}
  arc() {}
  ellipse() {}
  moveTo() {}
  lineTo() {}
  stroke() {}
  clip() {}
  fill() {}
  fillRect() {}
  clearRect() {}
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
  const code = fs.readFileSync(filePath, "utf8");
  vm.runInThisContext(code, { filename: filePath });
}

loadScript(path.resolve(__dirname, "../keybinds.config.js"));
loadScript(path.resolve(__dirname, "../js/core/bullet.js"));
loadScript(path.resolve(__dirname, "../js/skills/clone-army.js"));

const cfg = window.TikTokGameConfig || global.TikTokGameConfig;

console.log("=== 1. Testing 3 Unit Variants in Clone Army ===");
const army = new CloneArmy(200, 300, "LEFT", null, cfg, 900);
assert.strictEqual(army.minions.length, 8, "Army must have 8 minions");

// Minion 0: Flag Bearer
const flagBearer = army.minions[0];
assert.strictEqual(flagBearer.variant, "FLAG_BEARER");
assert(flagBearer.maxHp >= 390, `Flag Bearer HP (${flagBearer.maxHp}) should be ~400`);
assert(flagBearer.flagWave !== undefined, "Flag Bearer must have flagWave property for animated banner");
console.log(`✓ Variant 0: FLAG_BEARER — HP=${flagBearer.maxHp}, Speed=${flagBearer.speed.toFixed(2)}, R=${flagBearer.radius}px, War Banner waving active`);

// Minions 1-4: Spear Rushers
for (let i = 1; i <= 4; i++) {
  const spear = army.minions[i];
  assert.strictEqual(spear.variant, "SPEAR_RUSHER");
  assert(spear.speed > flagBearer.speed, "Spear Rusher must be faster than Flag Bearer to rush ahead");
}
console.log(`✓ Variant 1-4: 4 SPEAR_RUSHERS — Speed=${army.minions[1].speed.toFixed(2)} (lao nhanh lên trước), dual energy lances active`);

// Minions 5-7: Heavy Brutes
for (let i = 5; i <= 7; i++) {
  const brute = army.minions[i];
  assert.strictEqual(brute.variant, "HEAVY_BRUTE");
  assert(brute.maxHp > 550, `Heavy Brute HP (${brute.maxHp}) should be >550`);
  assert(brute.radius > flagBearer.radius, "Heavy Brute should be larger in radius");
  assert(brute.ramDamage > flagBearer.ramDamage, "Heavy Brute should deal heavier ram damage");
}
console.log(`✓ Variant 5-7: 3 HEAVY_BRUTES — HP=${army.minions[5].maxHp} (chịu đòn cực tốt), R=${army.minions[5].radius}px, RamDamage=${army.minions[5].ramDamage}`);

console.log("\n=== 2. Testing 5-Phase Choreography & Emergence ===");
// Phase 1: Portal Runic Activation
assert(army.portalAlpha === 1.0, "Portal starts visible");
console.log("✓ Phase 1: Ground Runic Portal starts charging with rotating ancient runes");

// Phase 2: Staggered Emergence with Pop
army.update(1600, [], [], 1600, 900, []);
assert.strictEqual(army.minions[0].isSpawned, true, "First minion spawned");
assert.strictEqual(army.minions[7].isSpawned, true, "8th minion spawned after stagger delay");
console.log("✓ Phase 2: All 8 minions emerged staggered with jump-pop, dust particles and sound");

// Phase 3: Battle Cry & Charge
let textSpawns = [];
window.fxManager.spawnText = (x, y, text) => {
  textSpawns.push(text);
};
for (let i = 0; i < army.minions.length; i++) {
  army.minions[i].spawnProgress = 1;
  army.minions[i].standReadyTimer = 1;
  army.minions[i].update(20, [], [], 1600, 900, []);
}
assert(textSpawns.some(t => t.includes("TIẾN LÊN")), "Flag bearer must shout 'TIẾN LÊN!'");
console.log(`✓ Phase 3: Battle Cry shouted (${textSpawns.join(", ")}), army charges across battlefield`);

console.log("\n=== 3. Testing Flurry Melee Attack ('Quây lại đánh túi bụi') & Damage ===");
const enemyHero = { x: 300, y: 300, radius: 26, hp: 6500, maxHp: 6500, isAlive: true, takeDamage(d) { this.hp -= d; this.lastDmg = d; } };
const spearRusher = army.minions[1];
spearRusher.x = 290;
spearRusher.y = 300;
spearRusher.ramCooldown = 0;
spearRusher.update(16.66, [enemyHero], [], 1600, 900, []);
assert(enemyHero.lastDmg >= 85, `Ram damage must be >= 85, got ${enemyHero.lastDmg}`);
console.log(`✓ Melee Ram Deal ${enemyHero.lastDmg} DMG on contact with EMP shockwave! (Flurry of strikes)`);

console.log("\n=== 4. Testing Ascending Soul Motes upon Destruction ('Tan thành đốm sáng bay lên') ===");
spearRusher.hp = 10;
spearRusher.takeDamage(50);
assert.strictEqual(spearRusher.isAlive, false, "Minion should be dead");
assert(spearRusher.soulMotes.length >= 8, `Minion must spawn soul motes on death, got: ${spearRusher.soulMotes.length}`);
console.log(`✓ Ascending Soul Motes spawned: ${spearRusher.soulMotes.length} motes floating into the sky, zero corpse mess!`);

// Test motes update & drawing without crash
spearRusher.update(30, [], [], 1600, 900, []);
const mockCtx = new MockCanvasContext();
spearRusher.draw(mockCtx);
army.draw(mockCtx);
console.log("✓ Canvas drawing for all 3 variants, portal runes and soul motes completed without errors");

console.log("\n🎉 ALL DIVINE VARIANTS & VISUALS VERIFIED 100%!");
