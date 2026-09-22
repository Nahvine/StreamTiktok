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
  spawnDustImpulse: () => {}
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

global.window.KEYBINDS_CONFIG = {
  team1: { name: "Team Blue", color: "#00d2ff" },
  team2: { name: "Team Red", color: "#ff2a6d" },
  balance: {
    gifts: {
      tier1: { duration: 30000, fireInterval: 90, damage: 48, range: 6000, bulletSpeed: 12 },
      tier4: { rocketCount: 4, damagePerRocket: 1200 }
    },
    xp: {
      assistMinDamagePercent: 0.05,
      assistWindowMs: 8000,
      assistScaling: { 1: 0.20, 2: 0.30, 3: 0.40 }
    }
  }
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

console.log("--- TEST 1: Sentry Turret Destruction on Owner Death in update() ---");
{
  const mockOwner = { isAlive: true, name: "Player1", team: "LEFT", color: "#00d2ff" };
  const turret = new SentryTurret(100, 100, "LEFT", mockOwner, window.KEYBINDS_CONFIG);
  assert.strictEqual(turret.isAlive, true, "Turret should be alive initially");

  // Update when owner is alive
  const bullets = [];
  turret.update(16, [], [], bullets);
  assert.strictEqual(turret.isAlive, true, "Turret should still be alive when owner is alive");

  // Kill owner
  mockOwner.isAlive = false;
  turret.update(16, [], [], bullets);
  assert.strictEqual(turret.isAlive, false, "Turret MUST be destroyed immediately when owner dies");
  console.log("✅ TEST 1 PASSED: SentryTurret destroyed in update when owner.isAlive === false");
}

console.log("--- TEST 2: Unit.onDeath() cleans up all owned turrets ---");
{
  const game = new TikTokWarfareGame();
  window.game = game;
  const unit = game.spawnUnit("LEFT", "Alice");
  const enemy = game.spawnUnit("RIGHT", "Bob");

  const turret1 = new SentryTurret(100, 100, "LEFT", unit, window.KEYBINDS_CONFIG);
  const turret2 = new SentryTurret(120, 120, "LEFT", unit, window.KEYBINDS_CONFIG);
  const enemyTurret = new SentryTurret(300, 300, "RIGHT", enemy, window.KEYBINDS_CONFIG);

  game.turrets.push(turret1, turret2, enemyTurret);

  assert.strictEqual(turret1.isAlive, true);
  assert.strictEqual(turret2.isAlive, true);
  assert.strictEqual(enemyTurret.isAlive, true);

  // Kill unit
  unit.onDeath(enemy);

  assert.strictEqual(turret1.isAlive, false, "turret1 must be destroyed when Alice dies");
  assert.strictEqual(turret2.isAlive, false, "turret2 must be destroyed when Alice dies");
  assert.strictEqual(enemyTurret.isAlive, true, "enemyTurret must stay alive");
  console.log("✅ TEST 2 PASSED: Unit.onDeath() cleans up all owned turrets");
}

console.log("--- TEST 3: Instant Auto-Join & Action on ANY Live Event ---");
{
  const game = new TikTokWarfareGame();
  window.game = game;

  // 3A. Test Like event from a brand new viewer
  game.handleIncomingTikTokEvent({
    type: "like",
    user: { id: "viewer_101", name: "Viewer101", avatar: "http://avatar1" },
    count: 5
  });

  const spawnedUnit = game.userUnits.get("viewer_101");
  assert(spawnedUnit, "Unit must be spawned for viewer_101");
  assert.strictEqual(spawnedUnit.name, "Viewer101");
  assert.strictEqual(spawnedUnit.userId, "viewer_101");
  assert.strictEqual(spawnedUnit.isAlive, true);
  assert.strictEqual(game.scores[spawnedUnit.team === "LEFT" ? "team1" : "team2"].likes, 5, "Likes score recorded");
  console.log("✅ TEST 3A PASSED: Like event instantly spawns user and executes like batch");

  // 3B. Test Gift event (Rose) from new viewer
  game.handleIncomingTikTokEvent({
    type: "gift",
    user: { id: "viewer_102", name: "Viewer102", avatar: "http://avatar2" },
    giftName: "Rose",
    giftCount: 2,
    diamondCount: 1
  });

  const donorUnit = game.userUnits.get("viewer_102");
  assert(donorUnit, "Unit must be spawned for viewer_102");
  assert.strictEqual(donorUnit.isAlive, true);
  // Check turrets spawned
  const donorTurrets = game.turrets.filter(t => t.owner === donorUnit);
  assert.strictEqual(donorTurrets.length, 2, "2 turrets deployed for Rose gift");
  console.log("✅ TEST 3B PASSED: Gift event instantly spawns user and triggers sentry turret");

  // 3C. Test Comment event from dead viewer -> resurrects / auto-joins instantly
  spawnedUnit.isAlive = false; // Player 101 dies
  game.handleIncomingTikTokEvent({
    type: "comment",
    user: { id: "viewer_101", name: "Viewer101", avatar: "http://avatar1" },
    text: "hello world"
  });

  const respawnedUnit = game.userUnits.get("viewer_101");
  assert(respawnedUnit && respawnedUnit.isAlive, "Viewer101 must be respawned on new comment");
  console.log("✅ TEST 3C PASSED: Dead user automatically respawns and comments on new interaction");

  // 3D. Test Follow event
  game.handleIncomingTikTokEvent({
    type: "follow",
    user: { id: "viewer_103", name: "Viewer103", avatar: "http://avatar3" }
  });
  const followerUnit = game.userUnits.get("viewer_103");
  assert(followerUnit && followerUnit.isAlive, "Follower unit spawned");
  assert(game.rockets.length >= 4, "Rocket barrage launched on follow");
  console.log("✅ TEST 3D PASSED: Follow event instantly spawns user and fires rockets");
}

console.log("\n✨ ALL TESTS PASSED SUCCESSFULLY! ✨");
