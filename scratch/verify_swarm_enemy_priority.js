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
  strokeText() {}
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
  spawnBulletHit: () => {},
  spawnBiteSlash: () => {}
};

global.window.soundEngine = {
  playExplosion: () => {},
  playTurretShot: () => {},
  playRocketExplosion: () => {},
  playMegaNuke: () => {},
  playShoot: () => {},
  playHit: () => {},
  playLevelUp: () => {},
  playSwarmFlap: () => {},
  playSwarmDevour: () => {}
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
require('../js/skills/flying-swarm.js');
require('../js/skills/clone-army.js');

console.log("--- TEST 1: FlyingSwarm targets distant enemy over nearby center shapes ---");
{
  const owner = { x: 100, y: 300, team: "LEFT", color: "#00d2ff" };
  const swarm = new FlyingSwarm(100, 300, "LEFT", owner, TikTokGameConfig);

  // Close shape in the center (distance ~300px)
  const centerShape = new PolygonShape(1, "pentagon", 400, 300);
  const shapes = [centerShape];

  // Distant enemy at the right side of the map (distance ~1100px)
  const distantEnemy = new Unit(2, "EnemyHero", "RIGHT", 1200, 300, TikTokGameConfig);
  const enemies = [distantEnemy];

  const target = swarm.getBestTarget(100, 300, enemies, shapes);
  assert.strictEqual(target, distantEnemy, "Swarm MUST target distant enemy rather than nearby center shapes");
  console.log("✅ TEST 1 PASSED: Swarm strictly selected enemy over nearby shape!");
}

console.log("--- TEST 2: FlyingSwarm falls back to shapes ONLY when no living enemies exist ---");
{
  const owner = { x: 100, y: 300, team: "LEFT", color: "#00d2ff" };
  const swarm = new FlyingSwarm(100, 300, "LEFT", owner, TikTokGameConfig);

  const centerShape = new PolygonShape(1, "pentagon", 400, 300);
  const shapes = [centerShape];
  const deadEnemy = new Unit(2, "DeadEnemy", "RIGHT", 1200, 300, TikTokGameConfig);
  deadEnemy.isAlive = false;
  deadEnemy.hp = 0;
  const enemies = [deadEnemy];

  const target = swarm.getBestTarget(100, 300, enemies, shapes);
  assert.strictEqual(target, centerShape, "Swarm should target center shape only when enemies are all dead");
  console.log("✅ TEST 2 PASSED: Swarm targets shape when all enemies are dead!");
}

console.log("--- TEST 3: Swarm dynamically switches from shape to newly spawned enemy in update() ---");
{
  const owner = { x: 100, y: 300, team: "LEFT", color: "#00d2ff" };
  const swarm = new FlyingSwarm(100, 300, "LEFT", owner, TikTokGameConfig);

  const centerShape = new PolygonShape(1, "pentagon", 400, 300);
  const shapes = [centerShape];
  const enemies = [];

  // Frame 1: no enemies, targets shape
  swarm.update(16, enemies, shapes);
  assert.strictEqual(swarm._sharedBestTarget, centerShape, "Initial target is shape");

  // Frame 2: New enemy joins battle!
  const newEnemy = new Unit(3, "NewEnemy", "RIGHT", 1300, 300, TikTokGameConfig);
  enemies.push(newEnemy);

  swarm.update(16, enemies, shapes);
  assert.strictEqual(swarm._sharedBestTarget, newEnemy, "Swarm MUST immediately switch target to the new enemy!");
  console.log("✅ TEST 3 PASSED: Swarm dynamically retargets to newly spawned enemy!");
}

console.log("--- TEST 4: CloneArmy prioritizes distant enemies across whole map ---");
{
  const owner = { x: 100, y: 300, team: "LEFT", color: "#00d2ff" };
  const army = new CloneArmy(100, 300, "LEFT", owner, TikTokGameConfig);

  const centerShape = new PolygonShape(1, "pentagon", 400, 300);
  const shapes = [centerShape];
  const distantEnemy = new Unit(4, "EnemyCommander", "RIGHT", 1400, 300, TikTokGameConfig);
  const enemies = [distantEnemy];

  const target = army._findBestTarget(enemies, shapes);
  assert.strictEqual(target, distantEnemy, "CloneArmy MUST target distant enemy over shape");
  console.log("✅ TEST 4 PASSED: CloneArmy targets distant enemy across map!");
}

console.log("\n✨ ALL TESTS COMPLETED SUCCESSFULLY! ✨");
