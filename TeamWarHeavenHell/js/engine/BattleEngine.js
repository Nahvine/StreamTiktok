import { UnitBubble } from '../entities/UnitBubble.js';
import { Projectile } from '../entities/Projectile.js';
import { SkillManager } from '../skills/SkillManager.js';
import { SoundFX } from '../sound/SoundFX.js';
import { ArenaRenderer } from '../render/ArenaRenderer.js';

/**
 * BattleEngine.js
 * 100% exact simulation of @z.pk.yan's TikTok live battle:
 * - Natural swarm count (~65 Heaven vs ~85 Hell).
 * - Discrete artillery & rocket drops with column targeting.
 * - Frontline selective HP rendering.
 * - Preserves visibility of Archangel face and volcanic terrain.
 */
export class BattleEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;

    this.sound = new SoundFX();
    this.renderer = new ArenaRenderer(canvas);
    this.skills = new SkillManager(this);

    this.unitsA = [];
    this.unitsB = [];
    this.userMap = new Map();

    this.projectiles = [];
    this.particles = [];

    this.scoreA = 0;
    this.scoreB = 0;
    this.winsA = 0;
    this.winsB = 0;

    this.shakeDuration = 0;
    this.shakeIntensity = 0;

    this.running = false;
    this.lastTime = 0;
    this.onScoreUpdate = null;
  }

  init() {
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.renderer.initAmbientParticles();
    this.seedInitialSwarm();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = rect.width || 720;
    this.height = rect.height || 1280;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.renderer.resize(this.width, this.height);
  }

  getArenaBounds() {
    return {
      width: this.width,
      height: this.height,
      minX: 66,
      maxX: this.width - 24,
      topMinY: 135,
      topMaxY: 532,
      botMinY: 566,
      botMaxY: 885
    };
  }

  triggerScreenShake(duration = 0.4, intensity = 8) {
    this.shakeDuration = duration;
    this.shakeIntensity = intensity;
  }

  seedInitialSwarm() {
    // 35 Team A units (Heaven) - matches crop_bubbles_team_a.jpg
    const skyUsers = [
      'Michael', 'Gabriel', 'Uriel', 'Ariel', 'Seraph', 'Raphael', 'Luciel', 'Valen',
      'Celeste', 'Aura', 'Sol', 'Zephyr', 'Nova', 'Lumina', 'Elysian', 'Valkyrie',
      'Helios', 'Orion', 'Altair', 'Vega', 'Polaris', 'Sirius', 'Astra', 'Dawn',
      'Eden', 'Glory', 'Saint', 'Divina', 'Cherub', 'Pax', 'Faith', 'Grace', 'Hope',
      'Justice', 'Mercy'
    ];
    skyUsers.forEach(name => this.spawnUnit('A', name));

    // 85 Team B units (Hell / Magma army) - matches crop_bubbles_team_b.jpg
    const magmaUsers = [
      'Lucian', 'Azazel', 'Belial', 'Malik', 'Ignis', 'Viper', 'Kael', 'Dante', 'Vex',
      'Khaos', 'Ragnar', 'Hades', 'Cinder', 'Pyre', 'Brimstone', 'Scorpius', 'Volcan',
      'Ash', 'Grimm', 'Nyx', 'Morrigan', 'Zul', 'Khorne', 'Diablo', 'Baphomet',
      'Cerberus', 'Nox', 'Mortis', 'Gorgon', 'Ruin', 'Obsidian', 'Drake', 'Onyx', 'Titan',
      'Fenrir', 'Surtur', 'Balor', 'Moloch', 'Abaddon', 'Beelzebub', 'Mephisto', 'Amon',
      'Bael', 'Asmodeus', 'Leviathan', 'Mammon', 'Belphegor', 'Carnage', 'Venom', 'Doom',
      'Rancor', 'Wraith', 'Specter', 'Bane', 'Shadow', 'Fang', 'Claw', 'Scourge', 'Vile',
      'Gargoyle', 'Kraken', 'Reaper', 'Nether', 'Charon', 'Thanatos', 'Acheron', 'Styx',
      'Inferno', 'Blaze', 'CinderFall', 'LavaFiend', 'HellHound', 'BloodMoon', 'Vesper',
      'Dread', 'Ravage', 'Molten', 'Ember', 'Gloom', 'Abyss', 'Void', 'Torment', 'Pyro',
      'Crawl', 'Blight', 'Terror', 'Grave'
    ];
    magmaUsers.forEach(name => this.spawnUnit('B', name));
  }

  spawnUnit(team, username, avatarUrl = null) {
    const key = (username || '').toLowerCase().trim();
    if (key && this.userMap.has(key)) {
      const existing = this.userMap.get(key);
      if (existing.isAlive && existing.team === team) {
        existing.support(1);
        this.sound.playChime();
        return existing;
      }
    }

    const bounds = this.getArenaBounds();
    const isTeamA = team === 'A';

    // Clustered initial placement matching stream oval distribution
    const spawnX = isTeamA
      ? 200 + Math.random() * 360
      : 180 + Math.random() * 460;
    const spawnY = isTeamA
      ? bounds.topMinY + 40 + Math.random() * 300
      : bounds.botMinY + 30 + Math.random() * 260;

    const unit = new UnitBubble({
      username: username || (isTeamA ? 'Angel' : 'Demon'),
      team,
      avatarUrl,
      x: spawnX,
      y: spawnY
    });

    if (isTeamA) {
      this.unitsA.push(unit);
    } else {
      this.unitsB.push(unit);
    }

    if (key) {
      this.userMap.set(key, unit);
    }

    this.notifyScore();
    return unit;
  }

  getUnits(team) {
    return (team === 'A' ? this.unitsA : this.unitsB).filter(u => u.isAlive);
  }

  spawnProjectile(options) {
    const proj = new Projectile(options);
    this.projectiles.push(proj);
  }

  registerWin(team) {
    if (team === 'A') this.winsA++;
    else this.winsB++;
    this.triggerScreenShake(0.8, 12);
    this.notifyScore();
  }

  notifyScore() {
    if (this.onScoreUpdate) {
      this.onScoreUpdate({
        scoreA: this.scoreA,
        scoreB: this.scoreB,
        winsA: this.winsA,
        winsB: this.winsB,
        countA: this.getUnits('A').length,
        countB: this.getUnits('B').length
      });
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop.bind(this));
  }

  stop() {
    this.running = false;
  }

  loop(currentTime) {
    if (!this.running) return;

    const dt = Math.min((currentTime - this.lastTime) / 1000, 0.1);
    this.lastTime = currentTime;

    this.update(dt);
    this.draw(dt);

    requestAnimationFrame(this.loop.bind(this));
  }

  update(dt) {
    const bounds = this.getArenaBounds();
    this.renderer.update(dt);
    this.skills.update(dt);

    if (this.shakeDuration > 0) {
      this.shakeDuration -= dt;
    }

    // 1. Swarm Contouring & Spatial Honeycomb Packing
    const dividerY = 549;
    const applySwarmPressureAndCollision = (units, isTeamA) => {
      // Swarm anchor keeping Archangel face visible on top left (matches crop_bubbles_team_a.jpg)
      const centerX = isTeamA ? this.width * 0.56 : this.width * 0.54;
      const centerY = isTeamA ? 340 : 715;

      for (const u of units) {
        if (!u.isAlive) continue;
        const forwardTargetY = isTeamA ? 515 : 585;
        const fdy = forwardTargetY - u.y;
        u.vy += fdy * 0.20 * dt;

        const cdx = centerX - u.x;
        u.vx += cdx * 0.15 * dt;
      }

      // Fast Grid Partitioning (Cell size 40px)
      const cellSize = 40;
      const grid = new Map();

      for (const u of units) {
        if (!u.isAlive) continue;
        const cx = Math.floor(u.x / cellSize);
        const cy = Math.floor(u.y / cellSize);
        const key = `${cx},${cy}`;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(u);
      }

      for (const [key, cellUnits] of grid.entries()) {
        const [cx, cy] = key.split(',').map(Number);
        for (let ox = -1; ox <= 1; ox++) {
          for (let oy = -1; oy <= 1; oy++) {
            const neighborKey = `${cx + ox},${cy + oy}`;
            const neighborUnits = grid.get(neighborKey);
            if (!neighborUnits) continue;

            for (const u of cellUnits) {
              for (const other of neighborUnits) {
                if (u === other || !other.isAlive) continue;
                const dx = other.x - u.x;
                const dy = other.y - u.y;
                const dist = Math.hypot(dx, dy);
                const minDist = u.radius + other.radius + 1.2;

                if (dist < minDist && dist > 0.001) {
                  const overlap = (minDist - dist);
                  const nx = dx / dist;
                  const ny = dy / dist;

                  u.x -= nx * overlap * 0.5;
                  u.y -= ny * overlap * 0.5;
                  other.x += nx * overlap * 0.5;
                  other.y += ny * overlap * 0.5;
                }
              }
            }
          }
        }
      }
    };

    applySwarmPressureAndCollision(this.unitsA, true);
    applySwarmPressureAndCollision(this.unitsB, false);

    // 2. Realistic Firing (Controlled bursts from frontline)
    const updateShooting = (units, isTeamA) => {
      const enemies = isTeamA ? this.getUnits('B') : this.getUnits('A');

      for (const u of units) {
        if (!u.isAlive) continue;
        u.update(dt, bounds);

        const distToDivider = Math.abs(u.y - midY);
        const isFrontline = distToDivider < 110;

        // Frontline shoots steadily; rear units shoot infrequently
        if (u.shotsRemainingInBurst > 0) {
          u.shotTimer -= dt;
          if (u.shotTimer <= 0) {
            u.shotTimer = u.timeBetweenBurstShots;
            u.shotsRemainingInBurst--;

            if (!u.currentTarget || !u.currentTarget.isAlive) {
              u.currentTarget = this.findColumnAlignedEnemy(u, enemies, midY);
            }

            if (u.currentTarget) {
              this.sound.playLaser(isTeamA);
              const targetX = u.currentTarget.x + (Math.random() - 0.5) * 6;
              const targetY = u.currentTarget.y;

              this.spawnProjectile({
                team: u.team,
                x: u.x,
                y: isTeamA ? u.y + u.radius : u.y - u.radius,
                targetX,
                targetY,
                targetUnit: u.currentTarget,
                damage: 24,
                type: 'laser'
              });
            }
          }
        } else {
          u.burstCooldown -= dt;
          if (u.burstCooldown <= 0 && enemies.length > 0) {
            // Frontline reloads fast (1.4 - 2.2s); rear units reload slow (3.5 - 5.5s)
            u.burstCooldown = isFrontline ? (1.5 + Math.random() * 1.2) : (4.0 + Math.random() * 2.5);
            u.shotsRemainingInBurst = isFrontline ? (Math.floor(Math.random() * 2) + 2) : 2; // 2 to 3 discrete shots
            u.shotTimer = 0;
            u.currentTarget = this.findColumnAlignedEnemy(u, enemies, dividerY);
          }
        }
      }
    };

    updateShooting(this.unitsA, true);
    updateShooting(this.unitsB, false);

    // 3. Projectiles & Collision Handling
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.update(dt, bounds);

      if (p.isDead) {
        this.projectiles.splice(i, 1);
        continue;
      }

      const targets = p.team === 'A' ? this.getUnits('B') : this.getUnits('A');
      for (const target of targets) {
        const dist = Math.hypot(target.x - p.x, target.y - p.y);
        if (dist <= target.radius) {
          p.isDead = true;
          target.takeDamage(p.damage);
          this.sound.playHit();

          for (let s = 0; s < 2; s++) {
            this.particles.push({
              x: p.x,
              y: p.y,
              vx: (Math.random() - 0.5) * 100,
              vy: (Math.random() - 0.5) * 100,
              size: Math.random() * 2 + 1,
              color: p.team === 'A' ? '#ffd700' : '#ff3344',
              life: 0.15,
              maxLife: 0.15
            });
          }

          if (!target.isAlive) {
            this.handleUnitDeath(target);
          }
          break;
        }
      }
    }
  }

  findColumnAlignedEnemy(shooter, enemies, midY) {
    let best = null;
    let bestScore = Infinity;

    for (const enemy of enemies) {
      if (!enemy.isAlive) continue;
      const dx = Math.abs(enemy.x - shooter.x);
      const distToDivider = Math.abs(enemy.y - midY);

      // Score: heavily favor direct vertical alignment (|dx| < 60)
      const score = dx * 2.5 + distToDivider;
      if (score < bestScore) {
        bestScore = score;
        best = enemy;
      }
    }

    return best || enemies[Math.floor(Math.random() * enemies.length)];
  }

  handleUnitDeath(unit) {
    this.sound.playExplosion();
    if (unit.team === 'A') this.scoreB += 1;
    else this.scoreA += 1;
    this.notifyScore();

    for (let k = 0; k < 12; k++) {
      this.particles.push({
        x: unit.x,
        y: unit.y,
        vx: (Math.random() - 0.5) * 200,
        vy: (Math.random() - 0.5) * 200,
        size: Math.random() * 3 + 1,
        color: unit.team === 'A' ? '#ffd700' : '#ff3344',
        life: 0.4,
        maxLife: 0.4,
        gravity: 35
      });
    }

    setTimeout(() => {
      if (this.running) {
        const bounds = this.getArenaBounds();
        const isTeamA = unit.team === 'A';

        unit.x = bounds.minX + 40 + Math.random() * (bounds.maxX - bounds.minX - 80);
        unit.y = isTeamA
          ? bounds.topMinY + 10 + Math.random() * 60
          : bounds.botMaxY - 70 + Math.random() * 50;

        unit.hp = unit.maxHp;
        unit.isAlive = true;
        unit.applyShield(1.5);
        this.notifyScore();
      }
    }, 2800);
  }

  draw(dt) {
    const ctx = this.ctx;
    ctx.save();

    if (this.shakeDuration > 0) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * this.shakeIntensity;
      ctx.translate(sx, sy);
    }

    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Backgrounds & Divider
    this.renderer.drawBackground();

    // 2. Units with selective frontline HP indicator
    const dividerY = 549;
    this.unitsA.forEach(u => u.draw(ctx, Math.abs(u.y - dividerY) < 85));
    this.unitsB.forEach(u => u.draw(ctx, Math.abs(u.y - dividerY) < 85));

    // 3. Projectile Tracer Beams
    this.projectiles.forEach(p => p.draw(ctx));

    // 4. Skills Visual Effects
    this.skills.draw(ctx);

    // 5. Impact Particles
    this.renderer.drawParticles(this.particles, dt);

    ctx.restore();
  }
}
