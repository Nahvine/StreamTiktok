const fs = require("fs");
const vm = require("vm");

console.log("=== MEASURING PERFORMANCE BOTTLENECKS (400 UNITS, 1500 BULLETS) ===");

// 1. Benchmark Brute Force Ally Separation vs Spatial Grid
const allyCount = 200;
const allies = [];
for (let i = 0; i < allyCount; i++) {
  allies.push({
    x: Math.random() * 800 + 100,
    y: Math.random() * 800 + 100,
    radius: 18,
    isAlive: true,
    vx: 0,
    vy: 0
  });
}

// Brute force 40,000 checks x 2 teams = 80,000 checks
const bfStart = performance.now();
for (let rep = 0; rep < 60; rep++) { // 60 frames (1 second)
  for (let i = 0; i < allyCount; i++) {
    const u = allies[i];
    let sepX = 0, sepY = 0;
    for (let j = 0; j < allyCount; j++) {
      const a = allies[j];
      if (i === j) continue;
      const dx = u.x - a.x;
      if (dx > 65 || dx < -65) continue;
      const dy = u.y - a.y;
      if (dy > 65 || dy < -65) continue;
      const minDist = 44;
      const dSq = dx * dx + dy * dy;
      if (dSq > 0 && dSq < minDist * minDist) {
        const d = Math.sqrt(dSq);
        const f = (minDist - d) / minDist;
        sepX += (dx / d) * f;
        sepY += (dy / d) * f;
      }
    }
  }
}
const bfTime = (performance.now() - bfStart).toFixed(2);
console.log(`1. Brute Force Ally Separation (60 frames): ${bfTime} ms (Single team) -> ${(bfTime * 2).toFixed(2)} ms for 2 teams`);

// 2. Benchmark Bullet vs Enemy Collisions (1,500 bullets x 200 enemies)
const bulletCount = 1500;
const bullets = [];
for (let i = 0; i < bulletCount; i++) {
  bullets.push({
    x: Math.random() * 1920,
    y: Math.random() * 1080,
    radius: 4.5,
    isAlive: true
  });
}

const bStart = performance.now();
let hits = 0;
for (let rep = 0; rep < 60; rep++) {
  for (let b = 0; b < bulletCount; b++) {
    const bullet = bullets[b];
    const bx = bullet.x;
    const by = bullet.y;
    const br = bullet.radius;
    for (let e = 0; e < allyCount; e++) {
      const enemy = allies[e];
      const maxR = enemy.radius + br;
      const dx = enemy.x - bx;
      if (dx > -maxR && dx < maxR) {
        const dy = enemy.y - by;
        if (dy > -maxR && dy < maxR && (dx * dx + dy * dy <= maxR * maxR)) {
          hits++;
          break;
        }
      }
    }
  }
}
const bTime = (performance.now() - bStart).toFixed(2);
console.log(`2. Brute Force Bullet Collisions (60 frames x 1500 bullets): ${bTime} ms`);

// 3. Benchmark Spatial Hash Grid for both Separation and Bullet Collision
const gridStart = performance.now();
const cellSize = 100;
const cols = Math.ceil(1920 / cellSize);
const rows = Math.ceil(1080 / cellSize);
const grid = new Array(cols * rows);
for (let i = 0; i < grid.length; i++) grid[i] = [];

for (let rep = 0; rep < 60; rep++) {
  // Clear grid
  for (let i = 0; i < grid.length; i++) grid[i].length = 0;
  
  // Populate grid with enemies/allies (200 units)
  for (let i = 0; i < allyCount; i++) {
    const u = allies[i];
    const c = Math.floor(u.x / cellSize);
    const r = Math.floor(u.y / cellSize);
    if (c >= 0 && c < cols && r >= 0 && r < rows) {
      grid[r * cols + c].push(u);
    }
  }

  // Query 1500 bullets against grid
  for (let b = 0; b < bulletCount; b++) {
    const bullet = bullets[b];
    const c = Math.floor(bullet.x / cellSize);
    const r = Math.floor(bullet.y / cellSize);
    if (c >= 0 && c < cols && r >= 0 && r < rows) {
      const cell = grid[r * cols + c];
      for (let k = 0; k < cell.length; k++) {
        const enemy = cell[k];
        const maxR = enemy.radius + bullet.radius;
        const dx = enemy.x - bullet.x;
        const dy = enemy.y - bullet.y;
        if (dx * dx + dy * dy <= maxR * maxR) {
          hits++;
          break;
        }
      }
    }
  }
}
const gridTime = (performance.now() - gridStart).toFixed(2);
console.log(`3. Spatial Hash Grid Bullet Collisions (60 frames x 1500 bullets): ${gridTime} ms`);
console.log(`>>> SPEEDUP: ${(bTime / gridTime).toFixed(1)}x faster for bullet collisions!`);
