/**
 * ============================================================================
 * PHUN LỬA + VŨNG CHÁY (Tier B / Corgi 299 Xu)
 * TACTICAL FLAMETHROWER & LINGERING MAGMA PUDDLES
 * ============================================================================
 * Hệ thống hiệu ứng phun lửa điện ảnh hoàn chỉnh:
 * 1. Khởi động (0 - 350ms):
 *    - Nòng giật nhẹ ("khục"), phun tia khí mờ (gas puff).
 *    - Đốm lửa mồi bùng "phù" loé quầng sáng cam hắt lên mặt và vũ khí nhân vật.
 *    - Khói xám mỏng cuộn lên báo hiệu sắp có biển lửa.
 * 2. Luồng lửa chính (350ms - 3.35s):
 *    - Hình nón loe rộng rung, phập phồng, liếm tới lui theo từng nhịp đẩy.
 *    - Ba lớp rõ rệt:
 *      + Lớp 1 (Lõi gần nòng): Trắng-vàng chói và đặc nhất (High-pressure plasma core).
 *      + Lớp 2 (Giữa luồng): Cam rực cuộn xoáy (Turbulent fluid vortex).
 *      + Lớp 3 (Đầu ngọn): Thưa ra thành những lưỡi lửa đỏ liếm loạn xạ rồi rã thành khói đen.
 *    - Cục lửa sáng (magma droplets) văng vọt ra ngoài theo quán tính rồi tắt.
 *    - Vô số tàn lửa li ti (ember sparks) bay lơ lửng lên trên như đom đóm.
 *    - Khói đen thể tích cuộn bốc lên cao.
 *    - Gợn sóng hơi nóng (heat haze) làm lung linh không khí.
 *    - Cả khung cảnh ấm sáng lập lòe theo từng nhịp phun.
 * 3. Mặt đất bắt lửa (Vũng cháy dung nham 3.5s):
 *    - Nơi ngọn lửa quét qua để lại các vũng cháy cam đỏ nhảy múa.
 *    - Mép vũng loang rộng dần rồi co lại, khói đen rỉ lên từ mặt đất, tàn than leo lét.
 *    - Dẫm vào lập tức bén lửa (BurnStatus 7 - 10s).
 * 4. Địch dính lửa:
 *    - Phủ ánh cam bập bùng viền quanh người, giãy giụa lùi lại, nảy tàn lửa bám trên mình.
 *    - Đứng lâu trong lửa tối dần thành bóng đen (charred silhouette) rồi gục.
 *    - Nhân vật & người đứng gần nhận ánh lửa hắt loang lổ.
 * 5. Biến thể (Băng / Độc):
 *    - Băng: Khí lạnh mờ -> Luồng hơi trắng-xanh băng giá -> Đầu ngọn rã thành tinh thể tuyết -> Kẻ địch đông cứng như tượng đá rồi vỡ vụn kính -> Vũng băng rỉ sương mù.
 *    - Độc: Khí tím lục âm ỉ -> Luồng khí độc cuộn trào -> Mây khói độc lơ lửng -> Vũng axit sủi bọt -> Kẻ địch phủ tím ho sặc rỉ máu.
 * ============================================================================
 */

class FlameBreath {
  constructor(caster, team, config, gameWidth = 1600, gameHeight = 900, element = "fire") {
    this.caster = caster;
    this.team = team || (caster ? caster.team : "LEFT");
    this.gameWidth = gameWidth;
    this.gameHeight = gameHeight;
    this.element = element || "fire"; // "fire" | "ice" | "poison"

    // Vị trí xuất phát
    this.x = caster ? caster.x : (this.team === "LEFT" ? 220 : gameWidth - 220);
    this.y = caster ? caster.y : gameHeight * 0.5;

    // Khóa kỹ năng caster trong suốt thời gian phun
    if (this.caster) {
      this.caster.isSkillLocked = true;
    }

    const cfg = (config && config.balance && config.balance.gifts && config.balance.gifts.corgi) || {};
    this.cfg = cfg;

    this.preheatDuration = 350; // 350ms đánh lửa mồi & xả khí đầu nòng
    this.duration = cfg.duration || 3350; // 3.35s tổng thời gian (350ms preheat + 3000ms luồng chính)
    this.puddleDuration = cfg.puddleDuration || 3500; // 3.5s vũng cháy trên sàn
    this.coneRange = Math.max(850, cfg.coneRange || 880); // Tầm xa 880px
    this.coneAngle = cfg.coneAngle || 0.92; // Góc nón lửa ~52 độ

    // Sát thương luồng lửa
    this.flameDamageInterval = cfg.flameDamageInterval || 280;
    this.flameBaseDamage = cfg.flameBaseDamage || 48;
    this.flamePercentDamage = cfg.flamePercentDamage !== undefined ? cfg.flamePercentDamage : 0.005;
    this.flameNormalCap = cfg.flameNormalCap || 35;
    this.flameBossCap = cfg.flameBossCap || 25;
    this.stunDurationMs = cfg.stunDurationMs || 320;

    // Sát thương vũng cháy
    this.puddleBaseDamage = cfg.puddleBaseDamage || 25;
    this.puddlePercentDamage = cfg.puddlePercentDamage !== undefined ? cfg.puddlePercentDamage : 0.003;
    this.puddleNormalCap = cfg.puddleNormalCap || 22;
    this.puddleBossCap = cfg.puddleBossCap || 16;
    this.puddleTickInterval = cfg.puddleTickInterval || 450;
    this.burnDurationMs = cfg.burnDurationMs || 2200;

    this.lifeTime = 0;
    this.isAlive = true;
    this.isChanneling = true;
    this.eruptionProgress = 0;

    // Lướt áp sát (Fiery Surge)
    this.surgeExecuted = false;
    this.surgeDuration = 200;
    this.surgeStartX = this.x;
    this.surgeTargetX = this.x;

    // Góc nòng & quét lia
    this.baseAngle = this.team === "LEFT" ? 0 : Math.PI;
    this.angle = this.baseAngle;
    this.targetAngle = this.baseAngle;
    this.sweepAngle = 0;

    // Bộ nhịp sát thương
    this.flameHitMap = new Map();
    this.puddleHitMap = new Map();
    this.victimPuddleMap = new Map();
    this.victimCharMap = new Map(); // Thời gian đứng trong lửa để hóa than đen

    // Vũng cháy trên đất
    this.puddles = [];
    this.lastPuddleSpawnTime = 0;
    this.puddleSpawnInterval = 170;
    this._puddleIdCounter = 0;

    // Hệ thống hạt chuyên biệt theo thiết kế mới
    this.gasPuffs = [];        // Tia khí mờ xả đầu nòng (preheat)
    this.pilotSparks = [];      // Đốm lửa mồi bùng "phù"
    this.plasmaCores = [];      // Lõi plasma nén nhiệt độ cao
    this.flameTongues = [];     // Các lưỡi lửa liếm loạn xạ ở thân & ngọn
    this.magmaGlobs = [];       // Cục lửa sáng văng vọt ra ngoài
    this.emberParticles = [];   // Tàn lửa li ti lơ lửng như đom đóm
    this.smokeParticles = [];   // Khói đen thể tích cuộn bốc lên
    this.heatHazeWaves = [];    // Gợn sóng hơi nóng

    // Bảng màu sắc chi tiết
    this.setupPalette();

    // Âm thanh khởi kích
    if (window.soundEngine && window.soundEngine.playFlameBreath) {
      window.soundEngine.playFlameBreath(this.element);
    }
  }

  setupPalette() {
    if (this.element === "ice") {
      this.palette = {
        coreWhite: "#ffffff",
        coreYellow: "#e0f2fe", // Trắng lam băng giá
        root: "#bae6fd",       // Lam nhạt đầu nòng
        mid: "#38bdf8",        // Lam sáng cuộn xoáy
        tip: "#2563eb",        // Lam thẫm ở ngọn
        dark: "#1e3a8a",       // Chàm thẫm
        smoke: "rgba(224, 242, 254, 0.4)",
        ember: "#7dd3fc",      // Bụi tuyết / tinh thể băng
        glow: "rgba(56, 189, 248, 0.28)",
        victimTint: "rgba(56, 189, 248, 0.55)",
        puddleBorder: "#38bdf8",
        puddleFill: "#0284c7",
        gasColor: "rgba(224, 242, 254, 0.5)",
        charShade: "rgba(30, 58, 138, 0.8)" // Đóng băng xanh sẫm
      };
    } else if (this.element === "poison") {
      this.palette = {
        coreWhite: "#fef08a",
        coreYellow: "#d9f99d", // Vàng nõn chuối
        root: "#a3e635",       // Lục sáng
        mid: "#22c55e",        // Lục độc cuộn
        tip: "#9333ea",        // Tím độc ở ngọn
        dark: "#581c87",       // Tím thẫm
        smoke: "rgba(88, 28, 135, 0.5)",
        ember: "#c084fc",      // Hạt độc tím lơ lửng
        glow: "rgba(168, 85, 247, 0.28)",
        victimTint: "rgba(168, 85, 247, 0.55)",
        puddleBorder: "#a855f7",
        puddleFill: "#7e22ce",
        gasColor: "rgba(217, 249, 157, 0.45)",
        charShade: "rgba(49, 10, 79, 0.8)" // Thối rữa tím đen
      };
    } else {
      // "fire" - Chuẩn tả: Trắng-Vàng chói ở lõi -> Cam rực cuộn xoáy -> Đỏ liếm loạn xạ -> Rã thành khói đen
      this.palette = {
        coreWhite: "#ffffff",
        coreYellow: "#fef08a", // Vàng chói rực
        root: "#fbbf24",       // Vàng hổ phách ở gốc
        mid: "#f97316",        // Cam rực rỡ ở thân
        tip: "#ef4444",        // Đỏ rực ở đầu ngọn
        dark: "#991b1b",       // Đỏ sẫm nham thạch
        smoke: "rgba(24, 24, 27, 0.72)", // Khói đen thể tích
        ember: "#fde047",      // Tàn lửa đom đóm vàng cam
        magma: "#fff7ed",      // Cục lửa nóng sáng
        glow: "rgba(251, 146, 60, 0.32)", // Khung cảnh ấm sáng
        victimTint: "rgba(249, 115, 22, 0.65)",
        puddleBorder: "#ea580c",
        puddleFill: "#c2410c",
        gasColor: "rgba(212, 212, 216, 0.4)", // Tia khí mờ xám đầu nòng
        charShade: "rgba(20, 20, 22, 0.88)"   // Than đen gục ngã
      };
    }
  }

  // Tự động tìm vị trí và lướt áp sát (Fiery Surge)
  checkFierySurge(enemies) {
    if (this.surgeExecuted || !this.caster || !enemies || enemies.length === 0) return;

    let nearestDistSq = Infinity;
    let nearestEnemy = null;
    const forwardSign = this.team === "LEFT" ? 1 : -1;

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.isAlive) continue;
      const dx = (e.x - this.x) * forwardSign;
      if (dx > 0) {
        const edx = e.x - this.x;
        const edy = e.y - this.y;
        const dSq = edx * edx + edy * edy;
        if (dSq < nearestDistSq) {
          nearestDistSq = dSq;
          nearestEnemy = e;
        }
      }
    }

    if (nearestEnemy && nearestDistSq > 380 * 380) {
      const nearestDist = Math.sqrt(nearestDistSq);
      const advanceDist = Math.min(260, nearestDist - 340);
      this.surgeStartX = this.caster.x;
      this.surgeTargetX = Math.max(120, Math.min(this.gameWidth - 120, this.caster.x + forwardSign * advanceDist));
    } else {
      this.surgeStartX = this.x;
      this.surgeTargetX = this.x;
    }
    this.surgeExecuted = true;
  }

  // Khóa góc ngắm mượt mà vào kẻ địch và quét lia tự nhiên
  aimAtTarget(enemies) {
    if (!enemies || enemies.length === 0) return;

    let bestDistSq = Infinity;
    let target = null;
    const forwardSign = this.team === "LEFT" ? 1 : -1;
    const maxRangeSq = (this.coneRange * 1.3) * (this.coneRange * 1.3);

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.isAlive) continue;
      const dx = e.x - this.x;
      const dy = e.y - this.y;
      if (dx * forwardSign > -50) {
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq && dSq <= maxRangeSq) {
          bestDistSq = dSq;
          target = e;
        }
      }
    }

    if (target) {
      this.targetAngle = Math.atan2(target.y - this.y, target.x - this.x);
    } else {
      this.targetAngle = this.team === "LEFT" ? 0 : Math.PI;
    }

    let diff = this.targetAngle - this.baseAngle;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    this.baseAngle += diff * 0.12;

    // Nòng rung & quét lia nhẹ tự nhiên ±11° theo nhịp thở phun lửa
    if (this.lifeTime >= this.preheatDuration) {
      const streamTime = this.lifeTime - this.preheatDuration;
      const sweepBase = Math.sin(streamTime * 0.0032) * 0.16;
      const vibration = Math.sin(streamTime * 0.035) * 0.03; // Rung phản lực áp suất cao
      this.sweepAngle = sweepBase + vibration;
    } else {
      this.sweepAngle = 0;
    }

    this.angle = this.baseAngle + this.sweepAngle;

    if (this.caster) {
      this.caster.facingAngle = this.angle;
      this.caster.turretAngle = this.angle;
    }
  }

  update(dt, enemies = [], shapes = [], enemyClones = [], enemySwarms = []) {
    if (!this.isAlive) return;

    this.lifeTime += dt;

    // 1. Kiểm tra lướt áp sát
    if (!this.surgeExecuted) {
      this.checkFierySurge(enemies);
    }

    if (this.caster && this.caster.isAlive && this.surgeExecuted && this.lifeTime <= this.surgeDuration) {
      const p = this.lifeTime / this.surgeDuration;
      const ease = 1 - Math.pow(1 - p, 3);
      this.caster.x = this.surgeStartX + (this.surgeTargetX - this.surgeStartX) * ease;
      this.x = this.caster.x;
      this.y = this.caster.y;

      if (Math.random() < 0.3) {
        this.spawnPuddleAt(this.x, this.y + (Math.random() - 0.5) * 20, 32);
      }
    } else if (this.caster && this.caster.isAlive) {
      this.x = this.caster.x;
      this.y = this.caster.y;
    }

    // 2. GIAI ĐOẠN 1: KHỞI ĐỘNG (0 -> 350ms)
    // Đầu nòng khục một cái, phun tia khí mờ, đốm lửa mồi bùng "phù", khói xám mỏng cuộn lên
    if (this.lifeTime < this.preheatDuration) {
      this.isChanneling = true;
      this.aimAtTarget(enemies);
      this.updatePreheat(dt);
      this.updateParticles(dt);
      return;
    }

    // 3. GIAI ĐOẠN 2: LUỒNG LỬA CHÍNH (350ms -> 3.35s)
    const activeStreamTime = this.lifeTime - this.preheatDuration;
    // Bùng vút ra trong 240ms đầu, sau đó duy trì và nhịp phập phồng
    this.eruptionProgress = Math.min(1.0, activeStreamTime / 240);

    if (this.lifeTime < this.duration) {
      this.isChanneling = true;
      this.aimAtTarget(enemies);

      // Sinh hạt theo 3 lớp
      this.spawnMainStreamParticles(dt);

      // Rải vũng cháy trên sàn
      if (this.lifeTime - this.lastPuddleSpawnTime >= this.puddleSpawnInterval) {
        this.spawnPuddleSegment();
        this.lastPuddleSpawnTime = this.lifeTime;
      }

      // Quét sát thương hình nón
      this.sweepFlameCone(enemies, enemyClones, enemySwarms, shapes);
    } else {
      // Hết 3.0s phun -> Mở khóa ngay lập tức cho nhân vật di chuyển
      if (this.isChanneling) {
        this.isChanneling = false;
        if (this.caster) {
          this.caster.isSkillLocked = false;
        }
        // Để lại một cụm khói đen lớn cuộn lên khi luồng lửa tắt
        this.spawnDissipationSmokePuff();
      }
    }

    // 4. GIAI ĐOẠN 3: VŨNG CHÁY CÒN LẠI TRÊN SÀN (3.5s)
    let alivePuddles = 0;
    for (let i = 0; i < this.puddles.length; i++) {
      const pud = this.puddles[i];
      pud.age += dt;
      if (pud.age < pud.maxDuration) {
        alivePuddles++;
        this.checkPuddleDamage(pud, enemies, enemyClones, enemySwarms);

        // Khói đen rỉ nhẹ lên từ vũng cháy
        if (Math.random() < 0.18 && this.smokeParticles.length < FlameBreath.MAX_SMOKE_PARTICLES) {
          this.smokeParticles.push({
            x: pud.x + (Math.random() - 0.5) * pud.radius * 0.8,
            y: pud.y + (Math.random() - 0.5) * pud.radius * 0.6,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -Math.random() * 1.8 - 0.8,
            size: Math.random() * 8 + 10,
            growth: 0.05,
            alpha: 0.5,
            age: 0,
            maxLife: 650
          });
        }
      }
    }

    // 5. CẬP NHẬT TOÀN BỘ HẠT
    this.updateParticles(dt);

    // Kỹ năng kết thúc hoàn toàn
    if (this.lifeTime >= this.duration && alivePuddles === 0 &&
        this.plasmaCores.length === 0 && this.flameTongues.length === 0 &&
        this.magmaGlobs.length === 0 && this.emberParticles.length === 0 &&
        this.smokeParticles.length === 0) {
      this.isAlive = false;
      this.cleanup();
      if (this.caster) {
        this.caster.isSkillLocked = false;
      }
    }
  }

  cleanup() {
    this.flameHitMap.clear();
    this.puddleHitMap.clear();
    this.victimPuddleMap.clear();
    this.victimCharMap.clear();
    this.puddles.length = 0;
    this.gasPuffs.length = 0;
    this.pilotSparks.length = 0;
    this.plasmaCores.length = 0;
    this.flameTongues.length = 0;
    this.magmaGlobs.length = 0;
    this.emberParticles.length = 0;
    this.smokeParticles.length = 0;
    this.heatHazeWaves.length = 0;
  }

  // Khởi động: Tia khí mờ + đốm lửa mồi bùng "phù" + khói xám mỏng
  updatePreheat(dt) {
    const muzzleDist = this.caster ? this.caster.radius + 12 : 28;
    const muzzleX = this.x + Math.cos(this.angle) * muzzleDist;
    const muzzleY = this.y + Math.sin(this.angle) * muzzleDist;

    // Tia khí mờ (0 - 200ms)
    if (this.lifeTime < 220) {
      const puffCount = Math.ceil(2 * (dt / 16.66));
      for (let i = 0; i < puffCount; i++) {
        if (this.gasPuffs.length >= FlameBreath.MAX_GAS_PUFFS) break;
        const spread = (Math.random() - 0.5) * 0.35;
        const spd = Math.random() * 7 + 8;
        this.gasPuffs.push({
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(this.angle + spread) * spd,
          vy: Math.sin(this.angle + spread) * spd,
          size: Math.random() * 6 + 6,
          growth: 0.12,
          alpha: 0.6,
          age: 0,
          maxLife: 260
        });
      }
    }

    // Đốm lửa mồi bùng "phù" (180ms - 350ms)
    if (this.lifeTime >= 180 && this.lifeTime < 350) {
      const sparkCount = Math.ceil(3 * (dt / 16.66));
      for (let i = 0; i < sparkCount; i++) {
        if (this.pilotSparks.length >= FlameBreath.MAX_PILOT_SPARKS) break;
        const ang = this.angle + (Math.random() - 0.5) * 0.9;
        const spd = Math.random() * 4 + 2;
        this.pilotSparks.push({
          x: muzzleX + (Math.random() - 0.5) * 6,
          y: muzzleY + (Math.random() - 0.5) * 6,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          size: Math.random() * 3.5 + 2.5,
          color: Math.random() < 0.5 ? this.palette.coreWhite : this.palette.root,
          age: 0,
          maxLife: 280
        });
      }

      // Khói xám mỏng cuộn lên
      if (Math.random() < 0.45 && this.smokeParticles.length < FlameBreath.MAX_SMOKE_PARTICLES) {
        this.smokeParticles.push({
          x: muzzleX,
          y: muzzleY,
          vx: (Math.random() - 0.5) * 1.2,
          vy: -Math.random() * 1.5 - 1.0,
          size: Math.random() * 8 + 10,
          growth: 0.08,
          alpha: 0.45,
          age: 0,
          maxLife: 500
        });
      }
    }
  }

  // Sinh các hạt theo 3 lớp của luồng chính
  spawnMainStreamParticles(dt) {
    const dtRatio = dt / 16.66;
    const muzzleDist = this.caster ? this.caster.radius + 12 : 28;
    const muzzleX = this.x + Math.cos(this.angle) * muzzleDist;
    const muzzleY = this.y + Math.sin(this.angle) * muzzleDist;
    const halfAngle = this.coneAngle * 0.5;

    // Nhịp phập phồng của luồng lửa (Thrust pulsation)
    const streamTime = this.lifeTime - this.preheatDuration;
    const thrustPulse = Math.sin(streamTime * 0.018) * 0.08 + 1.0;
    const effectiveRange = this.coneRange * this.eruptionProgress * thrustPulse;

    // 1. LỚP 1: Lõi gần nòng (Trắng-Vàng chói và đặc nhất, áp lực cao)
    const coreCount = Math.ceil(3 * dtRatio);
    for (let i = 0; i < coreCount; i++) {
      if (this.plasmaCores.length >= FlameBreath.MAX_PLASMA_CORES) break;
      const spread = (Math.random() - 0.5) * (halfAngle * 0.35);
      const spd = Math.random() * 12 + 18;
      this.plasmaCores.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(this.angle + spread) * spd,
        vy: Math.sin(this.angle + spread) * spd,
        size: Math.random() * 8 + 10,
        growRate: 0.08,
        age: 0,
        maxLife: Math.random() * 120 + 160
      });
    }

    // 2. LỚP 2 & 3: Lưỡi lửa liếm cuộn trào (Cam rực ở giữa -> Đỏ liếm loạn xạ ở ngọn)
    const tongueCount = Math.ceil(6 * dtRatio);
    for (let i = 0; i < tongueCount; i++) {
      if (this.flameTongues.length >= FlameBreath.MAX_FLAME_TONGUES) break;
      const spread = (Math.random() - 0.5) * halfAngle * 2;
      const angle = this.angle + spread;
      const spd = Math.random() * 11 + 13;
      const maxLife = Math.random() * 320 + 360;

      this.flameTongues.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: Math.random() * 14 + 18,
        growRate: Math.random() * 0.12 + 0.08,
        age: 0,
        maxLife: maxLife,
        curve: (Math.random() - 0.5) * 0.05
      });
    }

    // 3. CỤC LỬA SÁNG VĂNG VỌT RA NGOÀI (Magma globs)
    if (Math.random() < 0.35 * dtRatio && this.magmaGlobs.length < FlameBreath.MAX_MAGMA_GLOBS) {
      const globSpread = (Math.random() - 0.5) * halfAngle * 2.4; // Văng lệch ra ngoài luồng
      const globAngle = this.angle + globSpread;
      const globSpeed = Math.random() * 14 + 12;
      this.magmaGlobs.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(globAngle) * globSpeed,
        vy: Math.sin(globAngle) * globSpeed,
        size: Math.random() * 4.5 + 3.5,
        trail: [],
        age: 0,
        maxLife: Math.random() * 260 + 220
      });
    }

    // 4. VÔ SỐ TÀN LỬA LI TI BAY LƠ LỬNG NHƯ ĐOM ĐÓM (Ember sparks)
    const emberCount = Math.ceil(2 * dtRatio);
    for (let i = 0; i < emberCount; i++) {
      if (this.emberParticles.length >= FlameBreath.MAX_EMBER_PARTICLES) break;
      const dist = Math.random() * effectiveRange * 0.85 + 30;
      const spread = (Math.random() - 0.5) * halfAngle * 2.6;
      const a = this.angle + spread;

      this.emberParticles.push({
        x: this.x + Math.cos(a) * dist,
        y: this.y + Math.sin(a) * dist,
        vx: Math.cos(a) * (Math.random() * 2.0 + 0.8) + (Math.random() - 0.5) * 1.5,
        vy: -Math.random() * 3.2 - 1.2, // Bay lơ lửng bốc lên trên
        size: Math.random() * 2.8 + 1.4,
        alpha: 1.0,
        age: 0,
        maxLife: Math.random() * 750 + 650,
        twinkle: Math.random() * Math.PI * 2
      });
    }

    // 5. KHÓI ĐEN THỂ TÍCH CUỘN BỐC LÊN TỪ ĐẦU NGỌN
    if (Math.random() < 0.8 * dtRatio && this.smokeParticles.length < FlameBreath.MAX_SMOKE_PARTICLES) {
      const tipDist = effectiveRange * (0.65 + Math.random() * 0.35);
      const tipSpread = (Math.random() - 0.5) * halfAngle * 2.2;
      const tipA = this.angle + tipSpread;

      this.smokeParticles.push({
        x: this.x + Math.cos(tipA) * tipDist,
        y: this.y + Math.sin(tipA) * tipDist,
        vx: Math.cos(tipA) * 1.5 + (Math.random() - 0.5) * 2.0,
        vy: -Math.random() * 2.8 - 1.5, // Cuộn bốc lên cao
        size: Math.random() * 22 + 30,
        growth: Math.random() * 0.12 + 0.08,
        alpha: 0.72,
        age: 0,
        maxLife: Math.random() * 850 + 900
      });
    }

    // 6. GỢN SÓNG HƠI NÓNG (Heat haze distortion waves)
    if (Math.random() < 0.4 * dtRatio && this.heatHazeWaves.length < FlameBreath.MAX_HEAT_HAZE_WAVES) {
      const hazeDist = Math.random() * effectiveRange * 0.8 + 60;
      this.heatHazeWaves.push({
        x: this.x + Math.cos(this.angle) * hazeDist + (Math.random() - 0.5) * 40,
        y: this.y + Math.sin(this.angle) * hazeDist - Math.random() * 30,
        radius: Math.random() * 20 + 25,
        alpha: 0.35,
        age: 0,
        maxLife: 400
      });
    }
  }

  // Cụm khói đen cuộn lên chậm rãi khi luồng lửa kết thúc
  spawnDissipationSmokePuff() {
    const halfAngle = this.coneAngle * 0.5;
    const endDist = this.coneRange * 0.75;
    for (let i = 0; i < 14; i++) {
      if (this.smokeParticles.length >= FlameBreath.MAX_SMOKE_PARTICLES) break;
      const a = this.angle + (Math.random() - 0.5) * halfAngle * 2.0;
      const d = endDist * (0.4 + Math.random() * 0.6);
      this.smokeParticles.push({
        x: this.x + Math.cos(a) * d,
        y: this.y + Math.sin(a) * d,
        vx: (Math.random() - 0.5) * 2.2,
        vy: -Math.random() * 2.5 - 1.2,
        size: Math.random() * 30 + 40,
        growth: 0.14,
        alpha: 0.75,
        age: 0,
        maxLife: 1400
      });
    }
  }

  spawnPuddleSegment() {
    const currentMax = this.coneRange * this.eruptionProgress;
    if (currentMax < 70) return;

    const dist = Math.random() * (currentMax * 0.82) + 50;
    const spread = (Math.random() - 0.5) * this.coneAngle * 0.65;
    const px = this.x + Math.cos(this.angle + spread) * dist;
    const py = this.y + Math.sin(this.angle + spread) * dist;
    this.spawnPuddleAt(px, py, Math.random() * 18 + 36);
  }

  spawnPuddleAt(px, py, baseRadius = 38) {
    if (this.puddles.length >= FlameBreath.MAX_PUDDLES) return;
    const clampedX = Math.max(80, Math.min(this.gameWidth - 80, px));
    const clampedY = Math.max(80, Math.min(this.gameHeight - 80, py));

    this.puddles.push({
      id: ++this._puddleIdCounter,
      x: clampedX,
      y: clampedY,
      radius: baseRadius,
      age: 0,
      maxDuration: this.puddleDuration,
      pulsePhase: Math.random() * Math.PI * 2,
      points: this.generatePuddlePoints(baseRadius)
    });

    if (window.soundEngine && window.soundEngine.playFirePuddle && Math.random() < 0.25) {
      window.soundEngine.playFirePuddle(this.element);
    }
  }

  generatePuddlePoints(baseR) {
    const pts = [];
    const numPts = 10;
    for (let i = 0; i < numPts; i++) {
      const a = (i / numPts) * Math.PI * 2;
      const r = baseR * (0.75 + Math.random() * 0.5);
      pts.push({ angle: a, r: r, wobbleSpeed: Math.random() * 0.08 + 0.04 });
    }
    return pts;
  }

  processFlameVictim(v, halfAngle, currentEffectiveRange) {
    if (!v || !v.isAlive) return;

    const dx = v.x - this.x;
    const dy = v.y - this.y;
    const distSq = dx * dx + dy * dy;
    const maxDist = currentEffectiveRange + (v.radius || 15);

    if (distSq > maxDist * maxDist) return;

    const dist = Math.sqrt(distSq);
    const angleToVictim = Math.atan2(dy, dx);
    let diff = angleToVictim - this.angle;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;

    if (Math.abs(diff) <= halfAngle + ((v.radius || 15) / Math.max(40, dist))) {
      // Lực hút chân không kéo nhẹ vào tâm luồng lửa
      if (!v.isTitanBoss && v.vy !== undefined) {
        const lateralPull = -Math.sin(diff) * 1.6;
        v.vy += lateralPull;
      }

      // Tăng độ cháy đượm / hóa than khi đứng trong lửa
      const curChar = this.victimCharMap.get(v) || 0;
      this.victimCharMap.set(v, Math.min(1.0, curChar + 0.04));

      const lastHit = this.flameHitMap.get(v) || 0;
      if (this.lifeTime - lastHit >= this.flameDamageInterval) {
        this.flameHitMap.set(v, this.lifeTime);
        this.applyFlameDamage(v, dist);

        // Bùng vũng cháy dưới chân nạn nhân
        const lastVictimPuddle = this.victimPuddleMap.get(v) || 0;
        if (this.lifeTime - lastVictimPuddle >= 380) {
          this.victimPuddleMap.set(v, this.lifeTime);
          this.spawnPuddleAt(v.x, v.y, Math.random() * 12 + 34);
        }
      }
    }
  }

  // Quét sát thương hình nón lửa
  sweepFlameCone(enemies, enemyClones, enemySwarms, shapes) {
    const halfAngle = this.coneAngle * 0.5;
    const currentEffectiveRange = this.coneRange * this.eruptionProgress;

    if (enemies) {
      for (let i = 0; i < enemies.length; i++) this.processFlameVictim(enemies[i], halfAngle, currentEffectiveRange);
    }
    if (enemyClones) {
      for (let i = 0; i < enemyClones.length; i++) {
        const ca = enemyClones[i];
        if (!ca || !ca.isAlive) continue;
        if (ca.minions) {
          for (let j = 0; j < ca.minions.length; j++) this.processFlameVictim(ca.minions[j], halfAngle, currentEffectiveRange);
        } else {
          this.processFlameVictim(ca, halfAngle, currentEffectiveRange);
        }
      }
    }
    if (enemySwarms) {
      for (let i = 0; i < enemySwarms.length; i++) {
        const sw = enemySwarms[i];
        if (sw && sw.isAlive && sw.creatures) {
          for (let j = 0; j < sw.creatures.length; j++) this.processFlameVictim(sw.creatures[j], halfAngle, currentEffectiveRange);
        }
      }
    }
  }

  processPuddleVictim(pud, t) {
    if (!t || !t.isAlive) return;

    const maxR = pud.radius + (t.radius || 15);
    const dx = t.x - pud.x;
    if (Math.abs(dx) > maxR) return;
    const dy = t.y - pud.y;
    if (Math.abs(dy) > maxR) return;

    const distSq = dx * dx + dy * dy;
    if (distSq <= maxR * maxR) {
      // Làm chậm 25% khi bước vào vũng dung nham
      if (t.speed && !t.isTitanBoss) {
        t.puddleSlowTimer = 350;
      }

      const victimId = t.id !== undefined ? t.id : (t.name || t);
      const key = (pud.id || 0) + "_" + victimId;
      const lastTick = this.puddleHitMap.get(key) || 0;
      if (this.lifeTime - lastTick >= this.puddleTickInterval) {
        this.puddleHitMap.set(key, this.lifeTime);
        this.applyPuddleDamage(t, pud);
      }
    }
  }

  checkPuddleDamage(pud, enemies, enemyClones, enemySwarms) {
    if (enemies) {
      for (let i = 0; i < enemies.length; i++) this.processPuddleVictim(pud, enemies[i]);
    }
    if (enemyClones) {
      for (let i = 0; i < enemyClones.length; i++) {
        const ca = enemyClones[i];
        if (!ca || !ca.isAlive) continue;
        if (ca.minions) {
          for (let j = 0; j < ca.minions.length; j++) this.processPuddleVictim(pud, ca.minions[j]);
        } else {
          this.processPuddleVictim(pud, ca);
        }
      }
    }
    if (enemySwarms) {
      for (let i = 0; i < enemySwarms.length; i++) {
        const sw = enemySwarms[i];
        if (sw && sw.isAlive && sw.creatures) {
          for (let j = 0; j < sw.creatures.length; j++) this.processPuddleVictim(pud, sw.creatures[j]);
        }
      }
    }
  }

  applyFlameDamage(victim, dist) {
    if (!victim || !victim.isAlive) return;

    let percent = 0;
    if (victim.maxHp) {
      const cap = victim.isTitanBoss ? this.flameBossCap : this.flameNormalCap;
      percent = Math.min(cap, victim.maxHp * this.flamePercentDamage);
    }
    const finalDmg = Math.round(this.flameBaseDamage + percent);

    if (victim.takeDamage) {
      victim.takeDamage(finalDmg, this.caster);
    } else if (victim.hp !== undefined) {
      victim.hp -= finalDmg;
      if (victim.hp <= 0) victim.isAlive = false;
    }

    // Micro-stun ngắt chiêu (320ms)
    victim.stunTimer = Math.max(victim.stunTimer || 0, this.stunDurationMs);
    victim.isStunned = true;

    // Giãy giụa và phủ ánh lửa bập bùng
    victim.flameBurnTimer = this.burnDurationMs;
    victim.flameBurnElement = this.element;

    // HỆ THỐNG TRẠNG THÁI: Gán BurnStatus 7 - 10s
    if (victim.addStatus) {
      const BurnClass = (typeof window !== "undefined" && window.BurnStatus) || (typeof global !== "undefined" && global.BurnStatus);
      if (BurnClass) {
        victim.addStatus(new BurnClass(victim, this.caster, {
          duration: Math.floor(7000 + Math.random() * 3000),
          element: this.element
        }));
      }
    }

    // Giãy giụa lùi lại theo hướng đẩy của lửa
    if (victim.vx !== undefined && !victim.isTitanBoss) {
      const forwardSign = this.team === "LEFT" ? 1 : -1;
      victim.vx += forwardSign * 1.2;
    }

    // Tàn lửa bám trên mình nảy ra
    if (window.fxManager && Math.random() < 0.4) {
      window.fxManager.spawnParticle(
        victim.x,
        victim.y,
        (Math.random() - 0.5) * 5,
        (Math.random() - 0.5) * 5,
        3.0,
        this.palette.mid,
        0.08,
        "spark"
      );
    }
  }

  applyPuddleDamage(t, pud) {
    if (!t || !t.isAlive) return;

    let percent = 0;
    if (t.maxHp) {
      const cap = t.isTitanBoss ? this.puddleBossCap : this.puddleNormalCap;
      percent = Math.min(cap, t.maxHp * this.puddlePercentDamage);
    }
    const dmg = Math.round(this.puddleBaseDamage + percent);

    if (t.takeDamage) {
      t.takeDamage(dmg, this.caster);
    } else if (t.hp !== undefined) {
      t.hp -= dmg;
      if (t.hp <= 0) t.isAlive = false;
    }

    t.flameBurnTimer = this.burnDurationMs;
    t.flameBurnElement = this.element;

    // HỆ THỐNG TRẠNG THÁI: Gán BurnStatus 7 - 10s khi dẫm vũng
    if (t.addStatus) {
      const BurnClass = (typeof window !== "undefined" && window.BurnStatus) || (typeof global !== "undefined" && global.BurnStatus);
      if (BurnClass) {
        t.addStatus(new BurnClass(t, this.caster, {
          duration: Math.floor(7000 + Math.random() * 3000),
          element: this.element
        }));
      }
    }
  }

  updateParticles(dt) {
    const dtRatio = dt / 16.66;

    // 1. Gas puffs
    let gWrite = 0;
    for (let i = 0; i < this.gasPuffs.length; i++) {
      const p = this.gasPuffs[i];
      p.age += dt;
      p.x += p.vx * dtRatio;
      p.y += p.vy * dtRatio;
      p.size += p.growth * dtRatio;
      p.alpha = Math.max(0, 0.6 * (1 - p.age / p.maxLife));
      if (p.age < p.maxLife) this.gasPuffs[gWrite++] = p;
    }
    this.gasPuffs.length = gWrite;

    // 2. Pilot sparks
    let piWrite = 0;
    for (let i = 0; i < this.pilotSparks.length; i++) {
      const p = this.pilotSparks[i];
      p.age += dt;
      p.x += p.vx * dtRatio;
      p.y += p.vy * dtRatio;
      if (p.age < p.maxLife) this.pilotSparks[piWrite++] = p;
    }
    this.pilotSparks.length = piWrite;

    // 3. Plasma cores (Lớp 1)
    let cWrite = 0;
    for (let i = 0; i < this.plasmaCores.length; i++) {
      const p = this.plasmaCores[i];
      p.age += dt;
      p.x += p.vx * dtRatio;
      p.y += p.vy * dtRatio;
      p.size += p.growRate * dtRatio;
      if (p.age < p.maxLife) this.plasmaCores[cWrite++] = p;
    }
    this.plasmaCores.length = cWrite;

    // 4. Flame tongues (Lớp 2 & 3)
    let tWrite = 0;
    for (let i = 0; i < this.flameTongues.length; i++) {
      const p = this.flameTongues[i];
      p.age += dt;
      p.x += p.vx * dtRatio;
      p.y += p.vy * dtRatio;
      p.size += p.growRate * dtRatio;
      p.vx += -p.vy * p.curve * dtRatio;
      p.vy += p.vx * p.curve * dtRatio;
      if (p.age < p.maxLife) this.flameTongues[tWrite++] = p;
    }
    this.flameTongues.length = tWrite;

    // 5. Magma globs (Cục lửa văng vọt)
    let mWrite = 0;
    for (let i = 0; i < this.magmaGlobs.length; i++) {
      const p = this.magmaGlobs[i];
      p.age += dt;
      p.x += p.vx * dtRatio;
      p.y += p.vy * dtRatio;
      p.vy += 0.15 * dtRatio; // Trọng lực uốn cong nhẹ
      p.size = Math.max(1.0, p.size - 0.015 * dtRatio);
      if (p.age < p.maxLife) this.magmaGlobs[mWrite++] = p;
    }
    this.magmaGlobs.length = mWrite;

    // 6. Ember particles (Tàn lửa đom đóm)
    let eWrite = 0;
    for (let i = 0; i < this.emberParticles.length; i++) {
      const p = this.emberParticles[i];
      p.age += dt;
      p.x += p.vx * dtRatio;
      p.y += p.vy * dtRatio;
      p.twinkle += 0.16 * dtRatio;
      p.alpha = Math.max(0, 1 - p.age / p.maxLife);
      if (p.age < p.maxLife) this.emberParticles[eWrite++] = p;
    }
    this.emberParticles.length = eWrite;

    // 7. Smoke particles
    let sWrite = 0;
    for (let i = 0; i < this.smokeParticles.length; i++) {
      const p = this.smokeParticles[i];
      p.age += dt;
      p.x += p.vx * dtRatio;
      p.y += p.vy * dtRatio;
      p.size += p.growth * dtRatio;
      p.alpha = Math.max(0, 0.72 * (1 - p.age / p.maxLife));
      if (p.age < p.maxLife) this.smokeParticles[sWrite++] = p;
    }
    this.smokeParticles.length = sWrite;

    // 8. Heat haze waves
    let hWrite = 0;
    for (let i = 0; i < this.heatHazeWaves.length; i++) {
      const p = this.heatHazeWaves[i];
      p.age += dt;
      p.y -= 0.6 * dtRatio;
      p.radius += 0.12 * dtRatio;
      p.alpha = Math.max(0, 0.35 * (1 - p.age / p.maxLife));
      if (p.age < p.maxLife) this.heatHazeWaves[hWrite++] = p;
    }
    this.heatHazeWaves.length = hWrite;
  }

  // ==========================================================================
  // RENDER MẶT ĐẤT (VŨNG CHÁY DUNG NHAM NHẢY MÚA & KHÓI RỈ LÊN)
  // ==========================================================================
  drawGround(ctx) {
    if (this.puddles.length === 0) return;

    ctx.save();
    for (let i = 0; i < this.puddles.length; i++) {
      const pud = this.puddles[i];
      if (pud.age >= pud.maxDuration) continue;

      const progress = pud.age / pud.maxDuration;
      let alpha = 1.0;
      // Loang rộng dần khi sinh ra, co lại khi tắt
      if (progress < 0.15) {
        alpha = progress / 0.15;
      } else if (progress > 0.75) {
        alpha = (1.0 - progress) / 0.25;
      }

      pud.pulsePhase += 0.06;
      const pulse = Math.sin(pud.pulsePhase) * 0.14 + 1.0;

      // 1. Quầng sáng ấm loang ra mặt đất xung quanh vũng
      ctx.fillStyle = this.palette.glow;
      ctx.globalAlpha = 0.35 * alpha;
      ctx.beginPath();
      ctx.arc(pud.x, pud.y, pud.radius * 1.5 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 2. Thân vũng cháy nham thạch nhảy múa (organic dancing polygon)
      ctx.beginPath();
      const pts = pud.points;
      for (let j = 0; j < pts.length; j++) {
        const pt = pts[j];
        const wobble = Math.sin(pud.pulsePhase * 1.5 + j * 0.8) * 0.12 + 1.0;
        const r = pt.r * pulse * wobble;
        const px = pud.x + Math.cos(pt.angle) * r;
        const py = pud.y + Math.sin(pt.angle) * r * 0.65; // Góc nhìn phối cảnh sàn đấu
        if (j === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      ctx.fillStyle = this.palette.puddleFill;
      ctx.globalAlpha = 0.82 * alpha;
      ctx.fill();

      // 3. Viền nứt rực sáng
      ctx.strokeStyle = this.palette.puddleBorder;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.95 * alpha;
      ctx.stroke();

      // 4. Lõi dung nham sôi sùng sục ở giữa
      ctx.fillStyle = this.palette.root;
      ctx.globalAlpha = 0.88 * alpha;
      ctx.beginPath();
      ctx.ellipse(pud.x, pud.y, pud.radius * 0.42 * pulse, pud.radius * 0.26 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();

      // 5. Đốm than hồng trung tâm
      ctx.fillStyle = this.palette.coreWhite;
      ctx.globalAlpha = 0.92 * alpha;
      ctx.beginPath();
      ctx.ellipse(pud.x, pud.y, pud.radius * 0.18 * pulse, pud.radius * 0.11 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ==========================================================================
  // RENDER HIỆU ỨNG LUỒNG LỬA CHÍNH & KHÔNG KHÍ
  // ==========================================================================
  draw(ctx) {
    if (!this.isAlive) return;

    ctx.save();

    // 1. GIAI ĐOẠN KHỞI ĐỘNG (0 -> 350ms): Khí mờ, lửa mồi bùng "phù", khói xám mỏng
    if (this.lifeTime < this.preheatDuration) {
      this.drawPreheat(ctx);
      ctx.restore();
      return;
    }

    const streamTime = this.lifeTime - this.preheatDuration;
    const thrustPulse = Math.sin(streamTime * 0.018) * 0.08 + 1.0;
    const currentRange = this.coneRange * this.eruptionProgress * thrustPulse;
    const halfAngle = this.coneAngle * 0.5;

    // 2. KHÔNG KHÍ ẤM SÁNG TOÀN CẢNH THEO TỪNG NHỊP PHUN
    if (this.isChanneling && currentRange > 30) {
      const ambientPulse = Math.sin(streamTime * 0.02) * 0.22 + 0.85;
      ctx.fillStyle = this.palette.glow;
      ctx.globalAlpha = 0.36 * ambientPulse;
      ctx.beginPath();
      ctx.arc(this.x, this.y, currentRange * 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Ánh lửa hắt lên nhân vật và vũ khí
      if (this.caster) {
        ctx.fillStyle = this.palette.root;
        ctx.globalAlpha = 0.45 * ambientPulse;
        ctx.beginPath();
        ctx.arc(this.caster.x, this.caster.y, (this.caster.radius || 24) * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. THÂN LUỒNG LỬA HỮU CƠ 3 LỚP (Trắng-Vàng -> Cam Cuộn -> Đỏ Liếm Loạn Xạ)
    if (this.isChanneling && currentRange > 40) {
      ctx.save();
      const tipX = this.x + Math.cos(this.angle) * currentRange;
      const tipY = this.y + Math.sin(this.angle) * currentRange;

      const coneGrad = ctx.createLinearGradient(this.x, this.y, tipX, tipY);
      coneGrad.addColorStop(0.0, this.palette.coreWhite);
      coneGrad.addColorStop(0.12, this.palette.coreYellow); // Lớp 1: Trắng - Vàng chói
      coneGrad.addColorStop(0.45, this.palette.mid);        // Lớp 2: Cam rực cuộn xoáy
      coneGrad.addColorStop(0.82, this.palette.tip);        // Lớp 3: Đỏ liếm loạn xạ
      coneGrad.addColorStop(0.96, this.palette.dark);       // Đỏ sẫm
      coneGrad.addColorStop(1.0, "rgba(24, 24, 27, 0.45)"); // Rã thành khói đen

      const time = this.lifeTime * 0.016;
      const steps = 24;
      const perpAngle = this.angle + Math.PI * 0.5;
      const cosPerp = Math.cos(perpAngle);
      const sinPerp = Math.sin(perpAngle);
      const cosAngle = Math.cos(this.angle);
      const sinAngle = Math.sin(this.angle);
      const tanHalf = Math.tan(halfAngle);

      ctx.beginPath();
      ctx.moveTo(this.x, this.y);

      // Đi dọc theo mép trên từ gốc ra ngọn
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const d = t * currentRange;
        const wave1 = Math.sin(time * 1.6 + t * 9.0) * 0.15;
        const wave2 = Math.cos(time * 2.2 - t * 6.5) * 0.10;
        const spreadR = (d * tanHalf + 12) * (1.0 + wave1 + wave2);
        const cx = this.x + cosAngle * d;
        const cy = this.y + sinAngle * d;
        ctx.lineTo(cx + cosPerp * spreadR, cy + sinPerp * spreadR);
      }

      // Đi dọc theo mép dưới từ ngọn quay về gốc
      for (let i = steps; i >= 0; i--) {
        const t = i / steps;
        const d = t * currentRange;
        const wave1 = Math.sin(time * 1.6 + t * 9.0) * 0.15;
        const wave2 = Math.cos(time * 2.2 - t * 6.5) * 0.10;
        const spreadR = (d * tanHalf + 12) * (1.0 + wave1 + wave2);
        const cx = this.x + cosAngle * d;
        const cy = this.y + sinAngle * d;
        ctx.lineTo(cx - cosPerp * spreadR, cy - sinPerp * spreadR);
      }
      ctx.closePath();

      ctx.fillStyle = coneGrad;
      ctx.globalAlpha = 0.88;
      ctx.fill();

      // LÕI NÉN NHIỆT ĐỘ CAO (LỚP 1 - Incandescent white-yellow high-pressure core)
      ctx.globalCompositeOperation = "lighter";
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      const coreRange = currentRange * 0.38;
      ctx.lineTo(
        this.x + Math.cos(this.angle + halfAngle * 0.32) * coreRange,
        this.y + Math.sin(this.angle + halfAngle * 0.32) * coreRange
      );
      ctx.lineTo(
        this.x + Math.cos(this.angle - halfAngle * 0.32) * coreRange,
        this.y + Math.sin(this.angle - halfAngle * 0.32) * coreRange
      );
      ctx.closePath();
      ctx.fillStyle = this.palette.coreWhite;
      ctx.globalAlpha = 0.72;
      ctx.fill();

      ctx.restore();
    }

    // 4. VẼ LỚP 1: CÁC HẠT PLASMA NÉN Ở GỐC
    if (this.plasmaCores.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < this.plasmaCores.length; i++) {
        const p = this.plasmaCores[i];
        const alpha = Math.sin((p.age / p.maxLife) * Math.PI) * 0.85;
        ctx.fillStyle = this.palette.coreWhite;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 5. VẼ LỚP 2 & 3: CÁC LƯỠI LỬA LIẾM CUỘN TRÀO
    if (this.flameTongues.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < this.flameTongues.length; i++) {
        const p = this.flameTongues[i];
        const distFromRoot = Math.hypot(p.x - this.x, p.y - this.y);
        const spatialProg = Math.min(1.0, distFromRoot / Math.max(1, this.coneRange));

        let color = this.palette.root;
        if (spatialProg > 0.65) {
          color = this.palette.tip; // Đỏ liếm loạn xạ ở ngọn
        } else if (spatialProg > 0.22) {
          color = this.palette.mid; // Cam cuộn xoáy ở thân
        }

        const alpha = Math.sin((p.age / p.maxLife) * Math.PI) * 0.78;
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. VẼ CỤC LỬA SÁNG VĂNG VỌT RA NGOÀI (Magma globs)
    if (this.magmaGlobs.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < this.magmaGlobs.length; i++) {
        const p = this.magmaGlobs[i];
        const alpha = Math.max(0, 1 - p.age / p.maxLife);
        ctx.fillStyle = this.palette.coreWhite;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = this.palette.root;
        ctx.globalAlpha = alpha * 0.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 7. VẼ VÔ SỐ TÀN LỬA LI TI ĐOM ĐÓM LƠ LỬNG
    if (this.emberParticles.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < this.emberParticles.length; i++) {
        const p = this.emberParticles[i];
        const twinkle = (Math.sin(p.twinkle) * 0.35 + 0.65) * p.alpha;
        ctx.fillStyle = this.palette.ember;
        ctx.globalAlpha = twinkle;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 8. VẼ KHÓI ĐEN THỂ TÍCH CUỘN BỐC LÊN
    if (this.smokeParticles.length > 0) {
      ctx.save();
      for (let i = 0; i < this.smokeParticles.length; i++) {
        const p = this.smokeParticles[i];
        ctx.fillStyle = this.palette.smoke;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9. VẼ GỢN SÓNG HƠI NÓNG (Heat Haze)
    if (this.heatHazeWaves.length > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < this.heatHazeWaves.length; i++) {
        const p = this.heatHazeWaves[i];
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, Math.PI * 0.8, Math.PI * 1.8);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 10. HIỆU ỨNG ĐỊCH BỊ BỐC CHÁY & HÓA THAN
    this.drawVictimOverlays(ctx);

    ctx.restore();
  }

  // Vẽ giai đoạn khởi động: tia khí mờ + đốm lửa mồi bùng "phù"
  drawPreheat(ctx) {
    const muzzleDist = this.caster ? this.caster.radius + 12 : 28;
    const muzzleX = this.x + Math.cos(this.angle) * muzzleDist;
    const muzzleY = this.y + Math.sin(this.angle) * muzzleDist;

    // Tia khí mờ
    for (let i = 0; i < this.gasPuffs.length; i++) {
      const p = this.gasPuffs[i];
      ctx.fillStyle = this.palette.gasColor;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Đốm lửa mồi bùng "phù"
    if (this.lifeTime >= 180) {
      const p = (this.lifeTime - 180) / (this.preheatDuration - 180);
      // Quầng sáng cam loé lên hắt ánh lửa lên mặt nhân vật
      ctx.fillStyle = this.palette.glow;
      ctx.globalAlpha = p * 0.7;
      ctx.beginPath();
      ctx.arc(muzzleX, muzzleY, 35 * p + 10, 0, Math.PI * 2);
      ctx.fill();

      // Tâm lửa mồi chói sáng
      ctx.fillStyle = this.palette.coreWhite;
      ctx.globalAlpha = p * 0.95;
      ctx.beginPath();
      ctx.arc(muzzleX, muzzleY, 8 * p + 4, 0, Math.PI * 2);
      ctx.fill();

      // Tia lửa mồi
      for (let i = 0; i < this.pilotSparks.length; i++) {
        const sp = this.pilotSparks[i];
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = Math.max(0, 1 - sp.age / sp.maxLife);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Khói xám mỏng
    for (let i = 0; i < this.smokeParticles.length; i++) {
      const p = this.smokeParticles[i];
      ctx.fillStyle = "rgba(161, 161, 170, 0.4)";
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Vẽ hào quang cam bập bùng, giãy giụa & hóa than đen trên nạn nhân
  drawVictimOverlays(ctx) {
    if (!window.game || !window.game.units) return;

    const units = window.game.units;
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (!u.isAlive) continue;

      const hasBurnTimer = u.flameBurnTimer && u.flameBurnTimer > 0;
      const charVal = this.victimCharMap.get(u) || 0;

      if (!hasBurnTimer && charVal <= 0) continue;

      ctx.save();

      const uR = (u.radius || 24) + 6;
      // Rung giật giãy giụa
      const jitterX = hasBurnTimer ? (Math.random() - 0.5) * 4.0 : 0;
      const jitterY = hasBurnTimer ? (Math.random() - 0.5) * 4.0 : 0;

      if (hasBurnTimer) {
        const burnProgress = u.flameBurnTimer / this.burnDurationMs;
        const alpha = Math.min(1.0, burnProgress * 1.5) * 0.7;

        // 1. Ánh cam bập bùng viền quanh người
        ctx.fillStyle = this.palette.victimTint;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(u.x + jitterX, u.y + jitterY, uR * 1.35, 0, Math.PI * 2);
        ctx.fill();

        // 2. Tàn lửa bám trên mình nảy ra
        if (Math.random() < 0.5) {
          ctx.fillStyle = this.palette.root;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          const sparkAngle = Math.random() * Math.PI * 2;
          const sparkDist = Math.random() * uR;
          ctx.arc(
            u.x + jitterX + Math.cos(sparkAngle) * sparkDist,
            u.y + jitterY + Math.sin(sparkAngle) * sparkDist,
            Math.random() * 2.5 + 1.2,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }

      // 3. Đứng trong lửa lâu -> Cháy đượm hơn, tối dần thành bóng đen (Charred Silhouette)
      if (charVal > 0.15) {
        ctx.fillStyle = this.palette.charShade;
        ctx.globalAlpha = Math.min(0.75, charVal * 0.75);
        ctx.beginPath();
        ctx.arc(u.x + jitterX, u.y + jitterY, uR * 0.95, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }
}

// Cấu hình giới hạn hạt phần cứng tối đa (Hard particle bounds)
FlameBreath.MAX_PLASMA_CORES = 50;
FlameBreath.MAX_FLAME_TONGUES = 80;
FlameBreath.MAX_MAGMA_GLOBS = 20;
FlameBreath.MAX_EMBER_PARTICLES = 60;
FlameBreath.MAX_SMOKE_PARTICLES = 45;
FlameBreath.MAX_HEAT_HAZE_WAVES = 20;
FlameBreath.MAX_GAS_PUFFS = 30;
FlameBreath.MAX_PILOT_SPARKS = 30;
FlameBreath.MAX_PUDDLES = 25;

// Xuất bản cho môi trường Trình duyệt (window) lẫn Node.js testing (global)
if (typeof window !== "undefined") {
  window.FlameBreath = FlameBreath;
}
if (typeof global !== "undefined") {
  global.FlameBreath = FlameBreath;
}
