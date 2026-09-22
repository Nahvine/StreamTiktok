# HƯỚNG DẪN MỞ RỘNG VÀ PHÁT TRIỂN SKILL MỚI (SKILL ARCHITECTURE & PERFORMANCE GUIDE)

> **Mục đích**: Tài liệu quy chuẩn dành cho lập trình viên và AI Assistant khi mở rộng hoặc thêm bất kỳ kỹ năng (Skill / Gift Summon) mới nào vào game. Đảm bảo chuẩn kiến trúc, cân bằng sát thương và duy trì 60 FPS ổn định ngay cả khi spam quà liên tục trên livestream.

---

## 1. Kiến Trúc Chuẩn Của Một Kỹ Năng (Skill Class Standard)

Mỗi kỹ năng mới phải được tạo thành 1 file riêng trong `js/skills/<ten-skill>.js` và tuân theo cấu trúc chuẩn sau:

```javascript
/**
 * ============================================================================
 * [TÊN KỸ NĂNG] (Tier ... / Tên Gift ... Xu)
 * Mô tả vắn tắt cơ chế và trải nghiệm thị giác.
 * ============================================================================
 */

class MySkill {
  constructor(caster, team, config, gameWidth = 1600, gameHeight = 900) {
    this.caster = caster;
    this.team = team || (caster ? caster.team : "LEFT");
    this.gameWidth = gameWidth;
    this.gameHeight = gameHeight;

    // 1. Tọa độ xuất phát
    this.x = caster ? caster.x : (this.team === "LEFT" ? 200 : gameWidth - 200);
    this.y = caster ? caster.y : gameHeight * 0.5;

    // 2. Vòng đời bắt buộc (Mandatory Lifecycle)
    this.lifeTime = 0;
    this.duration = config?.balance?.gifts?.mySkill?.duration || 5000; // ms
    this.isAlive = true;

    // 3. Cache & Throttling
    this._sharedBestTarget = null;
    this._targetCacheTimer = 150;
  }

  // Giới hạn hạt phần cứng tối đa (Hard particle bounds)
  static MAX_PARTICLES = 50;

  // Thu hồi / hủy cưỡng bức khi đạt trần số lượng hoặc reset trận
  forceExpire() {
    this.isAlive = false;
    // Dọn dẹp hạt, mở khóa caster hoặc cho đệ tử tan biến
    if (this.caster && this.caster.isSkillLocked) {
      this.caster.isSkillLocked = false;
    }
  }

  update(dt, enemies, shapes, gameWidth, gameHeight, bulletsArray) {
    if (!this.isAlive) return;
    this.lifeTime += dt;

    // Hết thời gian tồn tại -> tự kết thúc
    if (this.lifeTime >= this.duration) {
      this.forceExpire();
      return;
    }

    // Logic update chi tiết...
  }

  draw(ctx) {
    if (!this.isAlive) return;
    // Render hiệu ứng lên canvas...
  }
}

// BẮT BUỘC: Xuất bản tương thích cả Browser lẫn Headless Test (Node.js)
if (typeof window !== "undefined") {
  window.MySkill = MySkill;
}
if (typeof global !== "undefined") {
  global.MySkill = MySkill;
}
```

---

## 2. 5 Nguyên Tắc Tối Ưu Hiệu Năng Bắt Buộc (Mandatory Performance Rules)

Khi triển khai code cho skill, **tuyệt đối không vi phạm** 5 nguyên tắc sau:

### 2.1. Shared Target Caching (Không quét mục tiêu độc lập mỗi frame)
- **Sai**: Mỗi con quái / lính / hạt tự chạy vòng lặp `for (let e of enemies)` mỗi frame $\rightarrow$ Gây nghẽn CPU ($O(N \times M)$) khi có 50-100 thực thể.
- **Đúng**: Thực thể cha (Manager/Skill) quét mục tiêu 1 lần mỗi **150ms – 200ms**, lưu vào `this._sharedBestTarget`. Các thực thể con chỉ việc đọc biến này.

### 2.2. Throttle Flocking & Collision (Giảm tải thuật toán khoảng cách)
- Khi mô phỏng lực đẩy tách đàn (Boids/Flocking Separation) giữa các đệ tử, phải dùng timer (ví dụ: `_flockTimer >= 80ms`).
- Tránh gọi `Math.sqrt()` hoặc `Math.hypot()` hàng nghìn lần mỗi frame. Hãy so sánh khoảng cách bình phương `distSq < minDist * minDist`.

### 2.3. Hard Particle Caps (Chặn trần số lượng hạt)
- Mọi mảng hạt hiệu ứng (`smokeParticles`, `sparkParticles`, `puddles`, `plasmaTongues`) phải có chặn trần tĩnh:
  ```javascript
  if (this.smokeParticles.length < MySkill.MAX_SMOKE) {
    this.smokeParticles.push({ ... });
  }
  ```

### 2.4. Static OffscreenCanvas Caching (Tái sử dụng Canvas đệm)
- Nếu kỹ năng vẽ các chi tiết cơ khí/vector phức tạp (như chân đế tháp pháo, biểu tượng ma pháp):
  - Dùng `static Map` (ví dụ `MySkill._canvasCache = new Map()`) đánh key theo `${team}_${color}`.
  - Không tạo mới `new OffscreenCanvas` cho từng instance riêng lẻ.

### 2.5. Zero-Allocation trong Update Loop
- Không dùng `[...arr].sort(() => 0.5 - Math.random())` hoặc tạo hàm closure / mảng tạm `[]` trong mỗi frame `update()` hoặc `draw()`.
- Tái sử dụng mảng scratch hoặc chọn ngẫu nhiên bằng `Math.floor(Math.random() * len)`.

---

## 3. Quy Trình 5 Bước Tích Hợp Skill Vào Game (Integration Checklist)

```mermaid
flowchart TD
    A[1. Viết Class trong js/skills/ten-skill.js] --> B[2. Khai báo Cấu hình trong keybinds.config.js]
    B --> C[3. Tích hợp vào js/game.js]
    C --> D[4. Nhúng thẻ Script vào index.html]
    D --> E[5. Viết Test Suite trong scratch/]
```

### Bước 1: Tạo file kỹ năng
- Tạo file `js/skills/<ten-skill>.js` theo mẫu tại **Mục 1**.

### Bước 2: Khai báo cấu hình `keybinds.config.js`
- Thêm gift name, phím tắt (nếu có), giá coin, và toàn bộ chỉ số cân bằng (HP, duration, damage, caps) vào `balance.gifts.<tenSkill>`:
  ```javascript
  balance: {
    gifts: {
      mySkill: {
        duration: 5000,
        baseDamage: 50,
        percentDamage: 0.005,
        normalPercentCap: 100,
        bossPercentCap: 50
      }
    }
  }
  ```

### Bước 3: Tích hợp vào `js/game.js`
1. **Khởi tạo container**:
   Trong `constructor` và `resetGame()` của `TikTokWarfareGame`:
   ```javascript
   this.mySkills = [];
   ```
2. **Hàm kích hoạt kèm Hard Cap**:
   ```javascript
   triggerMySkillFromUnit(unit, giftName = "My Gift") {
     if (!unit || !unit.isAlive) return;
     const team = unit.team;

     // Hard Cap: Giới hạn tối đa 2 instance cùng lúc cho mỗi phe
     const activeSkills = this.mySkills.filter(s => s && s.isAlive && s.team === team);
     if (activeSkills.length >= 2) {
       activeSkills[0].forceExpire();
     }

     const skill = new MySkill(unit, team, this.config, this.width, this.height);
     this.mySkills.push(skill);

     // Hiển thị Banner & FX
     if (window.fxManager) {
       window.fxManager.spawnShockwave(unit.x, unit.y, 80, unit.color, 6);
       window.fxManager.spawnText(unit.x, unit.y - 30, "✨ MY SKILL ACTIVATED!", unit.color, 15, true);
     }
     this.showTopGiftAnnouncement(unit.name, giftName, "My Skill Description", 2, unit.avatar);
   }
   ```
3. **Cập nhật trong game loop `update(dt)`** (dùng in-place write pointer):
   ```javascript
   let mySkillWrite = 0;
   for (let i = 0; i < this.mySkills.length; i++) {
     const s = this.mySkills[i];
     s.update(dt, enemies, shapes, this.width, this.height, this.bullets);
     if (s.isAlive) {
       this.mySkills[mySkillWrite++] = s;
     }
   }
   this.mySkills.length = mySkillWrite;
   ```
4. **Vẽ trong `draw()`**:
   Gọi `this.mySkills[i].draw(this.ctx)` ở layer thích hợp (mặt đất hay trên không).

### Bước 4: Khai báo script trong `index.html`
Thêm thẻ `<script>` vào `index.html` trước `js/game.js`:
```html
<script src="js/skills/<ten-skill>.js"></script>
```

### Bước 5: Viết Headless Test kiểm thử (`scratch/verify_<ten_skill>.js`)
- Tạo file kiểm thử chạy bằng Node.js:
  - Kiểm tra khởi tạo và thời gian tồn tại.
  - Kiểm tra sát thương lên Dummy Target.
  - Kiểm tra `forceExpire()` và Hard Cap.
  - Chạy `node scratch/verify_<ten_skill>.js` đảm bảo pass 100%.

---

## 4. Bảng Tra Cứu Hard Caps Chuẩn Theo Loại Skill

| Loại Kỹ Năng (Skill Archetype) | Hard Cap Khuyến Nghị / Phe | Thời Gian Tồn Tại Khuyên Dùng | Kỹ Thuật Bắt Buộc |
|---|---|---|---|
| **Quân đoàn / Lính triệu hồi** (Clone Army) | Tối đa **2** | 30s - 60s | Shared Target 150ms, Flocking throttle 80ms |
| **Bầy sinh vật bay** (Swarm: Dơi, Ong) | Tối đa **2** | 5s - 8s | Orbit math, Devour shockwave, Disperse |
| **Phun lửa / Luồng Channeling** (Beam/Flame) | Tối đa **1** | 3s - 4s | Hard particle limits, lock caster di chuyển |
| **Công trình tĩnh** (Sentry Turret, Cột sét) | Tối đa **3** | 15s - 25s | OffscreenCanvas static cache, Target 150ms |
| **Vết nổ / Vùng AoE trên sàn** (Ground Slam) | Tối đa **2** | 1s - 2s | Scratch cluster pool, Shockwave ring |
