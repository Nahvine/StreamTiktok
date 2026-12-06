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
    this.turrets = []; // Tháp pháo tự hành triển khai (Tier C / Rose)
    this.crescentWaves = []; // Kiếm khí lưỡi liềm (Team Bracelet)
    this.swarms = []; // Bầy bay quấy rối & nuốt chửng (Tier B / Finger Heart)
    this.cloneArmies = []; // Quân đoàn nhân bản Clone (Tier B / Divine Fingers)
    this.groundSlams = []; // Sóng xung kích đập đất (Tier B / Sunglasses 199 Xu)
    this.flameBreaths = []; // Phun lửa + vũng cháy (Tier B / Corgi 299 Xu)
    this.staticZaps = []; // Tia điện tĩnh sắc sảo (Tier D / Free Comment Skill)
    this.shapes = []; // Hình khối farm điểm Diep.io (Yellow Squares, Triangles, Pentagons, Alpha)
    this.shapeIdCounter = 1;

    // Bộ nhớ tái sử dụng scratch arrays tránh garbage collection ở 120 FPS
    this.leftUnits = [];
    this.rightUnits = [];
    this.leftSwarms = [];
    this.rightSwarms = [];
    this.leftClones = [];
    this.rightClones = [];
    this.leftTurrets = [];
    this.rightTurrets = [];
    this.sortedUnits = [];
    this.zSortFrame = 0;
    this.statsDirty = true;
    this.leaderboardDirty = true;
    this.lastDomFlush = 0;
    this._pendingShapeSpawns = [];

    // Bảng lưu trữ tướng theo User ID & Username (Định danh kép O(1) tuyệt đối cho người xem)
    this.userUnits = new Map();
    this.userUnitsByName = new Map();

    // Bảng vinh danh trực tiếp (Live Leaderboard)
    this.topLikers = new Map(); // global: name -> count
    this.topLikersTeam1 = new Map(); // Blue team: name -> count
    this.topLikersTeam2 = new Map(); // Red team: name -> count
    this.topKillers = new Map(); // name -> count

    this.scores = {
      team1: { kills: 0, likes: 0, comments: 0, shares: 0, gifts: 0 },
      team2: { kills: 0, likes: 0, comments: 0, shares: 0, gifts: 0 }
    };

    // Đếm chính xác số lần bình luận "shield" theo từng phe (100 lần = Kích hoạt Khiên)
    this.teamShieldProgress = { LEFT: 0, RIGHT: 0 };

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

    // Chế độ chơi: "endless" (Vô tận) hoặc "timed" (Đấu 30 phút)
    this.gameMode = "endless";
    this.matchDurationMs = 30 * 60 * 1000; // 30 phút mặc định (1,800,000 ms)
    this.matchTimeRemaining = this.matchDurationMs;
    this.isMatchFinished = false;
    this.restartCountdown = 0;

    // Chế độ Clean Stream Mode (Shift + L)
    this.cleanStreamMode = false;

    // Spatial Partitioning Grid (Tối ưu hóa va chạm và phân tán 400+ đơn vị O(1))
    let GridClass = (typeof SpatialGrid !== "undefined") ? SpatialGrid : ((typeof window !== "undefined" && window.SpatialGrid) ? window.SpatialGrid : (typeof global !== "undefined" && global.SpatialGrid ? global.SpatialGrid : null));
    if (!GridClass && typeof require === "function") {
      try {
        const sgMod = require("./core/spatial-grid.js");
        GridClass = sgMod.SpatialGrid || sgMod;
      } catch (e) {
        try {
          const sgMod = require("./js/core/spatial-grid.js");
          GridClass = sgMod.SpatialGrid || sgMod;
        } catch (e2) {}
      }
    }
    this.spatialGrid = GridClass ? new GridClass(this.width || 2000, this.height || 1500, 120) : null;

    this.setupCanvas();
    this.setupEventListeners();
    this.setupWebSocket();
    this.setupLiveRoomSwitcher();
    this.setupInitialUnits();
    this.updateMatchHud();

    requestAnimationFrame((t) => this.loop(t));
  }

  setupCanvas() {
    this.bgCanvas = document.createElement("canvas");
    this.bgCtx = this.bgCanvas.getContext("2d");

    const resize = () => {
      this.screenWidth = window.innerWidth;
      this.screenHeight = window.innerHeight;
      this.mapScale = (this.config && this.config.mapScale) || 1.6;

      // Kích thước chiến trường mở rộng 1.6x rộng rãi
      this.width = Math.round(this.screenWidth * this.mapScale);
      this.height = Math.round(this.screenHeight * this.mapScale);
      if (this.spatialGrid) {
        this.spatialGrid.resize(this.width, this.height, 120);
      }

      // Độ phân giải hiển thị trên màn hình
      this.canvas.width = Math.round(this.screenWidth * this.dpr);
      this.canvas.height = Math.round(this.screenHeight * this.dpr);
      this.canvas.style.width = `${this.screenWidth}px`;
      this.canvas.style.height = `${this.screenHeight}px`;

      // Tỷ lệ thu phóng thế giới để vừa vặn khung nhìn
      this.viewScale = 1 / this.mapScale;

      // Pre-render nền tĩnh và lưới đấu lên offscreen canvas
      this.bgCanvas.width = Math.round(this.width * this.dpr);
      this.bgCanvas.height = Math.round(this.height * this.dpr);
      this.bgCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.renderStaticBackground();

      // Apply UI Scale từ config lên CSS custom property (scale HUD text)
      const uiScale = (this.config && this.config.uiScale) || 1.0;
      document.documentElement.style.setProperty('--ui-scale', String(uiScale));
    };
    window.addEventListener("resize", resize);
    resize();
  }

  // Thay đổi Map Scale runtime — thu phóng toàn bộ canvas (units, skills, shapes...)
  // Game logic không đổi: attackRange, collision, spawn zones vẫn hoạt động bình thường
  setMapScale(newScale) {
    if (!this.config) this.config = window.TikTokGameConfig || {};
    this.config.mapScale = Math.max(0.5, Math.min(2.0, newScale));
    this.mapScale = this.config.mapScale;
    window.dispatchEvent(new Event('resize'));
  }

  // Thay đổi UI HUD Scale runtime — scale font-size score, MVP, boss banner...
  setUiScale(newScale) {
    if (!this.config) this.config = window.TikTokGameConfig || {};
    this.config.uiScale = Math.max(0.5, Math.min(2.5, newScale));
    document.documentElement.style.setProperty('--ui-scale', String(this.config.uiScale));
  }

  // Pre-render sàn đấu: Phong cách Clean Grid kinh điển (Nền sáng ngọc trai, đường lưới 54px căn chuẩn tâm đối xứng)
  renderStaticBackground() {
    const ctx = this.bgCtx;
    ctx.save();
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    ctx.lineWidth = 1;
    const gridSize = 54;
    const midX = this.width * 0.5;
    const midY = this.height * 0.5;

    ctx.beginPath();
    // Đường lưới dọc căn chuẩn tâm ra 2 phía (trùng khớp hoàn hảo với vạch chia sân)
    for (let x = midX; x <= this.width + gridSize; x += gridSize) {
      ctx.moveTo(Math.round(x) + 0.5, 0);
      ctx.lineTo(Math.round(x) + 0.5, this.height);
    }
    for (let x = midX - gridSize; x >= -gridSize; x -= gridSize) {
      ctx.moveTo(Math.round(x) + 0.5, 0);
      ctx.lineTo(Math.round(x) + 0.5, this.height);
    }
    // Đường lưới ngang căn chuẩn tâm
    for (let y = midY; y <= this.height + gridSize; y += gridSize) {
      ctx.moveTo(0, Math.round(y) + 0.5);
      ctx.lineTo(this.width, Math.round(y) + 0.5);
    }
    for (let y = midY - gridSize; y >= -gridSize; y -= gridSize) {
      ctx.moveTo(0, Math.round(y) + 0.5);
      ctx.lineTo(this.width, Math.round(y) + 0.5);
    }
    ctx.stroke();

    // Vùng lãnh thổ phe dạng gradient dịu mắt
    const leftGrad = ctx.createRadialGradient(0, this.height * 0.5, 0, 0, this.height * 0.5, this.width * 0.5);
    leftGrad.addColorStop(0, "rgba(2, 132, 199, 0.08)");
    leftGrad.addColorStop(1, "rgba(248, 250, 252, 0)");
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, this.width * 0.5, this.height);

    const rightGrad = ctx.createRadialGradient(this.width, this.height * 0.5, 0, this.width, this.height * 0.5, this.width * 0.5);
    rightGrad.addColorStop(0, "rgba(225, 29, 72, 0.08)");
    rightGrad.addColorStop(1, "rgba(248, 250, 252, 0)");
    ctx.fillStyle = rightGrad;
    ctx.fillRect(this.width * 0.5, 0, this.width * 0.5, this.height);

    ctx.restore();
  }

  // Khởi tạo ban đầu trống không (Zero Units, Zero Shapes) theo đúng yêu cầu
  setupInitialUnits() {
    this.units = [];
    this.shapes = [];
    this.bullets = [];
    this.rockets = [];
    this.lasers = [];
    this.bombs = [];
    this.nukes = [];
    this.turrets = [];
    this.crescentWaves = [];
    this.userUnits.clear();
    this.userUnitsByName.clear();
    this.topLikers.clear();
    this.topLikersTeam1.clear();
    this.topLikersTeam2.clear();
    this.topKillers.clear();
    this.activeTitanBoss = null;
    this.statsDirty = true;
    this.leaderboardDirty = true;
  }

  // Khởi tạo các hình khối Diep.io ban đầu ở khu vực trung lập (Không đè lên nhau)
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

  getShapeRadius(type) {
    if (type === "alpha") return 65;
    if (type === "pentagon") return 26;
    if (type === "triangle") return 18;
    return 14; // square
  }

  spawnShapeOfType(type) {
    const minX = this.width * 0.35;
    const maxX = this.width * 0.65;
    const minY = 100;
    const maxY = this.height - 100;
    const targetRadius = this.getShapeRadius(type);

    let bestX = minX + Math.random() * (maxX - minX);
    let bestY = minY + Math.random() * (maxY - minY);

    // Thử tối đa 25 lần để tìm vị trí ngẫu nhiên không bị đè lên khối khác
    for (let attempt = 0; attempt < 25; attempt++) {
      const testX = minX + Math.random() * (maxX - minX);
      const testY = minY + Math.random() * (maxY - minY);

      const hasOverlap = this.shapes.some(s => {
        if (!s || !s.isAlive) return false;
        const dx = s.x - testX;
        const dy = s.y - testY;
        const minDist = (s.radius || 20) + targetRadius + 16;
        return (dx * dx + dy * dy) < (minDist * minDist);
      });

      if (!hasOverlap) {
        bestX = testX;
        bestY = testY;
        break;
      }
    }

    this.shapes.push(new PolygonShape(this.shapeIdCounter++, type, bestX, bestY));
  }

  spawnRandomShape() {
    if (this.units.length === 0 || this.shapes.length >= 24) return;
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
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (u.isAlive && u.team === team) {
        u.applyShield(2200, 8000);
        u.heal(1800);
      }
    }
    const teamName = team === "LEFT" ? this.config.team1.name : this.config.team2.name;
    const teamColor = team === "LEFT" ? "#0284c7" : "#e11d48";
    this.triggerMegaBanner(`👑 ${killer.name} (${teamName}) DEFEATED ALPHA PENTAGON! TEAM RECEIVED MEGA BUFF!`);
    this.pushNotification(`${teamName} defeated Alpha Pentagon! Received Aegis Shield + Heal!`, teamColor);
    window.soundEngine.playMegaNuke();

    // Hồi sinh Đại Trùm sau 30 giây (Đảm bảo không tạo đè nếu đang có Alpha)
    setTimeout(() => {
      const hasAlpha = this.shapes.some(s => s.isAlpha && s.isAlive);
      if (!hasAlpha) {
        // Đẩy các khối nhỏ xung quanh ra để nhường chỗ trung tâm
        const centerX = this.width * 0.5;
        const centerY = this.height * 0.5;
        const alphaRadius = 65;

        for (let s of this.shapes) {
          if (s && s.isAlive) {
            const dx = s.x - centerX;
            const dy = s.y - centerY;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            if (dist < alphaRadius + (s.radius || 20) + 16) {
              const pushFactor = (alphaRadius + (s.radius || 20) + 20) / dist;
              s.x = centerX + dx * pushFactor;
              s.y = centerY + dy * pushFactor;
            }
          }
        }

        this.shapes.push(new PolygonShape(this.shapeIdCounter++, "alpha", centerX, centerY));
        this.pushNotification(`👑 Alpha Pentagon has respawned in the center!`, "#a855f7");
      }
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

  updateConnectionStatusBadge(connected, username = null, error = null) {
    const badge = document.getElementById("connectionStatusBadge");
    const userLabel = document.getElementById("liveUsernameLabel");
    const statusLabel = document.getElementById("liveStatusLabel");
    const quickInput = document.getElementById("quickTiktokInput");
    const quickStatus = document.getElementById("quickSwitchStatus");
    if (!badge) return;

    if (connected) {
      badge.className = "conn-badge online";
      badge.title = `Connected to @${username || "TikTok Live"}. Click to switch live room.`;
      if (statusLabel) statusLabel.innerText = "Live:";
      if (userLabel) userLabel.innerText = username ? `@${username}` : "TikTok Live";
      if (quickInput && username) quickInput.value = username;
      if (quickStatus) {
        quickStatus.className = "popover-status success";
        quickStatus.innerText = `● Connected: @${username || ""}`;
      }
    } else {
      badge.className = "conn-badge offline";
      badge.title = error ? `Error: ${error}. Click to switch live room.` : "Not connected to live stream. Click to connect.";
      if (statusLabel) statusLabel.innerText = "Waiting:";
      if (userLabel) userLabel.innerText = username ? `@${username}` : "node bridge.js";
      if (quickStatus) {
        quickStatus.className = error ? "popover-status error" : "popover-status info";
        quickStatus.innerText = error ? `Error: ${error}` : "Not connected to live stream";
      }
    }
  }

  setupLiveRoomSwitcher() {
    const badge = document.getElementById("connectionStatusBadge");
    const popover = document.getElementById("liveSwitchPopover");
    const closeBtn = document.getElementById("closeLiveSwitchBtn");
    const submitBtn = document.getElementById("quickSwitchSubmitBtn");
    const input = document.getElementById("quickTiktokInput");
    const statusMsg = document.getElementById("quickSwitchStatus");

    if (!badge || !popover) return;

    const togglePopover = (open = null) => {
      const willOpen = open !== null ? open : popover.classList.contains("hidden");
      if (willOpen) {
        popover.classList.remove("hidden");
        if (input) {
          input.focus();
          input.select();
        }
      } else {
        popover.classList.add("hidden");
      }
    };

    badge.addEventListener("click", (e) => {
      e.stopPropagation();
      togglePopover();
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        togglePopover(false);
      });
    }

    popover.addEventListener("click", (e) => {
      e.stopPropagation();
    });

    document.addEventListener("click", (e) => {
      if (!popover.classList.contains("hidden") && !e.target.closest("#liveRoomContainer")) {
        togglePopover(false);
      }
    });

    const doSwitch = () => {
      if (!input) return;
      const raw = input.value.trim();
      let cleanUser = "";
      const atMatch = raw.match(/@([a-zA-Z0-9_.-]+)/);
      if (atMatch) {
        cleanUser = atMatch[1];
      } else {
        cleanUser = raw
          .replace(/^https?:\/\//i, "")
          .replace(/^(?:www\.|live\.)?tiktok\.com\//i, "")
          .replace(/^@/, "")
          .split("/")[0]
          .split("?")[0]
          .split("#")[0]
          .trim();
      }

      if (!cleanUser) {
        if (statusMsg) {
          statusMsg.className = "popover-status error";
          statusMsg.innerText = "Please enter a valid TikTok username or link!";
        }
        return;
      }

      if (statusMsg) {
        statusMsg.className = "popover-status info";
        statusMsg.innerText = `Connecting to @${cleanUser}...`;
      }
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = "Connecting...";
      }

      this.pushNotification(`Connecting to TikTok Live of @${cleanUser}...`, "#0284c7");

      fetch(`http://localhost:8879/api/connect?user=${encodeURIComponent(cleanUser)}`)
        .then(async res => {
          const data = await res.json().catch(() => ({}));
          if (!res.ok || data.status === "error") {
            throw new Error(data.message || `Failed to connect (${res.status})`);
          }
          return data;
        })
        .then(data => {
          this.pushNotification(`Connected to TikTok Live: @${data.user || cleanUser}`, "#10b981");
          if (statusMsg) {
            statusMsg.className = "popover-status success";
            statusMsg.innerText = `Connected: @${data.user || cleanUser}`;
          }
          setTimeout(() => {
            togglePopover(false);
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.innerText = "Switch to This Live";
            }
          }, 1000);
        })
        .catch(err => {
          console.error("Live switch error:", err);
          const errMsg = err.message || "Failed to connect";
          const isBridgeDown = errMsg.includes("Failed to fetch") || errMsg.includes("NetworkError");
          const displayErr = isBridgeDown
            ? "Error: bridge.js is not running!"
            : `Error: ${errMsg}`;
          if (statusMsg) {
            statusMsg.className = "popover-status error";
            statusMsg.innerText = displayErr;
          }
          this.pushNotification(displayErr, "#e11d48");
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerText = "Retry";
          }
        });
    };

    if (submitBtn) {
      submitBtn.addEventListener("click", doSwitch);
    }
    if (input) {
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          doSwitch();
        } else if (e.key === "Escape") {
          togglePopover(false);
        }
      });
    }
  }

  // Xử lý sự kiện gửi về từ TikTok Live thật
  handleIncomingTikTokEvent(data) {
    if (data.type === "status") {
      this.tiktokUser = data.username;
      this.updateConnectionStatusBadge(data.connected, data.username, data.error);
      if (data.connected) {
        this.pushNotification(`Connected to TikTok Live: @${data.username}`, "#10b981");
      } else if (data.error) {
        this.pushNotification(`TikTok Live error (@${data.username}): ${data.error}`, "#e11d48");
      }
      return;
    }

    const user = data.user;
    if (!user || !user.id) return;

    // 1. Tìm chính xác tướng của người chơi: tra cứu O(1) kép qua User ID & Username
    let unit = this.userUnits.get(user.id);
    if (!unit || !unit.isAlive) {
      unit = this.userUnitsByName.get(user.name);
    }

    if (unit && unit.isAlive) {
      // Đồng bộ nhanh cả 2 bảng tra cứu O(1)
      this.userUnits.set(user.id, unit);
      this.userUnitsByName.set(user.name, unit);
      if (!unit.userId) unit.userId = user.id;
    } else {
      unit = null;
    }

    // 2. Tự động sinh tướng tham gia game NGAY LẬP TỨC cho người xem khi có BẤT KỲ tương tác nào (comment, like, gift, share, follow)
    if (!unit) {
      unit = this.smartSpawn(user.name, user.avatar);
      if (unit) {
        unit.userId = user.id;
        this.userUnits.set(user.id, unit);
        this.userUnitsByName.set(user.name, unit);
        if (window.fxManager) {
          window.fxManager.spawnText(unit.x, unit.y - 35, `🎮 ${user.name} JOINED!`, unit.color, 14, true);
        }
      }
    }

    if (data.type === "comment") {
      // Hiển thị bong bóng chat trên đầu tướng và xử lý lệnh tiến hóa / điều khiển
      if (unit && unit.isAlive && (unit.name === user.name || unit.userId === user.id)) {
        this.handleUserComment(unit, data.text);
      } else {
        // Fallback hiển thị chat toàn màn hình
        const commentTeam = "ALL";
        this.pushNotification(`💬 [${user.name}]: ${data.text}`, "#38bdf8");
        if (window.fxManager && window.fxManager.spawnText) {
          const spawnX = Math.random() * (this.width - 240) + 120;
          const spawnY = Math.random() * 60 + 120;
          window.fxManager.spawnText(spawnX, spawnY, `💬 ${user.name}: ${data.text}`, "#38bdf8", 14, false);
        }
      }
    } else if (data.type === "like") {
      // Tướng chính chủ bắn đạn thả tim ngay lập tức
      if (unit && unit.isAlive) {
        this.triggerUnitLikesBatch(unit, data.count || 1);
      } else {
        const totalAlive = this.leftUnits.length + this.rightUnits.length;
        if (totalAlive > 0) {
          const randIdx = Math.floor(Math.random() * totalAlive);
          const shooterUnit = randIdx < this.leftUnits.length ? this.leftUnits[randIdx] : this.rightUnits[randIdx - this.leftUnits.length];
          if (shooterUnit) {
            this.triggerUnitLikesBatch(shooterUnit, data.count || 1);
          }
        }
      }
    } else if (data.type === "gift") {
      // Tướng chính chủ xuất chiêu quà tặng ngay lập tức
      if (unit && unit.isAlive) {
        this.handleUserGift(unit, data);
      } else {
        const totalAlive = this.leftUnits.length + this.rightUnits.length;
        if (totalAlive > 0) {
          const randIdx = Math.floor(Math.random() * totalAlive);
          const donorUnit = randIdx < this.leftUnits.length ? this.leftUnits[randIdx] : this.rightUnits[randIdx - this.leftUnits.length];
          if (donorUnit) {
            this.handleUserGift(donorUnit, data);
          }
        }
      }
    } else if (data.type === "share") {
      if (unit && unit.isAlive) {
        this.triggerTeamShare(unit.team, unit);
      } else {
        this.triggerTeamShare(Math.random() < 0.5 ? "LEFT" : "RIGHT");
      }
    } else if (data.type === "follow") {
      if (unit && unit.isAlive) {
        this.triggerRocketBarrageFromUnit(unit, "Follow Stream");
      } else {
        this.triggerTeamGift(Math.random() < 0.5 ? "LEFT" : "RIGHT", 4, "Follow Stream");
      }
    }
  }

  // Điều khiển người xem qua bình luận (up, down, left, right, chọn Class tiến hóa, bắn...)
  handleUserComment(unit, rawText) {
    if (!unit) return;
    const text = (rawText || "").toString().trim().toLowerCase();
    const team = unit.team;
    if (team === "LEFT") this.scores.team1.comments++;
    else this.scores.team2.comments++;

    // 1. Kiểm tra lệnh TIẾN HÓA CLASS NGHỀ NGHIỆP bằng comment chính chủ (hỗ trợ cả chữ hoa, chữ thường và không dấu)
    if (unit.isAlive && !unit.isTitanBoss) {
      // 1A. Tiến hóa Tier 3 & Kỹ năng chủ động cho Striker (Lv 45+)
      if (unit.classType === "striker") {
        const hasGatlingKeyword = ["gatling", "gatling gunner", "sung 6 nong", "súng 6 nòng", "lien xa", "liên xạ", "bao lua", "bão lửa"].some(k => text.includes(k));
        const hasBladeKeyword = ["blade", "blade skirmisher", "song kiem", "song kiếm", "dot kich", "đột kích", "chém"].some(k => text.includes(k));

        // Kiểm tra xung đột: nếu comment chứa cả 2 từ khóa gatling và blade
        if (hasGatlingKeyword && hasBladeKeyword) {
          window.fxManager?.triggerShake(10, 350);
          window.fxManager?.spawnSpeechBubble(unit, "❌ Lỗi: Chỉ được chọn 1 nhánh!");
          return;
        }

        if (unit.canEvolveToTier3 && !unit.tier3Branch) {
          if (hasGatlingKeyword) {
            unit.evolveToBranch("gatling_gunner");
            window.fxManager.spawnSpeechBubble(unit, "Evolved to Gatling Gunner!");
            this.statsDirty = true;
            return;
          }
          if (hasBladeKeyword) {
            unit.evolveToBranch("blade_skirmisher");
            window.fxManager.spawnSpeechBubble(unit, "Evolved to Blade Skirmisher!");
            this.statsDirty = true;
            return;
          }
        }

        // Kích hoạt Active / Ultimate cho Sub-branch
        if (unit.tier3Branch === "gatling_gunner" && window.GatlingGunner) {
          if (["overdrive", "speed", "turbo", "xadan", "cuong no", "cuồng nộ"].some(k => text.includes(k))) {
            const ok = window.GatlingGunner.triggerOverdrive(unit);
            if (ok) window.fxManager.spawnSpeechBubble(unit, "⚡ Overdrive!");
            this.statsDirty = true;
            return;
          }
          if (["ultimate", "ult", "muadan", "mưa đạn", "bao dan", "bão đạn"].some(k => text.includes(k))) {
            const ok = window.GatlingGunner.triggerUltimate(unit);
            if (ok) window.fxManager.spawnSpeechBubble(unit, "🔥 Mưa Đạn Tổng Lực!");
            this.statsDirty = true;
            return;
          }
        } else if (unit.tier3Branch === "blade_skirmisher" && window.BladeSkirmisher) {
          if (["dash", "ne", "né", "lao", "luot", "lướt"].some(k => text.includes(k))) {
            const ok = window.BladeSkirmisher.triggerStrafeDash(unit);
            if (ok) window.fxManager.spawnSpeechBubble(unit, "💨 Strafe Dash!");
            this.statsDirty = true;
            return;
          }
          if (["ultimate", "ult", "xutram", "xử trảm", "tram", "trảm"].some(k => text.includes(k))) {
            const enemies = unit.team === "LEFT" ? this.unitsRight : this.unitsLeft;
            const ok = window.BladeSkirmisher.triggerUltimate(unit, enemies, this);
            if (ok) window.fxManager.spawnSpeechBubble(unit, "🗡️ Xử Trảm!");
            this.statsDirty = true;
            return;
          }
        }
      }

      // 1B. Tiến hóa Tier 2 (Lv 15+)
      const isClassCmd = [
        "1", "tank", "tanker", "do don", "đỡ đòn", "giap", "giáp",
        "2", "sniper", "ban tia", "bắn tỉa", "ngam", "ngắm", "xa",
        "3", "sp", "buff", "support", "hoi mau", "hồi máu", "heal", "tro thu", "trợ thủ",
        "4", "destroyer", "phao", "pháo", "cannon", "dai bac", "đại bác", "boc pha", "bộc phá",
        "5", "striker", "twin", "fast", "xadan", "xả đạn", "lien thanh", "liên thanh", "double", "2 nong", "2 nòng", "song nong", "song nòng"
      ].includes(text);

      if (isClassCmd) {
        if (unit.classType !== "basic") {
          window.fxManager.spawnSpeechBubble(unit, `Class: [${unit.getClassName()}]`);
          return;
        }
        if (!unit.canEvolve && unit.level < 15) {
          window.fxManager.spawnSpeechBubble(unit, "Requires Lv.15 to evolve");
          return;
        }

        if (["1", "tank", "tanker", "do don", "đỡ đòn", "giap", "giáp"].includes(text)) {
          unit.evolveToClass("tanker");
          window.fxManager.spawnSpeechBubble(unit, "Evolved to Tanker!");
          this.statsDirty = true;
          return;
        }
        if (["2", "sniper", "ban tia", "bắn tỉa", "ngam", "ngắm", "xa"].includes(text)) {
          unit.evolveToClass("sniper");
          window.fxManager.spawnSpeechBubble(unit, "Evolved to Sniper!");
          this.statsDirty = true;
          return;
        }
        if (["3", "sp", "buff", "support", "hoi mau", "hồi máu", "heal", "tro thu", "trợ thủ"].includes(text)) {
          unit.evolveToClass("support");
          window.fxManager.spawnSpeechBubble(unit, "Evolved to Support!");
          this.statsDirty = true;
          return;
        }
        if (["4", "destroyer", "phao", "pháo", "cannon", "dai bac", "đại bác", "boc pha", "bộc phá"].includes(text)) {
          unit.evolveToClass("destroyer");
          window.fxManager.spawnSpeechBubble(unit, "Evolved to Destroyer!");
          this.statsDirty = true;
          return;
        }
        if (["5", "striker", "twin", "fast", "xadan", "xả đạn", "lien thanh", "liên thanh", "double", "2 nong", "2 nòng", "song nong", "song nòng"].includes(text)) {
          unit.evolveToClass("striker");
          window.fxManager.spawnSpeechBubble(unit, "Evolved to Striker!");
          this.statsDirty = true;
          return;
        }
      }
    }

    // 2. Lệnh tích lũy KHIÊN ĐỒNG ĐỘI (Team Shield): đếm chính xác từng comment "shield" theo phe
    if (text === "shield" || text === "khien" || text === "khiên" || text.includes("shield") || text.includes("khiên") || text.includes("khien")) {
      if (!this.teamShieldProgress) this.teamShieldProgress = { LEFT: 0, RIGHT: 0 };
      this.teamShieldProgress[team] = (this.teamShieldProgress[team] || 0) + 1;
      const curCount = this.teamShieldProgress[team];
      window.fxManager.spawnSpeechBubble(unit, `🛡️ Shield (${curCount}/100)`);
      if (curCount >= 100) {
        this.teamShieldProgress[team] -= 100;
        this.triggerTeamShieldFromComments(team);
      }
      this.statsDirty = true;
      return;
    }

    // 4. Kỹ năng bình luận miễn phí Tier D: Tia Điện Tĩnh (Static Zap) — Chỉ kích hoạt bằng đúng lệnh "electric"
    if (text === "electric") {
      this.triggerStaticZapFromUnit(unit);
      window.fxManager.spawnSpeechBubble(unit, "⚡ Electric Zap!");
      this.statsDirty = true;
      return;
    }

    // 5. Lệnh di chuyển: hiển thị thông báo chiến đấu nhanh dạng Free Fire (0.5s), không hiện bong bóng thoại
    if (text === "up" || text === "len" || text === "lên" || text === "w") {
      unit.moveStep("up");
    } else if (text === "down" || text === "xuong" || text === "xuống" || text === "s") {
      unit.moveStep("down");
    } else if (text === "left" || text === "trai" || text === "trái" || text === "a") {
      unit.moveStep("left");
    } else if (text === "right" || text === "phai" || text === "phải" || text === "d") {
      unit.moveStep("right");
    } else if (text.includes("ban") || text.includes("bắn") || text.includes("fire")) {
      this.triggerUnitLikesBatch(unit, 1);
      window.fxManager.spawnSpeechBubble(unit, rawText);
    } else {
      // Nếu không phải bình luận di chuyển thì vẫn hiện bong bóng thoại để giao lưu trò chuyện
      window.fxManager.spawnSpeechBubble(unit, rawText);
    }

    this.statsDirty = true;
  }

  // Kỹ năng Tier D / Free Comment: Tia Điện Tĩnh (Static Zap)
  triggerStaticZapFromUnit(unit) {
    if (!unit || !unit.isAlive) return;
    const startX = unit.x + Math.cos(unit.turretAngle) * (unit.radius * 0.9);
    const startY = unit.y + Math.sin(unit.turretAngle) * (unit.radius * 0.9);
    const zap = new StaticZap(startX, startY, unit, 115);
    this.staticZaps.push(zap);
  }

  // Đồng bộ hóa tim thời gian thực: Bắn đúng số viên tap thật, tự động điều tiết nhịp mượt mà
  triggerUnitLikesBatch(unit, count = 1) {
    if (!unit || !unit.isAlive) return;

    if (unit.team === "LEFT") this.scores.team1.likes += count;
    else this.scores.team2.likes += count;

    // Ghi nhận bảng xếp hạng Vua Thả Tim (toàn cục & phân tách từng phe)
    const curLikes = (this.topLikers.get(unit.name) || 0) + count;
    this.topLikers.set(unit.name, curLikes);

    if (unit.team === "LEFT") {
      const curLeft = (this.topLikersTeam1.get(unit.name) || 0) + count;
      this.topLikersTeam1.set(unit.name, curLeft);
    } else {
      const curRight = (this.topLikersTeam2.get(unit.name) || 0) + count;
      this.topLikersTeam2.set(unit.name, curRight);
    }
    this.leaderboardDirty = true;

    // TÍCH LŨY 100 LIKE -> KÍCH HOẠT DONUT SATELLITE LASER
    unit.likesProgressForDonut = (unit.likesProgressForDonut || 0) + count;
    while (unit.likesProgressForDonut >= 100) {
      unit.likesProgressForDonut -= 100;
      this.triggerDonutFromUnit(unit, "100 Likes Combo (Donut Laser)");
    }

    // 1 Like = 1 Fire Cannon: Bắn đạn pháo chiến đấu về phía kẻ địch trước mặt
    const enemies = unit.team === "LEFT" ? this.rightUnits : this.leftUnits;
    const enemyClones = unit.team === "LEFT" ? this.rightClones : this.leftClones;
    const enemySwarms = unit.team === "LEFT" ? this.rightSwarms : this.leftSwarms;
    const { target: bestTarget } = unit._findBestTarget(enemies, enemyClones, enemySwarms, this.shapes);
    let target = bestTarget;
    if (!target) {
      target = {
        x: unit.x + Math.cos(unit.turretAngle) * 500,
        y: unit.y + Math.sin(unit.turretAngle) * 500,
        radius: 12,
        isAlive: true
      };
    }

    // Bắn phát đầu tiên ngay lập tức (phát ra âm thanh playShoot tiếng pháo Diep.io)
    const now = Date.now();
    unit.lastLikeFireTime = now;
    unit.lastLikeActivityTime = now;
    const firstBullet = unit.manualFire(target);
    if (Array.isArray(firstBullet)) {
      for (let bIdx = 0; bIdx < firstBullet.length; bIdx++) this.bullets.push(firstBullet[bIdx]);
    } else if (firstBullet) {
      this.bullets.push(firstBullet);
    }

    // Nếu like nhiều hơn 1 (combo spam), xếp vào hàng đợi likeQueue để xả tiếp nhịp nhàng
    if (count > 1) {
      unit.likeQueue = (unit.likeQueue || 0) + (count - 1);
    }

    // Hiệu ứng tim bay bồng bềnh nảy bật hiện đại (3D Glassmorphic Heart)
    if (window.fxManager && window.fxManager.spawnFloatingHeart) {
      const heartsToSpawn = Math.min(count, 3);
      for (let i = 0; i < heartsToSpawn; i++) {
        setTimeout(() => {
          if (unit.isAlive) {
            window.fxManager.spawnFloatingHeart(unit.x + (Math.random() - 0.5) * 20, unit.y - unit.radius, unit.team);
          }
        }, i * 85);
      }
    }

    this.statsDirty = true;
  }

  handleUserGift(unit, data) {
    const giftName = data.giftName || "Gift";
    const diamonds = data.diamondCount || 1;
    const rawRepeatCount = data.giftCount || data.repeatCount || data.count || 1;

    // Tính toán số lượng quà thực tế (loại bỏ lỗi lũy kế combo streak của TikTok)
    let count = rawRepeatCount;
    const userId = (data.user && data.user.id) || (unit && (unit.userId || unit.name)) || "anonymous";
    const trackerKey = `${userId}_${giftName}`;
    const now = Date.now();

    if (!this.giftComboTracker) {
      this.giftComboTracker = new Map();
    }
    const lastRecord = this.giftComboTracker.get(trackerKey);

    if (lastRecord && (now - lastRecord.timestamp < 6000) && rawRepeatCount > lastRecord.repeatCount) {
      // Đang trong combo streak liên tục: chỉ lấy phần chênh lệch tăng thêm (delta)
      count = rawRepeatCount - lastRecord.repeatCount;
      this.giftComboTracker.set(trackerKey, { repeatCount: rawRepeatCount, timestamp: now });
    } else {
      // Combo mới hoặc quà tặng đơn lẻ
      count = rawRepeatCount;
      this.giftComboTracker.set(trackerKey, { repeatCount: rawRepeatCount, timestamp: now });
    }

    if (count <= 0) return;

    let tier = 1;
    if (diamonds >= 1000) tier = 4;
    else if (diamonds >= 100) tier = 3;
    else if (diamonds >= 10) tier = 2;
    else tier = 1;

    this.triggerGiftFromUnit(unit, tier, giftName, count);
  }

  triggerGiftFromUnit(unit, tier, giftName = "Gift", count = 1) {
    const gLower = (giftName || "").toLowerCase();
    if (gLower.includes("bracelet") || gLower.includes("vòng tay")) {
      this.triggerCrescentWaveFromUnit(unit, giftName);
      return;
    }
    if (gLower.includes("perfume") || gLower.includes("nước hoa") || gLower.includes("nuoc hoa") || gLower.includes("finger heart") || gLower.includes("fingerheart") || gLower.includes("bắn tim") || gLower.includes("thả tim") || gLower === "heart") {
      this.triggerSwarmFromUnit(unit, giftName);
      return;
    }
    if (gLower.includes("hand heart") || gLower.includes("handheart") || gLower.includes("tim tay") || gLower.includes("divine finger") || gLower.includes("divinefinger") || gLower.includes("ngón tay thần") || gLower.includes("ngon tay than") || gLower.includes("clone army") || gLower === "clone") {
      this.triggerCloneArmyFromUnit(unit, giftName);
      return;
    }
    if (gLower.includes("sunglasses") || gLower.includes("kính râm") || gLower.includes("kinh ram") || gLower.includes("kính mát") || gLower.includes("kinh mat") || gLower.includes("ground slam") || gLower.includes("đập đất") || gLower.includes("dap dat")) {
      this.triggerGroundSlamFromUnit(unit, giftName);
      return;
    }
    if (gLower.includes("corgi") || gLower.includes("phun lửa") || gLower.includes("phun lua") || gLower.includes("flame breath") || gLower.includes("fire breath") || gLower.includes("vũng cháy") || gLower.includes("vung chay") || gLower === "299") {
      this.triggerFlameBreathFromUnit(unit, giftName);
      return;
    }
    if (gLower.includes("money gun") || gLower.includes("moneygun") || gLower.includes("súng tiền") || gLower.includes("sung tien")) {
      this.triggerMoneyGunFromUnit(unit, giftName);
      return;
    }
    if (gLower.includes("donut") || gLower.includes("bánh rán") || gLower.includes("banh ran")) {
      this.triggerDonutFromUnit(unit, giftName);
      return;
    }
    if (gLower.includes("rocket") || gLower.includes("tên lửa") || gLower.includes("ten lua") || gLower.includes("pháo hoa") || gLower.includes("phao hoa") || gLower.includes("missile")) {
      this.triggerRocketBarrageFromUnit(unit, giftName);
      return;
    }

    if (tier === 1) {
      this.triggerSentryTurretFromUnit(unit, giftName, count);
    } else if (tier === 2) {
      this.triggerDonutFromUnit(unit, giftName);
    } else if (tier === 3) {
      this.triggerMoneyGunFromUnit(unit, giftName);
    } else if (tier === 4) {
      this.triggerRocketBarrageFromUnit(unit, giftName);
    }
  }

  // Quà tặng Tier 1: Rose Sentry Turret (Hỗ trợ tích lũy tuyến tính +10s/hoa & Tăng tốc độ bắn cho cả 2 máy)
  triggerSentryTurretFromUnit(unit, giftName = "Rose", count = 1) {
    if (!unit || !unit.isAlive) return;
    const team = unit.team;
    if (team === "LEFT") this.scores.team1.gifts += count;
    else this.scores.team2.gifts += count;

    if (unit.triggerCastAnimation) {
      unit.triggerCastAnimation("rose", unit.color || "#00d2ff", 1000, unit.name, unit.avatar);
    }
    if (window.fxManager && window.fxManager.triggerShake) {
      window.fxManager.triggerShake(2.5, 120);
    }

    // Đếm số lượng máy đang hoạt động của unit / team này (Tối đa 2 máy)
    const myTurrets = this.turrets.filter(t => t && t.isAlive && (t.owner === unit || t.team === team));
    const isLeft = team === "LEFT";
    const spawnDistX = isLeft ? 85 : -85;

    if (myTurrets.length >= 2) {
      // Đã có đủ 2 máy trên sân -> Càng tặng thêm càng buff thêm tốc độ bắn và thêm 10s cho CẢ 2 MÁY
      for (let i = 0; i < myTurrets.length; i++) {
        myTurrets[i].addRoseBuff(count, this.bullets);
      }
      // Hiệu ứng thông báo nhỏ gọn trên người chơi bằng tiếng Anh (kéo dài 3s)
      if (window.fxManager && window.fxManager.spawnBuffNotification) {
        window.fxManager.spawnBuffNotification(unit, `⚡ +${count * 10}s DURATION & +ATK SPEED!`, unit.color, 3000);
      }
      this.showTopGiftAnnouncement(unit.name, `${giftName} x${count}`, `Dual Sentries Buffed (+${count * 10}s & +ATK SPD)`, 1, unit.avatar);
      this.statsDirty = true;
      return;
    }

    if (myTurrets.length === 1) {
      // Đang có 1 máy -> Tạo máy thứ 2 ở cánh đối diện (trên hoặc dưới) không bị đè lên nhau
      const firstY = myTurrets[0].y;
      const targetOffsetY = firstY < unit.y ? 55 : -55;
      const deployX = Math.max(90, Math.min(this.width - 90, unit.x + spawnDistX));
      const deployY = Math.max(70, Math.min(this.height - 70, unit.y + targetOffsetY));
      const newTurret = new SentryTurret(deployX, deployY, unit.team, unit, this.config);
      this.turrets.push(newTurret);

      // Nếu tặng nhiều hơn 1 hoa, các bông hoa còn lại dồn buff cho cả 2 máy
      if (count > 1) {
        const extra = count - 1;
        myTurrets[0].addRoseBuff(extra, this.bullets);
        newTurret.addRoseBuff(extra, this.bullets);
        if (window.fxManager && window.fxManager.spawnBuffNotification) {
          window.fxManager.spawnBuffNotification(unit, `⚡ +${extra * 10}s DURATION & +ATK SPEED!`, unit.color, 3000);
        }
      }

      this._playTurretDeployFX(deployX, deployY, unit, count, giftName);
      return;
    }

    // Chưa có máy nào -> Tạo máy đầu tiên (Cánh trên: -55px)
    const deployX = Math.max(90, Math.min(this.width - 90, unit.x + spawnDistX));
    const deployY = Math.max(70, Math.min(this.height - 70, unit.y - 55));
    const firstTurret = new SentryTurret(deployX, deployY, unit.team, unit, this.config);
    this.turrets.push(firstTurret);

    if (count === 2) {
      // Tặng 2 hoa ngay từ đầu -> Tạo luôn máy thứ 2 (Cánh dưới: +55px)
      const deployX2 = Math.max(90, Math.min(this.width - 90, unit.x + spawnDistX));
      const deployY2 = Math.max(70, Math.min(this.height - 70, unit.y + 55));
      const secondTurret = new SentryTurret(deployX2, deployY2, unit.team, unit, this.config);
      this.turrets.push(secondTurret);
    } else if (count > 2) {
      // Tặng combo lớn (>2 hoa) -> Tạo 2 máy và buff phần hoa dư cho cả 2 máy
      const deployX2 = Math.max(90, Math.min(this.width - 90, unit.x + spawnDistX));
      const deployY2 = Math.max(70, Math.min(this.height - 70, unit.y + 55));
      const secondTurret = new SentryTurret(deployX2, deployY2, unit.team, unit, this.config);
      this.turrets.push(secondTurret);

      const extra = count - 2;
      firstTurret.addRoseBuff(extra, this.bullets);
      secondTurret.addRoseBuff(extra, this.bullets);
      if (window.fxManager && window.fxManager.spawnBuffNotification) {
        window.fxManager.spawnBuffNotification(unit, `⚡ +${extra * 10}s DURATION & +ATK SPEED!`, unit.color, 3000);
      }
    }

    this._playTurretDeployFX(deployX, deployY, unit, count, giftName);
  }

  _playTurretDeployFX(deployX, deployY, unit, count, giftName) {
    const fxColor = unit.color || (unit.team === "LEFT" ? "#00d2ff" : "#ff2a6d");
    window.soundEngine.playLevelUp();
    window.fxManager.spawnShockwave(deployX, deployY, 82, fxColor, 6.5);
    window.fxManager.spawnExplosion(deployX, deployY, 14, fxColor, [2.5, 5]);
    window.fxManager.spawnDustImpulse(deployX, deployY, unit.team === "LEFT" ? 0 : Math.PI);

    window.fxManager.spawnText(deployX, deployY - 32, count > 1 ? `⚡ Sentry Ready (x${count})` : "⚡ Sentry Online", fxColor, 13.5, true);
    const desc1 = count > 1 ? `Twin-Barrel Sentry Overcharge (x${count})` : "Twin-Barrel Fortified Sentry Turret (Tier C)";
    this.showTopGiftAnnouncement(unit.name, count > 1 ? `${giftName} x${count}` : giftName, desc1, 1, unit.avatar);
    this.statsDirty = true;
  }

  // Quà tặng Tier 2 / 100 Likes: Donut Orbital Laser
  triggerDonutFromUnit(unit, giftName = "Donut") {
    if (!unit || !unit.isAlive) return;
    const team = unit.team;
    if (team === "LEFT") this.scores.team1.gifts++;
    else this.scores.team2.gifts++;

    const enemies = team === "LEFT" ? this.rightUnits : this.leftUnits;
    const giftCfg = this.config.balance.gifts;
    const targetX = enemies.length > 0
      ? enemies[Math.floor(Math.random() * enemies.length)].x
      : (team === "LEFT" ? this.width * 0.75 : this.width * 0.25);
    const laser = new LaserBeam(targetX, giftCfg.tier2.damage, unit.color, unit, this.height);
    this.lasers.push(laser);

    const desc2 = "Orbital Laser (Donut)";
    this.showTopGiftAnnouncement(unit.name, giftName, desc2, 2, unit.avatar);
    this.pushNotification(`${unit.name} activated Donut Laser! 🍩`, "#f59e0b");
    this.statsDirty = true;
  }

  // Thuật toán tìm tâm điểm ổ địch đông đúc nhất trên chiến trường (Density Clustering Centroid - 0 Allocation & O(N) Squared Distance)
  findDensestEnemyCluster(enemyTeam, radius = 160) {
    if (!this._clusterTargetBuffer) {
      this._clusterTargetBuffer = [];
    }
    const allTargets = this._clusterTargetBuffer;
    let targetCount = 0;

    // 1. Gom các mục tiêu vào buffer tĩnh (tránh tạo array/object rác gây GC drop FPS)
    const enemyHeroes = enemyTeam === "LEFT" ? this.leftUnits : this.rightUnits;
    for (let i = 0; i < enemyHeroes.length; i++) {
      const u = enemyHeroes[i];
      if (u && u.isAlive) {
        if (!allTargets[targetCount]) allTargets[targetCount] = { x: 0, y: 0, weight: 0 };
        allTargets[targetCount].x = u.x;
        allTargets[targetCount].y = u.y;
        allTargets[targetCount].weight = u.isTitanBoss ? 4.0 : 2.5;
        targetCount++;
      }
    }

    const enemyClones = enemyTeam === "LEFT" ? this.leftClones : this.rightClones;
    for (let i = 0; i < enemyClones.length; i++) {
      const c = enemyClones[i];
      if (c && c.isAlive && c.isSpawned) {
        if (!allTargets[targetCount]) allTargets[targetCount] = { x: 0, y: 0, weight: 0 };
        allTargets[targetCount].x = c.x;
        allTargets[targetCount].y = c.y;
        allTargets[targetCount].weight = 1.2;
        targetCount++;
      }
    }

    const rawSwarms = enemyTeam === "LEFT" ? this.leftSwarms : this.rightSwarms;
    for (let i = 0; i < rawSwarms.length; i++) {
      const s = rawSwarms[i];
      if (s && s.isAlive && s.creatures) {
        for (let j = 0; j < s.creatures.length; j++) {
          const cr = s.creatures[j];
          if (cr && cr.isAlive) {
            if (!allTargets[targetCount]) allTargets[targetCount] = { x: 0, y: 0, weight: 0 };
            allTargets[targetCount].x = cr.x;
            allTargets[targetCount].y = cr.y;
            allTargets[targetCount].weight = 0.8;
            targetCount++;
          }
        }
      }
    }

    // Nếu không có mục tiêu nào
    if (targetCount === 0) {
      return {
        x: enemyTeam === "LEFT" ? this.width * 0.25 : this.width * 0.75,
        y: this.height * 0.5,
        targetCount: 0
      };
    }

    // Nếu chỉ có 1 mục tiêu duy nhất
    if (targetCount === 1) {
      return { x: allTargets[0].x, y: allTargets[0].y, targetCount: 1 };
    }

    // 2. Quét tìm điểm có mật độ địch dày đặc nhất (Density Peak & Weighted Centroid)
    // Tối ưu: Dùng radiusSq để loại bỏ hoàn toàn hàm Math.sqrt() trong vòng lặp kép
    const radiusSq = radius * radius;
    let bestScore = -1;
    let bestX = allTargets[0].x;
    let bestY = allTargets[0].y;
    let bestInCount = 1;

    for (let i = 0; i < targetCount; i++) {
      const center = allTargets[i];
      let clusterScore = 0;
      let sumWeight = 0;
      let sumWeightedX = 0;
      let sumWeightedY = 0;
      let inRangeCount = 0;

      for (let j = 0; j < targetCount; j++) {
        const other = allTargets[j];
        const dx = other.x - center.x;
        if (dx > radius || dx < -radius) continue;
        const dy = other.y - center.y;
        if (dy > radius || dy < -radius) continue;
        const distSq = dx * dx + dy * dy;

        if (distSq <= radiusSq) {
          const proximityFactor = 1 - (distSq / radiusSq) * 0.5; // Không cần Math.sqrt()
          const score = other.weight * proximityFactor;
          clusterScore += score;
          sumWeight += other.weight;
          sumWeightedX += other.x * other.weight;
          sumWeightedY += other.y * other.weight;
          inRangeCount++;
        }
      }

      if (clusterScore > bestScore && sumWeight > 0) {
        bestScore = clusterScore;
        bestX = sumWeightedX / sumWeight;
        bestY = sumWeightedY / sumWeight;
        bestInCount = inRangeCount;
      }
    }

    if (!this._clusterResultBuffer) {
      this._clusterResultBuffer = { x: 0, y: 0, targetCount: 0 };
    }
    this._clusterResultBuffer.x = bestX;
    this._clusterResultBuffer.y = bestY;
    this._clusterResultBuffer.targetCount = bestInCount;
    return this._clusterResultBuffer;
  }

  // Quà tặng Tier 3 / Share Live: Money Gun Cluster Bombs (Tự động ném trúng ổ địch đông nhất)
  triggerMoneyGunFromUnit(unit, giftName = "Money Gun") {
    if (!unit || !unit.isAlive) return;
    const team = unit.team;
    const enemyTeam = team === "LEFT" ? "RIGHT" : "LEFT";
    if (team === "LEFT") this.scores.team1.gifts++;
    else this.scores.team2.gifts++;

    const giftCfg = this.config.balance.gifts;
    const count = giftCfg.tier3.bombCount || 5;

    // 1. Tìm vị trí tâm ổ địch đông đúc nhất (Density Clustering)
    const denseCluster = this.findDensestEnemyCluster(enemyTeam, 160);

    // 2. Hiệu ứng chữ cảnh báo pháo kích tại tâm ổ địch
    if (window.fxManager && window.fxManager.spawnText) {
      window.fxManager.spawnText(denseCluster.x, denseCluster.y - 35, "🎯 5x CLUSTER TARGET LOCKED!", "#10b981", 15, true);
    }
    if (window.fxManager && window.fxManager.spawnShockwave) {
      window.fxManager.spawnShockwave(denseCluster.x, denseCluster.y, 60, "#10b981", 6);
    }

    // 3. Phân bổ 5 quả bom trùm lên cụm địch:
    // Quả 1: Trúng đích 100% vào tâm cụm đông nhất (Zero spread error)
    // Quả 2, 3, 4, 5: Tỏa nhẹ 45px - 70px xung quanh tâm cụm để quét sạch tàn dư
    const spreadOffsets = [
      { x: 0, y: 0 },         // Quả 1: Chính tâm ổ địch
      { x: -55, y: -40 },     // Quả 2: Phía trên bên trái
      { x: 55, y: -40 },      // Quả 3: Phía trên bên phải
      { x: -45, y: 45 },      // Quả 4: Phía dưới bên trái
      { x: 45, y: 45 }        // Quả 5: Phía dưới bên phải
    ];

    for (let i = 0; i < count; i++) {
      const offset = spreadOffsets[i] || { x: (Math.random() - 0.5) * 80, y: (Math.random() - 0.5) * 80 };
      const targetX = Math.max(30, Math.min(this.width - 30, denseCluster.x + offset.x));
      const targetY = Math.max(70, Math.min(this.height - 40, denseCluster.y + offset.y));
      const flightTime = 600 + i * 85; // Rải thảm so le bùm bùm bùm cực phê
      const bomb = new ClusterBomb(unit.x, unit.y, targetX, targetY, giftCfg.tier3.damagePerBomb, unit.color, unit, flightTime);
      this.bombs.push(bomb);
    }

    const desc3 = "Cluster Bomb Barrage (Money Gun)";
    this.showTopGiftAnnouncement(unit.name, giftName, desc3, 3, unit.avatar);
    this.pushNotification(`${unit.name} launched Cluster Bombs on Enemy Cluster! 💣`, "#10b981");
    this.statsDirty = true;
  }

  // Quà tặng Tier 4 / Rocket / Pháo hoa: Rose Missile Barrage
  triggerRocketBarrageFromUnit(unit, giftName = "Rocket Barrage") {
    if (!unit || !unit.isAlive) return;
    const team = unit.team;
    const teamName = team === "LEFT" ? this.config.team1.name : this.config.team2.name;
    if (team === "LEFT") this.scores.team1.gifts++;
    else this.scores.team2.gifts++;

    const enemies = team === "LEFT" ? this.rightUnits : this.leftUnits;
    const giftCfg = this.config.balance.gifts;
    const rocketCount = (giftCfg.tier4 && giftCfg.tier4.rocketCount) || 4;
    const damagePerRocket = (giftCfg.tier4 && giftCfg.tier4.damagePerRocket) || 1200;

    for (let i = 0; i < rocketCount; i++) {
      const target = enemies.length > 0
        ? (enemies.find(e => e.isTitanBoss) || enemies[i % enemies.length])
        : null;
      const startX = unit.x + (Math.random() - 0.5) * 30;
      const startY = unit.y + (Math.random() - 0.5) * 30;
      const rocket = new Rocket(startX, startY, target, damagePerRocket, unit.color, unit);
      rocket.vx = (unit.team === "LEFT" ? 1 : -1) * (Math.random() * 3 + 2) + (Math.random() - 0.5) * 4;
      rocket.vy = -Math.random() * 5 - 4;
      this.rockets.push(rocket);
    }

    if (window.soundEngine && window.soundEngine.playRocketExplosion) {
      window.soundEngine.playRocketExplosion();
    }
    if (window.fxManager && window.fxManager.triggerShake) {
      window.fxManager.triggerShake(9, 320);
    }

    const desc4 = "Rose Homing Missile Barrage (Tier A)";
    this.showTopGiftAnnouncement(unit.name, giftName, desc4, 4, unit.avatar);
    const bannerText = `${unit.name.toUpperCase()} LAUNCHED MISSILE BARRAGE FOR ${teamName.toUpperCase()}!`;
    this.triggerMegaBanner(bannerText);
    this.pushNotification(`${unit.name} launched Homing Missile Barrage! 🚀`, "#f43f5e");
    this.statsDirty = true;
  }

  // Quà tặng "Team Bracelet" (Vòng tay đồng đội) -> Kỹ năng "Kiếm khí lưỡi liềm" (Crescent Blade Wave)
  triggerCrescentWaveFromUnit(unit, giftName = "Team Bracelet") {
    if (!unit || !unit.isAlive) return;

    // Kích hoạt hiệu ứng thi triển trên nhân vật: Cự ma pháp trận lam ngọc + Cột thiên quang + Thân dập nảy lực
    if (unit.triggerCastAnimation) {
      unit.triggerCastAnimation("bracelet", "#06b6d4", 1600, unit.name, unit.avatar);
    }

    if (window.soundEngine && window.soundEngine.playCrescentWave) {
      window.soundEngine.playCrescentWave();
    }
    if (window.fxManager && window.fxManager.triggerShake) {
      window.fxManager.triggerShake(6, 240);
    }

    const team = unit.team;
    if (team === "LEFT") this.scores.team1.gifts++;
    else this.scores.team2.gifts++;

    const forwardDir = team === "LEFT" ? 1 : -1;
    const startX = unit.x + forwardDir * (unit.radius + 15);
    const startY = unit.y;
    const angle = team === "LEFT" ? 0 : Math.PI;

    const braceletCfg = (this.config.balance && this.config.balance.gifts && this.config.balance.gifts.teamBracelet) || {};
    const damage = braceletCfg.damage || 280;

    const wave = new CrescentWave(startX, startY, angle, damage, unit.color, unit);
    this.crescentWaves.push(wave);

    if (window.fxManager) {
      if (window.fxManager.spawnBladeCastArc) {
        window.fxManager.spawnBladeCastArc(startX, startY, angle, unit.color, wave.glowColor || "#67e8f9");
      }
      window.fxManager.spawnShockwave(unit.x, unit.y, 140, unit.color, 9);
      window.fxManager.spawnShockwave(unit.x, unit.y, 75, "#ffffff", 12);
      window.fxManager.spawnDustImpulse(unit.x, unit.y, angle + Math.PI);
      window.fxManager.spawnText(unit.x, unit.y - unit.radius - 38, "🌙 ASTRAL CRESCENT SLASH!", unit.color, 16, true);
    }

    const desc = "Crescent Blade Wave (Team Bracelet)";
    this.showTopGiftAnnouncement(unit.name, giftName, desc, 1, unit.avatar);
    this.statsDirty = true;
  }

  // Quà tặng "Finger Heart" (Bắn tim) -> Kỹ năng "Bầy bay dơi/ong/quạ" (Tier B - Harassment & Devour Swarm)
  triggerSwarmFromUnit(unit, giftName = "Finger Heart") {
    if (!unit || !unit.isAlive) return;

    if (unit.triggerCastAnimation) {
      unit.triggerCastAnimation("finger_heart", "#f43f5e", 1200, unit.name, unit.avatar);
    }

    if (window.fxManager && window.fxManager.triggerShake) {
      window.fxManager.triggerShake(3.5, 160);
    }

    const team = unit.team;
    if (team === "LEFT") this.scores.team1.gifts++;
    else this.scores.team2.gifts++;

    const forwardDir = team === "LEFT" ? 1 : -1;
    const startX = unit.x + forwardDir * (unit.radius + 12);
    const startY = unit.y;

    // Triệu hồi bầy bay tự do/mở rộng không bị chặn ở 2 bầy
    // Giới hạn trần an toàn cực đại (30 bầy = 480 dơi / phe) chống tràn RAM khi spam liên tục
    let teamSwarmCount = 0;
    let oldestSwarm = null;
    for (let i = 0; i < this.swarms.length; i++) {
      const s = this.swarms[i];
      if (s && s.isAlive && s.team === team) {
        teamSwarmCount++;
        if (!oldestSwarm) oldestSwarm = s;
      }
    }
    if (teamSwarmCount >= 30 && oldestSwarm) {
      oldestSwarm.forceExpire();
    }

    const swarm = new FlyingSwarm(startX, startY, unit.team, unit, this.config);
    this.swarms.push(swarm);

    if (window.fxManager) {
      window.fxManager.spawnShockwave(unit.x, unit.y, 85, "#f43f5e", 6.5);
      window.fxManager.spawnDustImpulse(unit.x, unit.y, team === "LEFT" ? 0 : Math.PI);
      const isPerfume = (giftName || "").toLowerCase().includes("perfume") || (giftName || "").toLowerCase().includes("nước hoa");
      const tag = isPerfume ? "🧴 PERFUME (20 COINS): SWARM!" : "🫰 FINGER HEART: SWARM!";
      window.fxManager.spawnText(unit.x, unit.y - unit.radius - 34, tag, "#f43f5e", 15, true);
    }

    const desc = "Devouring Swarm (Perfume 20 Coins - Tier C)";
    this.showTopGiftAnnouncement(unit.name, giftName, desc, 2, unit.avatar);
    this.statsDirty = true;
  }

  // Quà tặng "Divine Fingers" (Ngón tay thần) -> Kỹ năng "Triệu hồi quân (Clone Army)" (Tier B)
  triggerCloneArmyFromUnit(unit, giftName = "Divine Fingers") {
    if (!unit || !unit.isAlive) return;

    if (unit.triggerCastAnimation) {
      unit.triggerCastAnimation("divine_fingers", "#a855f7", 1400, unit.name, unit.avatar);
    }

    if (window.fxManager && window.fxManager.triggerShake) {
      window.fxManager.triggerShake(4, 180);
    }

    const team = unit.team;
    if (team === "LEFT") this.scores.team1.gifts++;
    else this.scores.team2.gifts++;

    const forwardDir = team === "LEFT" ? 1 : -1;
    const startX = Math.max(80, Math.min(this.width - 80, unit.x + forwardDir * (unit.radius + 20)));
    const startY = Math.max(80, Math.min(this.height - 80, unit.y));

    // Triệu hồi quân đoàn tự do/mở rộng không bị chặn ở 2 đợt
    // Giới hạn trần an toàn cực đại (25 quân đoàn = 200 lính / phe) chống tràn RAM khi spam liên tục
    let teamArmyCount = 0;
    let oldestArmy = null;
    for (let i = 0; i < this.cloneArmies.length; i++) {
      const a = this.cloneArmies[i];
      if (a && a.isAlive && a.team === team) {
        teamArmyCount++;
        if (!oldestArmy) oldestArmy = a;
      }
    }
    if (teamArmyCount >= 25 && oldestArmy) {
      oldestArmy.forceExpire();
    }

    const army = new CloneArmy(startX, startY, unit.team, unit, this.config, this.height);
    this.cloneArmies.push(army);

    if (window.fxManager) {
      window.fxManager.spawnShockwave(unit.x, unit.y, 90, "#a855f7", 7);
      window.fxManager.spawnDustImpulse(unit.x, unit.y, team === "LEFT" ? 0 : Math.PI);
      const isHandHeart = (giftName || "").toLowerCase().includes("hand") || (giftName || "").toLowerCase().includes("tim tay");
      const tag = isHandHeart ? "🫶 HAND HEART (100 COINS): CLONE ARMY!" : "✨ DIVINE FINGERS: CLONE ARMY!";
      window.fxManager.spawnText(unit.x, unit.y - unit.radius - 36, tag, "#a855f7", 15, true);
    }

    const desc = "Clone Army (Hand Heart 100 Coins - Tier B)";
    this.showTopGiftAnnouncement(unit.name, giftName, desc, 2, unit.avatar);
    this.statsDirty = true;
  }

  // Quà tặng "Sunglasses" (Kính râm / Kính mát 199 Xu) -> Kỹ năng "Sóng xung kích đập đất (Ground Slam)" (Tier B)
  triggerGroundSlamFromUnit(unit, giftName = "Sunglasses") {
    if (!unit || !unit.isAlive) return;

    const team = unit.team;
    if (team === "LEFT") this.scores.team1.gifts++;
    else this.scores.team2.gifts++;

    const slam = new GroundSlam(unit, team, this.config, this.width, this.height);
    this.groundSlams.push(slam);

    if (window.fxManager) {
      window.fxManager.spawnShockwave(unit.x, unit.y, 110, "#f59e0b", 8);
      window.fxManager.spawnDustImpulse(unit.x, unit.y, team === "LEFT" ? 0 : Math.PI);
      const tag = "🕶️ SUNGLASSES (199 COINS): SEISMIC SLAM!";
      window.fxManager.spawnText(unit.x, unit.y - unit.radius - 36, tag, "#f59e0b", 15, true);
    }

    const desc = "Ground Slam (Sunglasses 199 Coins - Tier B)";
    this.showTopGiftAnnouncement(unit.name, giftName, desc, 2, unit.avatar);
    this.statsDirty = true;
  }

  // Quà tặng "Corgi" (299 Xu) -> Kỹ năng "Phun lửa + vũng cháy (Flame Breath)" (Tier B)
  triggerFlameBreathFromUnit(unit, giftName = "Corgi", element = "fire") {
    if (!unit || !unit.isAlive) return;

    const team = unit.team;
    if (team === "LEFT") this.scores.team1.gifts++;
    else this.scores.team2.gifts++;

    // Giới hạn tối đa 1 luồng phun lửa / phe (ngắt luồng cũ & mở khóa caster)
    for (let i = 0; i < this.flameBreaths.length; i++) {
      const oldB = this.flameBreaths[i];
      if (oldB && oldB.isAlive && oldB.team === team) {
        oldB.isAlive = false;
        if (oldB.cleanup) oldB.cleanup();
        if (oldB.caster) oldB.caster.isSkillLocked = false;
      }
    }

    const breath = new FlameBreath(unit, team, this.config, this.width, this.height, element);
    this.flameBreaths.push(breath);

    if (window.fxManager) {
      window.fxManager.spawnShockwave(unit.x, unit.y, 85, "#f97316", 6);
      window.fxManager.spawnDustImpulse(unit.x, unit.y, team === "LEFT" ? 0 : Math.PI);
      const tag = "🐶 CORGI (299 COINS): FLAME BREATH & FIRE POOL!";
      window.fxManager.spawnText(unit.x, unit.y - unit.radius - 36, tag, "#f97316", 15, true);
    }

    const desc = "Flame Breath & Fire Pool (Corgi 299 Coins - Tier B)";
    this.showTopGiftAnnouncement(unit.name, giftName, desc, 2, unit.avatar);
    this.statsDirty = true;
  }

  setupEventListeners() {
    window.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

      // Shift + L: Toggle Clean Stream Mode (Hide all control UI, keep teams/MVPs/gifts)
      if (e.shiftKey && (e.key === "L" || e.key === "l" || e.code === "KeyL")) {
        e.preventDefault();
        this.toggleCleanStreamMode();
        return;
      }

      const key = e.key.toLowerCase();
      this.handleKeyAction(key, e);
    });

    window.addEventListener("click", () => {
      window.soundEngine.ensureContext();
    }, { once: true });
  }

  handleKeyAction(key, e = null) {
    const cfg = this.config;

    if (e && e.shiftKey && (key === "l" || e.code === "KeyL")) {
      this.toggleCleanStreamMode();
      return;
    }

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
      this.pushNotification(isMuted ? "Audio muted" : "Audio unmuted", "#0f172a");
      return;
    }
    const pauseKey = (cfg.system.pause || "Pause").toLowerCase();
    if (key === pauseKey || (e && e.shiftKey && key === "p") || (e && e.code === "Pause")) {
      this.isPaused = !this.isPaused;
      this.pushNotification(this.isPaused ? "Game paused" : "Game resumed", "#d97706");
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
    if (t1.giftFingerHeart && key === t1.giftFingerHeart.toLowerCase()) {
      const caller = this.units.find(u => u.team === "LEFT" && u.isAlive) || this.spawnUnit("LEFT", "BlueDonator");
      return this.triggerSwarmFromUnit(caller, "Finger Heart");
    }
    if (t1.giftDivineFingers && key === t1.giftDivineFingers.toLowerCase()) {
      const caller = this.units.find(u => u.team === "LEFT" && u.isAlive) || this.spawnUnit("LEFT", "BlueDonator");
      return this.triggerCloneArmyFromUnit(caller, "Divine Fingers");
    }
    if (t1.giftSunglasses && key === t1.giftSunglasses.toLowerCase()) {
      const caller = this.units.find(u => u.team === "LEFT" && u.isAlive) || this.spawnUnit("LEFT", "BlueDonator");
      return this.triggerGroundSlamFromUnit(caller, "Sunglasses");
    }
    if (t1.giftCorgi && key === t1.giftCorgi.toLowerCase()) {
      const caller = this.units.find(u => u.team === "LEFT" && u.isAlive) || this.spawnUnit("LEFT", "BlueDonator");
      return this.triggerFlameBreathFromUnit(caller, "Corgi");
    }
    if (t1.giftBracelet && key === t1.giftBracelet.toLowerCase()) {
      const caller = this.units.find(u => u.team === "LEFT" && u.isAlive) || this.spawnUnit("LEFT", "BlueDonator");
      return this.triggerCrescentWaveFromUnit(caller, "Team Bracelet");
    }
    if (key === t1.giftTier2.toLowerCase()) return this.triggerGift("LEFT", 2);
    if (key === t1.giftTier3.toLowerCase()) return this.triggerGift("LEFT", 3);
    if (key === t1.giftTier4.toLowerCase()) return this.triggerGift("LEFT", 4);

    // Phe 2
    const t2 = cfg.team2.keybinds;
    if (key === t2.spawn.toLowerCase()) return this.spawnUnit("RIGHT", window.avatarManager.getRandomName());
    if (key === t2.like.toLowerCase() || key === "p" || key === "a") return this.triggerTeamLike("RIGHT");
    if (key === t2.comment.toLowerCase()) return this.triggerTeamComment("RIGHT");
    if (key === t2.share.toLowerCase() || key === "o" || key === "d") return this.triggerTeamShare("RIGHT");
    if (key === t2.giftTier1.toLowerCase()) return this.triggerGift("RIGHT", 1);
    if (t2.giftFingerHeart && key === t2.giftFingerHeart.toLowerCase()) {
      const caller = this.units.find(u => u.team === "RIGHT" && u.isAlive) || this.spawnUnit("RIGHT", "RedDonator");
      return this.triggerSwarmFromUnit(caller, "Finger Heart");
    }
    if (t2.giftDivineFingers && key === t2.giftDivineFingers.toLowerCase()) {
      const caller = this.units.find(u => u.team === "RIGHT" && u.isAlive) || this.spawnUnit("RIGHT", "RedDonator");
      return this.triggerCloneArmyFromUnit(caller, "Divine Fingers");
    }
    if (t2.giftSunglasses && key === t2.giftSunglasses.toLowerCase()) {
      const caller = this.units.find(u => u.team === "RIGHT" && u.isAlive) || this.spawnUnit("RIGHT", "RedDonator");
      return this.triggerGroundSlamFromUnit(caller, "Sunglasses");
    }
    if (t2.giftCorgi && key === t2.giftCorgi.toLowerCase()) {
      const caller = this.units.find(u => u.team === "RIGHT" && u.isAlive) || this.spawnUnit("RIGHT", "RedDonator");
      return this.triggerFlameBreathFromUnit(caller, "Corgi");
    }
    if (t2.giftBracelet && key === t2.giftBracelet.toLowerCase()) {
      const caller = this.units.find(u => u.team === "RIGHT" && u.isAlive) || this.spawnUnit("RIGHT", "RedDonator");
      return this.triggerCrescentWaveFromUnit(caller, "Team Bracelet");
    }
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
      const leftCount = this.leftUnits.length;
      const rightCount = this.rightUnits.length;
      team = leftCount <= rightCount ? "LEFT" : "RIGHT";
    }

    return this.spawnUnit(team, name || window.avatarManager.getRandomName(), avatarUrl);
  }

  // Khi có một tướng đạt chuỗi tiêu diệt lớn và tiến hóa thành TITAN BOSS
  onUnitMutatedToBoss(boss) {
    this.activeTitanBoss = boss;
    const bossTeam = boss.team === "LEFT" ? this.config.team1.name : this.config.team2.name;
    const hunterTeam = boss.team === "LEFT" ? this.config.team2.name : this.config.team1.name;
    const bossColor = boss.team === "LEFT" ? "#0284c7" : "#e11d48";

    this.triggerMegaBanner(`👑 ${boss.name} EVOLVED INTO TITAN BOSS (${bossTeam})!`);
    this.pushNotification(`⚠️ TITAN BOSS ALERT: ${boss.name} became Titan Boss! All ${hunterTeam} Hunters gain +50% Damage & +30% Speed!`, bossColor);

    const banner = document.getElementById("bossRaidBanner");
    const title = document.getElementById("bossRaidTitle");
    const sub = document.getElementById("bossRaidSub");
    const fill = document.getElementById("bossHpFill");
    if (banner && title && fill) {
      banner.classList.remove("hidden", "enraged");
      title.innerText = `Boss: ${boss.name} (${bossTeam})`;
      fill.style.width = "100%";
      if (sub) sub.innerText = `${bossTeam} locked! Hunters gain +50% Damage & +30% Speed!`;
    }
  }

  // Khi Titan Boss bị tụt máu dưới 50% -> Kích hoạt Phase 2 Cuồng Nộ
  onBossEnrage(boss) {
    window.soundEngine.playMegaNuke();
    window.fxManager.triggerShake(14, 600);
    window.fxManager.spawnShockwave(boss.x, boss.y, 280, "#e11d48", 12);
    this.triggerMegaBanner(`🔥 WARNING: TITAN BOSS ENRAGED (PHASE 2 - TAKES +20% DAMAGE)!`);
    this.pushNotification(`⚠️ TITAN BOSS ENRAGED: Attack speed +25%, but takes +20% Hunter damage!`, "#e11d48");

    const banner = document.getElementById("bossRaidBanner");
    if (banner) {
      banner.classList.add("enraged");
    }
    const title = document.getElementById("bossRaidTitle");
    if (title) {
      title.innerText = `🔥 ENRAGED BOSS: ${boss.name}`;
    }
    const sub = document.getElementById("bossRaidSub");
    if (sub) {
      sub.innerText = `⚠️ Phase 2 Enraged! Hunters deal +20% extra damage to Boss!`;
    }
  }

  // Khi TITAN BOSS bị tiêu diệt
  onTitanBossDefeated(boss, killer) {
    const killerName = killer ? killer.name : "Hunter Alliance";
    const hunterTeam = boss.team === "LEFT" ? this.config.team2.name : this.config.team1.name;
    const hunterColor = boss.team === "LEFT" ? "#e11d48" : "#0284c7";

    this.triggerMegaBanner(`🎉 ${killerName} DEFEATED TITAN BOSS! ${hunterTeam} VICTORY!`);
    this.pushNotification(`🏆 TITAN BOSS DEFEATED! ${killerName} awarded 1,600 XP! Teams rebalanced!`, hunterColor);
    window.soundEngine.playMegaNuke();
    window.fxManager.triggerShake(20, 1000);

    // Thưởng khiên Aegis thần thoại cho thợ săn kết liễu
    if (killer && killer.isAlive) {
      killer.applyShield(3500, 12000);
    }

    this.activeTitanBoss = null;

    const banner = document.getElementById("bossRaidBanner");
    if (banner) {
      banner.classList.remove("enraged");
      banner.classList.add("hidden");
    }
  }

  spawnUnit(team, name, avatarUrl = null) {
    // Khởi tạo cụm hình khối trung lập khi có tướng đầu tiên tham chiến
    if (this.shapes.length === 0) {
      this.initShapes();
    }

    const isLeft = team === "LEFT";
    // Phân bổ vùng chiến tuyến tự nhiên: Phe Lam (18% - 38%), Phe Đỏ (62% - 82%)
    const x = isLeft
      ? Math.random() * (this.width * 0.20) + (this.width * 0.18)
      : (this.width * 0.82) - Math.random() * (this.width * 0.20);
    const y = Math.random() * (this.height - 240) + 120;

    const unit = new Unit(this.unitIdCounter++, name, team, x, y, this.config, avatarUrl);
    this.units.push(unit);

    window.fxManager.spawnShockwave(x, y, 60, unit.color, 6);
    window.fxManager.spawnExplosion(x, y, 18, unit.color, [2, 5]);
    this.statsDirty = true;
    return unit;
  }

  triggerTeamLike(team) {
    // Tái sử dụng scratch arrays đã phân loại sẵn, 0 byte allocation
    const allies = team === "LEFT" ? this.leftUnits : this.rightUnits;
    const enemies = team === "LEFT" ? this.rightUnits : this.leftUnits;
    if (allies.length === 0) return;

    if (team === "LEFT") this.scores.team1.likes++;
    else this.scores.team2.likes++;

    const numShooters = Math.min(3, allies.length);
    const enemyClones = team === "LEFT" ? this.rightClones : this.leftClones;
    const enemySwarms = team === "LEFT" ? this.rightSwarms : this.leftSwarms;

    // Chọn ngẫu nhiên tối đa 3 tướng không trùng nhau (0 byte memory allocation)
    let picked1 = Math.floor(Math.random() * allies.length);
    let picked2 = (numShooters >= 2) ? Math.floor(Math.random() * allies.length) : -1;
    while (picked2 === picked1 && allies.length > 1) {
      picked2 = Math.floor(Math.random() * allies.length);
    }
    let picked3 = (numShooters >= 3) ? Math.floor(Math.random() * allies.length) : -1;
    while ((picked3 === picked1 || picked3 === picked2) && allies.length > 2) {
      picked3 = Math.floor(Math.random() * allies.length);
    }

    const indices = [picked1];
    if (picked2 >= 0) indices.push(picked2);
    if (picked3 >= 0) indices.push(picked3);

    for (let k = 0; k < indices.length; k++) {
      const shooter = allies[indices[k]];
      if (!shooter || !shooter.isAlive) continue;
      const { target: bestTarget } = shooter._findBestTarget(enemies, enemyClones, enemySwarms, this.shapes);
      let target = bestTarget;
      if (!target && this.shapes.length > 0) {
        target = this.shapes[Math.floor(Math.random() * this.shapes.length)];
      }
      const bullet = shooter.manualFire(target);
      if (Array.isArray(bullet)) {
        for (let bIdx = 0; bIdx < bullet.length; bIdx++) this.bullets.push(bullet[bIdx]);
      } else if (bullet) {
        this.bullets.push(bullet);
      }
    }

    this.statsDirty = true;
  }

  triggerTeamComment(team) {
    let allies = team === "LEFT" ? this.leftUnits : this.rightUnits;
    if (allies.length === 0 && this.units.length > 0) {
      allies = this.units.filter(u => u.isAlive && u.team === team);
    }
    let enemies = team === "LEFT" ? this.rightUnits : this.leftUnits;
    if (enemies.length === 0 && this.units.length > 0) {
      enemies = this.units.filter(u => u.isAlive && u.team !== team);
    }
    if (allies.length === 0) return;

    if (team === "LEFT") this.scores.team1.comments++;
    else this.scores.team2.comments++;

    let frontline = allies[0];
    if (team === "LEFT") {
      for (let i = 1; i < allies.length; i++) {
        if (allies[i].x > frontline.x) frontline = allies[i];
      }
    } else {
      for (let i = 1; i < allies.length; i++) {
        if (allies[i].x < frontline.x) frontline = allies[i];
      }
    }
    const skillCfg = this.config.balance.commentSkill;

    window.soundEngine.playShockwave();
    window.fxManager.spawnShockwave(frontline.x, frontline.y, skillCfg.radius, frontline.color, 9);
    window.fxManager.spawnSpeechBubble(frontline, "SHOCKWAVE!");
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

  triggerTeamShare(team, userUnit = null) {
    let allies = team === "LEFT" ? this.leftUnits : this.rightUnits;
    if (allies.length === 0 && this.units.length > 0) {
      allies = this.units.filter(u => u.isAlive && u.team === team);
    }
    if (allies.length === 0) return;

    if (team === "LEFT") this.scores.team1.shares++;
    else this.scores.team2.shares++;

    const caller = userUnit && userUnit.isAlive
      ? userUnit
      : allies[Math.floor(Math.random() * allies.length)];

    // 1. Kích hoạt Money Gun (Bão bom chùm tiền tài pháo kích phe địch)
    this.triggerMoneyGunFromUnit(caller, "Money Gun (Share Live)");

    // 2. Kèm khiên bảo hộ nhẹ cho toàn đội
    const shareCfg = this.config.balance.shareSkill;
    window.soundEngine.playShield();
    for (let i = 0; i < allies.length; i++) {
      const ally = allies[i];
      ally.applyShield(shareCfg.shieldAmount, shareCfg.duration);
      ally.heal(shareCfg.healAmount);
    }

    this.statsDirty = true;
  }

  triggerTeamShieldFromComments(team) {
    let allies = team === "LEFT" ? this.leftUnits : this.rightUnits;
    if (allies.length === 0 && this.units.length > 0) {
      allies = this.units.filter(u => u.isAlive && u.team === team);
    }
    if (allies.length === 0) return;

    const shareCfg = this.config.balance.shareSkill;
    window.soundEngine.playShield();
    for (let i = 0; i < allies.length; i++) {
      const ally = allies[i];
      ally.applyShield(shareCfg.shieldAmount || 1200, shareCfg.duration || 4000);
      ally.heal(shareCfg.healAmount || 800);
      window.fxManager.spawnSpeechBubble(ally, "AEGIS SHIELD!");
    }

    const teamTitle = team === "LEFT" ? this.config.team1.name : this.config.team2.name;
    const teamColor = team === "LEFT" ? "#0284c7" : "#e11d48";
    this.pushNotification(`${teamTitle} reached 100 Shields -> Aegis Team Shield Activated! 🛡️`, teamColor);
    this.statsDirty = true;
  }

  triggerGift(team, tier) {
    const allies = team === "LEFT" ? this.leftUnits : this.rightUnits;
    const caller = allies.length > 0
      ? allies[Math.floor(Math.random() * allies.length)]
      : { x: this.width * 0.5, y: this.height * 0.5, name: "Spectator", color: "#0284c7", team: team };
    this.triggerGiftFromUnit(caller, tier, `Tier ${tier} Gift`);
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

  showTopGiftAnnouncement(donorName, giftName, skillDesc, tier = 1, avatar = null) {
    const container = document.getElementById("topGiftAnnouncer");
    if (!container) return;

    let icon = "🌹";
    const gLower = (giftName || "").toLowerCase();
    if (gLower.includes("bracelet") || gLower.includes("vòng tay")) icon = "📿";
    else if (gLower.includes("finger heart") || gLower.includes("bắn tim") || gLower.includes("perfume") || gLower.includes("nước hoa")) icon = "🧴";
    else if (gLower.includes("hand heart") || gLower.includes("tim tay") || gLower.includes("divine")) icon = "🫶";
    else if (gLower.includes("sunglasses") || gLower.includes("kính râm")) icon = "🕶️";
    else if (gLower.includes("corgi") || gLower.includes("phun lửa")) icon = "🐶";
    else if (gLower.includes("donut") || gLower.includes("bánh rán")) icon = "🍩";
    else if (gLower.includes("money gun") || gLower.includes("súng tiền") || gLower.includes("share")) icon = "💸";
    else if (gLower.includes("rocket") || gLower.includes("tên lửa") || gLower.includes("pháo hoa")) icon = "🚀";
    else if (tier === 2) icon = "🍩";
    else if (tier === 3) icon = "💸";
    else if (tier === 4) icon = "🚀";

    const pill = document.createElement("div");
    pill.className = `gift-announcement-pill tier-${tier}`;

    const avatarSrc = typeof avatar === "string" ? avatar : (avatar && avatar.src ? avatar.src : "");
    const avatarHtml = avatarSrc
      ? `<img src="${avatarSrc}" class="gift-pill-avatar" alt="${donorName}" onerror="this.style.display='none'"/>`
      : "";

    const isShare = gLower.includes("share");
    const isLike100 = gLower.includes("100 likes");

    let actionFormatted = "";
    if (isShare) {
      actionFormatted = `<span class="gift-pill-action">shared the live</span> <span class="gift-pill-arrow">➜</span> <span class="gift-pill-skill">Activated ${skillDesc}</span>`;
    } else if (isLike100) {
      actionFormatted = `<span class="gift-pill-action">reached 100 Likes</span> <span class="gift-pill-arrow">➜</span> <span class="gift-pill-skill">Activated ${skillDesc}</span>`;
    } else {
      actionFormatted = `<span class="gift-pill-action">sent</span> <span class="gift-pill-name">${giftName}</span> <span class="gift-pill-arrow">➜</span> <span class="gift-pill-skill">Activated ${skillDesc}</span>`;
    }

    pill.innerHTML = `
      ${avatarHtml}
      <span class="gift-pill-icon">${icon}</span>
      <span class="gift-pill-username">${donorName}</span>
      ${actionFormatted}
    `;

    container.appendChild(pill);

    while (container.children.length > 2) {
      const oldest = container.firstChild;
      oldest.remove();
    }

    setTimeout(() => {
      if (pill.parentNode) {
        pill.classList.add("fade-out");
        setTimeout(() => pill.remove(), 350);
      }
    }, 3500);
  }

  pushNotification(text, color = "#0f172a") {
    const feed = document.getElementById("eventFeed") || document.getElementById("notificationFeed");
    if (!feed) return;
    const item = document.createElement("div");
    item.className = "event-item";
    item.style.borderLeftColor = color;
    item.innerHTML = `<span class="event-dot" style="background:${color}; display:inline-block; width:7px; height:7px; border-radius:50%; margin-right:8px; vertical-align:middle; box-shadow: 0 0 6px ${color};"></span> ${text}`;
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
        ? `<span class="icon">🤖</span> Stop Bots (B)`
        : `<span class="icon">🤖</span> Start Bots (B)`;
    }
    this.pushNotification(
      this.botSimulationActive ? "Bot Preview Mode ENABLED" : "Bot Preview Mode DISABLED",
      this.botSimulationActive ? "#16a34a" : "#e11d48"
    );
  }

  toggleHud() {
    const hud = document.getElementById("keybindsHud");
    if (hud) hud.classList.toggle("collapsed");
  }

  toggleCleanStreamMode(force = null) {
    this.cleanStreamMode = force !== null ? force : !this.cleanStreamMode;
    document.body.classList.toggle("clean-stream-mode", this.cleanStreamMode);

    if (this.cleanStreamMode) {
      // Close popovers, modals, and HUD if open
      const popover = document.getElementById("liveSwitchPopover");
      if (popover) popover.classList.add("hidden");
      const modal = document.getElementById("settingsModal");
      if (modal) modal.classList.add("hidden");
      const hud = document.getElementById("keybindsHud");
      if (hud) hud.classList.add("collapsed");
      const studio = document.getElementById("testStudioHud");
      if (studio) studio.classList.add("collapsed");
      if (window.testStudio) window.testStudio.isOpen = false;
    } else {
      this.pushNotification("Clean Stream Mode DISABLED", "#0284c7");
    }
  }

  toggleSettingsModal() {
    const modal = document.getElementById("settingsModal");
    if (!modal) return;
    const isHidden = modal.classList.toggle("hidden");
    if (!isHidden && typeof window.syncSettingsValues === "function") {
      window.syncSettingsValues();
    }
  }

  resetGame() {
    this.units = [];
    this.bullets = [];
    this.rockets = [];
    this.lasers = [];
    this.bombs = [];
    this.nukes = [];
    this.turrets = [];
    this.crescentWaves = [];
    this.swarms = [];
    this.cloneArmies = [];
    this.groundSlams = [];
    this.flameBreaths = [];
    this.leftClones.length = 0;
    this.rightClones.length = 0;
    this.leftSwarms.length = 0;
    this.rightSwarms.length = 0;
    this.shapes = [];
    this.userUnits.clear();
    this.userUnitsByName.clear();
    this.topLikers.clear();
    this.topLikersTeam1.clear();
    this.topLikersTeam2.clear();
    this.topKillers.clear();
    this.scores = {
      team1: { kills: 0, likes: 0, comments: 0, shares: 0, gifts: 0 },
      team2: { kills: 0, likes: 0, comments: 0, shares: 0, gifts: 0 }
    };
    this.teamShieldProgress = { LEFT: 0, RIGHT: 0 };
    this.setupInitialUnits();
    this.updateLeaderboardUI();
    this.pushNotification("Match has been reset", "#d97706");
  }

  updateBotSimulation(now) {
    if (!this.botSimulationActive) return;

    const bCfg = this.config.balance.botSimulation;

    if (now - this.lastBotSpawnTime >= bCfg.spawnInterval) {
      this.lastBotSpawnTime = now;
      const leftLiving = this.leftUnits.length;
      const rightLiving = this.rightUnits.length;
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

    const unitSuffix = "Units";

    if (leftScoreEl) leftScoreEl.innerText = this.scores.team1.kills;
    if (rightScoreEl) rightScoreEl.innerText = this.scores.team2.kills;
    if (leftCountEl) leftCountEl.innerText = `${leftLiving} ${unitSuffix}`;
    if (rightCountEl) rightCountEl.innerText = `${rightLiving} ${unitSuffix}`;
  }

  updateLeaderboardUI() {
    const noneText = "None";
    const likesText = "likes";
    const killsText = "kills";

    // 1. Top Blue Liker
    let topLikerLeft = null;
    let maxLikesLeft = 0;
    for (const [name, count] of this.topLikersTeam1.entries()) {
      if (count > maxLikesLeft) {
        maxLikesLeft = count;
        topLikerLeft = name;
      }
    }

    // 2. Top Red Liker
    let topLikerRight = null;
    let maxLikesRight = 0;
    for (const [name, count] of this.topLikersTeam2.entries()) {
      if (count > maxLikesRight) {
        maxLikesRight = count;
        topLikerRight = name;
      }
    }

    // 3. Global Top Liker (Fallback)
    let topLiker = null;
    let maxLikes = 0;
    for (const [name, count] of this.topLikers.entries()) {
      if (count > maxLikes) {
        maxLikes = count;
        topLiker = name;
      }
    }

    // 4. Slayer MVP
    let slayerTitle = noneText;
    if (this.activeTitanBoss && this.activeTitanBoss.isAlive) {
      const bossTeamTag = this.activeTitanBoss.team === "LEFT" 
        ? "[BLUE TITAN]"
        : "[RED TITAN]";
      slayerTitle = `${this.activeTitanBoss.name} ${bossTeamTag}`;
    } else {
      let maxKills = 0;
      let topKillerName = null;
      let topKillerUnit = null;

      // Index nhanh O(1) các tướng còn sống để không chạy .find() lặp bên dưới
      const aliveByName = new Map();
      for (let i = 0; i < this.units.length; i++) {
        const u = this.units[i];
        if (u.isAlive) {
          aliveByName.set(u.name, u);
          if (u.kills > maxKills) {
            maxKills = u.kills;
            topKillerName = u.name;
            topKillerUnit = u;
          }
        }
      }

      for (const [name, count] of this.topKillers.entries()) {
        if (count > maxKills) {
          maxKills = count;
          topKillerName = name;
          topKillerUnit = aliveByName.get(name) || null;
        }
      }

      if (maxKills > 0 && topKillerName) {
        const classTag = topKillerUnit && topKillerUnit.classType !== "basic" ? ` - ${topKillerUnit.getClassName()}` : "";
        slayerTitle = `${topKillerName} (${maxKills} ${killsText}${classTag})`;
      } else {
        // Tìm tướng điểm số cao nhất trong 1 lượt duyệt O(N), không cấp phát array filter + sort
        let leader = null;
        let maxScore = -1;
        for (let i = 0; i < this.units.length; i++) {
          const u = this.units[i];
          if (u.isAlive) {
            const score = u.level * 1000 + u.hp;
            if (score > maxScore) {
              maxScore = score;
              leader = u;
            }
          }
        }
        if (leader) {
          const classTag = leader.classType !== "basic" ? ` - ${leader.getClassName()}` : "";
          const levelTag = `Lv.${leader.level}`;
          slayerTitle = `${leader.name} (${levelTag}${classTag})`;
        } else {
          slayerTitle = noneText;
        }
      }
    }

    // Cập nhật DOM các phần tử mới & cũ
    const likerLeftEl = document.getElementById("topLikerLeftName");
    const likerRightEl = document.getElementById("topLikerRightName");
    const likerEl = this.ui ? this.ui.topLiker : document.getElementById("topLikerName");
    const killerEl = this.ui ? this.ui.topKiller : document.getElementById("topKillerName");

    if (likerLeftEl) likerLeftEl.innerText = topLikerLeft ? `${topLikerLeft} (${maxLikesLeft} ${likesText})` : noneText;
    if (likerRightEl) likerRightEl.innerText = topLikerRight ? `${topLikerRight} (${maxLikesRight} ${likesText})` : noneText;
    if (likerEl) likerEl.innerText = topLiker ? `${topLiker} (${maxLikes} ${likesText})` : noneText;
    if (killerEl) killerEl.innerText = slayerTitle;
  }

  update(dt, now) {
    if (this.isPaused) return;

    this.updateMatchTimer(dt);
    this.updateBotSimulation(now);

    // 1. Cập nhật các hình khối Diep.io trung lập (In-place compaction)
    let sWrite = 0;
    for (let i = 0; i < this.shapes.length; i++) {
      const s = this.shapes[i];
      s.update(dt, this.width, this.height);
      if (s.isAlive) {
        this.shapes[sWrite++] = s;
      } else {
        this._pendingShapeSpawns.push(now + 3000 + Math.random() * 2000);
      }
    }
    this.shapes.length = sWrite;

    // Xử lý hồi sinh shapes theo game loop timer nội bộ (0 heap leak, pause-safe)
    if (this._pendingShapeSpawns.length > 0) {
      let pWrite = 0;
      for (let i = 0; i < this._pendingShapeSpawns.length; i++) {
        if (now >= this._pendingShapeSpawns[i]) {
          this.spawnRandomShape();
        } else {
          this._pendingShapeSpawns[pWrite++] = this._pendingShapeSpawns[i];
        }
      }
      this._pendingShapeSpawns.length = pWrite;
    }

    // 2. Phân loại đội hình bằng scratch arrays tái sử dụng (0 bytes garbage allocation)
    this.leftUnits.length = 0;
    this.rightUnits.length = 0;
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (u.isAlive) {
        u.isTeamKing = false; // Reset cờ vua trước khi xét duyệt
        if (u.team === "LEFT") this.leftUnits.push(u);
        else this.rightUnits.push(u);
      } else {
        u.isTeamKing = false;
      }
    }
    const leftUnits = this.leftUnits;
    const rightUnits = this.rightUnits;

    // CƠ CHẾ VUA CỦA PHE (TEAM KING CROWN):
    // Mỗi phe từ 5 người chơi trở lên (>= 5) và CHỈ TRAO khi có người đạt thành tích vượt trội (Level / XP cao nhất).
    // Tuyệt đối không tự động trao bừa cho người đầu tiên khi mới vào trận (khi tất cả đều Level 1, 0 XP).
    const evaluateTeamKing = (teamUnits) => {
      if (!teamUnits || teamUnits.length < 5) return null;

      let bestUnit = null;
      let highestScore = 0; // Phải có thành tích > 0 (Level > 1 hoặc XP > 0 hoặc kills > 0)

      for (let i = 0; i < teamUnits.length; i++) {
        const u = teamUnits[i];
        if (!u || !u.isAlive) continue;

        // Chỉ xét người chơi đã có tiến trình thực sự, không tính trạng thái sơ cấp ban đầu
        const hasProgress = (u.level > 1) || ((u.xp || 0) > 0) || ((u.kills || 0) > 0);
        if (!hasProgress) continue;

        // Ưu tiên tuyệt đối: Level cao nhất > XP tích lũy cao nhất > Mạng hạ gục (Kills)
        const score = (u.level - 1) * 10000000 + (u.xp || 0) * 10 + (u.kills || 0);
        if (score > highestScore) {
          highestScore = score;
          bestUnit = u;
        }
      }

      return bestUnit;
    };

    const kingLeft = evaluateTeamKing(leftUnits);
    if (kingLeft) kingLeft.isTeamKing = true;

    const kingRight = evaluateTeamKing(rightUnits);
    if (kingRight) kingRight.isTeamKing = true;

    // Phân loại bầy dơi theo phe để xử lý va chạm trúng đạn
    this.leftSwarms.length = 0;
    this.rightSwarms.length = 0;
    for (let i = 0; i < this.swarms.length; i++) {
      const s = this.swarms[i];
      if (s.isAlive) {
        if (s.team === "LEFT") this.leftSwarms.push(s);
        else this.rightSwarms.push(s);
      }
    }
    const leftSwarms = this.leftSwarms;
    const rightSwarms = this.rightSwarms;

    // Phân loại quân đoàn Clone theo phe để xử lý chắn đạn và chia hỏa lực
    this.leftClones.length = 0;
    this.rightClones.length = 0;
    for (let i = 0; i < this.cloneArmies.length; i++) {
      const army = this.cloneArmies[i];
      if (army.isAlive) {
        for (let j = 0; j < army.minions.length; j++) {
          const c = army.minions[j];
          if (c && c.isAlive) {
            if (c.team === "LEFT") this.leftClones.push(c);
            else this.rightClones.push(c);
          }
        }
      }
    }
    const leftClones = this.leftClones;
    const rightClones = this.rightClones;

    // Phân loại tháp pháo theo phe để xử lý nhắm bắn và phá hủy trụ
    this.leftTurrets.length = 0;
    this.rightTurrets.length = 0;
    for (let i = 0; i < this.turrets.length; i++) {
      const t = this.turrets[i];
      if (t && t.isAlive) {
        if (t.team === "LEFT") this.leftTurrets.push(t);
        else this.rightTurrets.push(t);
      }
    }
    const leftTurrets = this.leftTurrets;
    const rightTurrets = this.rightTurrets;

    // 1.5 Cập nhật Spatial Grid phân vùng không gian O(1)
    if (this.spatialGrid) {
      this.spatialGrid.clear();
      for (let i = 0; i < this.units.length; i++) {
        const u = this.units[i];
        if (u && u.isAlive) {
          this.spatialGrid.insert(u);
        }
      }
    }

    // 2. Cập nhật các tướng xe tăng
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (!u.isAlive) continue;
      const enemies = u.team === "LEFT" ? rightUnits : leftUnits;
      const allies = u.team === "LEFT" ? leftUnits : rightUnits;
      const enemyClones = u.team === "LEFT" ? rightClones : leftClones;
      const enemySwarms = u.team === "LEFT" ? rightSwarms : leftSwarms;
      const enemyTurrets = u.team === "LEFT" ? rightTurrets : leftTurrets;

      const bullet = u.update(dt, enemies, allies, this.width, this.height, this.shapes, enemyClones, enemySwarms, enemyTurrets, this.spatialGrid);
      if (Array.isArray(bullet)) {
        for (let bIdx = 0; bIdx < bullet.length; bIdx++) this.bullets.push(bullet[bIdx]);
      } else if (bullet) {
        this.bullets.push(bullet);
      }
    }

    // 3. Cập nhật đạn pháo (In-place compaction siêu mượt, loại bỏ hoàn toàn array splice)
    let bWrite = 0;
    for (let i = 0; i < this.bullets.length; i++) {
      const b = this.bullets[i];
      const enemies = b.owner.team === "LEFT" ? rightUnits : leftUnits;
      const enemySwarms = b.owner.team === "LEFT" ? rightSwarms : leftSwarms;
      const enemyClones = b.owner.team === "LEFT" ? rightClones : leftClones;
      const enemyTurrets = b.owner.team === "LEFT" ? rightTurrets : leftTurrets;
      b.update(dt, enemies, this.shapes, enemySwarms, enemyClones, enemyTurrets, this.spatialGrid);
      if (b.isAlive) {
        this.bullets[bWrite++] = b;
      }
    }
    this.bullets.length = bWrite;

    // 3.5. Cập nhật tháp pháo tự hành Sentry Turret (Tier C / Rose)
    let tWrite = 0;
    for (let i = 0; i < this.turrets.length; i++) {
      const t = this.turrets[i];
      const enemies = t.team === "LEFT" ? rightUnits : leftUnits;
      t.update(dt, enemies, this.shapes, this.bullets);
      if (t.isAlive) {
        this.turrets[tWrite++] = t;
      }
    }
    this.turrets.length = tWrite;

    // 3.6. Cập nhật Kiếm khí lưỡi liềm (Team Bracelet)
    let cwWrite = 0;
    for (let i = 0; i < this.crescentWaves.length; i++) {
      const cw = this.crescentWaves[i];
      const enemies = cw.owner.team === "LEFT" ? rightUnits : leftUnits;
      const enemySwarms = cw.owner.team === "LEFT" ? rightSwarms : leftSwarms;
      const enemyClones = cw.owner.team === "LEFT" ? rightClones : leftClones;
      cw.update(dt, enemies, this.shapes, enemySwarms, enemyClones);
      if (cw.isAlive) {
        this.crescentWaves[cwWrite++] = cw;
      }
    }
    this.crescentWaves.length = cwWrite;

    // 3.7. Cập nhật Bầy bay (Finger Heart / Tier B)
    let swWrite = 0;
    for (let i = 0; i < this.swarms.length; i++) {
      const s = this.swarms[i];
      const enemies = s.team === "LEFT" ? rightUnits : leftUnits;
      s.update(dt, enemies, this.shapes);
      if (s.isAlive) {
        this.swarms[swWrite++] = s;
      }
    }
    this.swarms.length = swWrite;

    // 3.8. Cập nhật Quân đoàn Clone (Divine Fingers / Tier B)
    let caWrite = 0;
    for (let i = 0; i < this.cloneArmies.length; i++) {
      const ca = this.cloneArmies[i];
      const enemies = ca.team === "LEFT" ? rightUnits : leftUnits;
      ca.update(dt, enemies, this.shapes, this.width, this.height, this.bullets);
      if (ca.isAlive) {
        this.cloneArmies[caWrite++] = ca;
      }
    }
    this.cloneArmies.length = caWrite;

    // 3.85. Cập nhật Sóng xung kích đập đất (Tier B / Sunglasses)
    let gsWrite = 0;
    for (let i = 0; i < this.groundSlams.length; i++) {
      const gs = this.groundSlams[i];
      const enemies = gs.team === "LEFT" ? rightUnits : leftUnits;
      const enemyClones = gs.team === "LEFT" ? rightClones : leftClones;
      const enemySwarms = gs.team === "LEFT" ? rightSwarms : leftSwarms;
      gs.update(dt, enemies, this.shapes, enemyClones, enemySwarms);
      if (gs.isAlive) {
        this.groundSlams[gsWrite++] = gs;
      }
    }
    this.groundSlams.length = gsWrite;

    // 3.86. Cập nhật Phun lửa + vũng cháy (Tier B / Corgi 299 Xu)
    let fbWrite = 0;
    for (let i = 0; i < this.flameBreaths.length; i++) {
      const fb = this.flameBreaths[i];
      const enemies = fb.team === "LEFT" ? rightUnits : leftUnits;
      const enemyClones = fb.team === "LEFT" ? rightClones : leftClones;
      const enemySwarms = fb.team === "LEFT" ? rightSwarms : leftSwarms;
      fb.update(dt, enemies, this.shapes, enemyClones, enemySwarms);
      if (fb.isAlive) {
        this.flameBreaths[fbWrite++] = fb;
      }
    }
    this.flameBreaths.length = fbWrite;

    // 3.87. Cập nhật Tia điện tĩnh Tier D (Static Zap)
    let szWrite = 0;
    for (let i = 0; i < this.staticZaps.length; i++) {
      const sz = this.staticZaps[i];
      const enemies = sz.owner ? (sz.owner.team === "LEFT" ? rightUnits : leftUnits) : [];
      const enemyClones = sz.owner ? (sz.owner.team === "LEFT" ? rightClones : leftClones) : [];
      const enemySwarms = sz.owner ? (sz.owner.team === "LEFT" ? rightSwarms : leftSwarms) : [];
      sz.update(dt, enemies, this.shapes, enemySwarms, enemyClones);
      if (sz.isAlive) {
        this.staticZaps[szWrite++] = sz;
      }
    }
    this.staticZaps.length = szWrite;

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

    // 6. Cập nhật bom chùm (Gây sát thương toàn diện heroes, clones, swarms)
    let bmWrite = 0;
    for (let i = 0; i < this.bombs.length; i++) {
      const bm = this.bombs[i];
      const enemies = bm.owner.team === "LEFT" ? rightUnits : leftUnits;
      const enemyClones = bm.owner.team === "LEFT" ? this.rightClones : this.leftClones;
      const enemySwarms = bm.owner.team === "LEFT" ? this.rightSwarms : this.leftSwarms;
      bm.update(dt, enemies, enemyClones, enemySwarms);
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

    // Hệ toạ độ chiến trường mở rộng 1.6x, hiển thị vừa khít toàn màn hình
    ctx.setTransform(this.dpr * this.viewScale, 0, 0, this.dpr * this.viewScale, 0, 0);

    const shake = window.fxManager.shakeOffset;
    ctx.translate(shake.x, shake.y);

    // Vẽ nền sàn đấu siêu tốc bằng pre-rendered canvas (1 lần blit, 0 CPU overhead)
    ctx.drawImage(this.bgCanvas, 0, 0, this.width, this.height);
    this.drawCenterLine(ctx);

    // Vẽ hình khối Diep.io (Yellow Square, Triangle, Pentagon, Alpha Boss)
    for (let i = 0; i < this.shapes.length; i++) this.shapes[i].draw(ctx);

    // Vẽ tháp pháo tự hành (Sentry Turrets)
    for (let i = 0; i < this.turrets.length; i++) this.turrets[i].draw(ctx);

    // Vẽ Kiếm khí lưỡi liềm (Crescent Blade Waves)
    for (let i = 0; i < this.crescentWaves.length; i++) this.crescentWaves[i].draw(ctx);

    for (let i = 0; i < this.lasers.length; i++) this.lasers[i].draw(ctx);
    for (let i = 0; i < this.nukes.length; i++) this.nukes[i].draw(ctx);

    for (let i = 0; i < this.bombs.length; i++) this.bombs[i].draw(ctx);
    for (let i = 0; i < this.rockets.length; i++) this.rockets[i].draw(ctx);
    for (let i = 0; i < this.bullets.length; i++) this.bullets[i].draw(ctx);

    // Vẽ Quân đoàn Clone (Divine Fingers / Tier B)
    for (let i = 0; i < this.cloneArmies.length; i++) this.cloneArmies[i].draw(ctx);

    // Vẽ Sóng xung kích đập đất (Sunglasses / Tier B) trên mặt đất
    for (let i = 0; i < this.groundSlams.length; i++) this.groundSlams[i].draw(ctx);

    // Vẽ Vũng cháy lập lòe dưới mặt đất (Corgi 299 Xu)
    for (let i = 0; i < this.flameBreaths.length; i++) this.flameBreaths[i].drawGround(ctx);

    // Sắp xếp z-index không sinh rác bộ nhớ GC (throttle sort mỗi 3 frames để tiết kiệm CPU)
    // Ưu tiên: Quân lính thường vẽ theo y-index, VUA CỦA PHE (Team King) luôn vẽ sau cùng ở layer cao nhất
    this.zSortFrame = (this.zSortFrame || 0) + 1;
    if (this.zSortFrame % 3 === 0 || this.sortedUnits.length === 0) {
      this.sortedUnits.length = 0;
      for (let i = 0; i < this.units.length; i++) {
        if (this.units[i].isAlive) this.sortedUnits.push(this.units[i]);
      }
      this.sortedUnits.sort((a, b) => {
        const aKing = a.isTeamKing ? 1 : 0;
        const bKing = b.isTeamKing ? 1 : 0;
        if (aKing !== bKing) return aKing - bKing;
        return a.y - b.y;
      });
    }
    for (let i = 0; i < this.sortedUnits.length; i++) {
      const u = this.sortedUnits[i];
      if (u.isAlive) u.draw(ctx);
    }

    // Vẽ Bầy bay (Flying Swarm) ở layer trên không trung
    for (let i = 0; i < this.swarms.length; i++) this.swarms[i].draw(ctx);

    // Vẽ Luồng lửa hình nón, khói đen bốc lên & tàn lửa (Corgi 299 Xu)
    for (let i = 0; i < this.flameBreaths.length; i++) this.flameBreaths[i].draw(ctx);

    // Vẽ Tia điện tĩnh zic-zac sắc nét (Tier D / Static Zap)
    for (let i = 0; i < this.staticZaps.length; i++) this.staticZaps[i].draw(ctx);

    window.fxManager.draw(ctx);

    ctx.restore();
  }

  // Vạch kẻ thẳng tối giản ngăn đôi chiến tuyến (Trùng khớp 100% với đường lưới ô vuông)
  drawCenterLine(ctx) {
    const midX = Math.round(this.width * 0.5) + 0.5;
    ctx.save();
    ctx.strokeStyle = "rgba(100, 116, 139, 0.42)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(midX, 0);
    ctx.lineTo(midX, this.height);
    ctx.stroke();
    ctx.restore();
  }

  // Quản lý Chế độ chơi: Vô Tận (Endless) vs Đấu 30 Phút (Timed Match)
  setGameMode(mode, durationMinutes = 30) {
    this.gameMode = mode === "timed" ? "timed" : "endless";
    this.matchDurationMs = durationMinutes * 60 * 1000;
    this.matchTimeRemaining = this.matchDurationMs;
    this.isMatchFinished = false;
    this.restartCountdown = 0;
    this.hideVictoryOverlay();
    this.updateMatchHud();
    this.pushNotification(
      this.gameMode === "timed" 
        ? `Switched to: ${durationMinutes}-Min Timed Match ⏱️`
        : "Switched to: Endless Mode ♾️",
      "#0284c7"
    );
  }

  updateMatchTimer(dt) {
    if (this.gameMode === "timed" && !this.isMatchFinished) {
      this.matchTimeRemaining = Math.max(0, this.matchTimeRemaining - dt);
      this.updateMatchHud();
      if (this.matchTimeRemaining <= 0) {
        this.finishTimedMatch();
      }
    } else if (this.isMatchFinished) {
      this.restartCountdown = Math.max(0, this.restartCountdown - dt);
      this.updateRestartCountdownUI();
      if (this.restartCountdown <= 0) {
        this.startNewMatch();
      }
    }
  }

  updateMatchHud() {
    const modeLabel = document.getElementById("matchModeLabel");
    const timerDisplay = document.getElementById("matchTimerDisplay");
    if (!modeLabel || !timerDisplay) return;

    if (this.gameMode === "endless") {
      modeLabel.innerText = "GAME MODE";
      timerDisplay.innerText = "⚡ ENDLESS";
      timerDisplay.className = "match-timer-display endless";
    } else {
      const totalSec = Math.ceil(this.matchTimeRemaining / 1000);
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      modeLabel.innerText = "30-MIN TIMED";
      timerDisplay.innerText = `⏱️ ${formatted}`;
      timerDisplay.className = totalSec <= 60 ? "match-timer-display critical" : "match-timer-display timed";
    }
  }

  finishTimedMatch() {
    if (this.isMatchFinished) return;
    this.isMatchFinished = true;
    this.restartCountdown = 15000; // 15-second intermission before new match

    const blueKills = this.scores.team1.kills;
    const redKills = this.scores.team2.kills;
    const blueLikes = this.scores.team1.likes;
    const redLikes = this.scores.team2.likes;

    let winner = "DRAW";
    if (blueKills > redKills) winner = "BLUE";
    else if (redKills > blueKills) winner = "RED";
    else if (blueLikes > redLikes) winner = "BLUE";
    else if (redLikes > blueLikes) winner = "RED";

    // Sound effect & fireworks
    if (window.soundEngine && window.soundEngine.playLevelUp) {
      window.soundEngine.playLevelUp();
    }
    if (window.fxManager && window.fxManager.spawnExplosion) {
      for (let i = 0; i < 8; i++) {
        setTimeout(() => {
          if (window.fxManager) {
            const rx = this.width * (0.2 + Math.random() * 0.6);
            const ry = this.height * (0.2 + Math.random() * 0.5);
            const col = winner === "BLUE" ? "#0284c7" : winner === "RED" ? "#e11d48" : "#f59e0b";
            window.fxManager.spawnExplosion(rx, ry, 35, col, [3, 8]);
          }
        }, i * 200);
      }
    }

    this.showVictoryOverlay(winner, blueKills, redKills, blueLikes, redLikes);
  }

  showVictoryOverlay(winner, blueKills, redKills, blueLikes, redLikes) {
    const overlay = document.getElementById("matchVictoryOverlay");
    const title = document.getElementById("victoryTitle");
    const subtitle = document.getElementById("victorySubtitle");
    const blueScore = document.getElementById("vicBlueScore");
    const redScore = document.getElementById("vicRedScore");
    const blueLikesEl = document.getElementById("vicBlueLikes");
    const redLikesEl = document.getElementById("vicRedLikes");
    const kingCard = document.getElementById("victoryKingCard");
    const kingNameEl = document.getElementById("vicKingName");
    const kingLevelEl = document.getElementById("vicKingLevel");
    const kingStatsEl = document.getElementById("vicKingStats");
    const kingCanvas = document.getElementById("vicKingAvatarCanvas");
    const kingBadgeTag = document.getElementById("vicKingBadgeTag");

    if (overlay && title) {
      const winningTeamUnits = winner === "BLUE" ? this.leftUnits : (winner === "RED" ? this.rightUnits : []);
      const winningTeamName = winner === "BLUE" ? this.config.team1.name : (winner === "RED" ? this.config.team2.name : "");

      if (winner === "BLUE") {
        title.innerText = "🏆 BLUE TEAM VICTORIOUS!";
        title.className = "victory-title blue-win";
        if (subtitle) subtitle.innerText = `Awesome! Congratulations ${this.config.team1.name} for claiming supreme victory!`;
      } else if (winner === "RED") {
        title.innerText = "🏆 RED TEAM VICTORIOUS!";
        title.className = "victory-title red-win";
        if (subtitle) subtitle.innerText = `Awesome! Congratulations ${this.config.team2.name} for claiming supreme victory!`;
      } else {
        title.innerText = "🤝 MATCH TIED!";
        title.className = "victory-title draw-match";
        if (subtitle) subtitle.innerText = "An evenly matched battle between both factions!";
      }

      // Tìm vị Vua của phe chiến thắng (hoặc chiến binh xuất sắc nhất)
      if (kingCard) {
        if (winner !== "DRAW" && winningTeamUnits.length > 0) {
          const king = winningTeamUnits.find(u => u && u.isAlive && u.isTeamKing) || winningTeamUnits[0];
          kingCard.style.display = "flex";
          if (kingBadgeTag) kingBadgeTag.innerText = `👑 ${winningTeamName} SUPREME KING`;
          if (kingNameEl) kingNameEl.innerText = king.name || "Unknown King";
          if (kingLevelEl) kingLevelEl.innerText = `LV.${king.level || 1}`;
          if (kingStatsEl) kingStatsEl.innerText = `${king.kills || 0} Kills • ${king.assists || 0} Assists`;

          if (kingCanvas && king.avatar) {
            const kCtx = kingCanvas.getContext("2d");
            if (kCtx) {
              kCtx.clearRect(0, 0, kingCanvas.width, kingCanvas.height);
              kCtx.drawImage(king.avatar, 0, 0, kingCanvas.width, kingCanvas.height);
            }
          }
        } else {
          kingCard.style.display = "none";
        }
      }

      if (blueScore) blueScore.innerText = `${blueKills} Kills`;
      if (redScore) redScore.innerText = `${redKills} Kills`;
      if (blueLikesEl) blueLikesEl.innerText = `${blueLikes} Likes`;
      if (redLikesEl) redLikesEl.innerText = `${redLikes} Likes`;

      overlay.classList.remove("hidden");
      overlay.classList.add("active");
    }
  }

  hideVictoryOverlay() {
    const overlay = document.getElementById("matchVictoryOverlay");
    if (overlay) {
      overlay.classList.remove("active");
      overlay.classList.add("hidden");
    }
  }

  updateRestartCountdownUI() {
    const label = document.getElementById("victoryRestartLabel");
    const fill = document.getElementById("victoryProgressFill");
    if (label) {
      const sec = Math.ceil(this.restartCountdown / 1000);
      label.innerText = `Next match starts in: ${sec}s`;
    }
    if (fill) {
      const pct = Math.max(0, Math.min(100, (this.restartCountdown / 15000) * 100));
      fill.style.width = `${pct}%`;
    }
  }

  startNewMatch() {
    this.hideVictoryOverlay();
    this.resetGame();
    this.matchTimeRemaining = this.matchDurationMs;
    this.isMatchFinished = false;
    this.pushNotification("Starting a new 30-minute match!", "#10b981");
  }

  loop(timestamp) {
    const dt = Math.min(timestamp - this.lastTime, 100);
    this.lastTime = timestamp;

    this.update(dt, timestamp);
    this.draw();

    requestAnimationFrame((t) => this.loop(t));
  }
}

function initTikTokGame() {
  if (!window.tiktokGame) {
    window.tiktokGame = new TikTokWarfareGame();
  }
  return window.tiktokGame;
}
if (typeof window !== "undefined") {
  window.TikTokWarfareGame = TikTokWarfareGame;
  window.initTikTokGame = initTikTokGame;
}
if (typeof global !== "undefined") {
  global.TikTokWarfareGame = TikTokWarfareGame;
  global.initTikTokGame = initTikTokGame;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTikTokGame);
} else {
  initTikTokGame();
}
