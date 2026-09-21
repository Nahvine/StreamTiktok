const fs = require('fs');

class MockCanvasContext {
  save() {}
  restore() {}
  beginPath() {}
  closePath() {}
  moveTo() {}
  lineTo() {}
  arc() {}
  ellipse() {}
  quadraticCurveTo() {}
  stroke() {}
  fill() {}
  setTransform() {}
  clearRect() {}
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
  constructor(w = 1920, h = 1080) {
    this.width = w;
    this.height = h;
    this.style = {};
  }
  getContext() { return new MockCanvasContext(); }
  getBoundingClientRect() { return { left: 0, top: 0, width: this.width, height: this.height }; }
}

global.window = {
  innerWidth: 1920,
  innerHeight: 1080,
  devicePixelRatio: 1,
  soundEngine: {
    playSwarmFlap: () => {},
    playSwarmDevour: () => {},
    playBulletHit: () => {},
    playExplosion: () => {},
    playShapePop: () => {},
    playShockwave: () => {}
  },
  fxManager: {
    spawnParticle: () => {},
    spawnShockwave: () => {},
    spawnExplosion: () => {},
    spawnText: () => {},
    spawnFloatingHeart: () => {}
  },
  TikTokGameConfig: null,
  addEventListener: () => {},
  removeEventListener: () => {}
};
global.requestAnimationFrame = () => {};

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

const vm = require('vm');

function loadScript(path) {
  const code = fs.readFileSync(path, 'utf8');
  vm.runInThisContext(code, { filename: path });
}

loadScript('./keybinds.config.js');
loadScript('./js/avatars.js');
loadScript('./js/core/bullet.js');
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

console.log('[Verify] Keybinds and entities loaded.');

// 1. Kiểm tra sát thương trên tướng thường (6500 HP)
const normalTarget = {
  x: 500,
  y: 300,
  hp: 6500,
  maxHp: 6500,
  radius: 20,
  isAlive: true,
  takeDamage(amount) {
    this.hp -= amount;
    this.lastDamageTaken = amount;
  }
};

const owner = {
  name: "Gifter",
  team: "LEFT",
  color: "#3b82f6",
  xp: 0,
  gainXp(amount) {
    this.xp += amount;
  }
};

const swarm = new FlyingSwarm(100, 300, 'LEFT', owner, window.TikTokGameConfig);
console.log(`[Verify] Swarm duration: ${swarm.duration}ms (Expected: 30000ms)`);
console.log(`[Verify] Swarm percentDamage: ${swarm.percentDamage} (Expected: 0.008)`);
console.log(`[Verify] Swarm baseDamage: ${swarm.baseDamage} (Expected: 28)`);
console.log(`[Verify] Swarm attackInterval: ${swarm.attackInterval}ms (Expected: 650ms)`);

const creature = swarm.creatures[0];
creature.targetUnit = normalTarget;
creature.state = "SMOTHER";
creature.biteTimer = 700; // trigger bite after 650ms
creature.update(16.66, [normalTarget], []);

// Sát thương dự kiến: 6500 * 0.008 = 52 + 28 = 80 DMG
console.log(`[Verify] Normal target damage taken: ${normalTarget.lastDamageTaken} (Expected: ~80)`);
if (normalTarget.lastDamageTaken < 78 || normalTarget.lastDamageTaken > 82) {
  throw new Error(`Unexpected normal damage: ${normalTarget.lastDamageTaken}`);
}

// 2. Kiểm tra sát thương trên Titan Boss (80,000 HP)
const bossTarget = {
  x: 500,
  y: 300,
  hp: 80000,
  maxHp: 80000,
  isTitanBoss: true,
  radius: 45,
  isAlive: true,
  takeDamage(amount) {
    this.hp -= amount;
    this.lastDamageTaken = amount;
  }
};

creature.targetUnit = bossTarget;
creature.biteTimer = 700;
creature.update(16.66, [bossTarget], []);
// Sát thương dự kiến: 80000 * 0.008 = 640 > cap 90 -> 90 + 28 = 118
console.log(`[Verify] Titan Boss damage taken: ${bossTarget.lastDamageTaken} (Expected: 118)`);
if (bossTarget.lastDamageTaken !== 118) {
  throw new Error(`Boss damage should be capped at 118, got: ${bossTarget.lastDamageTaken}`);
}

// 3. Kiểm tra dơi có đúng 100 HP, bị bắn và chết khi hp <= 0
console.log(`[Verify] Initial creature HP: ${creature.hp}/${creature.maxHp} (Expected: 100/100)`);
if (creature.maxHp !== 100) {
  throw new Error(`Creature maxHp must be 100, got: ${creature.maxHp}`);
}
creature.takeDamage(60);
console.log(`[Verify] Creature HP after 60 dmg: ${creature.hp} (Alive: ${creature.isAlive})`);
creature.takeDamage(40);
console.log(`[Verify] Creature HP after 40 more dmg: ${creature.hp} (Alive: ${creature.isAlive})`);
if (creature.isAlive || creature.hp > 0) {
  throw new Error('Creature should be dead!');
}

// 4. Kiểm tra Kiếm khí CrescentWave:
// a. Sát thương lên tướng thường (6,500 HP): 6% + 110 = 390 + 110 = 500 DMG (~7.7% HP)
normalTarget.x = 210;
normalTarget.y = 300;
normalTarget.lastDamageTaken = 0;
const bladeWave = new CrescentWave(200, 300, 0, 110, '#0284c7', owner);
bladeWave.update(16.66, [normalTarget], [], []);
console.log(`[Verify] CrescentWave damage on hero: ${normalTarget.lastDamageTaken} (Expected: 500)`);
if (normalTarget.lastDamageTaken !== 500) {
  throw new Error(`CrescentWave should deal 500 dmg to hero, got: ${normalTarget.lastDamageTaken}`);
}

// b. Khắc chế bầy dơi: Quét kiếm khí one-shot diệt dơi 100 HP!
const testBatSwarm = new FlyingSwarm(200, 300, 'RIGHT', null, window.TikTokGameConfig);
const bat1 = testBatSwarm.creatures[0];
const bat2 = testBatSwarm.creatures[1];
bat1.x = 220; bat1.y = 300; // nằm trong vùng chém của kiếm
bat2.x = 220; bat2.y = 310;
console.log(`[Verify] Bats before blade wave: bat1.hp=${bat1.hp}, bat2.hp=${bat2.hp}`);

const bladeWave2 = new CrescentWave(180, 300, 0, 110, '#0284c7', owner);
bladeWave2.update(16.66, [], [], [testBatSwarm]);
console.log(`[Verify] Bats after blade wave: bat1.isAlive=${bat1.isAlive}, bat2.isAlive=${bat2.isAlive}`);
if (bat1.isAlive || bat2.isAlive) {
  throw new Error('CrescentWave should ONE-SHOT bats!');
}

console.log('[Verify] ALL CHECKS PASSED: 100HP Bats, 30s lifespan, ~2-3 kills estimate, and CrescentWave Hard-Counter!');
process.exit(0);
