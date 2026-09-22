const fs = require("fs");
const vm = require("vm");

global.window = global;
global.window.innerWidth = 1920;
global.window.innerHeight = 1080;
global.window.addEventListener = () => {};
global.requestAnimationFrame = () => {};
global.performance = { now: () => Date.now() };
global.Image = class { constructor() { this.onload = null; this.src = ""; } };

class MockCanvasContext {
  save() {} restore() {} translate() {} rotate() {} scale() {} setTransform() {} clip() {}
  clearRect() {} beginPath() {} closePath() {} moveTo() {} lineTo() {}
  roundRect() {} arc() {} ellipse() {} stroke() {} fill() {}
  fillRect() {} strokeRect() {} rect() {} drawImage() {} setLineDash() {}
  fillText() {} measureText() { return { width: 50 }; }
  quadraticCurveTo() {} bezierCurveTo() {}
  createLinearGradient() { return { addColorStop: () => {} }; }
  createRadialGradient() { return { addColorStop: () => {} }; }
}

class MockCanvas {
  constructor(w = 1920, h = 1080) { this.width = w; this.height = h; this.style = {}; }
  getContext() { return new MockCanvasContext(); }
  getBoundingClientRect() { return { left: 0, top: 0, width: this.width, height: this.height }; }
  addEventListener() {}
}

global.document = {
  getElementById: (id) => {
    if (id === 'gameCanvas' || (id && id.toLowerCase().includes('canvas'))) {
      return new MockCanvas(1920, 1080);
    }
    return {
      innerText: '',
      style: {},
      classList: { add: () => {}, remove: () => {}, toggle: () => {} },
      addEventListener: () => {},
      appendChild: () => {},
      prepend: () => {},
      children: []
    };
  },
  createElement: (tag) => {
    if (tag === 'canvas') return new MockCanvas(140, 140);
    return { style: {}, appendChild: () => {}, addEventListener: () => {} };
  },
  addEventListener: () => {}
};
global.OffscreenCanvas = MockCanvas;

function loadScript(path) {
  const code = fs.readFileSync(path, "utf8");
  vm.runInThisContext(code, { filename: path });
}

loadScript("./keybinds.config.js");
loadScript("./js/audio/combat-audio.js");
loadScript("./js/audio/skill-audio.js");
loadScript("./js/audio/gift-audio.js");
loadScript("./js/audio.js");
loadScript("./js/avatars.js");
loadScript("./js/particles.js");
loadScript("./js/core/polygon.js");
loadScript("./js/core/bullet.js");
loadScript("./js/unit/unit-targeting.js");
loadScript("./js/unit/unit-progression.js");
loadScript("./js/unit/unit-combat.js");
loadScript("./js/unit/unit-weapons.js");
loadScript("./js/unit/unit-statuses.js");
loadScript("./js/unit/unit-renderer.js");
loadScript("./js/unit/unit-movement.js");
loadScript("./js/core/unit.js");
loadScript("./js/skills/sentry-turret.js");
loadScript("./js/skills/crescent-wave.js");
loadScript("./js/skills/flying-swarm.js");
loadScript("./js/skills/clone-army.js");
loadScript("./js/gifts/rocket.js");
loadScript("./js/gifts/laser-beam.js");
loadScript("./js/gifts/cluster-bomb.js");
loadScript("./js/gifts/mega-nuke.js");
loadScript("./js/game.js");

console.log("=== PROFILING 400 UNITS (200 BLUE vs 200 RED) UNDER EXTREME CHAOS ===");

const game = window.tiktokGame || new window.TikTokWarfareGame();
global.game = game;

// Spawn 200 Blue and 200 Red
for (let i = 0; i < 200; i++) {
  game.spawnUnit("LEFT", `Blue_${i}`, i % 4 === 0 ? "tanker" : (i % 4 === 1 ? "destroyer" : "sniper"));
  game.spawnUnit("RIGHT", `Red_${i}`, i % 4 === 0 ? "tanker" : (i % 4 === 1 ? "destroyer" : "sniper"));
}

// Spawn some turrets & swarms & crescent waves
for (let i = 0; i < 15; i++) {
  const bUnit = game.units[i * 2];
  const rUnit = game.units[i * 2 + 1];
  if (window.SentryTurret) {
    game.turrets.push(new SentryTurret(bUnit, bUnit.x + 30, bUnit.y, "LEFT"));
    game.turrets.push(new SentryTurret(rUnit, rUnit.x - 30, rUnit.y, "RIGHT"));
  }
}

// Warmup
for (let f = 0; f < 30; f++) {
  game.update(16.66);
}

const metrics = {
  unitUpdateMs: 0,
  bulletUpdateMs: 0,
  turretUpdateMs: 0,
  gameDrawMs: 0,
  totalFrameMs: 0,
  bulletCount: 0
};

const RUN_FRAMES = 120;
console.log(`Running profile for ${RUN_FRAMES} frames...`);

for (let f = 0; f < RUN_FRAMES; f++) {
  // Trigger continuous firing like a real livestream with 400 people
  for (let s = 0; s < 30; s++) {
    const u = game.units[Math.floor(Math.random() * game.units.length)];
    if (u && u.isAlive) {
      const target = { x: u.team === "LEFT" ? 1400 : 400, y: u.y, isAlive: true };
      const b = u.manualFire(target);
      if (Array.isArray(b)) game.bullets.push(...b);
      else if (b) game.bullets.push(b);
    }
  }

  const fStart = Date.now();

  // Profile unit update
  const uStart = Date.now();
  // We measure game.update components
  game.update(16.66);
  const uEnd = Date.now();

  // Profile draw
  const dStart = Date.now();
  game.draw();
  const dEnd = Date.now();

  const fEnd = Date.now();

  metrics.totalFrameMs += (fEnd - fStart);
  metrics.gameDrawMs += (dEnd - dStart);
  metrics.unitUpdateMs += (uEnd - uStart);
  metrics.bulletCount += game.bullets.length;
}

const avgFrameMs = (metrics.totalFrameMs / RUN_FRAMES).toFixed(2);
const avgFps = (1000 / Math.max(1, avgFrameMs)).toFixed(1);
const avgUpdateMs = (metrics.unitUpdateMs / RUN_FRAMES).toFixed(2);
const avgDrawMs = (metrics.gameDrawMs / RUN_FRAMES).toFixed(2);
const avgBullets = Math.round(metrics.bulletCount / RUN_FRAMES);

console.log("\n================ PROFILE RESULTS (400 UNITS) ================");
console.log(`Average Total Frame Time: ${avgFrameMs} ms  (Equivalent to ~${avgFps} FPS)`);
console.log(`- Game Logic Update Time: ${avgUpdateMs} ms / frame`);
console.log(`- Canvas 2D Drawing Time: ${avgDrawMs} ms / frame`);
console.log(`- Average Active Bullets: ${avgBullets} bullets on screen`);
console.log("=============================================================");
process.exit(0);
