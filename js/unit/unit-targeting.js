/**
 * UNIT TARGETING SYSTEM
 * Thuật toán quét và chấm điểm mục tiêu chiến đấu thông minh
 * (Ưu tiên: Tướng địch > Lính nhân bản Clone > Bầy quái bay > Tháp pháo Sentry > Khối Diep.io)
 */

const UnitTargeting = {
  _findBestTarget(enemies, enemyClones, enemySwarms, shapes, enemyTurrets = []) {
    let bestScore = -Infinity;
    let target = null;
    let targetDistSq = Infinity;
    const isLeft = this.team === "LEFT";
    const forwardDir = isLeft ? 1 : -1;
    const attackRangeSq = this.attackRange * this.attackRange;
    const ux = this.x;
    const uy = this.y;

    // 1. Quét tướng địch
    if (enemies && enemies.length > 0) {
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.isAlive) continue;
        const dx = e.x - ux;
        const dy = e.y - uy;
        const distSq = dx * dx + dy * dy;
        const isForward = (dx * forwardDir) > -40;
        let score = 100000000 - distSq;
        if (isForward) score += 50000000;
        if (distSq <= attackRangeSq) score += 30000000;

        if (score > bestScore) {
          bestScore = score;
          target = e;
          targetDistSq = distSq;
        }
      }
    }

    // 2. Quét lính nhân bản Clone địch
    if (enemyClones && enemyClones.length > 0) {
      for (let i = 0; i < enemyClones.length; i++) {
        const c = enemyClones[i];
        if (!c.isAlive || !c.isSpawned) continue;
        const dx = c.x - ux;
        const dy = c.y - uy;
        const distSq = dx * dx + dy * dy;
        const isForward = (dx * forwardDir) > -40;
        let score = 100000000 - distSq;
        if (isForward) score += 50000000;
        if (distSq <= attackRangeSq) score += 30000000;

        if (score > bestScore) {
          bestScore = score;
          target = c;
          targetDistSq = distSq;
        }
      }
    }

    // 3. Quét bầy sinh vật bay (máy bay / dơi) đối phương
    if (enemySwarms && enemySwarms.length > 0) {
      for (let s = 0; s < enemySwarms.length; s++) {
        const swarm = enemySwarms[s];
        if (!swarm || !swarm.isAlive || !swarm.creatures) continue;
        const creatures = swarm.creatures;
        for (let cIdx = 0; cIdx < creatures.length; cIdx++) {
          const cr = creatures[cIdx];
          if (!cr || !cr.isAlive) continue;
          const dx = cr.x - ux;
          const dy = cr.y - uy;
          const distSq = dx * dx + dy * dy;
          const isForward = (dx * forwardDir) > -40;
          let score = 100000000 - distSq;
          if (isForward) score += 50000000;
          if (distSq <= attackRangeSq) score += 30000000;

          if (score > bestScore) {
            bestScore = score;
            target = cr;
            targetDistSq = distSq;
          }
        }
      }
    }

    // 3.5. Quét tháp pháo Sentry Turret đối phương (Có thể khóa bắn hạ trụ)
    if (enemyTurrets && enemyTurrets.length > 0) {
      for (let tIdx = 0; tIdx < enemyTurrets.length; tIdx++) {
        const t = enemyTurrets[tIdx];
        if (!t || !t.isAlive) continue;
        const dx = t.x - ux;
        const dy = t.y - uy;
        const distSq = dx * dx + dy * dy;
        const isForward = (dx * forwardDir) > -40;
        let score = 90000000 - distSq;
        if (isForward) score += 50000000;
        if (distSq <= attackRangeSq) score += 30000000;

        if (score > bestScore) {
          bestScore = score;
          target = t;
          targetDistSq = distSq;
        }
      }
    }

    // 4. Quét neutral shapes
    if (!target && shapes && shapes.length > 0) {
      let bestShapeScore = -Infinity;
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        if (!s.isAlive) continue;
        const dx = s.x - ux;
        const isForward = (dx * forwardDir) > -20;
        if (!isForward) continue;

        const dy = s.y - uy;
        const distSq = dx * dx + dy * dy;
        const score = 50000000 - distSq;
        if (score > bestShapeScore) {
          bestShapeScore = score;
          target = s;
          targetDistSq = distSq;
        }
      }
    }

    if (!this._targetResult) {
      this._targetResult = { target: null, targetDistSq: Infinity };
    }
    this._targetResult.target = target;
    this._targetResult.targetDistSq = targetDistSq;
    return this._targetResult;
  }
};

if (typeof window !== "undefined") window.UnitTargeting = UnitTargeting;
if (typeof global !== "undefined") global.UnitTargeting = UnitTargeting;
if (typeof module !== "undefined" && module.exports) module.exports = UnitTargeting;
if (typeof window !== "undefined" && window.Unit) Object.assign(window.Unit.prototype, UnitTargeting);
if (typeof global !== "undefined" && global.Unit) Object.assign(global.Unit.prototype, UnitTargeting);
