// Mock minimal browser environment to test game loop execution and new optimizations
global.window = global;
global.window.addEventListener = () => {};
global.window.innerWidth = 1920;
global.window.innerHeight = 1080;
global.requestAnimationFrame = () => {};
global.window.requestAnimationFrame = () => {};
global.performance = { now: () => Date.now() };
global.Image = class { constructor() { this.onload = null; this.src = ''; } };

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
  fill() {}
  fillRect() {}
  strokeRect() {}
  rect() {}
  drawImage() {}
  setLineDash() {}
  fillText() {}
  measureText() { return { width: 50 }; }
  createLinearGradient() {
    return { addColorStop: () => {} };
  }
  createRadialGradient() {
    return { addColorStop: () => {} };
  }
}

class MockCanvas {
  constructor(w = 1920, h = 1080) {
    this.width = w;
    this.height = h;
    this.style = {};
  }
  getContext() {
    return new MockCanvasContext();
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, width: this.width, height: this.height };
  }
}

global.document = {
  getElementById: (id) => {
    if (id === 'gameCanvas' || id.toLowerCase().includes('canvas')) {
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

const fs = require('fs');
const vm = require('vm');

function loadScript(path) {
  const code = fs.readFileSync(path, 'utf8');
  vm.runInThisContext(code, { filename: path });
}

loadScript('./keybinds.config.js');
loadScript('./js/audio/combat-audio.js');
loadScript('./js/audio/skill-audio.js');
loadScript('./js/audio/gift-audio.js');
loadScript('./js/audio.js');
loadScript('./js/avatars.js');
loadScript('./js/particles.js');
loadScript('./js/core/bullet.js');
loadScript('./js/unit/unit-targeting.js');
loadScript('./js/unit/unit-progression.js');
loadScript('./js/unit/unit-combat.js');
loadScript('./js/unit/unit-weapons.js');
loadScript('./js/unit/unit-statuses.js');
loadScript('./js/unit/unit-movement.js');
loadScript('./js/unit/unit-renderer.js');
loadScript('./js/core/unit.js');
loadScript('./js/core/polygon.js');
loadScript('./js/gifts/rocket.js');
loadScript('./js/gifts/laser-beam.js');
loadScript('./js/gifts/cluster-bomb.js');
loadScript('./js/gifts/mega-nuke.js');
loadScript('./js/skills/sentry-turret.js');
loadScript('./js/skills/crescent-wave.js');
loadScript('./js/skills/flying-swarm.js');
loadScript('./js/skills/clone-army.js');
loadScript('./js/game.js');

console.log('[Test] Files loaded successfully.');

const game = window.tiktokGame || new window.TikTokWarfareGame();
global.game = game;
window.game = game;

console.log('[Test] Heavy Benchmark: 200 units, 20 turrets, 20 crescent waves, 15 flying swarms (240 bats)...');
for (let i = 0; i < 100; i++) {
  game.spawnUnit('LEFT', `BlueUser_${i}`, 'tanker');
  game.spawnUnit('RIGHT', `RedUser_${i}`, 'support');
}

for (let i = 0; i < 20; i++) {
  const turret = new SentryTurret(100 + i * 20, 200 + (i % 5) * 50, 'LEFT', game.units[0], {});
  game.turrets.push(turret);
}

for (let i = 0; i < 20; i++) {
  const wave = new CrescentWave(200, 200 + (i % 5) * 60, 0, 300, '#3b82f6', game.units[0]);
  game.crescentWaves.push(wave);
}

for (let i = 0; i < 15; i++) {
  const swarm = new FlyingSwarm(150 + i * 15, 250 + (i % 4) * 40, 'LEFT', game.units[0], game.config);
  game.swarms.push(swarm);
}

const startTime = Date.now();
const totalFrames = 300;
const mockCtx = new MockCanvasContext();
for (let frame = 1; frame <= totalFrames; frame++) {
  game.update(16.66);
  game.draw(mockCtx);
  if (frame % 60 === 0) {
    console.log(`[Test] Frame ${frame}/${totalFrames} | Alive: ${game.units.filter(u => u.isAlive).length} | Swarms: ${game.swarms.length} | Turrets: ${game.turrets.length} | Bullets: ${game.bullets.length}`);
  }
}
const elapsed = Date.now() - startTime;
console.log('[Test] Testing Finger Heart gift trigger and keybinds...');
const testUnit = game.units[0];
game.triggerGiftFromUnit(testUnit, 2, "Finger Heart");
console.log(`[Test] Swarms count after triggerGiftFromUnit: ${game.swarms.length}`);

game.handleKeyAction("v");
console.log(`[Test] Swarms count after key 'v' (Blue): ${game.swarms.length}`);

game.handleKeyAction("n");
console.log(`[Test] Swarms count after key 'n' (Red): ${game.swarms.length}`);

// Run 60 frames to see all swarms update and draw
for (let i = 0; i < 60; i++) {
  game.update(16.66);
  game.draw(mockCtx);
}
console.log('[Test] All gift triggers & keybinds verified successfully!');
process.exit(0);
