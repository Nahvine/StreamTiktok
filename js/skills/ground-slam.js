/**
 * ============================================================================
 * GROUND SLAM / SEISMIC SHOCKWAVE (Tier B / Sunglasses 199 Xu)
 * ============================================================================
 * Quy trình 7 giai đoạn (Tổng thời gian 4.4 giây = 4400ms):
 * 1. TỤ LỰC KHÓA VỊ TRÍ (0 - 600ms):
 *    - Khóa chặt vị trí xuất phát (originX, originY), caster.isSkillLocked = true.
 *    - Nhún nạp động năng, quầng sáng hoàng kim & bụi tụ xoáy dưới chân.
 * 2. PHÓNG THIÊN THẠCH QUA VÙNG ĐỊCH (600 - 1400ms):
 *    - Tự động tính tọa độ tâm chùm kẻ địch đông đúc nhất (cluster centroid).
 *    - Phóng vút theo đường cong Parabol cực đại (độ cao Z ~78px),
 *      kéo theo vệt plasma/sau ảnh lướt và bóng đổ di chuyển dưới đất.
 * 3. NỆN ĐẤT TÂM CHẤN SIÊU RỘNG (1400 - 1650ms):
 *    - Tiếp đất sấm sét ngay giữa bầy địch, rung chấn màn hình 12px giật cực nẩy.
 *    - Chớp bụi hình vương miện (Crown Burst) 18 gai hổ phách & tia sáng chói lóa.
 *    - Nổ tâm chấn bán kính 200px: sát thương cực lớn, hất tung ngã ngửa (knockback 26,
 *      bay bổng Z 55px, xoay lộn 540 độ và choáng 1.2s). One-shot bầy dơi.
 * 4. 3 VẾT NỨT ĐỊA CHẤN & SÓNG BÁN NGUYỆT 750PX (1650 - 2800ms):
 *    - 3 nhánh nứt đất zigzag tỏa ra 350px phun trào cột dung nham rền vang.
 *    - Đôi sóng bán nguyệt quét bung 2 bên mở rộng tới 750px hất văng địch.
 *    - 18 mảnh đá địa chất văng nảy rơi đất nẩy nhịp.
 * 5. DÁNG ĐỨNG SWAGGER TẠI CHỖ (2800 - 3400ms):
 *    - Nhân vật tạo dáng ngầu giữa chiến địa với huy hiệu "😎 DEAL WITH IT"
 *      và tia sáng lấp lánh (star glints) đặc trưng kính râm Sunglasses.
 * 6. PHÓNG NGƯỢC VỀ TỌA ĐỘ BAN ĐẦU (3400 - 4200ms):
 *    - Bật nhảy theo quỹ đạo Parabol quay về đúng (originX, originY) ban đầu
 *      kèm vệt sau ảnh hoàng kim rực rỡ.
 * 7. TIẾP ĐẤT AN TOÀN & MỞ KHÓA DI CHUYỂN (4200 - 4400ms):
 *    - Tiếp đất êm ái tại vị trí ban đầu, tỏa khói bụi nhẹ,
 *      mở khóa caster.isSkillLocked = false, đưa nhân vật về trạng thái chiến đấu bình thường.
 */

class GroundSlam {
  constructor(caster, team, config, gameWidth = 1600, gameHeight = 900) {
    this.caster = caster;
    this.team = team || (caster ? caster.team : "LEFT");
    this.gameWidth = gameWidth;
    this.gameHeight = gameHeight;

    // 1. Lưu tọa độ gốc ban đầu và khóa chặt vị trí nhân vật
    this.originX = caster ? caster.x : (this.team === "LEFT" ? 220 : gameWidth - 220);
    this.originY = caster ? caster.y : gameHeight * 0.5;
    if (this.caster) {
      this.caster.isSkillLocked = true;
    }

    this.color = caster ? caster.color : (this.team === "LEFT" ? "#00d2ff" : "#ff2a6d");
    this.accentColor = "#f59e0b"; // Vàng kim hổ phách rực rỡ
    this.forwardDir = this.team === "LEFT" ? 1 : -1;

    const cfg = (config && config.balance && config.balance.gifts && config.balance.gifts.sunglasses) || {};
    this.cfg = cfg;

    this.duration = cfg.duration || 4400; // Tổng thời gian thi triển 4.4 giây
    this.epicenterRadius = cfg.epicenterRadius || 200; // Bán kính tâm chấn siêu rộng 200px
    this.epicenterBaseDamage = cfg.epicenterBaseDamage || 450;
    this.epicenterPercentDamage = cfg.epicenterPercentDamage || 0.07;
    this.epicenterNormalCap = cfg.epicenterNormalCap || 450;
    this.epicenterBossCap = cfg.epicenterBossCap || 320;

    this.waveRange = cfg.waveRange || 750; // Tầm quét sóng bán nguyệt 750px
    this.waveBaseDamage = cfg.waveBaseDamage || 280;
    this.wavePercentDamage = cfg.wavePercentDamage || 0.035;
    this.waveNormalCap = cfg.waveNormalCap || 280;
    this.waveBossCap = cfg.waveBossCap || 200;

    this.fissureLength = cfg.fissureLength || 350;
    this.fissureDamage = cfg.fissureDamage || 140;
    this.knockbackForce = cfg.knockbackForce || 26;
    this.stunDurationMs = cfg.stunDurationMs || 1200;
    this.screenShake = cfg.screenShake || 12;

    this.lifeTime = 0;
    this.isAlive = true;

    // Tọa độ mục tiêu đập đất (Tâm cụm địch đông nhất)
    this.targetX = this.forwardDir === 1 ? gameWidth * 0.72 : gameWidth * 0.28;
    this.targetY = this.originY;
    this.hasTargetLocked = false;

    this.hasImpacted = false;
    this.hasUnlocked = false;

    // Tránh trùng lặp sát thương
    this.hitVictims = new Set();
    this.hitByWave = new Set();
    this.fissureHitVictims = new Set();

    // 3 Nhánh nứt địa chấn (Trung tâm, chếch trên +28 độ, chếch dưới -28 độ)
    this.fissureBranches = [];

    // Mảnh đá địa chất bật nảy (18 mảnh)
    this.rocks = [];

    // Gai vương miện tâm chấn (Crown Burst)
    this.crownSpikes = [];
    const spikeCount = 18;
    for (let i = 0; i < spikeCount; i++) {
      const a = (i / spikeCount) * Math.PI * 2;
      this.crownSpikes.push({
        angle: a,
        len: Math.random() * 35 + 45,
        width: Math.random() * 8 + 10,
        speed: Math.random() * 3.0 + 5.0
      });
    }

    // Tia sáng kính râm Swagger (Sunglasses Star Glints)
    this.swaggerGlints = [];
    for (let i = 0; i < 8; i++) {
      this.swaggerGlints.push({
        relX: (Math.random() - 0.5) * 60,
        relY: (Math.random() - 0.5) * 60 - 20,
        scale: Math.random() * 0.8 + 0.6,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.006 + 0.004
      });
    }

    // Kích hoạt diễn hoạt cast aura trên nhân vật
    if (this.caster && this.caster.triggerCastAnimation) {
      this.caster.triggerCastAnimation("sunglasses", "#f59e0b", this.duration, this.caster.name, this.caster.avatar);
    }
  }

  /**
   * Tính toán tâm cụm kẻ địch đông đúc nhất (Density Cluster Centroid)
   */
  findDensestEnemyCluster(enemies = [], enemyClones = [], enemySwarms = []) {
    if (!GroundSlam._scratchCandidates) {
      GroundSlam._scratchCandidates = [];
    }
    const pool = GroundSlam._scratchCandidates;
    let candCount = 0;

    function addCand(x, y, weight, ref) {
      if (candCount < pool.length) {
        const item = pool[candCount];
        item.x = x;
        item.y = y;
        item.weight = weight;
        item.ref = ref;
      } else {
        pool.push({ x, y, weight, ref });
      }
      candCount++;
    }

    if (enemies && enemies.length > 0) {
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (e && e.isAlive) addCand(e.x, e.y, 2.5, e);
      }
    }
    if (enemyClones && enemyClones.length > 0) {
      for (let i = 0; i < enemyClones.length; i++) {
        const c = enemyClones[i];
        if (c && c.isAlive) addCand(c.x, c.y, 1.0, c);
      }
    }
    if (enemySwarms && enemySwarms.length > 0) {
      for (let s = 0; s < enemySwarms.length; s++) {
        const sw = enemySwarms[s];
        if (sw && sw.isAlive && sw.creatures) {
          for (let c = 0; c < sw.creatures.length; c++) {
            const cr = sw.creatures[c];
            if (cr && cr.isAlive) addCand(cr.x, cr.y, 0.3, cr);
          }
        }
      }
    }

    // Nếu không có bất kỳ mục tiêu nào, rơi về vị trí tiền tuyến mặc định của đối phương
    if (candCount === 0) {
      const fallbackX = this.team === "LEFT" ? this.gameWidth * 0.72 : this.gameWidth * 0.28;
      const fallbackY = this.gameHeight * 0.5;
      return { x: fallbackX, y: fallbackY };
    }

    // Tìm điểm neo có mật độ điểm cao nhất trong bán kính 220px
    const clusterRadius = 220;
    const clusterRadiusSq = clusterRadius * clusterRadius;
    const normFactor = clusterRadius * 1.5;
    let bestAnchor = pool[0];
    let bestScore = -1;

    for (let i = 0; i < candCount; i++) {
      const p1 = pool[i];
      let score = 0;
      for (let j = 0; j < candCount; j++) {
        const p2 = pool[j];
        const dx = p1.x - p2.x;
        const dy = p1.y - p2.y;
        const distSq = dx * dx + dy * dy;
        if (distSq <= clusterRadiusSq) {
          const dist = Math.sqrt(distSq);
          score += p2.weight * (1 - dist / normFactor);
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestAnchor = p1;
      }
    }

    // Tính trọng tâm của toàn bộ nhóm xung quanh bestAnchor
    let totalWeight = 0;
    let weightedX = 0;
    let weightedY = 0;

    for (let i = 0; i < candCount; i++) {
      const p = pool[i];
      const dx = p.x - bestAnchor.x;
      const dy = p.y - bestAnchor.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= clusterRadiusSq) {
        weightedX += p.x * p.weight;
        weightedY += p.y * p.weight;
        totalWeight += p.weight;
      }
    }

    const finalX = totalWeight > 0 ? (weightedX / totalWeight) : bestAnchor.x;
    const finalY = totalWeight > 0 ? (weightedY / totalWeight) : bestAnchor.y;

    // Giữ tâm chấn trong ranh giới hợp lý của bản đồ
    const clampedX = Math.max(120, Math.min(this.gameWidth - 120, finalX));
    const clampedY = Math.max(90, Math.min(this.gameHeight - 90, finalY));

    return { x: clampedX, y: clampedY };
  }

  /**
   * Khởi tạo 3 nhánh nứt địa chấn zigzag tại tâm chấn
   */
  initFissureBranches(cx, cy) {
    const branchAngles = [0, 0.46, -0.46]; // Chính diện, chếch trên +26.3 độ, chếch dưới -26.3 độ
    const baseAngle = this.forwardDir === 1 ? 0 : Math.PI;

    this.fissureBranches = [];

    for (let b = 0; b < branchAngles.length; b++) {
      const ang = baseAngle + branchAngles[b];
      const points = [];
      const segments = 8;
      const segLen = this.fissureLength / segments;

      let curX = cx;
      let curY = cy;
      points.push({ x: curX, y: curY });

      for (let i = 1; i <= segments; i++) {
        const stepDist = i * segLen;
        const perpOffset = Math.sin(i * 1.8 + b) * 16 + (Math.random() - 0.5) * 10;
        const px = cx + Math.cos(ang) * stepDist - Math.sin(ang) * perpOffset;
        const py = cy + Math.sin(ang) * stepDist + Math.cos(ang) * perpOffset;

        points.push({
          x: px,
          y: py,
          erupted: false,
          eruptTimer: 1650 + b * 70 + i * 55 // Nổ liên tiếp theo đợt từ 1650ms
        });
      }
      this.fissureBranches.push(points);
    }
  }

  /**
   * Khởi tạo các mảnh đá địa chất văng nảy tại điểm nện đất
   */
  initRockDebris(cx, cy) {
    this.rocks = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const spd = Math.random() * 6.5 + 3.0;
      this.rocks.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: -Math.random() * 8.5 - 3.5, // Bật vọt lên cao
        gravity: 0.32,
        size: Math.random() * 6 + 3.5,
        rot: Math.random() * Math.PI * 2,
        rotSpd: (Math.random() - 0.5) * 0.25,
        groundY: cy + (Math.random() - 0.5) * 120,
        bounceCount: 0,
        color: (i % 3 === 0) ? "#f59e0b" : ((i % 2 === 0) ? "#94a3b8" : "#475569")
      });
    }
  }

  update(dt, enemies = [], shapes = [], enemyClones = [], enemySwarms = []) {
    if (!this.isAlive) return;

    this.lifeTime += dt;

    // Khóa di chuyển caster xuyên suốt kỹ năng
    if (this.caster && this.caster.isAlive) {
      this.caster.isSkillLocked = true;
    }

    // Tính toán mục tiêu tâm cụm địch trước khi bắt đầu pha nhảy (ngay trước 600ms)
    if (!this.hasTargetLocked && this.lifeTime >= 400) {
      const cluster = this.findDensestEnemyCluster(enemies, enemyClones, enemySwarms);
      this.targetX = cluster.x;
      this.targetY = cluster.y;
      this.hasTargetLocked = true;
    }

    // =========================================================================
    // GIAI ĐOẠN 1: TỤ LỰC KHÓA VỊ TRÍ TẠI GỐC (0 - 600ms)
    // =========================================================================
    if (this.lifeTime < 600) {
      const p = this.lifeTime / 600;
      if (this.caster && this.caster.isAlive) {
        this.caster.x = this.originX;
        this.caster.y = this.originY;
        // Nhún nén người chuẩn bị bật nhảy cực mạnh
        this.caster.jumpElevation = -Math.sin(p * Math.PI) * 4;
        this.caster.jumpScale = 1.0 - Math.sin(p * Math.PI) * 0.08;
      }

      // Hạt xoáy nạp năng lượng tụ dần về vị trí gốc
      if (Math.random() < 0.45 && window.fxManager) {
        const ra = Math.random() * Math.PI * 2;
        const rd = Math.random() * 55 + 30;
        window.fxManager.spawnParticle(
          this.originX + Math.cos(ra) * rd,
          this.originY + Math.sin(ra) * rd,
          -Math.cos(ra) * 3.2,
          -Math.sin(ra) * 3.2,
          3.0,
          this.accentColor,
          0.06,
          "spark"
        );
      }
      return;
    }

    // =========================================================================
    // GIAI ĐOẠN 2: PHÓNG PARABOL QUA TÂM CỤM ĐỊCH (600 - 1400ms, 800ms)
    // =========================================================================
    if (this.lifeTime >= 600 && this.lifeTime < 1400) {
      const leapProgress = (this.lifeTime - 600) / 800;
      // Đường cong chuyển động mượt mà (Smooth Hermite Easing)
      const smoothP = leapProgress * leapProgress * (3 - 2 * leapProgress);

      const curX = this.originX + (this.targetX - this.originX) * smoothP;
      const curY = this.originY + (this.targetY - this.originY) * smoothP;
      const arcZ = Math.sin(leapProgress * Math.PI) * 78; // Nhấc bổng độ cao Z tới 78px
      const curScale = 1.0 + Math.sin(leapProgress * Math.PI) * 0.38;

      if (this.caster && this.caster.isAlive) {
        this.caster.x = curX;
        this.caster.y = curY;
        this.caster.jumpElevation = arcZ;
        this.caster.jumpScale = curScale;
      }

      // Vệt sáng lướt đuôi (Plasma Trail & Sparkles)
      if (Math.random() < 0.65 && window.fxManager) {
        window.fxManager.spawnParticle(
          curX,
          curY - arcZ * 0.5,
          -this.forwardDir * (Math.random() * 2 + 1),
          (Math.random() - 0.5) * 2,
          3.5,
          this.accentColor,
          0.08,
          "spark"
        );
      }
      return;
    }

    // =========================================================================
    // GIAI ĐOẠN 3: NỆN MẠNH TÂM CHẤN SIÊU RỘNG (1400 - 1650ms)
    // =========================================================================
    if (!this.hasImpacted && this.lifeTime >= 1400) {
      this.hasImpacted = true;

      // Cố định nhân vật tại tâm chấn
      if (this.caster && this.caster.isAlive) {
        this.caster.x = this.targetX;
        this.caster.y = this.targetY;
        this.caster.jumpElevation = 0;
        this.caster.jumpScale = 1.0;
      }

      // Khởi tạo các vết nứt và mảnh đá từ điểm tiếp đất mục tiêu
      this.initFissureBranches(this.targetX, this.targetY);
      this.initRockDebris(this.targetX, this.targetY);

      // Âm thanh chấn động nện đất cực trầm
      if (window.soundEngine && window.soundEngine.playGroundSlam) {
        window.soundEngine.playGroundSlam();
      } else if (window.soundEngine && window.soundEngine.playShockwave) {
        window.soundEngine.playShockwave();
      }

      // Rung chấn màn hình giật cực nẩy (12px, 350ms)
      if (window.fxManager && window.fxManager.triggerShake) {
        window.fxManager.triggerShake(this.screenShake, 350);
      }

      // Vòng khói bụi nổ bung tròn quanh tâm 200px
      if (window.fxManager) {
        window.fxManager.spawnShockwave(this.targetX, this.targetY, this.epicenterRadius * 1.15, "#f59e0b", 16);
        window.fxManager.spawnShockwave(this.targetX, this.targetY, this.epicenterRadius * 0.65, "#ffffff", 14);

        // Bụi và tia lửa bắn tung 360 độ
        for (let p = 0; p < 26; p++) {
          const a = (p / 26) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
          const spd = Math.random() * 7.0 + 3.5;
          window.fxManager.spawnParticle(
            this.targetX,
            this.targetY,
            Math.cos(a) * spd,
            Math.sin(a) * spd,
            4.2,
            (p % 2 === 0) ? "#f59e0b" : "#fef08a",
            0.05,
            "spark"
          );
        }

        window.fxManager.spawnText(this.targetX, this.targetY - 50, "💥 SEISMIC SLAM!", "#f59e0b", 18, true);
      }

      // Gây sát thương nện đất tâm chấn siêu rộng 200px và hiệu ứng ngã ngửa hất tung
      this.applyEpicenterImpact(enemies, shapes, enemyClones, enemySwarms);
    }

    // Cập nhật vị trí nảy của các mảnh đá sỏi (Rock Debris)
    for (let i = 0; i < this.rocks.length; i++) {
      const r = this.rocks[i];
      r.vy += r.gravity * (dt / 16.66);
      r.x += r.vx * (dt / 16.66);
      r.y += r.vy * (dt / 16.66);
      r.rot += r.rotSpd * (dt / 16.66);

      // Va chạm đất nảy lại
      if (r.y >= r.groundY && r.vy > 0 && r.bounceCount < 2) {
        r.y = r.groundY;
        r.vy = -r.vy * 0.45;
        r.vx *= 0.65;
        r.bounceCount++;
        if (window.fxManager && Math.random() < 0.3) {
          window.fxManager.spawnParticle(r.x, r.y, (Math.random() - 0.5) * 1.5, -Math.random() * 1.5, 2, "#cbd5e1", 0.08, "spark");
        }
      }
    }

    // =========================================================================
    // GIAI ĐOẠN 4: 3 VẾT NỨT NỔ DUNG NHAM & SÓNG BÁN NGUYỆT 750PX (1650 - 2800ms)
    // =========================================================================
    if (this.lifeTime >= 1650) {
      // a. Cập nhật các cột dung nham phun trào dọc 3 nhánh nứt
      for (let b = 0; b < this.fissureBranches.length; b++) {
        const branch = this.fissureBranches[b];
        for (let i = 1; i < branch.length; i++) {
          const pt = branch[i];
          if (!pt.erupted && this.lifeTime >= pt.eruptTimer) {
            pt.erupted = true;
            if (window.fxManager) {
              window.fxManager.spawnShockwave(pt.x, pt.y, 48, "#f59e0b", 7);
              for (let f = 0; f < 5; f++) {
                window.fxManager.spawnParticle(
                  pt.x + (Math.random() - 0.5) * 12,
                  pt.y,
                  (Math.random() - 0.5) * 2.2,
                  -Math.random() * 4.5 - 2.0,
                  3.5,
                  (f % 2 === 0) ? "#f97316" : "#fbbf24",
                  0.07,
                  "spark"
                );
              }
            }
            this.applyFissureDamage(pt.x, pt.y, enemies, shapes, enemyClones);
          }
        }
      }

      // b. Vòng sóng bán nguyệt mở rộng tới 750px
      if (this.lifeTime < 2800) {
        const waveProgress = Math.min(1, (this.lifeTime - 1650) / 1150);
        const curRadius = this.epicenterRadius + waveProgress * (this.waveRange - this.epicenterRadius);
        const prevR = this.prevWaveRadius || this.epicenterRadius;
        this.applyWaveImpact(prevR, curRadius, enemies, shapes, enemyClones, enemySwarms);
        this.prevWaveRadius = curRadius;
      }
    }

    // =========================================================================
    // GIAI ĐOẠN 5: DÁNG ĐỨNG SWAGGER TẠI CHỖ (2800 - 3400ms, 600ms)
    // =========================================================================
    if (this.lifeTime >= 2800 && this.lifeTime < 3400) {
      if (this.caster && this.caster.isAlive) {
        this.caster.x = this.targetX;
        this.caster.y = this.targetY;
        this.caster.jumpElevation = 0;
        this.caster.jumpScale = 1.0;
      }

      // Sparkle đốm sao vàng hoàng kim kính râm
      if (Math.random() < 0.35 && window.fxManager) {
        const glintAngle = Math.random() * Math.PI * 2;
        const glintDist = Math.random() * 32 + 12;
        window.fxManager.spawnParticle(
          this.targetX + Math.cos(glintAngle) * glintDist,
          this.targetY + Math.sin(glintAngle) * glintDist - 15,
          (Math.random() - 0.5) * 0.8,
          -Math.random() * 1.2 - 0.5,
          3.0,
          "#fef08a",
          0.06,
          "spark"
        );
      }
      return;
    }

    // =========================================================================
    // GIAI ĐOẠN 6: PHÓNG PARABOL QUAY VỀ TỌA ĐỘ GỐC (3400 - 4200ms, 800ms)
    // =========================================================================
    if (this.lifeTime >= 3400 && this.lifeTime < 4200) {
      const returnProgress = (this.lifeTime - 3400) / 800;
      const smoothP = returnProgress * returnProgress * (3 - 2 * returnProgress);

      const curX = this.targetX + (this.originX - this.targetX) * smoothP;
      const curY = this.targetY + (this.originY - this.targetY) * smoothP;
      const arcZ = Math.sin(returnProgress * Math.PI) * 65; // Độ cao Z lượn về 65px
      const curScale = 1.0 + Math.sin(returnProgress * Math.PI) * 0.28;

      if (this.caster && this.caster.isAlive) {
        this.caster.x = curX;
        this.caster.y = curY;
        this.caster.jumpElevation = arcZ;
        this.caster.jumpScale = curScale;
      }

      // Vệt sau ảnh hoàng kim rực rỡ khi lướt về
      if (Math.random() < 0.55 && window.fxManager) {
        window.fxManager.spawnParticle(
          curX,
          curY - arcZ * 0.5,
          this.forwardDir * (Math.random() * 2 + 1),
          (Math.random() - 0.5) * 1.8,
          3.2,
          this.accentColor,
          0.08,
          "spark"
        );
      }
      return;
    }

    // =========================================================================
    // GIAI ĐOẠN 7: TIẾP ĐẤT AN TOÀN & MỞ KHÓA DI CHUYỂN (4200 - 4400ms)
    // =========================================================================
    if (this.lifeTime >= 4200 && !this.hasUnlocked) {
      this.hasUnlocked = true;
      if (this.caster && this.caster.isAlive) {
        this.caster.x = this.originX;
        this.caster.y = this.originY;
        this.caster.jumpElevation = 0;
        this.caster.jumpScale = 1.0;
        this.caster.isSkillLocked = false; // Mở khóa di chuyển hoàn toàn
      }
      // Khói bụi êm ái khi tiếp đất vị trí ban đầu
      if (window.fxManager) {
        window.fxManager.spawnShockwave(this.originX, this.originY, 40, "#94a3b8", 4);
      }
    }

    if (this.lifeTime >= this.duration) {
      this.isAlive = false;
      this.cleanup();
    }
  }

  cleanup() {
    if (this.caster && this.caster.isAlive) {
      this.caster.isSkillLocked = false;
      this.caster.jumpElevation = 0;
      this.caster.jumpScale = 1.0;
    }
  }

  applyEpicenterImpact(enemies, shapes, enemyClones, enemySwarms) {
    const epicR = this.epicenterRadius;
    const cx = this.targetX;
    const cy = this.targetY;

    // 1. Quét tướng địch trong tâm chấn 200px
    if (enemies && enemies.length > 0) {
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e || !e.isAlive) continue;
        const dx = e.x - cx;
        const dy = e.y - cy;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist <= epicR + (e.radius || 20)) {
          this.hitVictims.add(e);

          let totalDmg = this.epicenterBaseDamage;
          if (e.maxHp) {
            const isBoss = !!(e.isTitanBoss || e.isAlpha);
            const cap = isBoss ? this.epicenterBossCap : this.epicenterNormalCap;
            totalDmg += Math.min(cap, Math.round(e.maxHp * this.epicenterPercentDamage));
          }
          e.takeDamage(totalDmg, this.caster);

          // Hất tung theo vòng cung, ngã ngửa cực "lực"
          const nx = dx / dist;
          const ny = dy / dist;
          e.vx = nx * this.knockbackForce;
          e.vy = ny * this.knockbackForce;
          e.x += nx * 22;
          e.y += ny * 22;

          // Hiệu ứng Airborne Z = 55px, xoay lộn 540 độ và choáng 1.2s
          e.airborneTimer = 750;
          e.airborneMax = 750;
          e.airborneZ = 55;
          e.airborneSpin = (Math.random() > 0.5 ? 1 : -1) * (Math.PI * 3.0); // 540 độ
          e.stunTimer = this.stunDurationMs;
          e.isStunned = true;

          if (window.fxManager) {
            window.fxManager.spawnText(e.x, e.y - 20, `💥 CRUSH -${totalDmg}`, "#f59e0b", 15, true);
            window.fxManager.spawnShockwave(e.x, e.y, 50, "#ffffff", 8);
          }
        }
      }
    }

    // 2. Dọn sạch bầy dơi (Flying Swarms) trong tâm chấn 200px
    if (enemySwarms && enemySwarms.length > 0) {
      for (let sIdx = 0; sIdx < enemySwarms.length; sIdx++) {
        const sw = enemySwarms[sIdx];
        if (!sw || !sw.isAlive || !sw.creatures) continue;
        for (let cIdx = 0; cIdx < sw.creatures.length; cIdx++) {
          const c = sw.creatures[cIdx];
          if (!c || !c.isAlive) continue;
          const dx = c.x - cx;
          const dy = c.y - cy;
          const maxR = epicR + (c.radius || 10) + 20;
          if (dx * dx + dy * dy <= maxR * maxR) {
            c.takeDamage(9999, this.caster); // One-shot diệt dơi dọn sạch chiến trường
          }
        }
      }
    }

    // 3. Đẩy lùi và tiêu diệt lính Clone địch
    if (enemyClones && enemyClones.length > 0) {
      for (let cIdx = 0; cIdx < enemyClones.length; cIdx++) {
        const c = enemyClones[cIdx];
        if (!c || !c.isAlive) continue;
        const dx = c.x - cx;
        const dy = c.y - cy;
        const distSq = dx * dx + dy * dy;
        const maxR = epicR + (c.radius || 15) + 15;
        if (distSq <= maxR * maxR) {
          const dist = Math.sqrt(distSq) || 1;
          c.takeDamage(this.epicenterBaseDamage, this.caster);
          const nx = dx / dist;
          const ny = dy / dist;
          c.vx += nx * this.knockbackForce * 1.3;
          c.vy += ny * this.knockbackForce * 1.3;
          c.x += nx * 24;
          c.y += ny * 24;
        }
      }
    }

    // 4. Hất tung các hình khối Diep.io gần tâm
    if (shapes && shapes.length > 0) {
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        if (!s || !s.isAlive) continue;
        const dx = s.x - cx;
        const dy = s.y - cy;
        const distSq = dx * dx + dy * dy;
        const maxR = epicR + (s.radius || 15);
        if (distSq <= maxR * maxR) {
          const dist = Math.sqrt(distSq) || 1;
          s.takeDamage(this.epicenterBaseDamage, this.caster);
          const nx = dx / dist;
          const ny = dy / dist;
          s.vx = (s.vx || 0) + nx * 16;
          s.vy = (s.vy || 0) + ny * 16;
        }
      }
    }
  }

  applyWaveImpact(prevR, curR, enemies, shapes, enemyClones, enemySwarms) {
    const minR = Math.max(this.epicenterRadius - 25, (prevR || this.epicenterRadius) - 35);
    const maxR = (curR || prevR) + 35;
    const cx = this.targetX;
    const cy = this.targetY;

    // Quét tướng địch trong vùng lan tỏa sóng 750px
    if (enemies && enemies.length > 0) {
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e || !e.isAlive || this.hitByWave.has(e)) continue;

        const dx = e.x - cx;
        const dy = e.y - cy;
        const dist = Math.hypot(dx, dy);

        if (dist >= minR && dist <= maxR) {
          this.hitByWave.add(e);

          let waveDmg = this.waveBaseDamage;
          if (e.maxHp) {
            const isBoss = !!(e.isTitanBoss || e.isAlpha);
            const cap = isBoss ? this.waveBossCap : this.waveNormalCap;
            waveDmg += Math.min(cap, Math.round(e.maxHp * this.wavePercentDamage));
          }
          e.takeDamage(waveDmg, this.caster);

          // Hất văng và hất bổng
          const nx = dx / (dist || 1);
          const ny = dy / (dist || 1);
          e.vx = nx * (this.knockbackForce * 0.85);
          e.vy = ny * (this.knockbackForce * 0.85);
          e.x += nx * 14;
          e.y += ny * 14;

          if (!e.airborneTimer) {
            e.airborneTimer = 550;
            e.airborneMax = 550;
            e.airborneZ = 35;
            e.airborneSpin = (Math.random() > 0.5 ? 1 : -1) * (Math.PI * 1.6);
          }

          if (window.fxManager) {
            window.fxManager.spawnText(e.x, e.y - 14, `🌊 -${waveDmg}`, "#fbbf24", 13, true);
            window.fxManager.spawnShockwave(e.x, e.y, 40, "#f59e0b", 6);
          }
        }
      }
    }

    // Quét bầy dơi và clone trong làn sóng
    if (enemySwarms && enemySwarms.length > 0) {
      for (let s = 0; s < enemySwarms.length; s++) {
        const sw = enemySwarms[s];
        if (!sw || !sw.isAlive || !sw.creatures) continue;
        for (let c = 0; c < sw.creatures.length; c++) {
          const cr = sw.creatures[c];
          if (!cr || !cr.isAlive) continue;
          const dist = Math.hypot(cr.x - cx, cr.y - cy);
          if (dist >= minR && dist <= maxR) {
            cr.takeDamage(this.waveBaseDamage, this.caster);
          }
        }
      }
    }

    if (enemyClones && enemyClones.length > 0) {
      for (let c = 0; c < enemyClones.length; c++) {
        const cl = enemyClones[c];
        if (!cl || !cl.isAlive || this.hitByWave.has(cl)) continue;
        const dist = Math.hypot(cl.x - cx, cl.y - cy);
        if (dist >= minR && dist <= maxR) {
          this.hitByWave.add(cl);
          cl.takeDamage(this.waveBaseDamage, this.caster);
          const nx = (cl.x - cx) / (dist || 1);
          const ny = (cl.y - cy) / (dist || 1);
          cl.vx += nx * 10;
          cl.vy += ny * 10;
        }
      }
    }
  }

  applyFissureDamage(x, y, enemies, shapes, enemyClones) {
    const fissureR = 55;
    if (enemies && enemies.length > 0) {
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e || !e.isAlive) continue;
        const dist = Math.hypot(e.x - x, e.y - y);
        if (dist <= fissureR + (e.radius || 20)) {
          e.takeDamage(this.fissureDamage, this.caster);
          e.vy += (e.y > y ? 4.0 : -4.0); // Hất vạt ra hai bên rãnh nứt
          if (window.fxManager) {
            window.fxManager.spawnText(e.x, e.y - 12, `🔥 -${this.fissureDamage}`, "#f97316", 12, true);
          }
        }
      }
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;

    ctx.save();

    // 1. Quầng nạp năng lượng tại tọa độ gốc (Giai đoạn tụ lực 0 - 600ms)
    if (this.lifeTime < 600) {
      const p = this.lifeTime / 600;
      ctx.save();
      ctx.translate(this.originX, this.originY);
      ctx.scale(1, 0.45);
      ctx.beginPath();
      ctx.arc(0, 0, 35 + p * 35, 0, Math.PI * 2);
      ctx.strokeStyle = this.accentColor;
      ctx.lineWidth = 3.5 * (1 - p * 0.4);
      ctx.globalAlpha = p * 0.9;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 50 * (1 - p * 0.35), 0, Math.PI * 2);
      ctx.fillStyle = "rgba(245, 158, 11, 0.28)";
      ctx.fill();
      ctx.restore();
      ctx.restore();
      return;
    }

    // 2. Vẽ bóng đổ dưới đất khi nhân vật đang bay trên không trung
    if (this.caster && this.caster.jumpElevation > 0) {
      ctx.save();
      ctx.translate(this.caster.x, this.caster.y);
      ctx.scale(1, 0.4);
      const shadowR = Math.max(8, 24 - this.caster.jumpElevation * 0.15);
      ctx.beginPath();
      ctx.arc(0, 0, shadowR, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.fill();
      ctx.restore();
    }

    // Nếu chưa tiếp đất mục tiêu thì chưa vẽ các hiệu ứng mặt đất tại tâm chấn
    if (!this.hasImpacted) {
      ctx.restore();
      return;
    }

    const slamTime = this.lifeTime - 1400;
    const cx = this.targetX;
    const cy = this.targetY;

    // 3. Vẽ 3 Nhánh Nứt Địa Chấn Zigzag (3-Branch Fissure Rupture)
    if (this.fissureBranches && this.fissureBranches.length > 0) {
      ctx.save();
      const fissureAlpha = Math.max(0, 1 - slamTime / 2400);
      ctx.globalAlpha = fissureAlpha;

      for (let b = 0; b < this.fissureBranches.length; b++) {
        const branch = this.fissureBranches[b];
        if (!branch || branch.length < 2) continue;

        // a. Rãnh nứt đất cháy xém
        ctx.beginPath();
        ctx.moveTo(branch[0].x, branch[0].y);
        for (let i = 1; i < branch.length; i++) {
          const pt = branch[i];
          if (this.lifeTime >= pt.eruptTimer - 120) {
            ctx.lineTo(pt.x, pt.y);
          }
        }
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 5.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();

        // b. Lõi nham thạch vàng cam rực cháy
        ctx.beginPath();
        ctx.moveTo(branch[0].x, branch[0].y);
        for (let i = 1; i < branch.length; i++) {
          const pt = branch[i];
          if (this.lifeTime >= pt.eruptTimer - 120) {
            ctx.lineTo(pt.x, pt.y);
          }
        }
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Vẽ Chớp Bụi Hình Vương Miện (Crown Shockwave Burst) ngay tâm nện 200px
    if (slamTime < 400) {
      const crownProgress = slamTime / 400;
      const crownAlpha = Math.max(0, 1 - crownProgress);
      ctx.save();
      ctx.globalAlpha = crownAlpha;
      ctx.translate(cx, cy);

      for (let i = 0; i < this.crownSpikes.length; i++) {
        const sp = this.crownSpikes[i];
        const dist = crownProgress * sp.len * 1.8;
        const tipX = Math.cos(sp.angle) * (this.epicenterRadius * 0.45 + dist);
        const tipY = Math.sin(sp.angle) * (this.epicenterRadius * 0.45 + dist) * 0.65;
        const b1X = Math.cos(sp.angle - 0.14) * (this.epicenterRadius * 0.28);
        const b1Y = Math.sin(sp.angle - 0.14) * (this.epicenterRadius * 0.28) * 0.65;
        const b2X = Math.cos(sp.angle + 0.14) * (this.epicenterRadius * 0.28);
        const b2Y = Math.sin(sp.angle + 0.14) * (this.epicenterRadius * 0.28) * 0.65;

        ctx.beginPath();
        ctx.moveTo(b1X, b1Y);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(b2X, b2Y);
        ctx.closePath();
        ctx.fillStyle = (i % 2 === 0) ? "#f59e0b" : "#fef08a";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(0, 0, (1 - crownProgress) * 35, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.restore();
    }

    // 5. Vẽ Hai Vòng Cung Sóng Bán Nguyệt Bung Ra Hai Bên (Dual Crescent Waves tới 750px)
    if (slamTime > 0 && slamTime < 1350) {
      const p = slamTime / 1350;
      const curR = this.epicenterRadius + p * (this.waveRange - this.epicenterRadius);
      const waveAlpha = Math.max(0, 1 - p * p);

      ctx.save();
      ctx.globalAlpha = waveAlpha;

      const baseAngle = this.forwardDir === 1 ? 0 : Math.PI;
      const arcSpread = Math.PI * 0.72; // Góc quét ~130 độ

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.72);

      // Vòng sóng chính ngoài vàng hổ phách
      ctx.beginPath();
      ctx.arc(0, 0, curR, baseAngle - arcSpread, baseAngle + arcSpread);
      ctx.strokeStyle = this.accentColor;
      ctx.lineWidth = 8.5 * (1 - p * 0.6);
      ctx.lineCap = "round";
      ctx.stroke();

      // Vòng sóng lõi trắng sáng
      ctx.beginPath();
      ctx.arc(0, 0, curR - 5, baseAngle - arcSpread * 0.95, baseAngle + arcSpread * 0.95);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4.0 * (1 - p * 0.6);
      ctx.stroke();

      // Dải bụi chạy sát mép sóng
      ctx.beginPath();
      ctx.arc(0, 0, curR + 8, baseAngle - arcSpread * 0.85, baseAngle + arcSpread * 0.85);
      ctx.strokeStyle = "rgba(203, 213, 225, 0.65)";
      ctx.setLineDash([14, 10]);
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.restore();
      ctx.restore();
    }

    // 6. Vẽ Mảnh Đá Sỏi Bật Nảy (Bouncing Rock Fragments)
    if (this.rocks && this.rocks.length > 0) {
      ctx.save();
      const rockAlpha = Math.max(0, 1 - slamTime / 1800);
      ctx.globalAlpha = rockAlpha;

      for (let i = 0; i < this.rocks.length; i++) {
        const r = this.rocks[i];
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(r.rot);

        ctx.beginPath();
        const pts = 5;
        for (let p = 0; p < pts; p++) {
          const a = (p / pts) * Math.PI * 2;
          const rad = (p % 2 === 0) ? r.size : r.size * 0.65;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (p === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = r.color;
        ctx.fill();
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 1.0;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // 7. Vẽ Huy Hiệu & Hiệu Ứng Swagger Kính Râm (2800 - 3400ms)
    if (this.lifeTime >= 2800 && this.lifeTime < 3400) {
      const swaggerProgress = (this.lifeTime - 2800) / 600;
      const swaggerAlpha = Math.sin(swaggerProgress * Math.PI);

      ctx.save();
      ctx.globalAlpha = swaggerAlpha;
      ctx.translate(cx, cy - 65);

      // Đốm sao 4 cánh lấp lánh kính râm vàng (Star Glints)
      for (let g = 0; g < this.swaggerGlints.length; g++) {
        const gl = this.swaggerGlints[g];
        const pulse = Math.sin(this.lifeTime * gl.speed + gl.phase);
        if (pulse > 0) {
          ctx.save();
          ctx.translate(gl.relX, gl.relY);
          ctx.scale(gl.scale * pulse, gl.scale * pulse);
          ctx.beginPath();
          ctx.moveTo(0, -12);
          ctx.quadraticCurveTo(0, 0, 12, 0);
          ctx.quadraticCurveTo(0, 0, 0, 12);
          ctx.quadraticCurveTo(0, 0, -12, 0);
          ctx.quadraticCurveTo(0, 0, 0, -12);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
          ctx.restore();
        }
      }

      // Huy hiệu Kính râm Swagger "DEAL WITH IT"
      ctx.save();
      ctx.font = "bold 15px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#f59e0b";
      ctx.shadowColor = "#000000";
      ctx.shadowBlur = 6;
      ctx.fillText("😎 DEAL WITH IT", 0, 0);
      ctx.restore();

      ctx.restore();
    }

    ctx.restore();
  }
}

if (typeof window !== "undefined") {
  window.GroundSlam = GroundSlam;
}
if (typeof global !== "undefined") {
  global.GroundSlam = GroundSlam;
}
