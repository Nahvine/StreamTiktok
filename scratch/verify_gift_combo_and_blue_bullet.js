const assert = require("assert");

// Mock browser globals
global.window = global;
global.window.innerWidth = 1600;
global.window.innerHeight = 900;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.requestAnimationFrame = () => {};
global.performance = { now: () => Date.now() };
global.devicePixelRatio = 1;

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
  constructor(w = 1600, h = 900) { this.width = w; this.height = h; this.style = {}; }
  getContext() { return new MockCanvasContext(); }
  addEventListener() {}
}

const mockCanvasInstance = new MockCanvas(1600, 900);

global.document = {
  readyState: "complete",
  addEventListener: () => {},
  removeEventListener: () => {},
  querySelectorAll: () => [],
  querySelector: () => null,
  body: { appendChild: () => {}, removeChild: () => {} },
  getElementById: (id) => {
    if (id === "gameCanvas") return mockCanvasInstance;
    if (id === "megaBanner") return { classList: { remove: () => {}, add: () => {} } };
    if (id === "megaBannerText") return { innerText: "" };
    return {
      classList: { remove: () => {}, add: () => {}, toggle: () => {} },
      style: {},
      innerText: "",
      innerHTML: "",
      children: [],
      addEventListener: () => {},
      appendChild: () => {},
      removeChild: () => {},
      prepend: () => {},
      remove: () => {}
    };
  },
  createElement: () => {
    const el = new MockCanvas(140, 140);
    el.classList = { add: () => {}, remove: () => {} };
    el.children = [];
    el.appendChild = () => {};
    el.removeChild = () => {};
    el.prepend = () => {};
    el.remove = () => {};
    return el;
  }
};

global.window.fxManager = {
  spawnShockwave: () => {},
  spawnExplosion: () => {},
  spawnParticle: () => {},
  spawnText: () => {},
  spawnSpeechBubble: () => {},
  spawnFloatingHeart: () => {},
  triggerShake: () => {},
  spawnShellCasing: () => {},
  spawnBuffNotification: () => {},
  spawnDustImpulse: () => {},
  spawnBulletHit: () => {}
};

global.window.soundEngine = {
  playExplosion: () => {},
  playTurretShot: () => {},
  playRocketExplosion: () => {},
  playMegaNuke: () => {},
  playShoot: () => {},
  playHit: () => {},
  playLevelUp: () => {}
};

global.window.avatarManager = {
  getRandomName: () => "TestPlayer",
  getAvatar: () => "default.png"
};

const TikTokGameConfig = require('../keybinds.config.js');
global.window.TikTokGameConfig = TikTokGameConfig;
global.TikTokGameConfig = TikTokGameConfig;

require('../js/core/bullet.js');
require('../js/core/polygon.js');
require('../js/core/unit.js');
require('../js/skills/sentry-turret.js');
require('../js/gifts/rocket.js');
require('../js/game.js');

console.log("--- TEST 1: TikTok Gift Combo Streak Delta Calculation ---");
{
  const game = new TikTokWarfareGame();
  window.game = game;
  const unit = game.spawnUnit("LEFT", "ViewerCombo");
  unit.userId = "user_combo_1";

  // Simulate TikTok 50-Rose Combo Stream (events 1, 2, 3, ..., 50)
  for (let repeatCount = 1; repeatCount <= 50; repeatCount++) {
    game.handleUserGift(unit, {
      user: { id: "user_combo_1", name: "ViewerCombo" },
      giftName: "Rose",
      repeatCount: repeatCount,
      diamondCount: 1
    });
  }

  // Team 1 gifts score should be EXACTLY 50 (not 1+2+...+50 = 1275)
  assert.strictEqual(game.scores.team1.gifts, 50, `Expected exactly 50 roses, got ${game.scores.team1.gifts}`);
  
  // Turret roses donated should also reflect accurate count
  const myTurrets = game.turrets.filter(t => t.owner === unit);
  assert.strictEqual(myTurrets.length, 2, "Should have max 2 turrets");
  
  console.log(`✅ TEST 1 PASSED: 50-combo streak registered exactly ${game.scores.team1.gifts} gifts (No duplication)!`);
}

console.log("--- TEST 2: Team Blue Turret Shoots Blue Bullets ---");
{
  const game = new TikTokWarfareGame();
  const blueUnit = game.spawnUnit("LEFT", "BlueCommander");
  const redUnit = game.spawnUnit("RIGHT", "RedCommander");

  const blueTurret = new SentryTurret(200, 300, "LEFT", blueUnit, window.TikTokGameConfig);
  const redTurret = new SentryTurret(800, 300, "RIGHT", redUnit, window.TikTokGameConfig);

  assert.strictEqual(blueTurret.color, "#00d2ff", "Blue turret color should be cyan/blue");
  assert.strictEqual(redTurret.color, "#ff2a6d", "Red turret color should be red/pink");

  const bullets = [];
  // Force fire
  blueTurret.fire(bullets);
  assert.strictEqual(bullets.length, 1);
  const blueBullet = bullets[0];
  assert.strictEqual(blueBullet.color, "#00d2ff", "Blue turret bullet MUST be blue (#00d2ff)");

  redTurret.fire(bullets);
  assert.strictEqual(bullets.length, 2);
  const redBullet = bullets[1];
  assert.strictEqual(redBullet.color, "#ff2a6d", "Red turret bullet MUST be red (#ff2a6d)");

  console.log("✅ TEST 2 PASSED: Blue turret shoots Blue (#00d2ff) bullets and Red turret shoots Red (#ff2a6d) bullets!");
}

console.log("--- TEST 3: Flanking Dual Turret Spawn Positions ---");
{
  const game = new TikTokWarfareGame();
  const unit = game.spawnUnit("LEFT", "Tactician");
  unit.x = 300;
  unit.y = 400;

  // Gift 2 roses
  game.triggerSentryTurretFromUnit(unit, "Rose", 2);
  const turrets = game.turrets.filter(t => t.owner === unit);
  assert.strictEqual(turrets.length, 2);

  const t1 = turrets[0];
  const t2 = turrets[1];

  assert(Math.abs(t1.y - t2.y) >= 100, `Turret distance vertically should be >= 100px (got ${Math.abs(t1.y - t2.y)}px)`);
  console.log(`✅ TEST 3 PASSED: Dual turrets flank gracefully (Y1=${t1.y}, Y2=${t2.y}, dist=${Math.abs(t1.y - t2.y)}px)!`);
}

console.log("--- TEST 4: SentryTurret.draw executes without errors ---");
{
  const blueTurret = new SentryTurret(200, 300, "LEFT", { name: "Alice", color: "#00d2ff" }, window.TikTokGameConfig);
  const ctx = new MockCanvasContext();
  blueTurret.draw(ctx);
  console.log("✅ TEST 4 PASSED: Clean HUD & HP bar drawing executed without errors!");
}

console.log("\n✨ ALL TESTS COMPLETED SUCCESSFULLY! ✨");
process.exit(0);
