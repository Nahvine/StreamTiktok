/**
 * MAIN GAME LOOP & CONTROLLER (LIGHT MODE & TIKTOK WEBSOCKET INTEGRATION)
 * Quản lý vòng lặp Canvas 60-120 FPS, kết nối WebSocket đọc luồng TikTok Live,
 * điều khiển từng người xem theo tên & avatar thật, hỗ trợ bình luận (up/down/left/right).
 */

class TikTokWarfareGame {
  constructor() {
    this.canvas = document.getElementById("gameCanvas");
    this.ctx = this.canvas.getContext("2d");
    this.config = window.TikTokGameConfig;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.units = [];
    this.bullets = [];
    this.rockets = [];
    this.lasers = [];
    this.bombs = [];
    this.nukes = [];
    this.shapes = []; // Hình khối farm điểm Diep.io (Yellow Squares, Triangles, Pentagons, Alpha)
    this.shapeIdCounter = 1;

    // Bộ nhớ tái sử dụng scratch arrays tránh garbage collection ở 120 FPS
    this.leftUnits = [];
    this.rightUnits = [];
    this.statsDirty = true;
    this.leaderboardDirty = true;
    this.lastDomFlush = 0;

    // Bảng lưu trữ tướng theo User ID (Định danh chính xác 1-1 từng người xem)
    this.userUnits = new Map();

    // Bảng vinh danh trực tiếp (Live Leaderboard)
    this.topLikers = new Map(); // name -> count
    this.topKillers = new Map(); // name -> count

    this.scores = {
      team1: { kills: 0, likes: 0, comments: 0, shares: 0, gifts: 0 },
      team2: { kills: 0, likes: 0, comments: 0, shares: 0, gifts: 0 }
    };

    this.unitIdCounter = 1;
    this.isPaused = false;
    this.lastTime = performance.now();

    this.fps = 60;
    this.fpsFrames = 0;
    this.fpsLastUpdate = performance.now();

    this.botSimulationActive = false;
    this.lastBotSpawnTime = 0;
    this.lastBotActionTime = 0;

    // Cơ chế Đại Chiến Titan Boss (Cân bằng khi có người quá mạnh)
    this.activeTitanBoss = null;

    // Trạng thái kết nối WebSocket tới TikTok Bridge
    this.wsConnected = false;
    this.tiktokUser = null;

    this.setupCanvas();
    this.setupEventListeners();
    this.setupWebSocket();
    this.setupInitialUnits();

    requestAnimationFrame((t) => this.loop(t));
  }

  setupCanvas() {
    this.bgCanvas = document.createElement("canvas");
    this.bgCtx = this.bgCanvas.getContext("2d");

    const resize = () => {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // Pre-render nền tĩnh và lưới đấu lên offscreen canvas (Tiết kiệm hàng trăm path draw mỗi frame)
      this.bgCanvas.width = this.canvas.width;
      this.bgCanvas.height = this.canvas.height;
      this.bgCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.renderStaticBackground();
    };
    window.addEventListener("resize", resize);
    resize();
  }

  // Vẽ sẵn nền sàn đấu 1 lần duy nhất, tránh tính toán lại radial gradient 120 lần/giây
  renderStaticBackground() {
    const ctx = this.bgCtx;
    ctx.save();
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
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

    // Vùng lãnh thổ phe dạng gradient
    const leftGrad = ctx.createRadialGradient(0, this.height / 2, 0, 0, this.height / 2, this.width * 0.5);
    leftGrad.addColorStop(0, "rgba(2, 132, 199, 0.08)");
    leftGrad.addColorStop(1, "rgba(248, 250, 252, 0)");
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, this.width / 2, this.height);

    const rightGrad = ctx.createRadialGradient(this.width, this.height / 2, 0, this.width, this.height / 2, this.width * 0.5);
    rightGrad.addColorStop(0, "rgba(225, 29, 72, 0.08)");
    rightGrad.addColorStop(1, "rgba(248, 250, 252, 0)");
    ctx.fillStyle = rightGrad;
    ctx.fillRect(this.width / 2, 0, this.width / 2, this.height);

    ctx.restore();
  }

  setupInitialUnits() {
    this.shapes = [];
    for (let i = 0; i < 4; i++) {
      this.spawnUnit("LEFT", window.avatarManager.getRandomName());
      this.spawnUnit("RIGHT", window.avatarManager.getRandomName());
    }
    this.initShapes();
  }

  // Khởi tạo các hình khối Diep.io ban đầu ở khu vực trung lập
  initShapes() {
    this.shapes = [];
    // 1 Đại Trùm Ngũ Giác Vương ở ngay chính giữa sân
    this.shapes.push(new PolygonShape(this.shapeIdCounter++, "alpha", this.width * 0.5, this.height * 0.5));

    // 8 Khối vuông vàng
    for (let i = 0; i < 8; i++) {
      this.spawnShapeOfType("square");
    }
    // 5 Khối tam giác đỏ
    for (let i = 0; i < 5; i++) {
      this.spawnShapeOfType("triangle");
    }
    // 3 Khối ngũ giác lam
    for (let i = 0; i < 3; i++) {
      this.spawnShapeOfType("pentagon");
    }
  }

  spawnShapeOfType(type) {
    const minX = this.width * 0.35;
    const maxX = this.width * 0.65;
    const minY = 100;
    const maxY = this.height - 100;
    const x = minX + Math.random() * (maxX - minX);
    const y = minY + Math.random() * (maxY - minY);
    this.shapes.push(new PolygonShape(this.shapeIdCounter++, type, x, y));
  }

  spawnRandomShape() {
    if (this.shapes.length >= 18) return;
    const roll = Math.random();
    let type = "square";
    if (roll < 0.5) type = "square";
    else if (roll < 0.8) type = "triangle";
    else if (roll < 0.95) type = "pentagon";
    else {
      const hasAlpha = this.shapes.some(s => s.isAlpha && s.isAlive);
      if (!hasAlpha) type = "alpha";
      else type = "pentagon";
    }
    this.spawnShapeOfType(type);
  }

  // Phần thưởng khi tiêu diệt Đại Trùm Ngũ Giác Vương
  onAlphaDestroyed(killer) {
    const team = killer.team;
    const allies = this.units.filter(u => u.team === team && u.isAlive);
    allies.forEach(u => {
      u.applyShield(2200, 8000);
      u.heal(1800);
      u.gainXp(600);
    });
    const teamName = team === "LEFT" ? "PHE LAM" : "PHE ĐỎ";
    const teamColor = team === "LEFT" ? "#0284c7" : "#e11d48";
    this.triggerMegaBanner(`👑 ${killer.name} (${teamName}) DIỆT ĐẠI TRÙM NGŨ GIÁC! TOÀN ĐỘI NHẬN SIÊU BUFF!`);
    this.pushNotification(`${teamName} tiêu diệt Ngũ Giác Vương! Nhận Khiên Hào Quang + Hồi Máu!`, teamColor);
    window.soundEngine.playMegaNuke();

    // Hồi sinh Đại Trùm sau 30 giây
    setTimeout(() => {
      this.shapes.push(new PolygonShape(this.shapeIdCounter++, "alpha", this.width * 0.5, this.height * 0.5));
      this.pushNotification(`⚡ Đại Trùm Ngũ Giác Vương đã xuất hiện trở lại ở trung tâm!`, "#a855f7");
    }, 30000);
  }

  // Kết nối WebSocket thời gian thực tới Bridge server cục bộ (cổng 8878)
  setupWebSocket() {
    const connect = () => {
      try {
        const ws = new WebSocket("ws://localhost:8878");

        ws.onopen = () => {
          this.wsConnected = true;
          this.updateConnectionStatusBadge(true);
          console.log("[Client] Da ket noi toi TikTok Bridge WebSocket!");
        };

        ws.onmessage = (e) => {
          try {
            const data = JSON.parse(e.data);
            this.handleIncomingTikTokEvent(data);
          } catch (err) {
            console.error("Loi doc su kien TikTok:", err);
          }
        };

        ws.onclose = () => {
          this.wsConnected = false;
          this.updateConnectionStatusBadge(false);
          setTimeout(connect, 3000); // Tự động kết nối lại sau 3s
        };

        ws.onerror = () => {
          this.wsConnected = false;
          this.updateConnectionStatusBadge(false);
        };
      } catch (err) {
        setTimeout(connect, 4000);
      }
    };

    connect();
  }

  updateConnectionStatusBadge(connected, username = null) {
    const badge = document.getElementById("connectionStatusBadge");
    if (!badge) return;
    if (connected) {
      badge.className = "conn-badge online";
      badge.innerHTML = `<span class="dot"></span> ${username ? `@${username}` : "TikTok Live Sẵn Sàng"}`;
    } else {
      badge.className = "conn-badge offline";
      badge.innerHTML = `<span class="dot"></span> Chờ Bridge (node bridge.js)`;
    }
  }

  // Xử lý sự kiện gửi về từ TikTok Live thật
  handleIncomingTikTokEvent(data) {
    if (data.type === "status") {
      this.tiktokUser = data.username;
      this.updateConnectionStatusBadge(data.connected, data.username);
      if (data.connected) {
        this.pushNotification(`Đã kết nối TikTok Live của @${data.username}`, "#0284c7");
      }
      return;
    }

    const user = data.user;
    if (!user || !user.id) return;

    // Lấy hoặc tự động sinh tướng cho người xem (có giới hạn số lượng tối đa trên sân để đảm bảo 60 FPS mượt mà)
    let unit = this.userUnits.get(user.id);
    if (!unit || !unit.isAlive) {
      const maxUnits = 36;
      if (this.units.length < maxUnits) {
        unit = this.smartSpawn(user.name, user.avatar);
        this.userUnits.set(user.id, unit);
      } else {
        // Khi phòng live quá đông (như live @tz.official_ có hàng nghìn người),
        // gắn hành động của người xem vào một tướng đồng minh ngẫu nhiên trên sân để không làm tụt FPS
        const livingUnits = this.units.filter(u => u.isAlive);
        unit = livingUnits[Math.floor(Math.random() * livingUnits.length)];
      }
    }

    if (data.type === "comment") {
      this.handleUserComment(unit, data.text);
    } else if (data.type === "like") {
      this.triggerUnitLikesBatch(unit, data.count || 1);
    } else if (data.type === "gift") {
      this.handleUserGift(unit, data);
    } else if (data.type === "share") {
      this.triggerTeamShare(unit.team);
    }
  }

  // Điều khiển người xem qua bình luận (up, down, left, right, bắn...)
  handleUserComment(unit, rawText) {
    const text = (rawText || "").trim().toLowerCase();
    const team = unit.team;
    if (team === "LEFT") this.scores.team1.comments++;
    else this.scores.team2.comments++;

    // Chỉ di chuyển khi người dùng bình luận đúng hướng (up, down, left, right hoặc tiếng Việt)
    if (text === "up" || text === "len" || text === "lên" || text === "w") {
      unit.moveStep("up", rawText);
    } else if (text === "down" || text === "xuong" || text === "xuống" || text === "s") {
      unit.moveStep("down", rawText);
    } else if (text === "left" || text === "trai" || text === "trái" || text === "a") {
      unit.moveStep("left", rawText);
    } else if (text === "right" || text === "phai" || text === "phải" || text === "d") {
      unit.moveStep("right", rawText);
    } else if (text.includes("ban") || text.includes("bắn") || text.includes("fire")) {
      this.triggerUnitLikesBatch(unit, 1);
      window.fxManager.spawnSpeechBubble(unit, rawText);
    } else {
      // Nếu không phải bình luận up/down/left/right thì vẫn hiện bong bóng thoại để đọc chat
      window.fxManager.spawnSpeechBubble(unit, rawText);
    }

    this.statsDirty = true;
  }

  // Đồng bộ hóa tim thời gian thực: Bắn đúng số viên tap thật, tự động điều tiết nhịp mượt mà
  triggerUnitLikesBatch(unit, count = 1) {
    if (!unit || !unit.isAlive) return;

    if (unit.team === "LEFT") this.scores.team1.likes += count;
    else this.scores.team2.likes += count;

    // Ghi nhận bảng xếp hạng Vua Thả Tim (Đánh dấu dirty để gom nhóm update DOM)
    const curLikes = (this.topLikers.get(unit.name) || 0) + count;
    this.topLikers.set(unit.name, curLikes);
    this.leaderboardDirty = true;

    // Bắn ngay viên đầu tiên với độ trễ 0ms (ngắm kẻ địch hoặc hình khối farm điểm)
    const enemies = unit.team === "LEFT" ? this.rightUnits : this.leftUnits;
    let target = enemies.length > 0 ? enemies[Math.floor(Math.random() * enemies.length)] : null;
    if (!target && this.shapes.length > 0) {
      target = this.shapes[Math.floor(Math.random() * this.shapes.length)];
    }

    const firstBullet = unit.manualFire(target);
    if (Array.isArray(firstBullet)) this.bullets.push(...firstBullet);
    else if (firstBullet) this.bullets.push(firstBullet);

    // Nếu người xem bấm 1 cái đơn lẻ thì chỉ bắn đúng 1 phát (hàng đợi = 0)
    // Nếu gửi gói nhiều tim (ví dụ 5 hay 15 tim), nạp đúng số lượng còn lại vào hàng đợi
    const remaining = count - 1;
    if (remaining > 0) {
      // Tự động điều chỉnh nhịp xả đạn: gói nhỏ bắn thong thả (120ms), gói lớn bắn dồn dập (55ms)
      unit.likeFireInterval = count <= 5 ? 120 : (count <= 10 ? 80 : 55);
      unit.likeQueue = Math.min(unit.likeQueue + remaining, 60);
    }

    this.statsDirty = true;
  }

  handleUserGift(unit, data) {
    const diamonds = data.diamondCount || 1;
    let tier = 1;
    if (diamonds >= 1000) tier = 4;
    else if (diamonds >= 100) tier = 3;
    else if (diamonds >= 10) tier = 2;
    else tier = 1;

    this.triggerGiftFromUnit(unit, tier, data.giftName);
  }

  triggerGiftFromUnit(unit, tier, giftName = "Quà tặng") {
    const team = unit.team;
    const enemies = this.units.filter(u => u.team !== team && u.isAlive);
    const giftCfg = this.config.balance.gifts;
    const teamName = team === "LEFT" ? this.config.team1.name : this.config.team2.name;

    if (team === "LEFT") this.scores.team1.gifts++;
    else this.scores.team2.gifts++;

    if (tier === 1) {
      window.soundEngine.playRocketLaunch();
      for (let i = 0; i < giftCfg.tier1.missileCount; i++) {
        setTimeout(() => {
          if (enemies.length > 0) {
            const target = enemies[Math.floor(Math.random() * enemies.length)];
            const rocket = new Rocket(unit.x, unit.y, target, giftCfg.tier1.damagePerMissile, unit.color, unit);
            this.rockets.push(rocket);
          }
        }, i * 90);
      }
      this.pushNotification(`${unit.name} tặng ${giftName}: Phóng Tên Lửa!`, "#f43f5e");
    } else if (tier === 2) {
      const targetX = enemies.length > 0
        ? enemies[Math.floor(Math.random() * enemies.length)].x
        : (team === "LEFT" ? this.width * 0.75 : this.width * 0.25);
      const laser = new LaserBeam(targetX, giftCfg.tier2.damage, unit.color, unit, this.height);
      this.lasers.push(laser);
      this.pushNotification(`${unit.name} tặng ${giftName}: Laser Vệ Tinh!`, "#d97706");
    } else if (tier === 3) {
      const count = giftCfg.tier3.bombCount;
      const targetBaseX = enemies.length > 0
        ? enemies[Math.floor(Math.random() * enemies.length)].x
        : (team === "LEFT" ? this.width * 0.7 : this.width * 0.3);
      for (let i = 0; i < count; i++) {
        const offsetTargetX = targetBaseX + (Math.random() - 0.5) * 200;
        const offsetTargetY = this.height * 0.5 + (Math.random() - 0.5) * 260;
        const bomb = new ClusterBomb(unit.x, unit.y, offsetTargetX, offsetTargetY, giftCfg.tier3.damagePerBomb, unit.color, unit);
        this.bombs.push(bomb);
      }
      this.pushNotification(`${unit.name} tặng ${giftName}: Bom Chùm!`, "#e11d48");
    } else if (tier === 4) {
      const nukeTargetX = team === "LEFT" ? this.width * 0.72 : this.width * 0.28;
      const nuke = new MegaNuke(nukeTargetX, this.height * 0.5, giftCfg.tier4.damage, unit.name, teamName, unit);
      this.nukes.push(nuke);
      this.triggerMegaBanner(`${unit.name.toUpperCase()} ĐÃ DONATE ${giftName.toUpperCase()} CHO ${teamName.toUpperCase()}!`);
    }

    this.statsDirty = true;
  }

  setupEventListeners() {
    window.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      const key = e.key.toLowerCase();
      this.handleKeyAction(key);
    });

    window.addEventListener("click", () => {
      window.soundEngine.ensureContext();
    }, { once: true });
  }

  handleKeyAction(key) {
    const cfg = this.config;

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
      this.pushNotification(isMuted ? "Đã tắt âm thanh" : "Đã bật âm thanh", "#0f172a");
      return;
    }
    if (key === cfg.system.pause.toLowerCase()) {
      this.isPaused = !this.isPaused;
      this.pushNotification(this.isPaused ? "Đã tạm dừng" : "Tiếp tục trận đấu", "#d97706");
      return;
    }
    if (key === cfg.system.reset.toLowerCase()) {
      this.resetGame();
      return;
    }

    // Phe 1
    const t1 = cfg.team1.keybinds;
    if (key === t1.spawn.toLowerCase()) return this.spawnUnit("LEFT", window.avatarManager.getRandomName());
    if (key === t1.like.toLowerCase()) return this.triggerTeamLike("LEFT");
    if (key === t1.comment.toLowerCase()) return this.triggerTeamComment("LEFT");
    if (key === t1.share.toLowerCase()) return this.triggerTeamShare("LEFT");
    if (key === t1.giftTier1.toLowerCase()) return this.triggerGift("LEFT", 1);
    if (key === t1.giftTier2.toLowerCase()) return this.triggerGift("LEFT", 2);
    if (key === t1.giftTier3.toLowerCase()) return this.triggerGift("LEFT", 3);
    if (key === t1.giftTier4.toLowerCase()) return this.triggerGift("LEFT", 4);

    // Phe 2
    const t2 = cfg.team2.keybinds;
    if (key === t2.spawn.toLowerCase()) return this.spawnUnit("RIGHT", window.avatarManager.getRandomName());
    if (key === t2.like.toLowerCase()) return this.triggerTeamLike("RIGHT");
    if (key === t2.comment.toLowerCase()) return this.triggerTeamComment("RIGHT");
    if (key === t2.share.toLowerCase()) return this.triggerTeamShare("RIGHT");
    if (key === t2.giftTier1.toLowerCase()) return this.triggerGift("RIGHT", 1);
    if (key === t2.giftTier2.toLowerCase()) return this.triggerGift("RIGHT", 2);
    if (key === t2.giftTier3.toLowerCase()) return this.triggerGift("RIGHT", 3);
    if (key === t2.giftTier4.toLowerCase()) return this.triggerGift("RIGHT", 4);
  }

  smartSpawn(name = null, avatarUrl = null) {
    let team = "LEFT";

    // CƠ CHẾ CÂN BẰNG TỰ ĐỘNG KHI CÓ TITAN BOSS:
    // Nếu có 1 người đã trở thành Titan Boss, khóa hoàn toàn phe của Boss,
    // toàn bộ người mới tham gia tự động gia nhập phe đối lập (Liên Minh Thợ Săn)
    if (this.activeTitanBoss && this.activeTitanBoss.isAlive) {
      team = this.activeTitanBoss.team === "LEFT" ? "RIGHT" : "LEFT";
    } else {
      const leftCount = this.units.filter(u => u.team === "LEFT" && u.isAlive).length;
      const rightCount = this.units.filter(u => u.team === "RIGHT" && u.isAlive).length;
      team = leftCount <= rightCount ? "LEFT" : "RIGHT";
    }

    return this.spawnUnit(team, name || window.avatarManager.getRandomName(), avatarUrl);
  }

  // Khi có một tướng đạt chuỗi tiêu diệt lớn và tiến hóa thành TITAN BOSS
  onUnitMutatedToBoss(boss) {
    this.activeTitanBoss = boss;
    const bossTeam = boss.team === "LEFT" ? "PHE LAM" : "PHE ĐỎ";
    const hunterTeam = boss.team === "LEFT" ? "PHE ĐỎ" : "PHE LAM";
    const bossColor = boss.team === "LEFT" ? "#0284c7" : "#e11d48";

    this.triggerMegaBanner(`👑 ${boss.name} TIẾN HÓA THÀNH TITAN BOSS (${bossTeam})!`);
    this.pushNotification(`⚠️ BÁO ĐỘNG ĐẠI CHIẾN: ${boss.name} đã trở thành Titan Boss! Toàn bộ người xem gia nhập ${hunterTeam} để săn Boss!`, bossColor);

    const banner = document.getElementById("bossRaidBanner");
    const title = document.getElementById("bossRaidTitle");
    const sub = document.getElementById("bossRaidSub");
    const fill = document.getElementById("bossHpFill");
    if (banner && title && fill) {
      banner.classList.remove("hidden");
      title.innerText = `Boss: ${boss.name} (${bossTeam})`;
      fill.style.width = "100%";
      if (sub) sub.innerText = `Khóa phe ${bossTeam}! Toàn bộ người xem gia nhập ${hunterTeam} để hạ gục Boss!`;
    }
  }

  // Khi TITAN BOSS bị tiêu diệt
  onTitanBossDefeated(boss, killer) {
    const killerName = killer ? killer.name : "Liên Minh Thợ Săn";
    const hunterTeam = boss.team === "LEFT" ? "PHE ĐỎ" : "PHE LAM";
    const hunterColor = boss.team === "LEFT" ? "#e11d48" : "#0284c7";

    this.triggerMegaBanner(`🎉 ${killerName} ĐÃ HẠ GỤC TITAN BOSS! ${hunterTeam} CHIẾN THẮNG!`);
    this.pushNotification(`🏆 TITAN BOSS ĐÃ BỊ TIÊU DIỆT! ${killerName} nhận thưởng 5000 XP! Cân bằng 2 phe trở lại!`, hunterColor);
    window.soundEngine.playMegaNuke();
    window.fxManager.triggerShake(20, 1000);

    // Thưởng kinh nghiệm và khiên lớn cho thợ săn kết liễu
    if (killer && killer.isAlive) {
      killer.gainXp(3000);
      killer.applyShield(3500, 12000);
    }

    this.activeTitanBoss = null;

    const banner = document.getElementById("bossRaidBanner");
    if (banner) {
      banner.classList.add("hidden");
    }
  }

  spawnUnit(team, name, avatarUrl = null) {
    const spawnMargin = 80;
    const isLeft = team === "LEFT";
    // Tản rộng đều hai bên cánh, giữ trung tâm rộng rãi cho đạn và hình khối farm
    const x = isLeft
      ? Math.random() * (this.width * 0.25) + spawnMargin
      : this.width - spawnMargin - Math.random() * (this.width * 0.25);
    const y = Math.random() * (this.height - 240) + 120;

    const unit = new Unit(this.unitIdCounter++, name, team, x, y, this.config, avatarUrl);
    this.units.push(unit);

    window.fxManager.spawnShockwave(x, y, 60, unit.color, 6);
    window.fxManager.spawnExplosion(x, y, 18, unit.color, [2, 5]);
    this.statsDirty = true;
    return unit;
  }

  triggerTeamLike(team) {
    const allies = this.units.filter(u => u.team === team && u.isAlive);
    const enemies = this.units.filter(u => u.team !== team && u.isAlive);
    if (allies.length === 0) return;

    if (team === "LEFT") this.scores.team1.likes++;
    else this.scores.team2.likes++;

    const shooters = [...allies].sort(() => 0.5 - Math.random()).slice(0, Math.min(3, allies.length));
    shooters.forEach(shooter => {
      let target = enemies.length > 0 ? enemies[Math.floor(Math.random() * enemies.length)] : null;
      if (!target && this.shapes.length > 0) {
        target = this.shapes[Math.floor(Math.random() * this.shapes.length)];
      }
      const bullet = shooter.manualFire(target);
      if (Array.isArray(bullet)) this.bullets.push(...bullet);
      else if (bullet) this.bullets.push(bullet);
    });

    this.statsDirty = true;
  }

  triggerTeamComment(team) {
    const allies = this.units.filter(u => u.team === team && u.isAlive);
    const enemies = this.units.filter(u => u.team !== team && u.isAlive);
    if (allies.length === 0) return;

    if (team === "LEFT") this.scores.team1.comments++;
    else this.scores.team2.comments++;

    const frontline = [...allies].sort((a, b) => team === "LEFT" ? b.x - a.x : a.x - b.x)[0];
    const skillCfg = this.config.balance.commentSkill;

    window.soundEngine.playShockwave();
    window.fxManager.spawnShockwave(frontline.x, frontline.y, skillCfg.radius, frontline.color, 9);
    window.fxManager.spawnSpeechBubble(frontline, "XUNG KÍCH!");
    window.fxManager.triggerShake(6, 200);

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

    this.statsDirty = true;
  }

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
      window.fxManager.spawnSpeechBubble(ally, "KHIÊN HÀO QUANG!");
    });

    this.pushNotification(`${team === "LEFT" ? "Phe Lam" : "Phe Đỏ"} kích hoạt Khiên Toàn Đội!`, "#0284c7");
    this.statsDirty = true;
  }

  triggerGift(team, tier) {
    const allies = this.units.filter(u => u.team === team && u.isAlive);
    const caller = allies[Math.floor(Math.random() * allies.length)] || { x: this.width * 0.5, y: this.height * 0.5, name: "Khán giả", color: "#0284c7", team: team };
    this.triggerGiftFromUnit(caller, tier, `Quà Cấp ${tier}`);
  }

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

  pushNotification(text, color = "#0f172a") {
    const feed = document.getElementById("eventFeed");
    if (!feed) return;
    const item = document.createElement("div");
    item.className = "event-item";
    item.style.borderLeftColor = color;
    item.innerHTML = `<span style="color:${color}">⚡</span> ${text}`;
    feed.prepend(item);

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
      this.botSimulationActive ? "#16a34a" : "#e11d48"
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
    this.shapes = [];
    this.userUnits.clear();
    this.topLikers.clear();
    this.topKillers.clear();
    this.scores = {
      team1: { kills: 0, likes: 0, comments: 0, shares: 0, gifts: 0 },
      team2: { kills: 0, likes: 0, comments: 0, shares: 0, gifts: 0 }
    };
    this.setupInitialUnits();
    this.updateLeaderboardUI();
    this.pushNotification("Đã khởi động lại trận đấu", "#d97706");
  }

  updateBotSimulation(now) {
    if (!this.botSimulationActive) return;

    const bCfg = this.config.balance.botSimulation;

    if (now - this.lastBotSpawnTime >= bCfg.spawnInterval) {
      this.lastBotSpawnTime = now;
      const leftLiving = this.units.filter(u => u.team === "LEFT" && u.isAlive).length;
      const rightLiving = this.units.filter(u => u.team === "RIGHT" && u.isAlive).length;
      if (leftLiving < bCfg.maxUnitsPerTeam && rightLiving < bCfg.maxUnitsPerTeam) {
        this.smartSpawn();
      }
    }

    if (now - this.lastBotActionTime >= bCfg.actionInterval) {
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
        const tierRoll = Math.random();
        const tier = tierRoll < 0.5 ? 1 : tierRoll < 0.8 ? 2 : tierRoll < 0.95 ? 3 : 4;
        this.triggerGift(randomTeam, tier);
      }
    }
  }

  updateStatsUI() {
    const leftLiving = this.leftUnits.length;
    const rightLiving = this.rightUnits.length;

    const leftScoreEl = this.ui ? this.ui.leftScore : document.getElementById("leftScore");
    const rightScoreEl = this.ui ? this.ui.rightScore : document.getElementById("rightScore");
    const leftCountEl = this.ui ? this.ui.leftCount : document.getElementById("leftCount");
    const rightCountEl = this.ui ? this.ui.rightCount : document.getElementById("rightCount");

    if (leftScoreEl) leftScoreEl.innerText = this.scores.team1.kills;
    if (rightScoreEl) rightScoreEl.innerText = this.scores.team2.kills;
    if (leftCountEl) leftCountEl.innerText = `${leftLiving} Tướng`;
    if (rightCountEl) rightCountEl.innerText = `${rightLiving} Tướng`;
  }

  updateLeaderboardUI() {
    let topLiker = null;
    let maxLikes = 0;
    for (const [name, count] of this.topLikers.entries()) {
      if (count > maxLikes) {
        maxLikes = count;
        topLiker = name;
      }
    }

    let topKiller = null;
    let maxKills = 0;
    for (const [name, count] of this.topKillers.entries()) {
      if (count > maxKills) {
        maxKills = count;
        topKiller = name;
      }
    }

    const likerEl = this.ui ? this.ui.topLiker : document.getElementById("topLikerName");
    const killerEl = this.ui ? this.ui.topKiller : document.getElementById("topKillerName");
    if (likerEl) likerEl.innerText = topLiker ? `${topLiker} (${maxLikes} tim)` : "Chưa có";
    if (killerEl) killerEl.innerText = topKiller ? `${topKiller} (${maxKills} hạ)` : "Chưa có";
  }

  update(dt, now) {
    if (this.isPaused) return;

    this.updateBotSimulation(now);

    // 1. Cập nhật các hình khối Diep.io trung lập (In-place compaction)
    let sWrite = 0;
    for (let i = 0; i < this.shapes.length; i++) {
      const s = this.shapes[i];
      s.update(dt, this.width, this.height);
      if (s.isAlive) {
        this.shapes[sWrite++] = s;
      } else {
        setTimeout(() => this.spawnRandomShape(), 3000 + Math.random() * 2000);
      }
    }
    this.shapes.length = sWrite;

    // 2. Phân loại đội hình bằng scratch arrays tái sử dụng (0 bytes garbage allocation)
    this.leftUnits.length = 0;
    this.rightUnits.length = 0;
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (u.isAlive) {
        if (u.team === "LEFT") this.leftUnits.push(u);
        else this.rightUnits.push(u);
      }
    }
    const leftUnits = this.leftUnits;
    const rightUnits = this.rightUnits;

    // 2. Cập nhật các tướng xe tăng
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (!u.isAlive) continue;
      const enemies = u.team === "LEFT" ? rightUnits : leftUnits;
      const allies = u.team === "LEFT" ? leftUnits : rightUnits;

      const bullet = u.update(dt, enemies, allies, this.width, this.height, this.shapes);
      if (Array.isArray(bullet)) this.bullets.push(...bullet);
      else if (bullet) this.bullets.push(bullet);
    }

    // 3. Cập nhật đạn pháo (In-place compaction siêu mượt, loại bỏ hoàn toàn array splice)
    let bWrite = 0;
    for (let i = 0; i < this.bullets.length; i++) {
      const b = this.bullets[i];
      const enemies = b.owner.team === "LEFT" ? rightUnits : leftUnits;
      b.update(dt, enemies, this.shapes);
      if (b.isAlive) {
        this.bullets[bWrite++] = b;
      }
    }
    this.bullets.length = bWrite;

    // 4. Cập nhật tên lửa
    let rWrite = 0;
    for (let i = 0; i < this.rockets.length; i++) {
      const r = this.rockets[i];
      const enemies = r.owner.team === "LEFT" ? rightUnits : leftUnits;
      r.update(dt, enemies);
      if (r.isAlive) {
        this.rockets[rWrite++] = r;
      }
    }
    this.rockets.length = rWrite;

    // 5. Cập nhật Laser
    let lWrite = 0;
    for (let i = 0; i < this.lasers.length; i++) {
      const l = this.lasers[i];
      const enemies = l.owner.team === "LEFT" ? rightUnits : leftUnits;
      l.update(dt, enemies);
      if (l.isAlive) {
        this.lasers[lWrite++] = l;
      }
    }
    this.lasers.length = lWrite;

    // 6. Cập nhật bom chùm
    let bmWrite = 0;
    for (let i = 0; i < this.bombs.length; i++) {
      const bm = this.bombs[i];
      const enemies = bm.owner.team === "LEFT" ? rightUnits : leftUnits;
      bm.update(dt, enemies);
      if (bm.isAlive) {
        this.bombs[bmWrite++] = bm;
      }
    }
    this.bombs.length = bmWrite;

    // 7. Cập nhật Siêu Nuke
    let nWrite = 0;
    for (let i = 0; i < this.nukes.length; i++) {
      const nk = this.nukes[i];
      const enemies = nk.owner.team === "LEFT" ? rightUnits : leftUnits;
      nk.update(dt, enemies);
      if (nk.isAlive) {
        this.nukes[nWrite++] = nk;
      }
    }
    this.nukes.length = nWrite;

    // 8. Thu dọn tướng đã ngã xuống
    let uWrite = 0;
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (u.isAlive) {
        this.units[uWrite++] = u;
      } else {
        if (u.team === "LEFT") this.scores.team2.kills++;
        else this.scores.team1.kills++;

        if (u.lastAttacker && u.lastAttacker.name) {
          const curKills = (this.topKillers.get(u.lastAttacker.name) || 0) + 1;
          this.topKillers.set(u.lastAttacker.name, curKills);
          this.leaderboardDirty = true;
        }

        this.statsDirty = true;
      }
    }
    this.units.length = uWrite;

    window.fxManager.update(dt);

    // Cập nhật DOM định kỳ mỗi 120ms (Chống lag reflow khi hàng nghìn event đổ về)
    this.lastDomFlush = this.lastDomFlush || 0;
    if (now - this.lastDomFlush >= 120) {
      this.lastDomFlush = now;
      if (this.statsDirty) {
        this.updateStatsUI();
        this.statsDirty = false;
      }
      if (this.leaderboardDirty) {
        this.updateLeaderboardUI();
        this.leaderboardDirty = false;
      }
    }

    // Bộ đo FPS chính xác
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

    const shake = window.fxManager.shakeOffset;
    ctx.translate(shake.x, shake.y);

    // Vẽ nền sàn đấu siêu tốc bằng pre-rendered canvas (1 lần blit, 0 CPU overhead)
    ctx.drawImage(this.bgCanvas, 0, 0, this.width, this.height);
    this.drawCenterLine(ctx);

    // Vẽ hình khối Diep.io (Yellow Square, Triangle, Pentagon, Alpha Boss)
    for (let i = 0; i < this.shapes.length; i++) this.shapes[i].draw(ctx);

    for (let i = 0; i < this.lasers.length; i++) this.lasers[i].draw(ctx);
    for (let i = 0; i < this.nukes.length; i++) this.nukes[i].draw(ctx);

    for (let i = 0; i < this.bombs.length; i++) this.bombs[i].draw(ctx);
    for (let i = 0; i < this.rockets.length; i++) this.rockets[i].draw(ctx);
    for (let i = 0; i < this.bullets.length; i++) this.bullets[i].draw(ctx);

    // Sắp xếp z-index không sinh rác bộ nhớ GC
    if (!this.sortedUnits) this.sortedUnits = [];
    this.sortedUnits.length = 0;
    for (let i = 0; i < this.units.length; i++) {
      if (this.units[i].isAlive) this.sortedUnits.push(this.units[i]);
    }
    this.sortedUnits.sort((a, b) => a.y - b.y);
    for (let i = 0; i < this.sortedUnits.length; i++) {
      this.sortedUnits[i].draw(ctx);
    }

    window.fxManager.draw(ctx);

    ctx.restore();
  }

  drawBattleGrid(ctx) {
    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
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

    // Vùng lãnh thổ phe dạng Light Mode tinh tế
    const leftGrad = ctx.createRadialGradient(0, this.height / 2, 0, 0, this.height / 2, this.width * 0.5);
    leftGrad.addColorStop(0, "rgba(2, 132, 199, 0.08)");
    leftGrad.addColorStop(1, "rgba(248, 250, 252, 0)");
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, this.width / 2, this.height);

    const rightGrad = ctx.createRadialGradient(this.width, this.height / 2, 0, this.width, this.height / 2, this.width * 0.5);
    rightGrad.addColorStop(0, "rgba(225, 29, 72, 0.08)");
    rightGrad.addColorStop(1, "rgba(248, 250, 252, 0)");
    ctx.fillStyle = rightGrad;
    ctx.fillRect(this.width / 2, 0, this.width / 2, this.height);

    ctx.restore();
  }

  drawCenterLine(ctx) {
    const midX = this.width / 2;
    ctx.save();

    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.4)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(midX, 60);
    ctx.lineTo(midX, this.height);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(midX, this.height / 2, 30, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = "bold 13px 'Inter', sans-serif";
    ctx.fillStyle = "#475569";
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

window.addEventListener("DOMContentLoaded", () => {
  window.tiktokGame = new TikTokWarfareGame();
});
