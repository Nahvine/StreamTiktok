/**
 * MAIN GAME LOOP & CONTROLLER
 * Vòng lặp trò chơi 60-120 FPS, xử lý phím bấm từ phần mềm trung gian TikTok,
 * bộ máy mô phỏng Bot Preview tự động và hệ thống chiến đấu 2 phe.
 */

class TikTokWarfareGame {
  constructor() {
    this.canvas = document.getElementById("gameCanvas");
    this.ctx = this.canvas.getContext("2d");
    this.config = window.TikTokGameConfig;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Danh sách thực thể
    this.units = [];
    this.bullets = [];
    this.rockets = [];
    this.lasers = [];
    this.bombs = [];
    this.nukes = [];

    // Tỉ số và thống kê
    this.scores = {
      team1: { kills: 0, likes: 0, comments: 0, shares: 0, gifts: 0 },
      team2: { kills: 0, likes: 0, comments: 0, shares: 0, gifts: 0 }
    };

    this.unitIdCounter = 1;
    this.isPaused = false;
    this.lastTime = performance.now();

    // Bộ đo FPS chuẩn
    this.fps = 60;
    this.fpsFrames = 0;
    this.fpsLastUpdate = performance.now();

    // Chế độ mô phỏng Bot tự động (Preview Mode)
    this.botSimulationActive = false;
    this.lastBotSpawnTime = 0;
    this.lastBotActionTime = 0;

    // Lịch sử thông báo nổi (Event Feed)
    this.notifications = [];

    // Khởi tạo Canvas và Sự kiện
    this.setupCanvas();
    this.setupEventListeners();
    this.setupInitialUnits();

    // Bắt đầu vòng lặp game
    requestAnimationFrame((t) => this.loop(t));
  }

  setupCanvas() {
    const resize = () => {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    };
    window.addEventListener("resize", resize);
    resize();
  }

  setupInitialUnits() {
    // Tạo sẵn vài tướng chào sân cho mỗi phe
    for (let i = 0; i < 4; i++) {
      this.spawnUnit("LEFT", window.avatarManager.getRandomName());
      this.spawnUnit("RIGHT", window.avatarManager.getRandomName());
    }
  }

  setupEventListeners() {
    // Nhận phím bấm (Hỗ trợ chuyển đổi từ phần mềm trung gian TikTok)
    window.addEventListener("keydown", (e) => {
      // Bỏ qua nếu đang gõ trong khung input của modal
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

      const key = e.key.toLowerCase();
      this.handleKeyAction(key);
    });

    // Mở khóa Web Audio khi click chuột lần đầu
    window.addEventListener("click", () => {
      window.soundEngine.ensureContext();
    }, { once: true });
  }

  handleKeyAction(key) {
    const cfg = this.config;

    // Phím hệ thống
    if (key === cfg.system.smartSpawn.toLowerCase()) {
      this.smartSpawn();
      return;
    }
    if (key === cfg.system.toggleBots.toLowerCase()) {
      this.toggleBotSimulation();
      return;
    }
    if (key === cfg.system.toggleHud.toLowerCase()) {
      this.toggleHud();
      return;
    }
    if (key === cfg.system.openSettings.toLowerCase()) {
      this.toggleSettingsModal();
      return;
    }
    if (key === cfg.system.toggleMute.toLowerCase()) {
      const isMuted = window.soundEngine.toggleMute();
      this.pushNotification(isMuted ? "Đã tắt âm thanh" : "Đã bật âm thanh", "#ffffff");
      return;
    }
    if (key === cfg.system.pause.toLowerCase()) {
      this.isPaused = !this.isPaused;
      this.pushNotification(this.isPaused ? "Đã tạm dừng trận đấu" : "Tiếp tục trận đấu", "#ffd700");
      return;
    }
    if (key === cfg.system.reset.toLowerCase()) {
      this.resetGame();
      return;
    }

    // Phím Phe 1 (Trái)
    const t1Keys = cfg.team1.keybinds;
    if (key === t1Keys.spawn.toLowerCase()) {
      this.spawnUnit("LEFT", window.avatarManager.getRandomName());
      return;
    }
    if (key === t1Keys.like.toLowerCase()) {
      this.triggerTeamLike("LEFT");
      return;
    }
    if (key === t1Keys.comment.toLowerCase()) {
      this.triggerTeamComment("LEFT");
      return;
    }
    if (key === t1Keys.share.toLowerCase()) {
      this.triggerTeamShare("LEFT");
      return;
    }
    if (key === t1Keys.giftTier1.toLowerCase()) {
      this.triggerGift("LEFT", 1);
      return;
    }
    if (key === t1Keys.giftTier2.toLowerCase()) {
      this.triggerGift("LEFT", 2);
      return;
    }
    if (key === t1Keys.giftTier3.toLowerCase()) {
      this.triggerGift("LEFT", 3);
      return;
    }
    if (key === t1Keys.giftTier4.toLowerCase()) {
      this.triggerGift("LEFT", 4);
      return;
    }

    // Phím Phe 2 (Phải)
    const t2Keys = cfg.team2.keybinds;
    if (key === t2Keys.spawn.toLowerCase()) {
      this.spawnUnit("RIGHT", window.avatarManager.getRandomName());
      return;
    }
    if (key === t2Keys.like.toLowerCase()) {
      this.triggerTeamLike("RIGHT");
      return;
    }
    if (key === t2Keys.comment.toLowerCase()) {
      this.triggerTeamComment("RIGHT");
      return;
    }
    if (key === t2Keys.share.toLowerCase()) {
      this.triggerTeamShare("RIGHT");
      return;
    }
    if (key === t2Keys.giftTier1.toLowerCase()) {
      this.triggerGift("RIGHT", 1);
      return;
    }
    if (key === t2Keys.giftTier2.toLowerCase()) {
      this.triggerGift("RIGHT", 2);
      return;
    }
    if (key === t2Keys.giftTier3.toLowerCase()) {
      this.triggerGift("RIGHT", 3);
      return;
    }
    if (key === t2Keys.giftTier4.toLowerCase()) {
      this.triggerGift("RIGHT", 4);
      return;
    }
  }

  // Tự động xếp vào phe ít người hơn
  smartSpawn(name = null) {
    const leftCount = this.units.filter(u => u.team === "LEFT" && u.isAlive).length;
    const rightCount = this.units.filter(u => u.team === "RIGHT" && u.isAlive).length;
    const team = leftCount <= rightCount ? "LEFT" : "RIGHT";
    return this.spawnUnit(team, name || window.avatarManager.getRandomName());
  }

  spawnUnit(team, name) {
    const spawnMargin = 70;
    const isLeft = team === "LEFT";
    const x = isLeft
      ? Math.random() * (this.width * 0.28) + spawnMargin
      : this.width - spawnMargin - Math.random() * (this.width * 0.28);
    const y = Math.random() * (this.height - 180) + 110;

    const unit = new Unit(this.unitIdCounter++, name, team, x, y, this.config);
    this.units.push(unit);

    window.fxManager.spawnShockwave(x, y, 60, unit.color, 6);
    window.fxManager.spawnExplosion(x, y, 18, unit.color, [2, 5]);
    this.updateStatsUI();
    return unit;
  }

  // Thả tim: Tất cả tướng của phe bắn 1 loạt đạn về phía kẻ địch
  triggerTeamLike(team) {
    const allies = this.units.filter(u => u.team === team && u.isAlive);
    const enemies = this.units.filter(u => u.team !== team && u.isAlive);
    if (allies.length === 0 || enemies.length === 0) return;

    if (team === "LEFT") this.scores.team1.likes++;
    else this.scores.team2.likes++;

    // Chọn ngẫu nhiên 1 đến 3 tướng tham gia loạt bắn
    const shooters = [...allies].sort(() => 0.5 - Math.random()).slice(0, Math.min(3, allies.length));
    shooters.forEach(shooter => {
      const target = enemies[Math.floor(Math.random() * enemies.length)];
      const bullet = shooter.manualFire(target);
      if (bullet) this.bullets.push(bullet);
    });

    this.updateStatsUI();
  }

  // Bình luận: Sóng xung kích chấn động
  triggerTeamComment(team) {
    const allies = this.units.filter(u => u.team === team && u.isAlive);
    const enemies = this.units.filter(u => u.team !== team && u.isAlive);
    if (allies.length === 0) return;

    if (team === "LEFT") this.scores.team1.comments++;
    else this.scores.team2.comments++;

    // Chọn tướng ngẫu nhiên hoặc vị trí tuyến trước
    const frontline = [...allies].sort((a, b) => team === "LEFT" ? b.x - a.x : a.x - b.x)[0];
    const skillCfg = this.config.balance.commentSkill;

    window.soundEngine.playShockwave();
    window.fxManager.spawnShockwave(frontline.x, frontline.y, skillCfg.radius, frontline.color, 9);
    window.fxManager.spawnText(frontline.x, frontline.y - 30, skillCfg.name, frontline.color, 16, true);
    window.fxManager.triggerShake(6, 200);

    // Hất văng và gây sát thương cho kẻ địch trong bán kính
    enemies.forEach(e => {
      const dist = Math.hypot(e.x - frontline.x, e.y - frontline.y);
      if (dist <= skillCfg.radius) {
        const knockDirX = (e.x - frontline.x) / (dist || 1);
        const knockDirY = (e.y - frontline.y) / (dist || 1);
        e.x += knockDirX * skillCfg.knockback;
        e.y += knockDirY * skillCfg.knockback;
        e.takeDamage(skillCfg.damage, frontline);
      }
    });

    this.updateStatsUI();
  }

  // Chia sẻ: Khiên hào quang & Hồi máu cho toàn đội
  triggerTeamShare(team) {
    const allies = this.units.filter(u => u.team === team && u.isAlive);
    if (allies.length === 0) return;

    if (team === "LEFT") this.scores.team1.shares++;
    else this.scores.team2.shares++;

    const shareCfg = this.config.balance.shareSkill;
    window.soundEngine.playShield();

    allies.forEach(ally => {
      ally.applyShield(shareCfg.shieldAmount, shareCfg.duration);
      ally.heal(shareCfg.healAmount);
    });

    this.pushNotification(`${team === "LEFT" ? "Phe Lam" : "Phe Đỏ"} kích hoạt Khiên Toàn Đội!`, "#00d2ff");
    this.updateStatsUI();
  }

  // Donate Quà (4 Cấp độ)
  triggerGift(team, tier) {
    const allies = this.units.filter(u => u.team === team && u.isAlive);
    const enemies = this.units.filter(u => u.team !== team && u.isAlive);
    const caller = allies[Math.floor(Math.random() * allies.length)] || { x: this.width * 0.5, y: this.height * 0.5, name: "Khán giả", color: "#fff" };

    if (team === "LEFT") this.scores.team1.gifts++;
    else this.scores.team2.gifts++;

    const giftCfg = this.config.balance.gifts;
    const teamName = team === "LEFT" ? this.config.team1.name : this.config.team2.name;

    if (tier === 1) {
      // Cấp 1: Mưa tên lửa mini
      window.soundEngine.playRocketLaunch();
      const count = giftCfg.tier1.missileCount;
      for (let i = 0; i < count; i++) {
        setTimeout(() => {
          if (enemies.length > 0) {
            const target = enemies[Math.floor(Math.random() * enemies.length)];
            const rocket = new Rocket(caller.x, caller.y, target, giftCfg.tier1.damagePerMissile, caller.color, caller);
            this.rockets.push(rocket);
          }
        }, i * 90);
      }
      this.pushNotification(`${caller.name} tặng Hoa Hồng: Phóng Tên Lửa!`, "#ff758c");
    } else if (tier === 2) {
      // Cấp 2: Laser vệ tinh
      const targetX = enemies.length > 0
        ? enemies[Math.floor(Math.random() * enemies.length)].x
        : (team === "LEFT" ? this.width * 0.75 : this.width * 0.25);
      const laser = new LaserBeam(targetX, giftCfg.tier2.damage, caller.color, caller, this.height);
      this.lasers.push(laser);
      this.pushNotification(`${caller.name} tặng Donut: Laser Vệ Tinh Trút Xuống!`, "#ffd200");
    } else if (tier === 3) {
      // Cấp 3: Bom chùm diện rộng
      const count = giftCfg.tier3.bombCount;
      const targetBaseX = enemies.length > 0
        ? enemies[Math.floor(Math.random() * enemies.length)].x
        : (team === "LEFT" ? this.width * 0.7 : this.width * 0.3);
      const targetBaseY = this.height * 0.5;

      for (let i = 0; i < count; i++) {
        const offsetTargetX = targetBaseX + (Math.random() - 0.5) * 200;
        const offsetTargetY = targetBaseY + (Math.random() - 0.5) * 260;
        const bomb = new ClusterBomb(caller.x, caller.y, offsetTargetX, offsetTargetY, giftCfg.tier3.damagePerBomb, caller.color, caller);
        this.bombs.push(bomb);
      }
      this.pushNotification(`${caller.name} tặng Súng Bắn Tiền: Bom Chùm Nổ Tung!`, "#ff2a6d");
    } else if (tier === 4) {
      // Cấp 4: Siêu Nuke Vũ Trụ TikTok
      const nukeTargetX = team === "LEFT" ? this.width * 0.72 : this.width * 0.28;
      const nukeTargetY = this.height * 0.5;
      const nuke = new MegaNuke(nukeTargetX, nukeTargetY, giftCfg.tier4.damage, caller.name, teamName, caller);
      this.nukes.push(nuke);

      // Hiển thị biểu ngữ siêu quà ở giữa màn hình
      this.triggerMegaBanner(`${caller.name} ĐÃ DONATE SIÊU QUÀ VŨ TRỤ TIKTOK CHO ${teamName.toUpperCase()}!`);
    }

    this.updateStatsUI();
  }

  // Biểu ngữ sự kiện siêu cấp giữa màn hình
  triggerMegaBanner(text) {
    const banner = document.getElementById("megaBanner");
    const textEl = document.getElementById("megaBannerText");
    if (banner && textEl) {
      textEl.innerText = text;
      banner.classList.remove("hidden");
      banner.classList.add("active");
      setTimeout(() => {
        banner.classList.remove("active");
        setTimeout(() => banner.classList.add("hidden"), 400);
      }, 3500);
    }
  }

  pushNotification(text, color = "#fff") {
    const feed = document.getElementById("eventFeed");
    if (!feed) return;
    const item = document.createElement("div");
    item.className = "event-item";
    item.style.borderColor = color;
    item.innerHTML = `<span style="color:${color}">⚡</span> ${text}`;
    feed.prepend(item);

    // Giữ tối đa 6 dòng thông báo
    while (feed.children.length > 6) {
      feed.removeChild(feed.lastChild);
    }

    setTimeout(() => {
      if (item.parentNode) {
        item.style.opacity = "0";
        setTimeout(() => item.remove(), 400);
      }
    }, 4500);
  }

  toggleBotSimulation() {
    this.botSimulationActive = !this.botSimulationActive;
    const btn = document.getElementById("toggleBotsBtn");
    if (btn) {
      btn.classList.toggle("active", this.botSimulationActive);
      btn.innerHTML = this.botSimulationActive
        ? `<span class="icon">🤖</span> Tắt Bot Preview (B)`
        : `<span class="icon">🤖</span> Bật Bot Preview (B)`;
    }
    this.pushNotification(
      this.botSimulationActive ? "Đã BẬT chế độ Bot Preview tự động" : "Đã TẮT chế độ Bot Preview",
      this.botSimulationActive ? "#00ff88" : "#ff3366"
    );
  }

  toggleHud() {
    const hud = document.getElementById("keybindsHud");
    if (hud) hud.classList.toggle("collapsed");
  }

  toggleSettingsModal() {
    const modal = document.getElementById("settingsModal");
    if (modal) modal.classList.toggle("hidden");
  }

  resetGame() {
    this.units = [];
    this.bullets = [];
    this.rockets = [];
    this.lasers = [];
    this.bombs = [];
    this.nukes = [];
    this.scores = {
      team1: { kills: 0, likes: 0, comments: 0, shares: 0, gifts: 0 },
      team2: { kills: 0, likes: 0, comments: 0, shares: 0, gifts: 0 }
    };
    this.setupInitialUnits();
    this.pushNotification("Đã khởi động lại toàn bộ trận đấu", "#ffd700");
  }

  // Bộ máy mô phỏng Bot (Preview Mode)
  updateBotSimulation(now) {
    if (!this.botSimulationActive) return;

    const bCfg = this.config.balance.botSimulation;

    // Tự động sinh bot nếu chưa đủ số lượng
    if (now - this.lastBotSpawnTime >= bCfg.spawnIntervalMs) {
      this.lastBotSpawnTime = now;
      const leftCount = this.units.filter(u => u.team === "LEFT" && u.isAlive).length;
      const rightCount = this.units.filter(u => u.team === "RIGHT" && u.isAlive).length;

      if (leftCount < bCfg.maxBotsPerTeam) {
        this.spawnUnit("LEFT", window.avatarManager.getRandomName());
      }
      if (rightCount < bCfg.maxBotsPerTeam) {
        this.spawnUnit("RIGHT", window.avatarManager.getRandomName());
      }
    }

    // Tự động xả hành động (Like, Comment, Share, Gift)
    if (now - this.lastBotActionTime >= bCfg.actionIntervalMs) {
      this.lastBotActionTime = now;
      const randomTeam = Math.random() < 0.5 ? "LEFT" : "RIGHT";
      const roll = Math.random();

      if (roll < 0.65) {
        this.triggerTeamLike(randomTeam);
      } else if (roll < 0.82) {
        this.triggerTeamComment(randomTeam);
      } else if (roll < 0.92) {
        this.triggerTeamShare(randomTeam);
      } else {
        // Tỷ lệ quà tặng ngẫu nhiên các cấp
        const tierRoll = Math.random();
        const tier = tierRoll < 0.5 ? 1 : tierRoll < 0.8 ? 2 : tierRoll < 0.95 ? 3 : 4;
        this.triggerGift(randomTeam, tier);
      }
    }
  }

  updateStatsUI() {
    const leftLiving = this.units.filter(u => u.team === "LEFT" && u.isAlive).length;
    const rightLiving = this.units.filter(u => u.team === "RIGHT" && u.isAlive).length;

    const leftScoreEl = document.getElementById("leftScore");
    const rightScoreEl = document.getElementById("rightScore");
    const leftCountEl = document.getElementById("leftCount");
    const rightCountEl = document.getElementById("rightCount");

    if (leftScoreEl) leftScoreEl.innerText = this.scores.team1.kills;
    if (rightScoreEl) rightScoreEl.innerText = this.scores.team2.kills;
    if (leftCountEl) leftCountEl.innerText = `${leftLiving} Tướng`;
    if (rightCountEl) rightCountEl.innerText = `${rightLiving} Tướng`;
  }

  update(dt, now) {
    if (this.isPaused) return;

    // Cập nhật bot preview
    this.updateBotSimulation(now);

    const leftUnits = this.units.filter(u => u.team === "LEFT" && u.isAlive);
    const rightUnits = this.units.filter(u => u.team === "RIGHT" && u.isAlive);

    // Cập nhật từng tướng
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (!u.isAlive) continue;
      const enemies = u.team === "LEFT" ? rightUnits : leftUnits;
      const allies = u.team === "LEFT" ? leftUnits : rightUnits;

      const bullet = u.update(dt, enemies, allies, this.width, this.height);
      if (bullet) this.bullets.push(bullet);
    }

    // Cập nhật đạn
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      const enemies = b.owner.team === "LEFT" ? rightUnits : leftUnits;
      b.update(dt, enemies);
      if (!b.isAlive) {
        this.bullets.splice(i, 1);
      }
    }

    // Cập nhật tên lửa
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      const enemies = r.owner.team === "LEFT" ? rightUnits : leftUnits;
      r.update(dt, enemies);
      if (!r.isAlive) {
        this.rockets.splice(i, 1);
      }
    }

    // Cập nhật tia Laser
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const l = this.lasers[i];
      const enemies = l.owner.team === "LEFT" ? rightUnits : leftUnits;
      l.update(dt, enemies);
      if (!l.isAlive) {
        this.lasers.splice(i, 1);
      }
    }

    // Cập nhật bom chùm
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const bm = this.bombs[i];
      const enemies = bm.owner.team === "LEFT" ? rightUnits : leftUnits;
      bm.update(dt, enemies);
      if (!bm.isAlive) {
        this.bombs.splice(i, 1);
      }
    }

    // Cập nhật Nuke
    for (let i = this.nukes.length - 1; i >= 0; i--) {
      const nk = this.nukes[i];
      const enemies = nk.owner.team === "LEFT" ? rightUnits : leftUnits;
      nk.update(dt, enemies);
      if (!nk.isAlive) {
        this.nukes.splice(i, 1);
      }
    }

    // Đếm mạng hạ gục khi tướng chết
    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i];
      if (!u.isAlive) {
        if (u.team === "LEFT") this.scores.team2.kills++;
        else this.scores.team1.kills++;
        this.units.splice(i, 1);
        this.updateStatsUI();
      }
    }

    // Cập nhật hệ thống hạt & hiệu ứng
    window.fxManager.update(dt);

    // Cập nhật FPS counter
    this.fpsFrames++;
    if (now - this.fpsLastUpdate >= 500) {
      this.fps = Math.round((this.fpsFrames * 1000) / (now - this.fpsLastUpdate));
      this.fpsFrames = 0;
      this.fpsLastUpdate = now;
      const fpsEl = document.getElementById("fpsCounter");
      if (fpsEl) fpsEl.innerText = `${this.fps} FPS`;
    }
  }

  draw() {
    const ctx = this.ctx;
    ctx.save();

    // Rung màn hình (Screen Shake)
    const shake = window.fxManager.shakeOffset;
    ctx.translate(shake.x, shake.y);

    // Nền sàn đấu Sci-Fi Dark Mode
    ctx.fillStyle = "#0a0e17";
    ctx.fillRect(0, 0, this.width, this.height);

    // Lưới công nghệ mờ (Grid)
    this.drawBattleGrid(ctx);

    // Đường ranh giới trung tâm chia đôi 2 phe
    this.drawCenterLine(ctx);

    // Vẽ các hiệu ứng nền (Laser, Nuke)
    for (let i = 0; i < this.lasers.length; i++) this.lasers[i].draw(ctx);
    for (let i = 0; i < this.nukes.length; i++) this.nukes[i].draw(ctx);

    // Vẽ thực thể
    for (let i = 0; i < this.bombs.length; i++) this.bombs[i].draw(ctx);
    for (let i = 0; i < this.rockets.length; i++) this.rockets[i].draw(ctx);
    for (let i = 0; i < this.bullets.length; i++) this.bullets[i].draw(ctx);

    // Vẽ tướng (Sắp xếp theo trục Y để có chiều sâu phối cảnh)
    const sortedUnits = [...this.units].sort((a, b) => a.y - b.y);
    for (let i = 0; i < sortedUnits.length; i++) {
      sortedUnits[i].draw(ctx);
    }

    // Vẽ hiệu ứng hạt, sóng xung kích và chữ bay
    window.fxManager.draw(ctx);

    ctx.restore();
  }

  drawBattleGrid(ctx) {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
    ctx.lineWidth = 1;
    const gridSize = 48;

    ctx.beginPath();
    for (let x = 0; x <= this.width; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = 0; y <= this.height; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    ctx.stroke();

    // Ánh sáng lãnh thổ 2 phe (Vignette)
    const leftGrad = ctx.createRadialGradient(0, this.height / 2, 0, 0, this.height / 2, this.width * 0.5);
    leftGrad.addColorStop(0, "rgba(0, 210, 255, 0.05)");
    leftGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, this.width / 2, this.height);

    const rightGrad = ctx.createRadialGradient(this.width, this.height / 2, 0, this.width, this.height / 2, this.width * 0.5);
    rightGrad.addColorStop(0, "rgba(255, 42, 109, 0.05)");
    rightGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = rightGrad;
    ctx.fillRect(this.width / 2, 0, this.width / 2, this.height);

    ctx.restore();
  }

  drawCenterLine(ctx) {
    const midX = this.width / 2;
    ctx.save();

    // Vạch năng lượng phân chia sàn đấu
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(midX, 60);
    ctx.lineTo(midX, this.height);
    ctx.stroke();

    // Biểu tượng tranh chấp giữa sàn đấu
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(midX, this.height / 2, 32, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = "bold 13px 'Inter', sans-serif";
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("VS", midX, this.height / 2);

    ctx.restore();
  }

  loop(timestamp) {
    const dt = Math.min(timestamp - this.lastTime, 100);
    this.lastTime = timestamp;

    this.update(dt, timestamp);
    this.draw();

    requestAnimationFrame((t) => this.loop(t));
  }
}

// Khởi động khi tải xong trang
window.addEventListener("DOMContentLoaded", () => {
  window.tiktokGame = new TikTokWarfareGame();
});
