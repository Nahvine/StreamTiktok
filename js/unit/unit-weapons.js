/**
 * UNIT WEAPONS & FIRING SYSTEM
 * Hệ thống khai hỏa đại bác, tính toán giật lùi (recoil), nòng pháo kép,
 * đạn xung lực Destroyer, đạn bắn tỉa Sniper, đạn liên thanh Gatling và kiếm khí Blade Skirmisher.
 */

const UnitWeapons = {
  // Khai hỏa thủ công hoặc tự động tới mục tiêu
  manualFire(target = null) {
    if (!this.isAlive) return null;
    window.soundEngine.playShoot(this.team === "LEFT");

    let angle = this.turretAngle;
    if (target && (target.isAlive !== false) && typeof target.x === "number" && typeof target.y === "number") {
      angle = Math.atan2(target.y - this.y, target.x - this.x);
      this.turretAngle = angle;
      this.manualAimTimer = 650; // Giữ hướng súng ngắm đúng mục tiêu vừa bắn ít nhất 650ms
    } else if (angle === undefined || isNaN(angle)) {
      angle = this.team === "LEFT" ? 0 : Math.PI;
      this.turretAngle = angle;
    }

    let speed = 10.5;
    const bullets = [];

    // NÂNG CẤP HỎA LỰC THEO CLASS NGHỀ NGHIỆP & CẤP ĐỘ (ĐỘ GIẬT NHẸ ÊM ÁI):
    if (this.classType === "destroyer") {
      // Destroyer: Đại bác công phá cực mạnh, nòng to, đạn khổng lồ
      const recoil = 0.42;
      this.recoilKick = Math.min(8.0, (this.recoilKick || 0) + recoil * 15);

      const vx = Math.cos(angle) * (speed * 0.95);
      const vy = Math.sin(angle) * (speed * 0.95);
      const mx = this.x + Math.cos(angle) * (this.radius + 18);
      const my = this.y + Math.sin(angle) * (this.radius + 18);
      const heavyBullet = new Bullet(mx, my, vx, vy, this.attack * 2.5, this.color, this);
      heavyBullet.radius = 9;
      bullets.push(heavyBullet);
    } else if (this.classType === "sniper") {
      // Sniper: Bắn tỉa siêu tốc, đường đạn thẳng tắp, tầm xa
      const recoil = 0.22;
      this.recoilKick = Math.min(8.0, (this.recoilKick || 0) + recoil * 15);

      const sniperSpeed = 17.5;
      const vx = Math.cos(angle) * sniperSpeed;
      const vy = Math.sin(angle) * sniperSpeed;
      const mx = this.x + Math.cos(angle) * (this.radius + 24);
      const my = this.y + Math.sin(angle) * (this.radius + 24);
      const sniperBullet = new Bullet(mx, my, vx, vy, this.attack * 2.2, "#10b981", this);
      sniperBullet.radius = 4;
      bullets.push(sniperBullet);
    } else if (this.classType === "support") {
      // Support: Đạn năng lượng ngọc bích
      const recoil = 0.15;
      this.recoilKick = Math.min(8.0, (this.recoilKick || 0) + recoil * 15);

      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const mx = this.x + Math.cos(angle) * (this.radius + 14);
      const my = this.y + Math.sin(angle) * (this.radius + 14);
      bullets.push(new Bullet(mx, my, vx, vy, this.attack * 1.0, "#06b6d4", this));
    } else if (this.classType === "tanker") {
      // Tanker: Đạn xung lực nén, ít giật vì xe rất nặng
      const recoil = 0.12;
      this.recoilKick = Math.min(8.0, (this.recoilKick || 0) + recoil * 15);

      const vx = Math.cos(angle) * (speed * 0.98);
      const vy = Math.sin(angle) * (speed * 0.98);
      const mx = this.x + Math.cos(angle) * (this.radius + 14);
      const my = this.y + Math.sin(angle) * (this.radius + 14);
      const tankBullet = new Bullet(mx, my, vx, vy, this.attack * 1.1, "#38bdf8", this);
      tankBullet.radius = 6;
      bullets.push(tankBullet);
    } else if (this.tier3Branch === "gatling_gunner") {
      // Gatling Gunner: Bão đạn liên xạ cực nhanh, nòng quay liên thanh
      const recoil = 0.14;
      this.recoilKick = Math.min(8.0, (this.recoilKick || 0) + recoil * 15);

      const bulletCalc = window.GatlingGunner ? window.GatlingGunner.calcBulletDamage(this) : { damage: this.attack, isCrit: false };
      const bColor = bulletCalc.isCrit ? "#ef4444" : ((this.gatlingHeatStacks >= 4) ? "#f97316" : this.color);
      const bRadius = bulletCalc.isCrit ? 6.5 : 4.5;

      const normAngle = angle + Math.PI / 2;
      this.gatlingBarrelToggle = !this.gatlingBarrelToggle;
      const barrelOffset = this.gatlingBarrelToggle ? 4.5 : -4.5;
      const ox = Math.cos(normAngle) * barrelOffset;
      const oy = Math.sin(normAngle) * barrelOffset;
      const mx = this.x + Math.cos(angle) * (this.radius + 14) + ox;
      const my = this.y + Math.sin(angle) * (this.radius + 14) + oy;
      const vx = Math.cos(angle) * (speed * 1.18);
      const vy = Math.sin(angle) * (speed * 1.18);

      const b = new Bullet(mx, my, vx, vy, bulletCalc.damage, bColor, this);
      b.radius = bRadius;
      bullets.push(b);
    } else if (this.tier3Branch === "blade_skirmisher") {
      // Blade Skirmisher: 2 tia kiếm khí năng lượng song kiếm thon vút
      const recoil = 0.12;
      this.recoilKick = Math.min(8.0, (this.recoilKick || 0) + recoil * 15);

      [-6, 6].forEach(offsetY => {
        const normAngle = angle + Math.PI / 2;
        const ox = Math.cos(normAngle) * offsetY;
        const oy = Math.sin(normAngle) * offsetY;
        const mx = this.x + Math.cos(angle) * (this.radius + 12) + ox;
        const my = this.y + Math.sin(angle) * (this.radius + 12) + oy;
        const vx = Math.cos(angle) * (speed * 1.25);
        const vy = Math.sin(angle) * (speed * 1.25);
        const b = new Bullet(mx, my, vx, vy, Math.round(this.attack * 0.88), "#06b6d4", this);
        b.radius = 4.0;
        b.isPlasmaNeedle = true;
        bullets.push(b);
      });
    } else if (this.classType === "striker" || this.classType === "twin" || this.level >= 3) {
      // Striker / Twin: 2 nòng song song xả đạn (442ms)
      const recoil = 0.16;
      this.recoilKick = Math.min(8.0, (this.recoilKick || 0) + recoil * 15);

      [-6, 6].forEach(offsetY => {
        const normAngle = angle + Math.PI / 2;
        const ox = Math.cos(normAngle) * offsetY;
        const oy = Math.sin(normAngle) * offsetY;
        const mx = this.x + Math.cos(angle) * (this.radius + 10) + ox;
        const my = this.y + Math.sin(angle) * (this.radius + 10) + oy;
        const vx = Math.cos(angle) * (speed * 1.08);
        const vy = Math.sin(angle) * (speed * 1.08);
        bullets.push(new Bullet(mx, my, vx, vy, Math.round(this.attack * 0.78), this.color, this));
      });
    } else {
      // 1 nòng cơ bản
      const recoil = 0.15;
      this.recoilKick = Math.min(8.0, (this.recoilKick || 0) + recoil * 15);

      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const mx = this.x + Math.cos(angle) * (this.radius + 10);
      const my = this.y + Math.sin(angle) * (this.radius + 10);
      bullets.push(new Bullet(mx, my, vx, vy, this.attack * 1.25, this.color, this));
    }

    const muzzleX = this.x + Math.cos(angle) * (this.radius + 12);
    const muzzleY = this.y + Math.sin(angle) * (this.radius + 12);
    window.fxManager.spawnParticle(muzzleX, muzzleY, Math.cos(angle) * 3, Math.sin(angle) * 3, 5, "#f59e0b", 0.1, "spark");

    return bullets;
  }
};

if (typeof window !== "undefined") window.UnitWeapons = UnitWeapons;
if (typeof global !== "undefined") global.UnitWeapons = UnitWeapons;
if (typeof module !== "undefined" && module.exports) module.exports = UnitWeapons;
if (typeof window !== "undefined" && window.Unit) Object.assign(window.Unit.prototype, UnitWeapons);
if (typeof global !== "undefined" && global.Unit) Object.assign(global.Unit.prototype, UnitWeapons);
