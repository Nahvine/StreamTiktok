/**
 * ENTITIES SYSTEM (LIGHT MODE & MECHA SPRITES)
 * Tướng Mecha người xem, Đạn pháo, Tên lửa, Laser vệ tinh, Bom chùm, Siêu Nuke.
 * Viewer Mecha Champions, Shells, Missiles, Satellite Lasers, Cluster Bombs, Super Nuke.
 */

class Unit {
  constructor(id, name, team, x, y, config, avatarUrl = null) {
    this.id = id;
    this.name = name;
    this.team = team; // "LEFT" or "RIGHT"
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;

    const teamCfg = team === "LEFT" ? config.team1 : config.team2;
    this.color = teamCfg.color;
    this.secondaryColor = teamCfg.secondaryColor;
    this.accentColor = teamCfg.accentColor;

    this.baseRadius = config.balance.unitBaseRadius || 26;
    this.radius = this.baseRadius;
    this.targetRadius = this.baseRadius;

    this.maxHp = config.balance.unitBaseHp || 6500;
    this.hp = this.maxHp;
    this.shield = 0;
    this.shieldTimer = 0;

    this.attack = config.balance.unitBaseAttack || 130;
    this.speed = config.balance.unitBaseSpeed || 1.15;
    this.attackRange = config.balance.attackRange || 2400; // Tầm bắn bao trùm toàn sân đấu rộng rãi
    this.attackInterval = config.balance.attackInterval || 850;
    this.lastAttackTime = Date.now() + Math.random() * 500;

    this.level = 1;
    this.xp = 0;
    this.kills = 0;
    this.assists = 0;
    this.damageContributors = new Map(); // attacker -> { damage, lastTime }
    this.isAlive = true;

    // Góc quay của thân xe và nòng pháo
    this.facingAngle = team === "LEFT" ? 0 : Math.PI;
    this.turretAngle = this.facingAngle;
    this.manualAimTimer = 0; // Bộ đếm thời gian giữ góc ngắm thủ công/click bắn

    // Avatar cache (hỗ trợ cả ảnh URL từ TikTok thật)
    this.avatar = window.avatarManager.getAvatar(this.name, this.color, avatarUrl);

    this.pulseAngle = Math.random() * Math.PI * 2;
    this.config = config;

    // Vật lý bồng bềnh Diep.io (Floating Inertia & Friction)
    this.friction = 0.92; // Ma sát trượt bồng bềnh êm ái
    this.hoverSpeed = 0.35 + Math.random() * 0.25;
    this.hoverSeed = Math.random() * 100;

    // Cơ chế Đại Chiến Titan Boss
    this.isTitanBoss = false;
    this.bossNovaTimer = 0;

    // Hiệu ứng thi triển kỹ năng (Ground Rune Ring & Body Squash/Stretch)
    this.castAuraTimer = 0;
    this.castAuraMax = 550;
    this.castAuraColor = null;
    this.castAuraRuneAngle = 0;
    this.castScale = 1.0;

    // Hàng đợi tim thời gian thực (Realtime Like Queue)
    this.likeQueue = 0;
    this.likeFireInterval = 65;
    this.lastLikeFireTime = 0;

    // HỆ THỐNG TIẾN HÓA CLASS NGHỀ NGHIỆP QUA COMMENT CHÍNH CHỦ
    this.classType = "basic"; // "basic" | "tanker" | "sniper" | "support" | "destroyer" | "twin"
    this.canEvolve = false;
    this.damageReduction = 0;
    this.healAuraTimer = 0;

    // Hiệu ứng chiến đấu Kiếm khí (Flash White & Hit Stop)
    this.flashWhiteTimer = 0;
    this.hitStopTimer = 0;

    // HỆ THỐNG TRẠNG THÁI BUFF / DEBUFF (STATUS EFFECTS)
    this.statuses = new Map();
  }

  // Kích hoạt hiệu ứng thi triển skill khi dùng gift (Cột thiên quang, Vòng ma pháp khổng lồ & Thân nảy lực)
  // Kích hoạt hiệu ứng thi triển skill khi dùng gift
  triggerCastAnimation(type = "generic", color = null, duration = null, donorName = "", avatar = null) {
    const isRose = (type === "rose");
    const isHeart = (type === "finger_heart" || type === "heart");
    const isFingers = (type === "divine_fingers");
    const isGlasses = (type === "sunglasses");
    const dur = duration || (isRose ? 1000 : (isHeart ? 1200 : (isFingers ? 1400 : (isGlasses ? 1200 : 1600))));
    this.castAuraTimer = dur;
    this.castAuraMax = dur;
    this.castType = type;
    this.castAuraColor = color || (isRose ? "#fb7185" : (isHeart ? "#f43f5e" : (isFingers ? "#a855f7" : (isGlasses ? "#f59e0b" : (type === "bracelet" ? "#06b6d4" : this.color)))));
    this.castScale = isRose ? 1.15 : (isHeart ? 1.25 : (isFingers ? 1.3 : (isGlasses ? 1.35 : 1.42))); // Triệu hồi súng 1.15x, dơi 1.25x, clone 1.3x, đập đất 1.35x, kiếm khí 1.42x
    this.castDonorName = donorName || this.name;
    this.castDonorAvatar = avatar || this.avatar;
  }

  // Tên phân hạng tiến hóa xe tăng
  getClassName() {
    if (this.isTitanBoss) return "TITAN BOSS";
    if (this.classType === "tanker") return "TANKER";
    if (this.classType === "sniper") return "SNIPER";
    if (this.classType === "support") return "SUPPORT";
    if (this.classType === "destroyer") return "DESTROYER";
    if (this.classType === "twin") return "TWIN";
    if (this.level >= 10) return "Overlord";
    if (this.level >= 7) return "Destroyer";
    if (this.level >= 5) return "Triplet";
    if (this.level >= 3) return "Twin";
    return "";
  }

  // Lấy dữ liệu 7 bậc tiến hóa ngoại trang công nghệ (15 / 30 / 45 / 60 / 75 / 90 / 100)
  getLevelTierData(lvl = this.level) {
    const l = Math.max(1, Math.min(100, lvl || 1));
    if (l >= 100) {
      return { tier: 8, name: "Transcendent", code: "TRANSCENDENT", badgeBg: "#d97706", badgeBorder: "#ffffff", drones: 4, laserMatrix: true, thrusters: true, sideArmor: true, pauldron: true, coreGlow: true, cyberCrown: false, astralShimmer: true, apexCrest: true };
    }
    if (l >= 90) {
      return { tier: 7, name: "Mythic", code: "MYTHIC", badgeBg: "#9f1239", badgeBorder: "#f43f5e", drones: 3, laserMatrix: true, thrusters: true, sideArmor: true, pauldron: true, coreGlow: true, cyberCrown: true, astralShimmer: false, apexCrest: false };
    }
    if (l >= 75) {
      return { tier: 6, name: "Legendary", code: "LEGENDARY", badgeBg: "#5b21b6", badgeBorder: "#c084fc", drones: 3, laserMatrix: false, thrusters: true, sideArmor: true, pauldron: true, coreGlow: true, cyberCrown: false, astralShimmer: false, apexCrest: false };
    }
    if (l >= 60) {
      return { tier: 5, name: "Elite", code: "ELITE", badgeBg: "#065f46", badgeBorder: "#34d399", drones: 2, laserMatrix: false, thrusters: true, sideArmor: true, pauldron: true, coreGlow: false, cyberCrown: false, astralShimmer: false, apexCrest: false };
    }
    if (l >= 45) {
      return { tier: 4, name: "Commander", code: "COMMANDER", badgeBg: "#854d0e", badgeBorder: "#fde047", drones: 1, laserMatrix: false, thrusters: true, sideArmor: true, pauldron: false, coreGlow: false, cyberCrown: false, astralShimmer: false, apexCrest: false };
    }
    if (l >= 30) {
      return { tier: 3, name: "Warrior", code: "WARRIOR", badgeBg: "#334155", badgeBorder: "#e2e8f0", drones: 0, laserMatrix: false, thrusters: true, sideArmor: true, pauldron: false, coreGlow: false, cyberCrown: false, astralShimmer: false, apexCrest: false };
    }
    if (l >= 15) {
      return { tier: 2, name: "Vanguard", code: "VANGUARD", badgeBg: "#b45309", badgeBorder: "#fbbf24", drones: 0, laserMatrix: false, thrusters: false, sideArmor: true, pauldron: false, coreGlow: false, cyberCrown: false, astralShimmer: false, apexCrest: false };
    }
    return { tier: 1, name: "Rookie", code: "ROOKIE", badgeBg: "#475569", badgeBorder: "#94a3b8", drones: 0, laserMatrix: false, thrusters: false, sideArmor: false, pauldron: false, coreGlow: false, cyberCrown: false, astralShimmer: false, apexCrest: false };
  }

  // Đặt cấp độ trực tiếp (Dùng cho UI HUD Test & Sync Level 1 - 100)
  setLevel(newLevel, playFx = true) {
    const targetLvl = Math.max(1, Math.min(100, Math.round(newLevel)));
    const oldLvl = this.level;
    this.level = targetLvl;

    // QUY TẮC KÍCH THƯỚC NGHIÊM NGẶT:
    // Tướng thường luôn giữ kích thước chuẩn (26px, cấp 100 nhích nhẹ lên 28px). Tuyệt đối không phình to như Boss!
    if (this.isTitanBoss) {
      this.targetRadius = this.baseRadius * 2.1;
    } else {
      this.targetRadius = (this.level >= 100) ? (this.baseRadius + 2) : this.baseRadius;
    }

    // Cân bằng máu và sát thương theo cấp độ
    const baseHp = this.config?.balance?.unitBaseHp || 6500;
    const baseAtk = this.config?.balance?.unitBaseAttack || 130;
    this.maxHp = Math.round(baseHp + (this.level - 1) * 90);
    this.hp = Math.min(this.maxHp, Math.max(100, this.hp + (this.level - oldLvl) * 80));
    this.attack = Math.round(baseAtk + (this.level - 1) * 3.5);

    if (playFx && oldLvl !== targetLvl) {
      window.soundEngine?.playLevelUp();
      const tierData = this.getLevelTierData(this.level);
      window.fxManager?.spawnText(this.x, this.y - this.radius - 22, `${tierData.code} LV.${this.level}!`, tierData.badgeBorder, 16, true);
      window.fxManager?.spawnShockwave(this.x, this.y, this.radius * 2.2, tierData.badgeBg, 6);
    }
  }

  // Tiến hóa sang Class nghề nghiệp do chính chủ comment lựa chọn
  evolveToClass(newClass) {
    if (!this.isAlive) return;
    this.isTitanBoss = false;
    this.level = Math.max(this.level, 3);
    const type = (newClass || "").toLowerCase();

    const standardRadius = (this.level >= 100) ? (this.baseRadius + 2) : this.baseRadius;
    if (type === "tanker" || type === "tank" || type === "1") {
      this.classType = "tanker";
      this.maxHp = Math.round(this.maxHp * 1.75);
      this.hp = this.maxHp;
      this.damageReduction = 0.35; // Giảm 35% sát thương nhận vào
      this.targetRadius = standardRadius; // Chuẩn mực R=26px, tuyệt đối không phình to
      this.attack = Math.round(this.attack * 0.95);
      this.attackInterval = 900;
    } else if (type === "sniper" || type === "2") {
      this.classType = "sniper";
      this.attack = Math.round(this.attack * 2.2); // Sát thương cao gấp 2.2 lần
      this.attackRange = 4000;
      this.attackInterval = 1300;
      this.maxHp = Math.round(this.maxHp * 0.85);
      this.hp = Math.min(this.hp, this.maxHp);
      this.targetRadius = standardRadius;
    } else if (type === "support" || type === "sp" || type === "3") {
      this.classType = "support";
      this.maxHp = Math.round(this.maxHp * 1.25);
      this.hp = this.maxHp;
      this.shield = 1000;
      this.attackInterval = 780;
      this.targetRadius = standardRadius;
    } else if (type === "destroyer" || type === "4") {
      this.classType = "destroyer";
      this.attack = Math.round(this.attack * 2.75); // Đại bác công phá cực mạnh
      this.attackInterval = 1450;
      this.targetRadius = standardRadius; // Chuẩn mực R=26px, tuyệt đối không phình to
    } else if (type === "twin" || type === "5") {
      this.classType = "twin";
      this.attackInterval = Math.round(this.attackInterval * 0.52); // Xả đạn liên thanh
      this.attack = Math.round(this.attack * 0.78);
      this.targetRadius = standardRadius;
    } else {
      return;
    }

    this.canEvolve = false;
    window.soundEngine.playLevelUp();
    window.fxManager.spawnShockwave(this.x, this.y, 160, this.color, 8);
    window.fxManager.spawnExplosion(this.x, this.y, 35, this.color, [3, 8]);
    window.fxManager.spawnText(this.x, this.y - this.radius - 28, `EVOLVED: ${this.getClassName()}!`, "#f59e0b", 16, true);

    if (window.game) {
      window.game.pushNotification(`⚔️ ${this.name} chose class [${this.getClassName()}]!`, this.color);
    }
  }

  // Đột biến thành TITAN BOSS (Cơ chế cân bằng tự động khi có người quá mạnh)
  mutateToTitanBoss() {
    this.isTitanBoss = true;
    this.targetRadius = this.baseRadius * 2.1;
    this.maxHp = 11500; // Cân bằng: 11,500 HP (tránh việc Boss 18,000 HP quá bất tử)
    this.hp = this.maxHp;
    this.attack = Math.round(this.attack * 1.35); // Cân bằng sát thương vừa sức
    this.bossNovaTimer = 0;
    this.isEnraged = false; // Giai đoạn 2 (Cuồng Nộ) khi máu < 50%
    this.bossSlowTimer = 0; // Bị làm chậm bởi Tên Lửa Hoa Hồng

    window.soundEngine.playMegaNuke();
    window.fxManager.spawnShockwave(this.x, this.y, 250, "#f59e0b", 12);
    window.fxManager.spawnExplosion(this.x, this.y, 60, "#f59e0b", [5, 12]);
    window.fxManager.triggerShake(16, 700);

    if (window.game) {
      window.game.onUnitMutatedToBoss(this);
    }
  }

  // Lượng kinh nghiệm cần thiết để lên cấp tiếp theo
  // Đường cong mượt mà: Cấp thấp dễ thở, cấp cao tăng dần, cấp 100 cực kỳ khó nhưng khả thi
  getXpNeeded(lvl = this.level) {
    const l = Math.max(1, Math.min(99, lvl || 1));
    return Math.round(120 + l * 30 + Math.floor(Math.pow(l, 2.15) * 5));
  }

  // Tăng điểm kinh nghiệm
  gainXp(amount, reason = "") {
    if (!this.isAlive || this.level >= 100) return;
    this.xp += amount;
    let needed = this.getXpNeeded(this.level);
    while (this.xp >= needed && this.level < 100) {
      this.xp -= needed;
      this.onKillEnemy(false); // Lên cấp do farm XP không tính là mạng hạ gục
      needed = this.getXpNeeded(this.level);
    }
    // Tự động mở khóa TIẾN HÓA CLASS NGHỀ NGHIỆP khi đạt Cấp 15
    if (this.classType === "basic" && this.level >= 15 && !this.canEvolve && !this.isTitanBoss) {
      this.canEvolve = true;
    }
  }

  // Điều khiển di chuyển Diep.io bồng bềnh theo bình luận (up, down, left, right)
  moveStep(direction) {
    if (!this.isAlive) return;

    const impulse = 6.2; // Lực đẩy gia tốc trượt bồng bềnh chuẩn Diep.io
    let dirAngle = 0;

    if (direction === "up") {
      this.vy -= impulse;
      dirAngle = -Math.PI / 2;
    } else if (direction === "down") {
      this.vy += impulse;
      dirAngle = Math.PI / 2;
    } else if (direction === "left") {
      this.vx -= impulse;
      dirAngle = Math.PI;
    } else if (direction === "right") {
      this.vx += impulse;
      dirAngle = 0;
    }

    this.facingAngle = dirAngle;
    window.fxManager.spawnDustImpulse(this.x, this.y, dirAngle);

    // Hiển thị thông báo chiến đấu nhanh dạng Free Fire (0.5s) thay vì bong bóng thoại chat
    window.fxManager.spawnDirectionBadge(this.x, this.y - this.radius - 14, direction, this.color);
  }

  onKillEnemy(incrementKill = true) {
    if (incrementKill) {
      this.kills++;
    }
    this.level = Math.min(100, this.level + 1);
    const bonus = this.config.balance.killBonus;

    if (this.isTitanBoss) {
      // CƠ CHẾ CÂN BẰNG TITAN BOSS:
      // Tăng chỉ số nhẹ có trần giới hạn, tránh Boss lăn cầu tuyết bất tử
      const hpGain = 400;
      this.maxHp += 200;
      this.hp = Math.min(this.maxHp, this.hp + hpGain);
      this.attack = Math.min(220, this.attack + 3);
    } else {
      // QUY TẮC KÍCH THƯỚC NGHIÊM NGẶT:
      // Tướng thường giữ nguyên kích thước chuẩn (26px, cấp 100 nhích nhẹ 28px).
      // TUYỆT ĐỐI KHÔNG PHÌNH TO NHƯ BOSS!
      this.targetRadius = (this.level >= 100) ? (this.baseRadius + 2) : this.baseRadius;
      const hpGain = Math.round(this.maxHp * (bonus.hpPercent || 0.15));
      this.maxHp += hpGain;
      this.hp = Math.min(this.maxHp, this.hp + hpGain);
      this.attack = Math.round(this.attack * (1 + (bonus.attackPercent || 0.08)));

      // Mở khóa phân nhánh Class theo bình luận khi đạt cấp 15 trở lên
      if (this.classType === "basic" && this.level >= 15 && !this.canEvolve) {
        this.canEvolve = true;
        window.fxManager.spawnText(this.x, this.y - this.radius - 36, "CLASS READY! CHOOSE 1-5", "#fbbf24", 14, true);
        if (window.game) {
          window.game.pushNotification(`✨ ${this.name} unlocked Class Evolution! Chat 1-5 to choose!`, this.color);
        }
      }
    }

    window.soundEngine.playLevelUp();
    const tierData = this.getLevelTierData(this.level);
    const rankTitle = this.isTitanBoss ? "TITAN BOSS" : (tierData.code || this.getClassName() || "UNIT");
    window.fxManager.spawnText(this.x, this.y - this.radius - 20, `${rankTitle} LV.${this.level}!`, tierData.badgeBorder || "#d97706", 16, true);
    window.fxManager.spawnShockwave(this.x, this.y, this.radius * 2.2, tierData.badgeBg || "#f59e0b", 6);
    window.fxManager.spawnExplosion(this.x, this.y, 25, tierData.badgeBorder || "#f59e0b", [3, 7]);

    // Kiểm tra đột biến thành TITAN BOSS chỉ khi kill streak cực cao (>= 15 mạng)
    if (!this.isTitanBoss && this.kills >= 15) {
      if (window.game && !window.game.activeTitanBoss) {
        this.mutateToTitanBoss();
      }
    }
  }

  takeDamage(amount, attacker = null) {
    if (!this.isAlive) return;

    let finalAmount = amount;

    // Giáp sắt đỡ đòn của Class TANKER (Giảm 35% sát thương nhận vào)
    if (this.damageReduction > 0) {
      finalAmount *= (1 - this.damageReduction);
    }

    // CƠ CHẾ CÂN BẰNG: LIÊN MINH THỢ SĂN (HUNTER ALLIANCE BUFF)
    // Khi đánh Boss: Đòn đánh từ thợ săn được tăng 50% sát thương để phá giáp Boss!
    if (this.isTitanBoss && attacker && attacker.team !== this.team) {
      finalAmount *= 1.5;
      // Nếu Boss đang ở Phase Cuồng Nộ (< 50% máu), Boss nhận thêm 20% sát thương nữa
      if (this.isEnraged) {
        finalAmount *= 1.2;
      }
      // Thưởng kinh nghiệm trực tiếp cho thợ săn khi bắn trúng Boss để thợ săn nhanh tiến hóa nòng pháo
      if (attacker.gainXp) {
        attacker.gainXp(15);
      }
    }

    let remainingDamage = finalAmount;
    if (this.shield > 0) {
      if (this.shield >= remainingDamage) {
        this.shield -= remainingDamage;
        remainingDamage = 0;
        window.fxManager.spawnText(this.x, this.y - 10, `SHIELD -${Math.round(finalAmount)}`, "#0284c7", 13);
      } else {
        remainingDamage -= this.shield;
        this.shield = 0;
      }
    }

    if (remainingDamage > 0) {
      this.hp -= remainingDamage;

      // Ghi nhận sát thương hỗ trợ (Damage Contributors cho cơ chế Assist)
      if (attacker && attacker !== this && attacker.team !== this.team && attacker.isAlive) {
        const prev = this.damageContributors.get(attacker);
        this.damageContributors.set(attacker, {
          damage: (prev ? prev.damage : 0) + remainingDamage,
          lastTime: Date.now()
        });
      }

      // Cập nhật thanh máu Boss trực tiếp nếu đây là Titan Boss
      if (this.isTitanBoss) {
        const bossFill = document.getElementById("bossHpFill");
        if (bossFill) {
          bossFill.style.width = `${Math.max(0, (this.hp / this.maxHp) * 100)}%`;
        }

        // Kích hoạt Boss Phase 2 (Cuồng Nộ - Enrage khi máu dưới 50%)
        if (!this.isEnraged && this.hp <= this.maxHp * 0.5) {
          this.isEnraged = true;
          if (window.game) {
            window.game.onBossEnrage(this);
          }
        }
      }

      const isHunterHit = this.isTitanBoss && attacker && attacker.team !== this.team;
      const isCrit = Math.random() < 0.25 || isHunterHit;
      const displayDamage = Math.round(remainingDamage);
      const color = isCrit ? "#e11d48" : "#334155";
      window.fxManager.spawnText(
        this.x,
        this.y - 12,
        isHunterHit ? `BOSS HUNTER! -${displayDamage}` : (isCrit ? `CRIT! -${displayDamage}` : `-${displayDamage}`),
        color,
        isCrit ? 16 : 13,
        isCrit
      );

      window.fxManager.spawnParticle(
        this.x,
        this.y,
        (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 4,
        3,
        this.color,
        0.05,
        "spark"
      );

      // Âm thanh trúng đạn giòn tan vui tai
      if (window.soundEngine && window.soundEngine.playHit) {
        window.soundEngine.playHit(isCrit);
      }
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.isAlive = false;
      this.onDeath(attacker);
    }
  }

  onDeath(killer) {
    window.soundEngine.playExplosion(this.isTitanBoss ? 2.6 : 1.5);
    window.fxManager.spawnExplosion(this.x, this.y, this.isTitanBoss ? 80 : 45, this.color, [4, 10]);
    window.fxManager.spawnShockwave(this.x, this.y, this.isTitanBoss ? 180 : 90, this.color, 8);
    window.fxManager.triggerShake(this.isTitanBoss ? 16 : 6, 350);

    if (this.isTitanBoss && window.game) {
      window.game.onTitanBossDefeated(this, killer);
    }

    // PHÂN BỔ KINH NGHIỆM & HỖ TRỢ (KILLER 40%, ASSISTERS 5%-40%, 20% SINK)
    const xpCfg = this.config?.balance?.xp || {
      killerRatio: 0.40,
      sinkRatio: 0.20,
      maxAssistRatio: 0.40,
      assistWindowMs: 8000,
      assistMinDamagePercent: 0.05,
      assistScaling: { 1: 0.20, 2: 0.30, 3: 0.40 }
    };

    const totalTargetXp = this.isTitanBoss ? 4000 : (160 + this.level * 40);
    const killerXp = Math.round(totalTargetXp * (xpCfg.killerRatio || 0.40));

    // Thưởng Killer
    if (killer && killer.isAlive) {
      killer.onKillEnemy(true);
      killer.gainXp(killerXp, 'KILL');
      window.fxManager.spawnText(
        killer.x,
        killer.y - killer.radius - 28,
        `+${killerXp} XP [KILL]`,
        "#fbbf24",
        15,
        true
      );
    }

    // Lọc danh sách người hỗ trợ (Assisters) trong 8 giây gần nhất
    const now = Date.now();
    const minAssistDmg = this.maxHp * (xpCfg.assistMinDamagePercent || 0.05);
    const validAssisters = [];

    for (const [attacker, record] of this.damageContributors.entries()) {
      if (
        attacker &&
        attacker.isAlive &&
        attacker !== killer &&
        (!killer || attacker.team === killer.team) &&
        record.damage >= minAssistDmg &&
        (now - record.lastTime) <= (xpCfg.assistWindowMs || 8000)
      ) {
        validAssisters.push({ attacker, damage: record.damage });
      }
    }

    // Cơ chế phân bổ quỹ hỗ trợ co giãn (5% - 40%)
    const assistCount = validAssisters.length;
    if (assistCount > 0) {
      const scaling = xpCfg.assistScaling || { 1: 0.20, 2: 0.30, 3: 0.40 };
      const scalingRatio = (assistCount === 1) ? scaling[1] :
                           ((assistCount === 2) ? scaling[2] : scaling[3]);
      const assistPool = totalTargetXp * scalingRatio;
      const assistXpPerUnit = Math.max(10, Math.round(assistPool / assistCount));

      for (let i = 0; i < assistCount; i++) {
        const { attacker } = validAssisters[i];
        attacker.assists = (attacker.assists || 0) + 1;
        attacker.gainXp(assistXpPerUnit, 'ASSIST');
        window.fxManager.spawnText(
          attacker.x,
          attacker.y - attacker.radius - 28,
          `+${assistXpPerUnit} XP [ASSIST]`,
          "#c084fc",
          14,
          true
        );
      }
    }

    this.damageContributors.clear();
  }

  applyShield(amount, durationMs = 5000) {
    this.shield = Math.min(this.shield + amount, this.maxHp * 0.8);
    this.shieldTimer = durationMs;
    window.fxManager.spawnText(this.x, this.y - 10, `+SHIELD ${amount}`, "#0284c7", 14, true);
    window.fxManager.spawnShockwave(this.x, this.y, this.radius * 1.8, "#0284c7", 5);
  }

  heal(amount) {
    const healed = Math.min(amount, this.maxHp - this.hp);
    if (healed > 0) {
      this.hp += healed;
      window.fxManager.spawnText(this.x, this.y - 10, `+HEAL ${healed}`, "#16a34a", 14);
      window.fxManager.spawnParticle(this.x, this.y, 0, -2, 4, "#16a34a", 0.03, "circle");
    }
  }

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
      this.vx -= Math.cos(angle) * recoil;
      this.vy -= Math.sin(angle) * recoil;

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
      this.vx -= Math.cos(angle) * recoil;
      this.vy -= Math.sin(angle) * recoil;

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
      this.vx -= Math.cos(angle) * recoil;
      this.vy -= Math.sin(angle) * recoil;

      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const mx = this.x + Math.cos(angle) * (this.radius + 14);
      const my = this.y + Math.sin(angle) * (this.radius + 14);
      bullets.push(new Bullet(mx, my, vx, vy, this.attack * 1.0, "#06b6d4", this));
    } else if (this.classType === "tanker") {
      // Tanker: Đạn xung lực nén, ít giật vì xe rất nặng
      const recoil = 0.12;
      this.vx -= Math.cos(angle) * recoil;
      this.vy -= Math.sin(angle) * recoil;

      const vx = Math.cos(angle) * (speed * 0.98);
      const vy = Math.sin(angle) * (speed * 0.98);
      const mx = this.x + Math.cos(angle) * (this.radius + 14);
      const my = this.y + Math.sin(angle) * (this.radius + 14);
      const tankBullet = new Bullet(mx, my, vx, vy, this.attack * 1.1, "#38bdf8", this);
      tankBullet.radius = 6;
      bullets.push(tankBullet);
    } else if (this.classType === "twin" || this.level >= 3) {
      // Twin: 2 nòng song song xả đạn
      const recoil = 0.18;
      this.vx -= Math.cos(angle) * recoil;
      this.vy -= Math.sin(angle) * recoil;

      [-6, 6].forEach(offsetY => {
        const normAngle = angle + Math.PI / 2;
        const ox = Math.cos(normAngle) * offsetY;
        const oy = Math.sin(normAngle) * offsetY;
        const mx = this.x + Math.cos(angle) * (this.radius + 10) + ox;
        const my = this.y + Math.sin(angle) * (this.radius + 10) + oy;
        const vx = Math.cos(angle) * (speed * 1.05);
        const vy = Math.sin(angle) * (speed * 1.05);
        bullets.push(new Bullet(mx, my, vx, vy, this.attack * 0.82, this.color, this));
      });
    } else {
      // 1 nòng cơ bản
      const recoil = 0.15;
      this.vx -= Math.cos(angle) * recoil;
      this.vy -= Math.sin(angle) * recoil;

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

  // ==========================================================================
  // HỆ THỐNG TRẠNG THÁI BUFF / DEBUFF (STATUS EFFECTS)
  // ==========================================================================
  addStatus(status) {
    if (!status || !status.name) return;
    if (!this.statuses) this.statuses = new Map();
    const existing = this.statuses.get(status.name);
    if (existing) {
      existing.refresh(status.duration, status.options);
    } else {
      this.statuses.set(status.name, status);
      status.onApply();
    }
  }

  hasStatus(name) {
    return this.statuses ? this.statuses.has(name) : false;
  }

  getStatus(name) {
    return this.statuses ? this.statuses.get(name) : null;
  }

  removeStatus(name) {
    if (!this.statuses) return;
    const st = this.statuses.get(name);
    if (st) {
      st.onExpire();
      this.statuses.delete(name);
    }
  }

  clearStatuses() {
    if (!this.statuses) return;
    for (const st of this.statuses.values()) {
      st.onExpire();
    }
    this.statuses.clear();
  }

  updateStatuses(dt) {
    if (!this.statuses || this.statuses.size === 0) return;
    for (const [name, st] of this.statuses.entries()) {
      st.update(dt);
      if (st.isExpired) {
        this.statuses.delete(name);
      }
    }
  }

  drawStatuses(ctx) {
    if (!this.statuses || this.statuses.size === 0) return;
    for (const st of this.statuses.values()) {
      st.draw(ctx);
    }
  }

  update(dt, enemies, allies, width, height, shapes = [], enemyClones = [], enemySwarms = []) {
    if (!this.isAlive) return null;

    // Cập nhật hệ thống trạng thái buff/debuff (thiêu đốt, chóng mặt, đóng băng...)
    this.updateStatuses(dt);

    // Hiệu ứng khựng đòn (Hit Stop 40ms) khi trúng kiếm khí
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return null;
    }
    if (this.flashWhiteTimer > 0) {
      this.flashWhiteTimer -= dt;
    }

    if (this.radius < this.targetRadius) {
      this.radius += (this.targetRadius - this.radius) * 0.05 * (dt / 16.66);
    }

    if (this.shieldTimer > 0) {
      this.shieldTimer -= dt;
      if (this.shieldTimer <= 0) this.shield = 0;
    }

    // Cập nhật trạng thái choáng (Stun) và hất tung trên không (Airborne knockback)
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      if (this.stunTimer <= 0) this.isStunned = false;
    }
    if (this.airborneTimer > 0) {
      this.airborneTimer -= dt;
      const p = Math.max(0, this.airborneTimer / (this.airborneMax || 650));
      this.elevationZ = Math.sin(p * Math.PI) * (this.airborneZ || 40);
      this.spinOffset = (1 - p) * (this.airborneSpin || (Math.PI * 2.2));
      if (this.airborneTimer <= 0) {
        this.elevationZ = 0;
        this.spinOffset = 0;
        // Rơi xuống nảy nhẹ 1 cái (rebound bounce)
        if (window.fxManager) {
          window.fxManager.spawnShockwave(this.x, this.y, 36, "#cbd5e1", 6);
          for (let p = 0; p < 4; p++) {
            window.fxManager.spawnParticle(this.x, this.y, (Math.random() - 0.5) * 2, -Math.random() * 1.5 - 0.5, 2.2, "#cbd5e1", 0.08, "spark");
          }
        }
      }
    } else {
      this.elevationZ = 0;
      this.spinOffset = 0;
    }

    // Cập nhật hiệu ứng thi triển kỹ năng (Cột thiên quang, Vòng ma pháp & Body Squash/Stretch)
    if (this.castAuraTimer > 0) {
      this.castAuraTimer -= dt;
      this.castAuraRuneAngle += 0.05 * (dt / 16.66);

      // Sinh bụi hạt năng lượng: Súng triệu hồi (rose) hạt nhỏ thanh thoát, Kiếm khí (bracelet) vút lên đỉnh trời
      const isRose = (this.castType === "rose");
      if (!isRose && Math.random() < 0.7) {
        const offsetR = (Math.random() - 0.5) * 200;
        window.fxManager.spawnParticle(
          this.x + offsetR,
          this.y + (Math.random() - 0.5) * 16,
          (Math.random() - 0.5) * 1.2,
          -(Math.random() * 4.5 + 3.0),
          Math.random() * 3.8 + 2.5,
          this.castAuraColor || this.color,
          0.04,
          "spark"
        );
      } else if (isRose && Math.random() < 0.25) {
        const offsetR = (Math.random() - 0.5) * (this.radius * 1.8);
        window.fxManager.spawnParticle(
          this.x + offsetR,
          this.y,
          (Math.random() - 0.5) * 0.8,
          -Math.random() * 1.8 - 0.8,
          2.5,
          this.castAuraColor || this.color,
          0.06,
          "spark"
        );
      }
    }
    if (this.castScale > 1.0) {
      this.castScale += (1.0 - this.castScale) * 0.09 * (dt / 16.66);
      if (this.castScale < 1.005) this.castScale = 1.0;
    }

    // Tìm mục tiêu chiến đấu
    let target = null;
    let targetDistSq = Infinity;

    // Nếu đang được giữ góc ngắm thủ công (chuột click/hover), không để AI tự động giật đổi hướng
    if (this.manualAimTimer > 0) {
      this.manualAimTimer -= dt;
    } else {
      // Tìm mục tiêu để ngắm nòng pháo:
      // Ưu tiên kẻ địch trước mặt (theo hướng tiến công của phe)
      let bestScore = -Infinity;
      const isLeft = this.team === "LEFT";
      const forwardDir = isLeft ? 1 : -1;

      const attackRangeSq = this.attackRange * this.attackRange;

      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.isAlive) continue;
        const dx = e.x - this.x;
        const dy = e.y - this.y;
        const distSq = dx * dx + dy * dy;
        const isForward = (dx * forwardDir) > -40;
        const dist = Math.sqrt(distSq);
        let score = 10000 - dist;
        if (isForward) score += 5000;
        if (distSq <= attackRangeSq) score += 3000;

        if (score > bestScore) {
          bestScore = score;
          target = e;
          targetDistSq = distSq;
        }
      }

      // Quét lính nhân bản Clone địch: nhận diện như kẻ địch khi bắn thường, ưu tiên theo khoảng cách gần
      if (enemyClones && enemyClones.length > 0) {
        for (let i = 0; i < enemyClones.length; i++) {
          const c = enemyClones[i];
          if (!c.isAlive || !c.isSpawned) continue;
          const dx = c.x - this.x;
          const dy = c.y - this.y;
          const distSq = dx * dx + dy * dy;
          const isForward = (dx * forwardDir) > -40;
          const dist = Math.sqrt(distSq);
          let score = 10000 - dist;
          if (isForward) score += 5000;
          if (distSq <= attackRangeSq) score += 3000;

          if (score > bestScore) {
            bestScore = score;
            target = c;
            targetDistSq = distSq;
          }
        }
      }

      // Quét bầy sinh vật bay (máy bay / dơi) của đối phương: nhận diện như kẻ địch khi bắn thường, ưu tiên theo khoảng cách gần
      if (enemySwarms && enemySwarms.length > 0) {
        for (let s = 0; s < enemySwarms.length; s++) {
          const swarm = enemySwarms[s];
          if (!swarm || !swarm.isAlive || !swarm.creatures) continue;
          for (let cIdx = 0; cIdx < swarm.creatures.length; cIdx++) {
            const cr = swarm.creatures[cIdx];
            if (!cr || !cr.isAlive) continue;
            const dx = cr.x - this.x;
            const dy = cr.y - this.y;
            const distSq = dx * dx + dy * dy;
            const isForward = (dx * forwardDir) > -40;
            const dist = Math.sqrt(distSq);
            let score = 10000 - dist;
            if (isForward) score += 5000;
            if (distSq <= attackRangeSq) score += 3000;

            if (score > bestScore) {
              bestScore = score;
              target = cr;
              targetDistSq = distSq;
            }
          }
        }
      }

      // Nếu không có kẻ địch, chỉ ngắm neutral shapes Ở PHÍA TRƯỚC mặt (không quay ngược về nhà)
      if (!target && shapes && shapes.length > 0) {
        let bestShapeScore = -Infinity;
        for (let i = 0; i < shapes.length; i++) {
          const s = shapes[i];
          if (!s.isAlive) continue;
          const dx = s.x - this.x;
          const dy = s.y - this.y;
          const isForward = (dx * forwardDir) > -20;
          if (!isForward) continue;

          const distSq = dx * dx + dy * dy;
          const dist = Math.sqrt(distSq);
          const score = 5000 - dist;
          if (score > bestShapeScore) {
            bestShapeScore = score;
            target = s;
            targetDistSq = distSq;
          }
        }
      }

      // Góc ngắm mục tiêu chuẩn xác: nếu không có ai thì luôn hướng về tiền tuyến địch
      let targetAngle = this.facingAngle;
      if (target) {
        targetAngle = Math.atan2(target.y - this.y, target.x - this.x);
      }

      // Xoay nòng pháo mượt mà (Smooth Turret Lerp) chính xác về hướng mục tiêu
      let diff = targetAngle - this.turretAngle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.turretAngle += diff * Math.min(1, (dt / 16.66) * 0.28);
    }

    // VẬT LÝ BỒNG BỀNH DIEP.IO:
    // Ma sát trượt tắt dần + dao động bồng bềnh nhẹ tại chỗ (KHÔNG tự động lao vào giữa)
    const curSpeedSq = this.vx * this.vx + this.vy * this.vy;
    if (curSpeedSq > 0.0001) {
      this.vx *= 0.88;
      this.vy *= 0.88;
    } else {
      this.vx = 0;
      this.vy = 0;
    }

    // Dao động lượn bồng bềnh tự nhiên (Hover float)
    this.pulseAngle += 0.035;
    const floatHoverX = Math.cos(this.pulseAngle * this.hoverSpeed + this.hoverSeed) * 0.24;
    const floatHoverY = Math.sin(this.pulseAngle * this.hoverSpeed + this.hoverSeed) * 0.24;

    // Lực dãn cách nhẹ giữa các đồng minh TRÊN TRỤC DỌC (Y) (AABB + khoảng cách bình phương)
    let separationY = 0;
    for (let i = 0; i < allies.length; i++) {
      const ally = allies[i];
      if (ally === this || !ally.isAlive) continue;
      const sepDistX = this.x - ally.x;
      if (sepDistX > 60 || sepDistX < -60) continue;
      const sepDistY = this.y - ally.y;
      if (sepDistY > 60 || sepDistY < -60) continue;
      const minDist = this.radius + ally.radius + 6;
      const sepDistSq = sepDistX * sepDistX + sepDistY * sepDistY;
      if (sepDistSq > 0 && sepDistSq < minDist * minDist) {
        const sepDist = Math.sqrt(sepDistSq);
        const factor = (minDist - sepDist) / minDist;
        separationY += (sepDistY / sepDist) * factor * 0.9;
      }
    }
    this.vy += separationY * 0.3;

    // Gia tốc di chuyển (Thợ săn nhận bùa tăng 30% tốc độ khi có Boss để né đạn và bao vây)
    const isHunter = window.game && window.game.activeTitanBoss && window.game.activeTitanBoss.isAlive && this.team !== window.game.activeTitanBoss.team;
    const speedMult = (this.isTitanBoss && this.bossSlowTimer > 0) ? 0.65 : (isHunter ? 1.3 : 1.0);

    // Cơ chế Hào Quang Hồi Máu & Tiếp Sức của Class SUPPORT (Bán kính 160px)
    if (this.classType === "support") {
      this.healAuraTimer = (this.healAuraTimer || 0) + dt;
      if (this.healAuraTimer >= 1000) {
        this.healAuraTimer = 0;
        for (let i = 0; i < allies.length; i++) {
          const ally = allies[i];
          if (ally !== this && ally.isAlive) {
            const adx = ally.x - this.x;
            const ady = ally.y - this.y;
            if (adx * adx + ady * ady < 160 * 160) {
              ally.heal(90);
              window.fxManager.spawnParticle(ally.x, ally.y, (Math.random() - 0.5) * 2, -1.2, 4, "#10b981", 0.08, "spark");
            }
          }
        }
      }
    }

    // VÙNG ĐỆM ĐÀN HỒI VIỀN SÂN (Soft Edge Buffer):
    // Không cấm ở viền lề (người chơi chủ động di chuyển ra lề vẫn được),
    // nhưng nếu vô tình trôi sát lề (< 40px) thì có lực đẩy nhẹ êm ái hướng vào trong để không bị 80-90% dồn sát vách
    const edgeMargin = this.radius + 15;
    if (this.x < edgeMargin + 35) {
      this.vx += 0.12 * (dt / 16.66);
    } else if (this.x > width - edgeMargin - 35) {
      this.vx -= 0.12 * (dt / 16.66);
    }

    // Cập nhật tọa độ vị trí theo gia tốc trượt và dao động bồng bềnh (bỏ qua nếu đang bị khóa thi triển skill)
    if (!this.isSkillLocked) {
      this.x += (this.vx * speedMult + floatHoverX) * (dt / 16.66);
      this.y += (this.vy * speedMult + floatHoverY) * (dt / 16.66);

      // Giữ vị trí trong vùng sân đấu rộng rãi
      const margin = this.radius + 12;
      this.x = Math.max(margin, Math.min(width - margin, this.x));
      this.y = Math.max(margin + 55, Math.min(height - margin - 25, this.y));
    }

    // Cơ chế phòng vệ tự động của Titan Boss: Sóng chấn đẩy lùi mỗi 8.5s
    if (this.isTitanBoss) {
      if (this.bossSlowTimer > 0) {
        this.bossSlowTimer -= dt;
      }
      this.bossNovaTimer += dt;
      if (this.bossNovaTimer >= 8500) {
        this.bossNovaTimer = 0;
        window.soundEngine.playShockwave();
        window.fxManager.spawnShockwave(this.x, this.y, 220, "#f59e0b", 9);
        window.fxManager.spawnText(this.x, this.y - this.radius - 28, "DEFENSIVE SHOCKWAVE!", "#f59e0b", 16, true);
        enemies.forEach(e => {
          const edx = e.x - this.x;
          const edy = e.y - this.y;
          if (edx * edx + edy * edy < 220 * 220) {
            const angle = Math.atan2(edy, edx);
            e.vx += Math.cos(angle) * 11;
            e.vy += Math.sin(angle) * 11;
            e.takeDamage(320, this);
          }
        });
      }
    }

    const now = Date.now();

    // 1. 1 Like = 1 Fire Cannon: Xả đạn pháo chiến đấu từ hàng đợi Like (Co giãn quán tính thực nghiệm - Empirical Cadence)
    const curLikeInterval = this.getDynamicLikeInterval();
    if (this.likeQueue > 0 && now - this.lastLikeFireTime >= curLikeInterval) {
      this.lastLikeFireTime = now;
      this.lastLikeActivityTime = now;
      this.likeQueue--;
      const likeTarget = (target && target.isAlive) ? target : ((enemies && enemies.length > 0) ? enemies[0] : {
        x: this.team === "LEFT" ? width * 0.85 : width * 0.15,
        y: this.y,
        radius: 12,
        isAlive: true
      });
      const likeBullet = this.manualFire(likeTarget);
      if (window.fxManager && window.fxManager.spawnFloatingHeart) {
        window.fxManager.spawnFloatingHeart(this.x + (Math.random() - 0.5) * 16, this.y - this.radius, this.team);
      }
      return likeBullet;
    }

    // 2. Tự động bắn nếu có mục tiêu trong tầm (Seamless Combat Bridge: Nếu vừa thả tim trong vòng 2.5s, duy trì nhịp bắn 380ms)
    let curAttackInterval = (this.isTitanBoss && this.isEnraged) ? 620 : this.attackInterval;
    if (this.lastLikeActivityTime && (now - this.lastLikeActivityTime < 2500)) {
      curAttackInterval = Math.min(380, curAttackInterval);
    }

    if (!this.isStunned && target && targetDistSq <= this.attackRange * this.attackRange && now - this.lastAttackTime >= curAttackInterval) {
      this.lastAttackTime = now;
      return this.manualFire(target);
    }

    return null;
  }

  // Lấy khoảng thời gian xả đạn động theo dữ liệu thực nghiệm (Empirical Cadence: 15 tim ~ 1.73s ăn khớp 100% với tốc độ spam 1.6s - 1.8s)
  getDynamicLikeInterval() {
    if (this.likeQueue >= 25) return 70;  // Bão tim nhiều người (> 25 viên): xả siêu tốc 14.3 phát/giây
    if (this.likeQueue >= 10) return 100; // Đợt đầu batch 15 (10-15 viên): 10 phát/giây dồn dập
    if (this.likeQueue >= 4) return 125;  // Đợt giữa batch 15 (4-9 viên): 8 phát/giây chắc nhịp
    return 160;                           // 3 viên cuối (1-3 viên): 160ms giữ nhịp mượt để đón batch tiếp theo (1.6s-1.8s) nối liền 100%
  }

  // Vẽ phụ kiện cơ khí nâng cấp theo 7 mốc Level (Modular Attachments)
  drawLevelCosmetics(ctx, curR) {
    if (this.isTitanBoss) return; // Titan Boss có ngoại trang độc quyền riêng

    const tierData = this.getLevelTierData(this.level);
    const ang = this.turretAngle;

    // 1. MỐC 30+ (WARRIOR, COMMANDER, ELITE, LEGENDARY, MYTHIC, TRANSCENDENT):
    // Ống xả phản lực đôi phía sau đuôi (Dual Thrusters)
    if (tierData.thrusters) {
      const rearAngle = ang + Math.PI;
      const thrusterDist = curR * 0.95;
      const offsetDist = 8.5;

      for (let s = -1; s <= 1; s += 2) {
        const perpX = Math.cos(ang + Math.PI / 2) * (offsetDist * s);
        const perpY = Math.sin(ang + Math.PI / 2) * (offsetDist * s);
        const tx = this.x + Math.cos(rearAngle) * thrusterDist + perpX;
        const ty = this.y + Math.sin(rearAngle) * thrusterDist + perpY;

        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(rearAngle);

        // Vỏ ống xả titan
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1.2;
        ctx.fillRect(-2, -3.5, 6, 7);
        ctx.strokeRect(-2, -3.5, 6, 7);

        // Ngọn lửa plasma xanh neon
        const flameLen = 6 + Math.sin(this.pulseAngle * 5 + s) * 3;
        const flameGrad = ctx.createLinearGradient(4, 0, 4 + flameLen, 0);
        flameGrad.addColorStop(0, "rgba(56, 189, 248, 0.9)");
        flameGrad.addColorStop(0.6, "rgba(2, 132, 199, 0.5)");
        flameGrad.addColorStop(1, "rgba(255, 255, 255, 0)");

        ctx.fillStyle = flameGrad;
        ctx.beginPath();
        ctx.moveTo(4, -2.5);
        ctx.lineTo(4 + flameLen, 0);
        ctx.lineTo(4, 2.5);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }

      // Vòng viền bạc kép bao quanh buồng lái
      ctx.beginPath();
      ctx.arc(this.x, this.y, curR + 1.5, 0, Math.PI * 2);
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // 2. MỐC 15+ (VANGUARD): Ốp giáp hông vát cạnh ôm sát thân
    if (tierData.sideArmor) {
      for (let s = -1; s <= 1; s += 2) {
        const sideAngle = ang + (Math.PI / 2) * s;
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(sideAngle);

        // Ốp giáp hợp kim titan vát cạnh
        ctx.fillStyle = "#334155";
        ctx.strokeStyle = tierData.badgeBorder || "#cbd5e1";
        ctx.lineWidth = 1.4;

        ctx.beginPath();
        ctx.moveTo(curR - 2, -7);
        ctx.lineTo(curR + 5, -5);
        ctx.lineTo(curR + 5, 5);
        ctx.lineTo(curR - 2, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Đinh tán / Nẹp cơ khí
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(curR + 2, -2, 2, 4);

        ctx.restore();
      }

      // Rãnh giảm giật (Muzzle Brake) ở đầu nòng pháo
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(ang);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(curR + 10, -5, 1.8, 10);
      ctx.fillRect(curR + 14, -5, 1.8, 10);
      ctx.restore();
    }

    // 3. MỐC 60+ (ELITE): 4 Giáp vai vát góc
    if (tierData.pauldron) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.pulseAngle * 0.2);
      for (let i = 0; i < 4; i++) {
        const pAng = (i * Math.PI) / 2 + Math.PI / 4;
        const px = Math.cos(pAng) * (curR + 4);
        const py = Math.sin(pAng) * (curR + 4);

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(pAng);

        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = tierData.badgeBorder;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-3, -3);
        ctx.lineTo(3, 0);
        ctx.lineTo(-3, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      }
      ctx.restore();
    }

    // 4. MỐC 75+ (LEGENDARY): Lõi năng lượng phát sáng nhịp thở
    if (tierData.coreGlow) {
      const pulseR = curR + 6 + Math.sin(this.pulseAngle * 3) * 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, pulseR, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(6, 182, 212, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, curR);
      grad.addColorStop(0, "rgba(6, 182, 212, 0.22)");
      grad.addColorStop(1, "rgba(6, 182, 212, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, curR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. MỐC 45+ (COMMANDER, ELITE, LEGENDARY, MYTHIC, TRANSCENDENT): Drones & Tech Ring
    if (tierData.drones > 0) {
      const droneOrbitR = curR + 15;
      const baseOrbitAngle = this.pulseAngle * 1.6;
      const droneCount = tierData.drones;

      // Radar Tech Ring đứt đoạn xoay chậm
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, curR + 10, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(226, 232, 240, 0.45)";
      ctx.lineWidth = 1.0;
      ctx.setLineDash([3, 5]);
      ctx.stroke();
      ctx.restore();

      // MỐC 90+ & 100: Sợi Laser liên kết các Drones tạo kết giới Matrix
      if (tierData.laserMatrix && droneCount >= 3) {
        ctx.save();
        ctx.beginPath();
        for (let d = 0; d < droneCount; d++) {
          const dAng = baseOrbitAngle + (d * (Math.PI * 2)) / droneCount;
          const dx = this.x + Math.cos(dAng) * droneOrbitR;
          const dy = this.y + Math.sin(dAng) * droneOrbitR;
          if (d === 0) ctx.moveTo(dx, dy);
          else ctx.lineTo(dx, dy);
        }
        ctx.closePath();
        ctx.strokeStyle = (tierData.tier === 8) ? "rgba(251, 191, 36, 0.55)" : "rgba(244, 63, 94, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }

      // Vẽ từng Drone Bit hình thoi
      for (let d = 0; d < droneCount; d++) {
        const dAng = baseOrbitAngle + (d * (Math.PI * 2)) / droneCount;
        const dx = this.x + Math.cos(dAng) * droneOrbitR;
        const dy = this.y + Math.sin(dAng) * droneOrbitR;

        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(dAng + Math.PI / 4);

        // Vỏ Drone kim loại
        ctx.fillStyle = "#0f172a";
        ctx.strokeStyle = tierData.badgeBorder || "#ffffff";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -4.5);
        ctx.lineTo(3.5, 0);
        ctx.lineTo(0, 4.5);
        ctx.lineTo(-3.5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lõi đèn LED ở tâm Drone
        ctx.fillStyle = (tierData.tier === 8) ? "#fbbf24" : "#06b6d4";
        ctx.beginPath();
        ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    // 6. MỐC 100 MAX (TRANSCENDENT): Hào quang Astral vàng kim mỏng nhẹ ôm sát thân (không lan rộng)
    if (tierData.astralShimmer) {
      const astralR = curR + 4.5 + Math.sin(this.pulseAngle * 3) * 1.2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, astralR, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      const shimmerGrad = ctx.createRadialGradient(this.x, this.y, curR * 0.9, this.x, this.y, astralR + 2);
      shimmerGrad.addColorStop(0, "rgba(251, 191, 36, 0.18)");
      shimmerGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = shimmerGrad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, astralR + 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  draw(ctx) {
    if (!this.isAlive) return;

    ctx.save();

    const elev = (this.elevationZ || 0) + (this.jumpElevation || 0);
    const elevScale = Math.max(0.35, 1 - elev / 90);

    // Bóng đổ gầm xe Mecha trên nền sàn sáng
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + this.radius * 0.75 + elev * 0.15, this.radius * 1.1 * elevScale, this.radius * 0.45 * elevScale, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(15, 23, 42, ${0.12 * elevScale})`;
    ctx.fill();

    // Nâng bổng lên không trung và xoay tròn khi bị hất tung
    if (elev !== 0 || this.spinOffset) {
      ctx.translate(this.x, this.y);
      ctx.translate(0, -elev);
      if (this.spinOffset) ctx.rotate(this.spinOffset);
      ctx.translate(-this.x, -this.y);
    }

    // HIỆU ỨNG THI TRIỂN SKILL (PHÂN BIỆT TRIỆU HỒI SÚNG NHỎ GỌN VÀ ĐẠI CHIÊU CHÉM KIẾM)
    if (this.castAuraTimer > 0) {
      const progress = Math.max(0, this.castAuraTimer / this.castAuraMax); // 1 -> 0
      const ringAlpha = Math.min(1, progress * 1.5);
      const runeColor = this.castAuraColor || this.color;
      const isRose = (this.castType === "rose");

      ctx.save();
      ctx.translate(this.x, this.y);

      if (isRose) {
        // HIỆU ỨNG TRIỆU HỒI SÚNG ĐƠN GIẢN & NHỎ GỌN (TACTICAL GUN SUMMONING AURA)
        // 1. Cột sáng holographic nhỏ gọn chiếu nhẹ lên không trung
        const beamW = (this.radius + 8) * 2;
        const beamH = 110;
        const beamGrad = ctx.createLinearGradient(0, -beamH, 0, 0);
        beamGrad.addColorStop(0, "rgba(251, 113, 133, 0)");
        beamGrad.addColorStop(0.6, "rgba(251, 113, 133, 0.25)");
        beamGrad.addColorStop(1, "rgba(255, 255, 255, 0.8)");
        ctx.fillStyle = beamGrad;
        ctx.globalAlpha = ringAlpha * 0.65;
        ctx.fillRect(-beamW / 2, -beamH, beamW, beamH);

        // 2. Vòng sóng quét định vị triệu hồi nhỏ gọn quanh chân
        const rippleR = this.radius + 6 + (1 - progress) * 22;
        ctx.beginPath();
        ctx.arc(0, 0, rippleR, 0, Math.PI * 2);
        ctx.strokeStyle = runeColor;
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = ringAlpha * 0.7;
        ctx.stroke();

        // 3. Vòng tròn la bàn viền nét đứt nhẹ nhàng
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 12, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.globalAlpha = ringAlpha * 0.8;
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (this.castType === "finger_heart" || this.castType === "heart") {
        // HIỆU ỨNG TRIỆU HỒI BẦY BAY FINGER HEART (FINGER HEART BAT SWARM AURA)
        // 1. Vòng sóng quét ma pháp hồng neon lan tỏa
        const rippleR = this.radius + 8 + (1 - progress) * 26;
        ctx.beginPath();
        ctx.arc(0, 0, rippleR, 0, Math.PI * 2);
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 2.0;
        ctx.globalAlpha = ringAlpha * 0.75;
        ctx.stroke();

        // 2. Biểu tượng trái tim phát sáng holographic phía trên đầu
        const heartScale = (this.radius * 0.55) * (1 + (1 - progress) * 0.35);
        ctx.save();
        ctx.translate(0, -this.radius - 22);
        ctx.scale(heartScale / 12, heartScale / 12);
        ctx.beginPath();
        ctx.moveTo(0, 3);
        ctx.bezierCurveTo(-6, -6, -14, 2, 0, 14);
        ctx.bezierCurveTo(14, 2, 6, -6, 0, 3);
        ctx.fillStyle = "#f43f5e";
        ctx.globalAlpha = ringAlpha * 0.85;
        ctx.fill();
        ctx.restore();
      } else if (this.castType === "divine_fingers") {
        // HIỆU ỨNG TRIỆU HỒI DIVINE FINGERS (AURA TÍM NEON & VÒNG PHÉP THẦN THÁNH)
        const rippleR = this.radius + 10 + (1 - progress) * 32;
        ctx.beginPath();
        ctx.arc(0, 0, rippleR, 0, Math.PI * 2);
        ctx.strokeStyle = "#a855f7";
        ctx.lineWidth = 2.4;
        ctx.globalAlpha = ringAlpha * 0.8;
        ctx.stroke();

        ctx.save();
        ctx.rotate(this.pulseAngle * 1.5);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const x = Math.cos(a) * (this.radius + 14);
          const y = Math.sin(a) * (this.radius + 14);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = "#c084fc";
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = ringAlpha * 0.7;
        ctx.stroke();
        ctx.restore();
      } else {
        // HIỆU ỨNG ĐẠI CHIÊU: CỘT THIÊN QUANG 300px VÀ CỰ MA PHÁP TRẬN 320px (Dành cho Crescent Blade Wave)
        // 1. Cột Thiên Quang Chiếu Từ Trời Xuống (Colossal Celestial Light Pillar - 300px rộng, 1600px cao)
        const beamW = 280 + Math.sin(this.pulseAngle * 4) * 20;
        const beamH = 1600;

        // Lớp tỏa sáng mờ ngoại vi (Outer ambient aura)
        const ambientGrad = ctx.createLinearGradient(0, -beamH, 0, 0);
        ambientGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
        ambientGrad.addColorStop(0.3, `${runeColor}15`);
        ambientGrad.addColorStop(0.7, `${runeColor}45`);
        ambientGrad.addColorStop(1, `${runeColor}70`);
        ctx.fillStyle = ambientGrad;
        ctx.globalAlpha = ringAlpha * 0.6;
        ctx.fillRect(-beamW * 0.75, -beamH, beamW * 1.5, beamH);

        // Thân cột sáng chính (Main Beam Core)
        const beamGrad = ctx.createLinearGradient(0, -beamH, 0, 0);
        beamGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
        beamGrad.addColorStop(0.5, `${runeColor}55`);
        beamGrad.addColorStop(0.85, `${runeColor}95`);
        beamGrad.addColorStop(1, "rgba(255, 255, 255, 0.95)");
        ctx.fillStyle = beamGrad;
        ctx.globalAlpha = ringAlpha * 0.85;
        ctx.fillRect(-beamW / 2, -beamH, beamW, beamH);

        // Lõi plasma trắng tinh khiết rực rỡ ở tâm (White-Hot Plasma Core)
        const coreW = beamW * 0.28;
        const coreGrad = ctx.createLinearGradient(0, -beamH, 0, 0);
        coreGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
        coreGrad.addColorStop(0.7, "rgba(255, 255, 255, 0.5)");
        coreGrad.addColorStop(1, "rgba(255, 255, 255, 0.95)");
        ctx.fillStyle = coreGrad;
        ctx.globalAlpha = ringAlpha * 0.92;
        ctx.fillRect(-coreW / 2, -beamH, coreW, beamH);

        // 2. Hai Đợt Sóng Xung Kích Địa Chấn Lan Tỏa Khắp Mặt Đất (Dual Expanding Seismic Ripples)
        // Đợt sóng 1: Tỏa rộng tới 420px
        const rippleRadius1 = this.radius + 20 + (1 - progress) * 400;
        const rippleAlpha1 = ringAlpha * Math.pow(progress, 0.75);
        ctx.beginPath();
        ctx.arc(0, 0, rippleRadius1, 0, Math.PI * 2);
        ctx.strokeStyle = runeColor;
        ctx.lineWidth = 3.5;
        ctx.globalAlpha = rippleAlpha1 * 0.8;
        ctx.stroke();

        // Đợt sóng 2: Tỏa rộng tới 260px trễ nhịp
        const rippleRadius2 = this.radius + 10 + (1 - Math.min(1, progress * 1.3)) * 260;
        ctx.beginPath();
        ctx.arc(0, 0, rippleRadius2, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.0;
        ctx.globalAlpha = rippleAlpha1 * 0.6;
        ctx.stroke();

        // 3. Cự Ma Pháp Trận 320px Đa Tầng (Grand 320px Citadel Matrix Mandala)
        const outerR = this.radius + 195 + (1 - progress) * 45; // Bán kính ~240px - 280px (Đường kính 500-560px!)
        const midR = outerR * 0.65;
        const innerR = this.radius + 24;

        // Vòng hào quang ngoài cùng viền nét đứt
        ctx.beginPath();
        ctx.arc(0, 0, outerR, 0, Math.PI * 2);
        ctx.strokeStyle = runeColor;
        ctx.lineWidth = 2.8;
        ctx.setLineDash([12, 8]);
        ctx.globalAlpha = ringAlpha * 0.85;
        ctx.stroke();

        // 12 Hạt cổ ngữ kim cương năng lượng xoay quanh tầng ngoài (12 Rotating Sacred Astral Runes)
        ctx.setLineDash([]);
        ctx.save();
        ctx.rotate(this.castAuraRuneAngle);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          const px = Math.cos(a) * outerR;
          const py = Math.sin(a) * outerR;
          // Vẽ hình quả trám kim cương cổ ngữ hiện đại
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(a + this.castAuraRuneAngle);
          ctx.fillStyle = i % 2 === 0 ? runeColor : "#ffffff";
          ctx.globalAlpha = ringAlpha * 0.95;
          ctx.beginPath();
          ctx.moveTo(0, -6.5);
          ctx.lineTo(5, 0);
          ctx.lineTo(0, 6.5);
          ctx.lineTo(-5, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();

        // Tầng giữa: Ngôi sao bát giác kép (Double Sacred Octagram) xoay ngược chiều
        ctx.save();
        ctx.rotate(-this.castAuraRuneAngle * 1.4);
        // Vòng tròn trung gian
        ctx.beginPath();
        ctx.arc(0, 0, midR, 0, Math.PI * 2);
        ctx.strokeStyle = `${runeColor}aa`;
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = ringAlpha * 0.75;
        ctx.stroke();

        // Bát giác sao 8 đỉnh
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const hx = Math.cos(a) * midR;
          const hy = Math.sin(a) * midR;
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.0;
        ctx.globalAlpha = ringAlpha * 0.85;
        ctx.stroke();

        // Hình vuông xoay lệch 45 độ tạo thành sao bát giác kép hoàn hảo
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + Math.PI / 4;
          const hx = Math.cos(a) * (midR * 0.95);
          const hy = Math.sin(a) * (midR * 0.95);
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.strokeStyle = runeColor;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();

        // Tầng trong: Lõi hào quang ôm sát chân phát sáng chói lọi
        ctx.beginPath();
        ctx.arc(0, 0, innerR, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3.0;
        ctx.globalAlpha = ringAlpha * 0.95;
        ctx.stroke();
      }

      // 4. HUY HIỆU VINH DANH DONOR HIỆN ĐẠI (MODERN VIP DONOR CREST & VECTOR CROWN)
      // Bay lượn phía trên đầu tướng
      const floatY = isRose ? (-this.radius - 34 - (1 - progress) * 22) : (-this.radius - 48 - (1 - progress) * 45);
      const donorAlpha = Math.min(1, progress * 2.2);

      ctx.save();
      ctx.translate(0, floatY);
      ctx.globalAlpha = donorAlpha;

      // A. Vẽ Vương Miện Vector Hiện Đại Tối Giản (Modern Minimalist Vector Crown - Tuyệt đối không dùng emoji)
      // Tạo hình vương miện 3 đỉnh sắc nét với góc bo, gradient hoàng gia và ngọc phát sáng
      ctx.save();
      ctx.translate(0, -32);

      // Hào quang vàng kim sau vương miện
      ctx.shadowColor = "rgba(251, 191, 36, 0.8)";
      ctx.shadowBlur = 12;

      // Gradient màu vàng hoàng gia sang trọng
      const crownGrad = ctx.createLinearGradient(-16, -14, 16, 8);
      crownGrad.addColorStop(0, "#f59e0b");
      crownGrad.addColorStop(0.5, "#fef08a");
      crownGrad.addColorStop(1, "#f59e0b");
      ctx.fillStyle = crownGrad;

      // Vẽ hình học vương miện 3 đỉnh hiện đại
      ctx.beginPath();
      ctx.moveTo(-16, 6);       // Đáy trái
      ctx.lineTo(-18, -6);      // Đỉnh trái
      ctx.lineTo(-7, 0);        // Đáy võng trái
      ctx.lineTo(0, -14);       // Đỉnh giữa (cao nhất, vương giả)
      ctx.lineTo(7, 0);         // Đáy võng phải
      ctx.lineTo(18, -6);       // Đỉnh phải
      ctx.lineTo(16, 6);        // Đáy phải
      ctx.closePath();
      ctx.fill();

      // Viền kim loại sáng bóng
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Hạt ngọc kim cương trung tâm đỉnh giữa
      ctx.beginPath();
      ctx.arc(0, -5, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      // Dải đế vương miện đính ngọc
      ctx.beginPath();
      ctx.rect(-13, 7, 26, 3);
      ctx.fillStyle = "#fbbf24";
      ctx.fill();

      ctx.restore();

      // B. Avatar người tặng với viền vàng xoay (nếu có)
      const hasAvatar = (this.castDonorAvatar && this.castDonorAvatar.complete && this.castDonorAvatar.naturalWidth > 0);
      if (hasAvatar) {
        const avR = 14;
        // Vòng viền hào quang vàng xoay
        ctx.save();
        ctx.rotate(this.castAuraRuneAngle * 1.5);
        ctx.beginPath();
        ctx.arc(0, 0, avR + 3, 0, Math.PI * 2);
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 2.0;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.restore();

        // Clip và vẽ avatar tròn
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, avR, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(this.castDonorAvatar, -avR, -avR, avR * 2, avR * 2);
        ctx.restore();
      }

      // C. Tên Donor & Badge VIP (Thanh hiển thị kính mờ sang trọng)
      const donorName = this.castDonorName || this.name;
      const badgeY = hasAvatar ? 22 : 0;

      ctx.font = "bold 11px system-ui, -apple-system, sans-serif";
      const nameWidth = ctx.measureText(donorName).width;
      const pillW = Math.max(76, nameWidth + 28);
      const pillH = 19;

      // Nền kính mờ bóng tối + viền vàng
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-pillW / 2, badgeY - pillH / 2, pillW, pillH, 999);
      ctx.fill();
      ctx.stroke();

      // Nhãn VIP nhỏ gọn màu vàng
      ctx.fillStyle = "#fbbf24";
      ctx.font = "800 8.5px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("VIP", -pillW / 2 + 19, badgeY + 3);

      // Tên Donor màu trắng sắc nét
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 10.5px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(donorName, -pillW / 2 + 23, badgeY + 3.5);

      ctx.restore();

      ctx.restore();
    }

    // Khiên năng lượng lục giác (Hex Shield)
    if (this.shield > 0) {
      ctx.save();
      const hexRadius = this.radius + 9;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + this.pulseAngle;
        const hx = this.x + Math.cos(a) * hexRadius;
        const hy = this.y + Math.sin(a) * hexRadius;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 2.5;
      ctx.fillStyle = "rgba(2, 132, 199, 0.12)";
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // NÒNG PHÁO TIẾN HÓA THEO CLASS HOẶC LEVEL:
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.turretAngle);
    ctx.fillStyle = "#475569";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1.5;

    if (this.classType === "destroyer") {
      // Destroyer - Nòng đại bác khổng lồ hình khối uy lực
      ctx.fillStyle = "#e11d48";
      ctx.strokeStyle = "#9f1239";
      ctx.lineWidth = 2;
      ctx.fillRect(0, -9, this.radius + 18, 18);
      ctx.strokeRect(0, -9, this.radius + 18, 18);
    } else if (this.classType === "sniper") {
      // Sniper - Nòng súng bắn tỉa thon dài
      ctx.fillStyle = "#059669";
      ctx.strokeStyle = "#065f46";
      ctx.fillRect(0, -3.5, this.radius + 24, 7);
      ctx.strokeRect(0, -3.5, this.radius + 24, 7);
    } else if (this.classType === "support") {
      // Support - Nòng năng lượng viền tím ngọc bích
      ctx.fillStyle = "#7c3aed";
      ctx.strokeStyle = "#5b21b6";
      ctx.fillRect(0, -5.5, this.radius + 14, 11);
      ctx.strokeRect(0, -5.5, this.radius + 14, 11);
      ctx.fillStyle = "#10b981";
      ctx.fillRect(this.radius + 6, -3, 6, 6);
    } else if (this.classType === "tanker") {
      // Tanker - Nòng pháo vuông bọc thép kiên cố
      ctx.fillStyle = "#0284c7";
      ctx.strokeStyle = "#075985";
      ctx.lineWidth = 2;
      ctx.fillRect(0, -7.5, this.radius + 13, 15);
      ctx.strokeRect(0, -7.5, this.radius + 13, 15);
    } else if (this.classType === "twin" || this.level >= 3) {
      // 2 nòng Twin song song
      [-6, 6].forEach(offsetY => {
        ctx.fillRect(0, offsetY - 3, this.radius + 11, 6);
        ctx.strokeRect(0, offsetY - 3, this.radius + 11, 6);
      });
    } else if (this.level >= 10) {
      // Overlord / 4 nòng xoay quanh
      [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach(ang => {
        ctx.save();
        ctx.rotate(ang);
        ctx.fillRect(0, -4, this.radius + 13, 8);
        ctx.strokeRect(0, -4, this.radius + 13, 8);
        ctx.restore();
      });
    } else if (this.level >= 7) {
      // Destroyer thường
      ctx.fillRect(0, -7, this.radius + 16, 14);
      ctx.strokeRect(0, -7, this.radius + 16, 14);
    } else if (this.level >= 5) {
      // 3 nòng Triplet
      [-0.18, 0, 0.18].forEach(ang => {
        ctx.save();
        ctx.rotate(ang);
        ctx.fillRect(0, -3.5, this.radius + 12, 7);
        ctx.strokeRect(0, -3.5, this.radius + 12, 7);
        ctx.restore();
      });
    } else {
      // 1 nòng cơ bản
      ctx.fillRect(0, -4, this.radius + 10, 8);
      ctx.strokeRect(0, -4, this.radius + 10, 8);
    }
    ctx.restore();

    // Hào quang chữa lành đặc biệt của class SUPPORT
    if (this.classType === "support") {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 16 + Math.sin(this.pulseAngle * 1.5) * 3, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(16, 185, 129, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.restore();
    }

    // HIỆU ỨNG 2: THÂN TƯỚNG DẬP NẢY LỰC ĐÀN HỒI (BODY SQUASH & STRETCH)
    const curR = this.radius * this.castScale;

    // VẼ PHỤ KIỆN CƠ KHÍ NÂNG CẤP THEO 7 MỐC LEVEL (15 / 30 / 45 / 60 / 75 / 90 / 100)
    this.drawLevelCosmetics(ctx, curR);

    // Thân xe Mecha / Khung giáp tròn
    ctx.beginPath();
    ctx.arc(this.x, this.y, curR + 3, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = this.classType === "tanker" ? "#0284c7" : this.color;
    ctx.lineWidth = (this.classType === "tanker" ? 4.5 : 3) * this.castScale;
    ctx.stroke();

    // Vẽ ảnh Avatar tròn từ bộ đệm
    ctx.drawImage(
      this.avatar,
      this.x - curR,
      this.y - curR,
      curR * 2,
      curR * 2
    );

    // Huy hiệu cấp độ tròn ở góc dưới theo bậc quân hàm (Level 1 - 100)
    const tierData = this.getLevelTierData(this.level);
    const badgeSize = Math.max(9, Math.round(curR * 0.38));
    const badgeX = this.x + curR * 0.7;
    const badgeY = this.y + curR * 0.7;

    ctx.beginPath();
    ctx.arc(badgeX, badgeY, badgeSize, 0, Math.PI * 2);
    ctx.fillStyle = tierData.badgeBg;
    ctx.fill();
    ctx.strokeStyle = tierData.badgeBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = `bold ${Math.max(9, Math.round(badgeSize * 1.1))}px 'Inter', sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.level, badgeX, badgeY);

    // Hào quang năng lượng Mecha bao quanh Titan Boss (Không dùng emoji)
    if (this.isTitanBoss) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 12 + Math.sin(this.pulseAngle * 2) * 3, 0, Math.PI * 2);
      ctx.strokeStyle = this.isEnraged ? "#e11d48" : "#f59e0b";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // CHỈ BÁO GỢI Ý CHỌN NHÁNH CLASS (Chỉ hiện khi là Tank Basic đã đạt cấp 15 trở lên và chưa chọn nghề)
    if (this.canEvolve && this.classType === "basic" && !this.isTitanBoss) {
      const floatOffset = Math.sin(this.pulseAngle * 3) * 2;
      const promptY = this.y - this.radius - 38 + floatOffset;
      const promptText = "Chat 1: Tank | 2: Sniper | 3: Support | 4: Cannon | 5: Twin";
      ctx.save();
      ctx.font = "bold 9.5px 'Inter', sans-serif";
      const textW = ctx.measureText(promptText).width;
      const pillW = textW + 12;
      const pillH = 16;

      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.beginPath();
      ctx.roundRect(this.x - pillW / 2, promptY - pillH / 2, pillW, pillH, 999);
      ctx.fill();
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 1.0;
      ctx.stroke();

      ctx.fillStyle = "#fbbf24";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(promptText, this.x, promptY);
      ctx.restore();
    }

    // Tên người chơi và nhãn Class phía trên (loại bỏ icon sấm sét)
    const nameY = this.y - this.radius - 14;
    const hasClassTag = !this.isTitanBoss && this.classType !== "basic";
    const crestY = nameY - (hasClassTag ? 22 : 14);

    // MỐC 100 (TRANSCENDENT): Biểu tượng Sao Vàng Tối Thượng (Apex Crest)
    if (tierData.apexCrest) {
      ctx.save();
      ctx.translate(this.x, crestY);
      ctx.fillStyle = "#fbbf24";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const outerX = Math.cos(a) * 5.5;
        const outerY = Math.sin(a) * 5.5;
        if (i === 0) ctx.moveTo(outerX, outerY);
        else ctx.lineTo(outerX, outerY);
        const innerA = a + Math.PI / 5;
        const innerX = Math.cos(innerA) * 2.5;
        const innerY = Math.sin(innerA) * 2.5;
        ctx.lineTo(innerX, innerY);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (tierData.cyberCrown) {
      // MỐC 90-99 (MYTHIC): Vương miện Cyber góc cạnh tối giản
      ctx.save();
      ctx.translate(this.x, crestY);

      const crownGrad = ctx.createLinearGradient(-8, -6, 8, 4);
      crownGrad.addColorStop(0, "#f43f5e");
      crownGrad.addColorStop(0.5, "#fbbf24");
      crownGrad.addColorStop(1, "#f43f5e");
      ctx.fillStyle = crownGrad;

      ctx.beginPath();
      ctx.moveTo(-7, 2.5);
      ctx.lineTo(-8, -3.5);
      ctx.lineTo(-3, 0);
      ctx.lineTo(0, -7);
      ctx.lineTo(3, 0);
      ctx.lineTo(8, -3.5);
      ctx.lineTo(7, 2.5);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, -2.5, 1.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    if (this.isTitanBoss) {
      ctx.font = "bold 11px 'Inter', sans-serif";
      ctx.fillStyle = this.isEnraged ? "#e11d48" : "#d97706";
      ctx.textAlign = "center";
      ctx.fillText(this.isEnraged ? "ENRAGED TITAN BOSS" : "TITAN BOSS", this.x, nameY - 12);
    } else if (this.classType !== "basic") {
      const classColors = {
        tanker: "#0284c7",
        sniper: "#059669",
        support: "#7c3aed",
        destroyer: "#e11d48",
        twin: "#d97706"
      };
      ctx.font = "bold 9.5px 'Inter', sans-serif";
      ctx.fillStyle = classColors[this.classType] || "#0284c7";
      ctx.textAlign = "center";
      ctx.fillText(`[${this.getClassName()}]`, this.x, nameY - 12);
    }

    ctx.font = "600 12px 'Inter', sans-serif";
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.fillText(this.name, this.x, nameY);

    // Thanh máu (Health Bar)
    const barWidth = Math.max(46, this.radius * 2.2);
    const barHeight = 5;
    const barX = this.x - barWidth / 2;
    const barY = this.y - this.radius - 4;

    // Nền thanh máu
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(barX, barY, barWidth, barHeight);

    // Phần máu hiện tại
    const hpRatio = Math.max(0, this.hp / this.maxHp);
    const hpWidth = barWidth * hpRatio;
    ctx.fillStyle = hpRatio > 0.4 ? this.color : "#e11d48";
    ctx.fillRect(barX, barY, hpWidth, barHeight);

    if (this.shield > 0) {
      const shieldRatio = Math.min(1, this.shield / this.maxHp);
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(barX, barY, barWidth * shieldRatio, barHeight * 0.5);
    }

    // Hiệu ứng nháy trắng khi bị trúng kiếm khí (Flash White)
    if (this.flashWhiteTimer > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.88, this.flashWhiteTimer / 90)})`;
      ctx.fill();
      ctx.restore();
    }

    // Render hệ thống trạng thái buff/debuff (Thiêu đốt, Chóng mặt, Đóng băng...)
    this.drawStatuses(ctx);

    ctx.restore();
  }
}

if (typeof window !== "undefined") window.Unit = Unit;
if (typeof global !== "undefined") global.Unit = Unit;
if (typeof module !== "undefined" && module.exports) module.exports = { Unit };
