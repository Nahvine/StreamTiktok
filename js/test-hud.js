/**
 * TIKTOK WARFARE - TEST & PLAY STUDIO HUD
 * -----------------------------------------
 * Giao diện điều khiển, thử nghiệm toàn diện & chơi trực tiếp nhân vật:
 * 1. Tạo nhân vật (Spawn Unit) cho phe Lam, Đỏ hoặc Titan Boss.
 * 2. Chơi nhân vật (Direct Play): Chọn tướng, D-pad / WASD, bắn pháo, tiến hóa Class 1-5.
 * 3. Giả lập bình luận (Chat Simulator): Gửi comment, lệnh di chuyển/tiến hóa, hiện speech bubbles.
 * 4. Thả quà & kỹ năng (Gift Simulator): Kích hoạt toàn bộ 9 quà tặng TikTok từ tướng đã chọn.
 * 5. Tự động bấm tym theo thời gian (Auto-Like Timer & Spammer): Đặt số lượng tym trong khoảng thời gian,
 *    có thanh tiến trình, tốc độ tym/giây và đếm ngược thời gian thực.
 *
 * Chuẩn thiết kế: WinUI 3 / Material 3 Acrylic Glassmorphism ("Minimal - Modern - Smooth Animation").
 */

(function () {
  "use strict";

  class TestStudioHUD {
    constructor() {
      this.game = null;
      this.isOpen = false;
      this.activeTab = "play"; // 'play' | 'spawn' | 'chat' | 'skills' | 'autolike'
      this.selectedUnit = null;
      this.wasdEnabled = false;

      // Bộ đếm giờ Auto-Like
      this.autoLike = {
        isActive: false,
        targetMode: "selected", // 'selected' | 'left' | 'right' | 'both'
        totalLikes: 100,
        durationSec: 10,
        sentLikes: 0,
        startTime: 0,
        intervalId: null,
        batchTimerId: null
      };

      this.initDom();
      this.bindGlobalShortcuts();
    }

    init(game) {
      this.game = game;
      // Hook post draw để vẽ vòng mục tiêu (Target Reticle) quanh tướng đang chọn
      if (game) {
        const origDraw = game.draw.bind(game);
        game.draw = () => {
          origDraw();
          this.drawTargetReticle(game.ctx);
        };

        // Bắt sự kiện click trên canvas để chọn tướng trực tiếp
        if (game.canvas) {
          game.canvas.addEventListener("click", (e) => this.handleCanvasClick(e));
        }
      }
      this.refreshUnitDropdown();
    }

    // Tạo HTML giao diện WinUI 3 Acrylic Dock
    initDom() {
      const container = document.createElement("div");
      container.id = "testStudioHud";
      container.className = "test-studio-hud collapsed";
      container.innerHTML = `
        <div class="test-studio-card">
          <!-- Header Bar -->
          <div class="test-studio-header">
            <div class="test-studio-title-wrap">
              <span class="test-studio-icon">🎮</span>
              <div class="test-studio-title-box">
                <span class="test-studio-title">Test & Play Studio</span>
                <span class="test-studio-subtitle" id="tsTargetStatus">Chưa chọn tướng (Click tướng trên sân)</span>
              </div>
            </div>
            <div class="test-studio-header-actions">
              <button class="test-studio-btn-icon" id="tsRefreshBtn" title="Làm mới danh sách tướng">🔄</button>
              <button class="test-studio-btn-icon" id="tsCloseBtn" title="Đóng Studio (F2)">✕</button>
            </div>
          </div>

          <!-- Navigation Tabs -->
          <div class="test-studio-tabs">
            <button class="ts-tab-btn active" data-tab="play">🎮 Chơi Tướng</button>
            <button class="ts-tab-btn" data-tab="spawn">➕ Tạo Tướng</button>
            <button class="ts-tab-btn" data-tab="chat">💬 Bình Luận</button>
            <button class="ts-tab-btn" data-tab="skills">🎁 Thả Kỹ Năng</button>
            <button class="ts-tab-btn" data-tab="autolike">⏱️ Auto Tym</button>
          </div>

          <!-- Tab 1: Chơi Tướng (Direct Play & Control) -->
          <div class="ts-tab-content active" id="tsTabPlay">
            <!-- Unit Selector & Live Card -->
            <div class="ts-section">
              <div class="ts-row-between">
                <label class="ts-label">Chọn tướng điều khiển:</label>
                <select class="ts-select" id="tsUnitSelect">
                  <option value="">-- Chọn một tướng --</option>
                </select>
              </div>

              <!-- Live Unit Stats Card -->
              <div class="ts-unit-card" id="tsUnitCard">
                <div class="ts-unit-avatar-wrap">
                  <img id="tsUnitAvatar" src="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44'><circle cx='22' cy='22' r='20' fill='%2364748b'/></svg>" alt="Avatar" class="ts-unit-avatar" />
                  <span class="ts-unit-team-pill" id="tsUnitTeamPill">PHE</span>
                </div>
                <div class="ts-unit-info">
                  <div class="ts-row-between">
                    <span class="ts-unit-name" id="tsUnitName">Chưa chọn</span>
                    <span class="ts-badge-class" id="tsUnitClass">BASIC</span>
                  </div>
                  <!-- HP Bar -->
                  <div class="ts-hp-bar-wrap">
                    <div class="ts-hp-bar-fill" id="tsUnitHpFill" style="width: 100%;"></div>
                  </div>
                  <div class="ts-unit-substats">
                    <span id="tsUnitHpText">HP: 0 / 0</span>
                    <span id="tsUnitLevelText">Lv. 1</span>
                    <span id="tsUnitAtkText">ATK: 130</span>
                    <span id="tsUnitKillsText">⚔️ 0</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Direct Controls: D-Pad & Fire -->
            <div class="ts-section">
              <div class="ts-row-between">
                <label class="ts-label">Điều Khiển Di Chuyển & Bắn:</label>
                <label class="ts-toggle-label">
                  <input type="checkbox" id="tsWasdCheckbox" />
                  <span>Bật phím W/A/S/D & Space</span>
                </label>
              </div>

              <div class="ts-dpad-layout">
                <button class="ts-dpad-btn up" id="tsMoveUpBtn" title="Di chuyển lên (W)">⬆️</button>
                <div class="ts-dpad-middle">
                  <button class="ts-dpad-btn left" id="tsMoveLeftBtn" title="Di chuyển trái (A)">⬅️</button>
                  <button class="ts-dpad-fire-btn" id="tsFireBtn" title="Bắn pháo (Space / Click)">🔥 BẮN</button>
                  <button class="ts-dpad-btn right" id="tsMoveRightBtn" title="Di chuyển phải (D)">➡️</button>
                </div>
                <button class="ts-dpad-btn down" id="tsMoveDownBtn" title="Di chuyển xuống (S)">⬇️</button>
              </div>
            </div>

            <!-- Class Evolutions & Quick Buffs -->
            <div class="ts-section">
              <label class="ts-label">Tiến Hóa Class & Trợ Lực:</label>
              <div class="ts-grid-3">
                <button class="ts-btn ts-btn-blue" id="tsEvolveTankBtn">🛡️ 1. Tanker</button>
                <button class="ts-btn ts-btn-blue" id="tsEvolveSniperBtn">🎯 2. Sniper</button>
                <button class="ts-btn ts-btn-blue" id="tsEvolveSupportBtn">💚 3. Support</button>
                <button class="ts-btn ts-btn-blue" id="tsEvolveDestroyerBtn">💣 4. Pháo Cối</button>
                <button class="ts-btn ts-btn-blue" id="tsEvolveTwinBtn">⚡ 5. Twin Fast</button>
                <button class="ts-btn ts-btn-gold" id="tsEvolveBossBtn">👑 Titan Boss</button>
              </div>
              <div class="ts-grid-3" style="margin-top: 6px;">
                <button class="ts-btn ts-btn-subtle" id="tsLevelUpBtn">⭐ +1 Level</button>
                <button class="ts-btn ts-btn-subtle" id="tsHealBtn">💚 Hồi +1500 HP</button>
                <button class="ts-btn ts-btn-subtle" id="tsDamageBtn" style="color: #f43f5e;">💔 Đánh -1200 HP</button>
              </div>
            </div>
          </div>

          <!-- Tab 2: Tạo Tướng (Spawn Unit) -->
          <div class="ts-tab-content" id="tsTabSpawn">
            <div class="ts-section">
              <label class="ts-label">Chọn Phe Muốn Tạo:</label>
              <div class="ts-team-selector">
                <label class="ts-team-radio blue">
                  <input type="radio" name="tsSpawnTeam" value="LEFT" checked />
                  <span>🔵 Phe Lam (Blue)</span>
                </label>
                <label class="ts-team-radio red">
                  <input type="radio" name="tsSpawnTeam" value="RIGHT" />
                  <span>🔴 Phe Đỏ (Red)</span>
                </label>
                <label class="ts-team-radio boss">
                  <input type="radio" name="tsSpawnTeam" value="BOSS" />
                  <span>👑 Titan Boss</span>
                </label>
              </div>
            </div>

            <div class="ts-section">
              <label class="ts-label">Tên Người Chơi (TikTok User):</label>
              <div class="ts-input-wrap">
                <input type="text" class="ts-input" id="tsSpawnNameInput" placeholder="VD: TikTokViewer_88" />
                <button class="ts-btn ts-btn-subtle" id="tsRandomNameBtn" title="Tạo tên ngẫu nhiên">🎲 Ngẫu Nhiên</button>
              </div>
            </div>

            <div class="ts-section">
              <button class="ts-btn ts-btn-primary" id="tsSpawnSubmitBtn">
                <span>🚀 TẠO TƯỚNG VÀ VÀO CHƠI NGAY</span>
              </button>
            </div>

            <div class="ts-section" style="border-top: 1px solid rgba(255,255,255,0.08); padding-top: 10px;">
              <label class="ts-label">Tạo Nhanh Theo Đội Hình:</label>
              <div class="ts-grid-3">
                <button class="ts-btn ts-btn-blue" id="tsSpawn3BlueBtn">🔵 +3 Tướng Lam</button>
                <button class="ts-btn ts-btn-red" id="tsSpawn3RedBtn">🔴 +3 Tướng Đỏ</button>
                <button class="ts-btn ts-btn-subtle" id="tsBalanceSpawnBtn">⚖️ Cân Bằng Phe</button>
              </div>
            </div>
          </div>

          <!-- Tab 3: Giả Lập Bình Luận (Chat Simulator) -->
          <div class="ts-tab-content" id="tsTabChat">
            <div class="ts-section">
              <div class="ts-row-between">
                <label class="ts-label">Bình luận nhân danh:</label>
                <span class="ts-highlight" id="tsChatSenderName">Tướng đang chọn</span>
              </div>
              <div class="ts-input-wrap">
                <input type="text" class="ts-input" id="tsChatInput" placeholder="Nhập comment hoặc lệnh (VD: up, down, 1, 2, attack)..." />
                <button class="ts-btn ts-btn-primary" id="tsChatSendBtn">Gửi</button>
              </div>
            </div>

            <div class="ts-section">
              <label class="ts-label">Lệnh Di Chuyển Nhanh:</label>
              <div class="ts-chip-row">
                <button class="ts-chip" data-cmd="up">⬆️ up</button>
                <button class="ts-chip" data-cmd="down">⬇️ down</button>
                <button class="ts-chip" data-cmd="left">⬅️ left</button>
                <button class="ts-chip" data-cmd="right">➡️ right</button>
                <button class="ts-chip" data-cmd="ban">🔫 ban</button>
              </div>
            </div>

            <div class="ts-section">
              <label class="ts-label">Lệnh Chọn Nghề (Class Evolution):</label>
              <div class="ts-chip-row">
                <button class="ts-chip" data-cmd="1">🛡️ 1 (Tanker)</button>
                <button class="ts-chip" data-cmd="2">🎯 2 (Sniper)</button>
                <button class="ts-chip" data-cmd="3">💚 3 (Support)</button>
                <button class="ts-chip" data-cmd="4">💣 4 (Destroyer)</button>
                <button class="ts-chip" data-cmd="5">⚡ 5 (Twin)</button>
              </div>
            </div>

            <div class="ts-section">
              <label class="ts-label">Bình Luận Khẩu Hiệu Chiến Đấu:</label>
              <div class="ts-chip-row">
                <button class="ts-chip" data-cmd="Tấn công toàn lực! ⚔️">⚔️ Tấn công!</button>
                <button class="ts-chip" data-cmd="Phòng thủ vững vàng! 🛡️">🛡️ Phòng thủ!</button>
                <button class="ts-chip" data-cmd="Thả tim ủng hộ phe nhà! 💖">💖 Bắn tim!</button>
                <button class="ts-chip" data-cmd="Tiêu diệt Boss ngay! 👑">👑 Đánh Boss!</button>
                <button class="ts-chip" data-cmd="Quét sạch phe địch! 🚀">🚀 Quét sạch!</button>
              </div>
            </div>
          </div>

          <!-- Tab 4: Thả Quà & Kỹ Năng (Gift & Skills Simulator) -->
          <div class="ts-tab-content" id="tsTabSkills">
            <div class="ts-section">
              <div class="ts-row-between">
                <label class="ts-label">Thả từ vị trí tướng:</label>
                <span class="ts-highlight" id="tsSkillSenderName">Tướng đang chọn</span>
              </div>
              <div class="ts-skills-grid">
                <button class="ts-skill-btn" id="tsSkillLikeBtn" title="Bắn pháo thường (+1 Like)">
                  <span class="ts-skill-icon">❤️</span>
                  <div class="ts-skill-info">
                    <span class="ts-skill-title">1 Like (Bắn Pháo)</span>
                    <span class="ts-skill-sub">Tym cơ bản</span>
                  </div>
                </button>

                <button class="ts-skill-btn" id="tsSkillLikeSpamBtn" title="Bắn liên thanh (+10 Likes)">
                  <span class="ts-skill-icon">💖</span>
                  <div class="ts-skill-info">
                    <span class="ts-skill-title">+10 Likes (Barrage)</span>
                    <span class="ts-skill-sub">Bắn liên thanh</span>
                  </div>
                </button>

                <button class="ts-skill-btn" id="tsSkillRoseBtn" title="Rose (1 xu): Tháp pháo 2 nòng">
                  <span class="ts-skill-icon">🌹</span>
                  <div class="ts-skill-info">
                    <span class="ts-skill-title">Rose (1 Xu)</span>
                    <span class="ts-skill-sub">Sentry Turret đôi</span>
                  </div>
                </button>

                <button class="ts-skill-btn" id="tsSkillPerfumeBtn" title="Perfume (20 xu): Bầy sinh vật bay">
                  <span class="ts-skill-icon">🌸</span>
                  <div class="ts-skill-info">
                    <span class="ts-skill-title">Perfume (20 Xu)</span>
                    <span class="ts-skill-sub">Bầy quái bay lượn</span>
                  </div>
                </button>

                <button class="ts-skill-btn" id="tsSkillHandHeartBtn" title="Hand Heart (100 xu): Quân đoàn phân thân">
                  <span class="ts-skill-icon">🫰</span>
                  <div class="ts-skill-info">
                    <span class="ts-skill-title">Hand Heart (100 Xu)</span>
                    <span class="ts-skill-sub">Triệu hồi Clone Army</span>
                  </div>
                </button>

                <button class="ts-skill-btn" id="tsSkillBraceletBtn" title="Bracelet: Kiếm khí lưỡi liềm">
                  <span class="ts-skill-icon">📿</span>
                  <div class="ts-skill-info">
                    <span class="ts-skill-title">Team Bracelet</span>
                    <span class="ts-skill-sub">Kiếm Khí Lưỡi Liềm</span>
                  </div>
                </button>

                <button class="ts-skill-btn" id="tsSkillDonutBtn" title="Donut: Tia laze vệ tinh">
                  <span class="ts-skill-icon">🍩</span>
                  <div class="ts-skill-info">
                    <span class="ts-skill-title">Donut</span>
                    <span class="ts-skill-sub">Laze Vệ Tinh Trục Dọc</span>
                  </div>
                </button>

                <button class="ts-skill-btn" id="tsSkillMoneyGunBtn" title="Money Gun: Mưa bom chùm">
                  <span class="ts-skill-icon">💣</span>
                  <div class="ts-skill-info">
                    <span class="ts-skill-title">Money Gun</span>
                    <span class="ts-skill-sub">Mưa Bom Chùm 6 Trái</span>
                  </div>
                </button>

                <button class="ts-skill-btn" id="tsSkillUniverseBtn" title="Universe: Siêu hạt nhân">
                  <span class="ts-skill-icon">🌌</span>
                  <div class="ts-skill-info">
                    <span class="ts-skill-title">TikTok Universe</span>
                    <span class="ts-skill-sub">Siêu Bom Titan Nuke</span>
                  </div>
                </button>

                <button class="ts-skill-btn" id="tsSkillShieldBtn" title="Share: Khiên năng lượng & hồi máu">
                  <span class="ts-skill-icon">🛡️</span>
                  <div class="ts-skill-info">
                    <span class="ts-skill-title">Share (Aegis Shield)</span>
                    <span class="ts-skill-sub">Khiên Hex & Hồi Máu</span>
                  </div>
                </button>

                <button class="ts-skill-btn" id="tsSkillShockwaveBtn" title="Shockwave: Sóng xung kích đẩy lùi">
                  <span class="ts-skill-icon">🌊</span>
                  <div class="ts-skill-info">
                    <span class="ts-skill-title">Shockwave AoE</span>
                    <span class="ts-skill-sub">Sóng Đẩy Lùi Địch</span>
                  </div>
                </button>
              </div>
            </div>
          </div>

          <!-- Tab 5: Tự Động Bấm Tym Theo Thời Gian (Auto-Like Timer) -->
          <div class="ts-tab-content" id="tsTabAutolike">
            <div class="ts-section">
              <label class="ts-label">Mục Tiêu Nhận Tym:</label>
              <div class="ts-team-selector">
                <label class="ts-team-radio">
                  <input type="radio" name="tsAutoLikeTarget" value="selected" checked />
                  <span>🎯 Tướng Đang Chọn</span>
                </label>
                <label class="ts-team-radio blue">
                  <input type="radio" name="tsAutoLikeTarget" value="left" />
                  <span>🔵 Phe Lam</span>
                </label>
                <label class="ts-team-radio red">
                  <input type="radio" name="tsAutoLikeTarget" value="right" />
                  <span>🔴 Phe Đỏ</span>
                </label>
                <label class="ts-team-radio">
                  <input type="radio" name="tsAutoLikeTarget" value="both" />
                  <span>⚔️ Cả Hai Phe</span>
                </label>
              </div>
            </div>

            <!-- Total Likes Configuration -->
            <div class="ts-section">
              <div class="ts-row-between">
                <label class="ts-label">Số Lượng Tym Cần Thả:</label>
                <span class="ts-val-highlight" id="tsAutoLikesVal">100 Tym</span>
              </div>
              <div class="ts-chip-row" style="margin-bottom: 6px;">
                <button class="ts-preset-chip" data-likes="50">50</button>
                <button class="ts-preset-chip active" data-likes="100">100</button>
                <button class="ts-preset-chip" data-likes="250">250</button>
                <button class="ts-preset-chip" data-likes="500">500</button>
                <button class="ts-preset-chip" data-likes="1000">1,000</button>
                <button class="ts-preset-chip" data-likes="5000">5,000</button>
              </div>
              <input type="number" class="ts-input" id="tsAutoLikesInput" min="1" max="50000" value="100" />
            </div>

            <!-- Duration Configuration -->
            <div class="ts-section">
              <div class="ts-row-between">
                <label class="ts-label">Khoảng Thời Gian (Giây):</label>
                <span class="ts-val-highlight" id="tsAutoDurationVal">10 Giây</span>
              </div>
              <div class="ts-chip-row" style="margin-bottom: 6px;">
                <button class="ts-preset-time-chip" data-sec="3">3s</button>
                <button class="ts-preset-time-chip" data-sec="5">5s</button>
                <button class="ts-preset-time-chip active" data-sec="10">10s</button>
                <button class="ts-preset-time-chip" data-sec="20">20s</button>
                <button class="ts-preset-time-chip" data-sec="30">30s</button>
                <button class="ts-preset-time-chip" data-sec="60">60s</button>
              </div>
              <input type="number" class="ts-input" id="tsAutoDurationInput" min="1" max="3600" value="10" />
              <div class="ts-rate-preview" id="tsRatePreview">
                ⚡ Tốc độ dự tính: <b>10.0 tym / giây</b> (Mỗi nhịp bắn mượt mà)
              </div>
            </div>

            <!-- Actions & Progress Monitor -->
            <div class="ts-section">
              <div class="ts-row" style="gap: 8px;">
                <button class="ts-btn ts-btn-primary" id="tsAutoLikeStartBtn" style="flex: 2;">
                  ▶️ BẮT ĐẦU TỰ ĐỘNG THẢ TYM
                </button>
                <button class="ts-btn ts-btn-subtle" id="tsAutoLikeStopBtn" style="flex: 1;" disabled>
                  ⏹️ Dừng Lại
                </button>
              </div>

              <!-- Live Progress Card -->
              <div class="ts-progress-card" id="tsAutoProgressCard">
                <div class="ts-row-between">
                  <span class="ts-prog-status" id="tsProgStatus">Trạng thái: Sẵn sàng</span>
                  <span class="ts-prog-percent" id="tsProgPercent">0%</span>
                </div>
                <div class="ts-prog-bar-wrap">
                  <div class="ts-prog-bar-fill" id="tsProgFill" style="width: 0%;"></div>
                </div>
                <div class="ts-row-between ts-prog-metrics">
                  <span id="tsProgCount">Đã thả: 0 / 100 Tym</span>
                  <span id="tsProgTime">Thời gian: 0.0s / 10.0s</span>
                  <span id="tsProgRate">Tốc độ: 0.0/s</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(container);
      this.dom = container;

      this.bindEvents();
    }

    // Kết nối toàn bộ sự kiện DOM
    bindEvents() {
      // 1. Toggle & Close
      const closeBtn = document.getElementById("tsCloseBtn");
      if (closeBtn) closeBtn.onclick = () => this.toggle(false);

      const refreshBtn = document.getElementById("tsRefreshBtn");
      if (refreshBtn) refreshBtn.onclick = () => this.refreshUnitDropdown();

      // 2. Tab Navigation
      this.dom.querySelectorAll(".ts-tab-btn").forEach((btn) => {
        btn.onclick = () => {
          this.dom.querySelectorAll(".ts-tab-btn").forEach((b) => b.classList.remove("active"));
          this.dom.querySelectorAll(".ts-tab-content").forEach((c) => c.classList.remove("active"));
          btn.classList.add("active");
          const tabName = btn.dataset.tab;
          this.activeTab = tabName;
          const targetContent = document.getElementById(`tsTab${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`);
          if (targetContent) targetContent.classList.add("active");
        };
      });

      // 3. Unit Selector Dropdown
      const unitSelect = document.getElementById("tsUnitSelect");
      if (unitSelect) {
        unitSelect.onchange = () => {
          const id = parseInt(unitSelect.value);
          this.selectUnitById(id);
        };
      }

      // 4. WASD Checkbox
      const wasdCheckbox = document.getElementById("tsWasdCheckbox");
      if (wasdCheckbox) {
        wasdCheckbox.onchange = () => {
          this.wasdEnabled = wasdCheckbox.checked;
          if (this.wasdEnabled && !this.selectedUnit) {
            this.selectFirstAliveUnit();
          }
        };
      }

      // 5. D-Pad buttons
      const moveUpBtn = document.getElementById("tsMoveUpBtn");
      if (moveUpBtn) moveUpBtn.onclick = () => this.moveSelected("up");
      const moveDownBtn = document.getElementById("tsMoveDownBtn");
      if (moveDownBtn) moveDownBtn.onclick = () => this.moveSelected("down");
      const moveLeftBtn = document.getElementById("tsMoveLeftBtn");
      if (moveLeftBtn) moveLeftBtn.onclick = () => this.moveSelected("left");
      const moveRightBtn = document.getElementById("tsMoveRightBtn");
      if (moveRightBtn) moveRightBtn.onclick = () => this.moveSelected("right");

      const fireBtn = document.getElementById("tsFireBtn");
      if (fireBtn) fireBtn.onclick = () => this.fireSelected();

      // 6. Evolutions & Buffs
      this.bindBtn("tsEvolveTankBtn", () => this.evolveSelected("tanker"));
      this.bindBtn("tsEvolveSniperBtn", () => this.evolveSelected("sniper"));
      this.bindBtn("tsEvolveSupportBtn", () => this.evolveSelected("support"));
      this.bindBtn("tsEvolveDestroyerBtn", () => this.evolveSelected("destroyer"));
      this.bindBtn("tsEvolveTwinBtn", () => this.evolveSelected("twin"));
      this.bindBtn("tsEvolveBossBtn", () => this.mutateSelectedToBoss());
      this.bindBtn("tsLevelUpBtn", () => this.levelUpSelected());
      this.bindBtn("tsHealBtn", () => this.healSelected(1500));
      this.bindBtn("tsDamageBtn", () => this.damageSelected(1200));

      // 7. Spawner
      const randomNameBtn = document.getElementById("tsRandomNameBtn");
      const spawnNameInput = document.getElementById("tsSpawnNameInput");
      if (randomNameBtn && spawnNameInput) {
        randomNameBtn.onclick = () => {
          if (window.avatarManager) {
            spawnNameInput.value = window.avatarManager.getRandomName();
          } else {
            spawnNameInput.value = `Viewer_${Math.floor(Math.random() * 900 + 100)}`;
          }
        };
      }

      this.bindBtn("tsSpawnSubmitBtn", () => this.spawnFromForm());
      this.bindBtn("tsSpawn3BlueBtn", () => this.spawnBatch("LEFT", 3));
      this.bindBtn("tsSpawn3RedBtn", () => this.spawnBatch("RIGHT", 3));
      this.bindBtn("tsBalanceSpawnBtn", () => {
        if (this.game) this.game.smartSpawn();
        this.refreshUnitDropdown();
      });

      // 8. Chat Simulator
      const chatInput = document.getElementById("tsChatInput");
      const chatSendBtn = document.getElementById("tsChatSendBtn");
      const sendChat = (textOverride = null) => {
        const text = textOverride || (chatInput ? chatInput.value.trim() : "");
        if (!text) return;
        this.sendComment(text);
        if (chatInput && !textOverride) chatInput.value = "";
      };

      if (chatSendBtn) chatSendBtn.onclick = () => sendChat();
      if (chatInput) {
        chatInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter") sendChat();
        });
      }

      this.dom.querySelectorAll(".ts-chip").forEach((chip) => {
        chip.onclick = () => {
          const cmd = chip.dataset.cmd;
          if (cmd) sendChat(cmd);
        };
      });

      // 9. Gift Simulator
      this.bindBtn("tsSkillLikeBtn", () => this.triggerSelectedLike(1));
      this.bindBtn("tsSkillLikeSpamBtn", () => this.triggerSelectedLike(10));
      this.bindBtn("tsSkillRoseBtn", () => this.triggerSelectedGift("Rose", 1));
      this.bindBtn("tsSkillPerfumeBtn", () => this.triggerSelectedGift("Perfume", 20));
      this.bindBtn("tsSkillHandHeartBtn", () => this.triggerSelectedGift("Hand Heart", 100));
      this.bindBtn("tsSkillBraceletBtn", () => this.triggerSelectedGift("Team Bracelet", 300));
      this.bindBtn("tsSkillDonutBtn", () => this.triggerSelectedGift("Donut", 30));
      this.bindBtn("tsSkillMoneyGunBtn", () => this.triggerSelectedGift("Money Gun", 500));
      this.bindBtn("tsSkillUniverseBtn", () => this.triggerSelectedGift("TikTok Universe", 34999));
      this.bindBtn("tsSkillShieldBtn", () => this.triggerSelectedShield());
      this.bindBtn("tsSkillShockwaveBtn", () => this.triggerSelectedShockwave());

      // 10. Auto-Like Timer Configuration
      const autoLikesInput = document.getElementById("tsAutoLikesInput");
      const autoDurationInput = document.getElementById("tsAutoDurationInput");
      const updateRatePreview = () => {
        const likes = Math.max(1, parseInt(autoLikesInput.value) || 100);
        const duration = Math.max(1, parseInt(autoDurationInput.value) || 10);
        const rate = (likes / duration).toFixed(1);
        const preview = document.getElementById("tsRatePreview");
        const likesVal = document.getElementById("tsAutoLikesVal");
        const durationVal = document.getElementById("tsAutoDurationVal");
        if (preview) preview.innerHTML = `⚡ Tốc độ dự tính: <b>${rate} tym / giây</b> (${likes} tym trong ${duration}s)`;
        if (likesVal) likesVal.innerText = `${likes.toLocaleString()} Tym`;
        if (durationVal) durationVal.innerText = `${duration} Giây`;
      };

      if (autoLikesInput) autoLikesInput.oninput = updateRatePreview;
      if (autoDurationInput) autoDurationInput.oninput = updateRatePreview;

      this.dom.querySelectorAll(".ts-preset-chip").forEach((chip) => {
        chip.onclick = () => {
          this.dom.querySelectorAll(".ts-preset-chip").forEach((c) => c.classList.remove("active"));
          chip.classList.add("active");
          const val = chip.dataset.likes;
          if (autoLikesInput) autoLikesInput.value = val;
          updateRatePreview();
        };
      });

      this.dom.querySelectorAll(".ts-preset-time-chip").forEach((chip) => {
        chip.onclick = () => {
          this.dom.querySelectorAll(".ts-preset-time-chip").forEach((c) => c.classList.remove("active"));
          chip.classList.add("active");
          const val = chip.dataset.sec;
          if (autoDurationInput) autoDurationInput.value = val;
          updateRatePreview();
        };
      });

      this.bindBtn("tsAutoLikeStartBtn", () => this.startAutoLike());
      this.bindBtn("tsAutoLikeStopBtn", () => this.stopAutoLike("Người dùng bấm dừng"));
    }

    bindBtn(id, fn) {
      const el = document.getElementById(id);
      if (el) el.onclick = fn;
    }

    // Phím tắt toàn cục (F2 mở/đóng studio, WASD điều khiển khi bật)
    bindGlobalShortcuts() {
      window.addEventListener("keydown", (e) => {
        // F2 toggle Studio
        if (e.key === "F2") {
          e.preventDefault();
          this.toggle();
          return;
        }

        // Nếu người dùng đang gõ vào input, không chặn phím
        const tag = (e.target && e.target.tagName) || "";
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
          return;
        }

        // WASD & Space điều khiển trực tiếp
        if (this.wasdEnabled && this.selectedUnit && this.selectedUnit.isAlive) {
          const k = e.key.toLowerCase();
          if (k === "w" || k === "arrowup") {
            e.preventDefault();
            this.moveSelected("up");
          } else if (k === "s" || k === "arrowdown") {
            e.preventDefault();
            this.moveSelected("down");
          } else if (k === "a" || k === "arrowleft") {
            e.preventDefault();
            this.moveSelected("left");
          } else if (k === "d" || k === "arrowright") {
            e.preventDefault();
            this.moveSelected("right");
          } else if (k === " " || k === "spacebar") {
            e.preventDefault();
            this.fireSelected();
          }
        }
      });
    }

    toggle(forceState = null) {
      this.isOpen = forceState !== null ? forceState : !this.isOpen;
      if (this.isOpen) {
        this.dom.classList.remove("collapsed");
        this.refreshUnitDropdown();
        this.updateCardUI();
      } else {
        this.dom.classList.add("collapsed");
      }
    }

    // Chọn tướng bằng cách click vào canvas
    handleCanvasClick(e) {
      if (!this.game || !this.game.units) return;
      const rect = this.game.canvas.getBoundingClientRect();
      const scaleX = this.game.width / rect.width;
      const scaleY = this.game.height / rect.height;
      const clickX = (e.clientX - rect.left) * scaleX;
      const clickY = (e.clientY - rect.top) * scaleY;

      let found = null;
      let minDistance = 50; // Bán kính click thoải mái

      for (let i = 0; i < this.game.units.length; i++) {
        const u = this.game.units[i];
        if (!u.isAlive) continue;
        const d = Math.hypot(u.x - clickX, u.y - clickY);
        if (d < (u.radius || 24) + minDistance) {
          minDistance = d;
          found = u;
        }
      }

      if (found) {
        this.setSelectedUnit(found);
        if (window.soundEngine) window.soundEngine.playLevelUp();
        if (window.fxManager) {
          window.fxManager.spawnShockwave(found.x, found.y, 45, found.color, 4);
          window.fxManager.spawnText(found.x, found.y - found.radius - 20, "🎯 SELECTED!", found.color, 14, true);
        }
      }
    }

    setSelectedUnit(unit) {
      this.selectedUnit = unit;
      if (unit) {
        const select = document.getElementById("tsUnitSelect");
        if (select) select.value = unit.id;
      }
      this.updateCardUI();
    }

    selectUnitById(id) {
      if (!this.game || !this.game.units) return;
      const u = this.game.units.find((item) => item.id === id && item.isAlive);
      this.setSelectedUnit(u || null);
    }

    selectFirstAliveUnit() {
      if (!this.game || !this.game.units) return;
      const u = this.game.units.find((item) => item.isAlive);
      if (u) this.setSelectedUnit(u);
    }

    refreshUnitDropdown() {
      const select = document.getElementById("tsUnitSelect");
      if (!select || !this.game) return;

      const currentVal = this.selectedUnit ? this.selectedUnit.id : parseInt(select.value);
      select.innerHTML = `<option value="">-- Chọn một tướng --</option>`;

      const aliveUnits = (this.game.units || []).filter((u) => u.isAlive);
      aliveUnits.forEach((u) => {
        const opt = document.createElement("option");
        opt.value = u.id;
        const teamTag = u.isTitanBoss ? "👑 BOSS" : u.team === "LEFT" ? "🔵 LAM" : "🔴 ĐỎ";
        const classTag = u.getClassName ? u.getClassName().toUpperCase() : u.classType.toUpperCase();
        opt.innerText = `[${teamTag}] ${u.name} (Lv.${u.level} ${classTag})`;
        if (u.id === currentVal) opt.selected = true;
        select.appendChild(opt);
      });

      if (!this.selectedUnit && aliveUnits.length > 0) {
        this.setSelectedUnit(aliveUnits[0]);
      } else if (this.selectedUnit && !this.selectedUnit.isAlive) {
        this.selectedUnit = null;
        this.updateCardUI();
      }
    }

    // Cập nhật thẻ thông tin tướng thời gian thực
    updateCardUI() {
      const u = this.selectedUnit;
      const targetStatus = document.getElementById("tsTargetStatus");
      const nameEl = document.getElementById("tsUnitName");
      const classEl = document.getElementById("tsUnitClass");
      const teamPill = document.getElementById("tsUnitTeamPill");
      const hpFill = document.getElementById("tsUnitHpFill");
      const hpText = document.getElementById("tsUnitHpText");
      const levelText = document.getElementById("tsUnitLevelText");
      const atkText = document.getElementById("tsUnitAtkText");
      const killsText = document.getElementById("tsUnitKillsText");
      const avatarImg = document.getElementById("tsUnitAvatar");
      const chatSender = document.getElementById("tsChatSenderName");
      const skillSender = document.getElementById("tsSkillSenderName");

      if (!u || !u.isAlive) {
        if (targetStatus) targetStatus.innerText = "Chưa chọn tướng (Click tướng trên sân)";
        if (nameEl) nameEl.innerText = "Chưa chọn tướng";
        if (classEl) classEl.innerText = "NONE";
        if (teamPill) {
          teamPill.innerText = "--";
          teamPill.style.background = "#64748b";
        }
        if (hpFill) hpFill.style.width = "0%";
        if (hpText) hpText.innerText = "HP: 0 / 0";
        if (levelText) levelText.innerText = "Lv. 0";
        if (atkText) atkText.innerText = "ATK: 0";
        if (killsText) killsText.innerText = "⚔️ 0";
        if (chatSender) chatSender.innerText = "Chưa chọn";
        if (skillSender) skillSender.innerText = "Chưa chọn";
        return;
      }

      const teamTag = u.isTitanBoss ? "👑 TITAN BOSS" : u.team === "LEFT" ? "🔵 PHE LAM" : "🔴 PHE ĐỎ";
      const teamColor = u.isTitanBoss ? "#f59e0b" : u.team === "LEFT" ? "#0284c7" : "#e11d48";
      const hpPct = Math.max(0, Math.min(100, Math.round((u.hp / u.maxHp) * 100)));

      if (targetStatus) targetStatus.innerText = `Đang chọn: ${u.name} (${teamTag})`;
      if (nameEl) nameEl.innerText = u.name;
      if (classEl) {
        classEl.innerText = u.getClassName ? u.getClassName().toUpperCase() : u.classType.toUpperCase();
        classEl.style.borderColor = u.color;
      }
      if (teamPill) {
        teamPill.innerText = teamTag;
        teamPill.style.background = teamColor;
      }
      if (hpFill) {
        hpFill.style.width = `${hpPct}%`;
        hpFill.style.background = hpPct > 50 ? "#10b981" : hpPct > 25 ? "#f59e0b" : "#e11d48";
      }
      if (hpText) hpText.innerText = `HP: ${Math.round(u.hp).toLocaleString()} / ${Math.round(u.maxHp).toLocaleString()}`;
      if (levelText) levelText.innerText = `Lv. ${u.level}`;
      if (atkText) atkText.innerText = `ATK: ${u.attack}`;
      if (killsText) killsText.innerText = `⚔️ ${u.kills || 0} (Likes: ${u.likes || 0})`;
      if (avatarImg && u.avatar) avatarImg.src = u.avatar;
      if (chatSender) chatSender.innerText = `${u.name} (${teamTag})`;
      if (skillSender) skillSender.innerText = `${u.name} (${teamTag})`;
    }

    // Vẽ vòng chọn (Target Reticle) quanh tướng đang được người dùng chọn
    drawTargetReticle(ctx) {
      const u = this.selectedUnit;
      if (!u || !u.isAlive) return;

      ctx.save();
      const time = performance.now() / 600;
      const r = (u.radius || 26) + 14 + Math.sin(time * 3) * 2.5;

      // Vòng tròn hào quang
      ctx.strokeStyle = u.color || "#00d2ff";
      ctx.lineWidth = 2.5;
      ctx.shadowColor = u.color;
      ctx.shadowBlur = 12;

      ctx.beginPath();
      ctx.arc(u.x, u.y, r, 0, Math.PI * 2);
      ctx.stroke();

      // 4 góc ngoặc nhắm mục tiêu (crosshair brackets)
      ctx.lineWidth = 3.5;
      const bracketLen = 0.35;
      for (let i = 0; i < 4; i++) {
        const startAng = time + (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(u.x, u.y, r + 4, startAng, startAng + bracketLen);
        ctx.stroke();
      }

      // Nhãn "YOU / SELECTED" trên đầu
      ctx.shadowBlur = 0;
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("🎮 CONTROLLING", u.x, u.y - r - 8);

      ctx.restore();
    }

    // ==========================================
    // CÁC HÀNH ĐỘNG ĐIỀU KHIỂN TƯỚNG (PLAY TAB)
    // ==========================================
    moveSelected(dir) {
      if (!this.selectedUnit || !this.selectedUnit.isAlive) {
        this.selectFirstAliveUnit();
      }
      const u = this.selectedUnit;
      if (!u || !u.isAlive) return;

      if (u.moveStep) u.moveStep(dir);
      if (window.fxManager) {
        window.fxManager.spawnDustImpulse(u.x, u.y, dir === "left" ? 0 : Math.PI);
      }
      this.updateCardUI();
    }

    fireSelected() {
      if (!this.selectedUnit || !this.selectedUnit.isAlive) {
        this.selectFirstAliveUnit();
      }
      const u = this.selectedUnit;
      if (!u || !u.isAlive || !this.game) return;

      this.game.triggerUnitLikesBatch(u, 1);
      if (window.fxManager) {
        window.fxManager.spawnShockwave(u.x, u.y, 42, u.color, 5);
      }
      this.updateCardUI();
    }

    evolveSelected(classType) {
      const u = this.selectedUnit;
      if (!u || !u.isAlive) return;
      u.canEvolve = true;
      u.evolveToClass(classType);
      if (window.soundEngine) window.soundEngine.playLevelUp();
      if (window.fxManager) {
        window.fxManager.spawnSpeechBubble(u, `Evolved to [${u.getClassName()}]! ✨`);
      }
      this.updateCardUI();
      this.refreshUnitDropdown();
    }

    mutateSelectedToBoss() {
      const u = this.selectedUnit;
      if (!u || !u.isAlive) return;
      u.mutateToTitanBoss();
      this.updateCardUI();
      this.refreshUnitDropdown();
    }

    levelUpSelected() {
      const u = this.selectedUnit;
      if (!u || !u.isAlive) return;
      if (typeof u.setLevel === "function") {
        u.setLevel(u.level + 1, true);
      } else {
        u.level = Math.min(100, u.level + 1);
        if (window.soundEngine) window.soundEngine.playLevelUp();
      }
      this.updateCardUI();
      this.refreshUnitDropdown();
    }

    healSelected(amt) {
      const u = this.selectedUnit;
      if (!u || !u.isAlive) return;
      u.hp = Math.min(u.maxHp, u.hp + amt);
      if (window.fxManager) {
        window.fxManager.spawnText(u.x, u.y - u.radius - 20, `+${amt} HP`, "#10b981", 16, true);
        window.fxManager.spawnShockwave(u.x, u.y, 50, "#10b981", 5);
      }
      this.updateCardUI();
    }

    damageSelected(amt) {
      const u = this.selectedUnit;
      if (!u || !u.isAlive) return;
      u.takeDamage(amt, null);
      this.updateCardUI();
    }

    // ==========================================
    // TẠO TƯỚNG (SPAWN TAB)
    // ==========================================
    spawnFromForm() {
      if (!this.game) return;
      const teamRadios = document.getElementsByName("tsSpawnTeam");
      let selectedTeam = "LEFT";
      for (let i = 0; i < teamRadios.length; i++) {
        if (teamRadios[i].checked) {
          selectedTeam = teamRadios[i].value;
          break;
        }
      }

      const nameInput = document.getElementById("tsSpawnNameInput");
      let name = (nameInput ? nameInput.value.trim() : "") || (window.avatarManager ? window.avatarManager.getRandomName() : "PlayerOne");
      let avatar = window.avatarManager ? window.avatarManager.getRandomAvatar() : null;

      let unit = null;
      if (selectedTeam === "BOSS") {
        unit = this.game.spawnUnit(Math.random() < 0.5 ? "LEFT" : "RIGHT", name, avatar);
        if (unit) unit.mutateToTitanBoss();
      } else {
        unit = this.game.spawnUnit(selectedTeam, name, avatar);
      }

      if (unit) {
        this.setSelectedUnit(unit);
        this.refreshUnitDropdown();
        this.game.pushNotification(`🎮 Created & Switched to Player: ${unit.name}!`, unit.color);
        // Chuyển sang Tab 1 để chơi ngay
        const playTabBtn = this.dom.querySelector(".ts-tab-btn[data-tab='play']");
        if (playTabBtn) playTabBtn.click();
      }
    }

    spawnBatch(team, count = 3) {
      if (!this.game) return;
      for (let i = 0; i < count; i++) {
        const name = window.avatarManager ? window.avatarManager.getRandomName() : `Warrior_${i + 1}`;
        const avatar = window.avatarManager ? window.avatarManager.getRandomAvatar() : null;
        this.game.spawnUnit(team, name, avatar);
      }
      this.refreshUnitDropdown();
    }

    // ==========================================
    // GIẢ LẬP BÌNH LUẬN (CHAT SIMULATOR)
    // ==========================================
    sendComment(text) {
      if (!this.selectedUnit || !this.selectedUnit.isAlive) {
        this.selectFirstAliveUnit();
      }
      const u = this.selectedUnit;
      if (!u || !u.isAlive || !this.game) return;

      this.game.handleUserComment(u, text);
      this.updateCardUI();
    }

    // ==========================================
    // THẢ QUÀ & KỸ NĂNG (GIFT SIMULATOR)
    // ==========================================
    getGiftOriginUnit() {
      if (this.selectedUnit && this.selectedUnit.isAlive) return this.selectedUnit;
      this.selectFirstAliveUnit();
      return this.selectedUnit;
    }

    triggerSelectedLike(count = 1) {
      const u = this.getGiftOriginUnit();
      if (!u || !this.game) return;
      this.game.triggerUnitLikesBatch(u, count);
      this.updateCardUI();
    }

    triggerSelectedGift(giftName, diamonds) {
      const u = this.getGiftOriginUnit();
      if (!u || !this.game) return;
      this.game.handleUserGift(u, { giftName, diamondCount: diamonds });
      this.updateCardUI();
    }

    triggerSelectedShield() {
      const u = this.getGiftOriginUnit();
      if (!u || !this.game) return;
      this.game.triggerTeamShare(u.team);
      this.updateCardUI();
    }

    triggerSelectedShockwave() {
      const u = this.getGiftOriginUnit();
      if (!u || !this.game) return;
      this.game.triggerShockwave(u.team);
      this.updateCardUI();
    }

    // =========================================================================
    // TỰ ĐỘNG BẤM TYM THEO THỜI GIAN (AUTO-LIKE TIMER & COUNT SPAMMER)
    // =========================================================================
    startAutoLike(options = null) {
      if (this.autoLike.isActive) return;
      if (!this.game) return;

      const likesInput = document.getElementById("tsAutoLikesInput");
      const durationInput = document.getElementById("tsAutoDurationInput");
      const targetRadios = document.getElementsByName("tsAutoLikeTarget");

      let targetMode = (options && options.targetMode) || "selected";
      if (!options && targetRadios) {
        for (let i = 0; i < targetRadios.length; i++) {
          if (targetRadios[i].checked) {
            targetMode = targetRadios[i].value;
            break;
          }
        }
      }

      const totalLikes = (options && options.totalLikes !== undefined)
        ? options.totalLikes
        : Math.max(1, parseInt(likesInput ? likesInput.value : 100) || 100);
      const durationSec = (options && options.durationSec !== undefined)
        ? options.durationSec
        : Math.max(1, parseInt(durationInput ? durationInput.value : 10) || 10);
      const durationMs = durationSec * 1000;

      // Cập nhật trạng thái
      this.autoLike.isActive = true;
      this.autoLike.targetMode = targetMode;
      this.autoLike.totalLikes = totalLikes;
      this.autoLike.durationSec = durationSec;
      this.autoLike.sentLikes = 0;
      this.autoLike.startTime = performance.now();

      // Cập nhật giao diện nút bấm
      const startBtn = document.getElementById("tsAutoLikeStartBtn");
      const stopBtn = document.getElementById("tsAutoLikeStopBtn");
      if (startBtn) startBtn.disabled = true;
      if (stopBtn) stopBtn.disabled = false;

      const progStatus = document.getElementById("tsProgStatus");
      if (progStatus) {
        progStatus.innerText = `Đang thả tym tự động (${(totalLikes / durationSec).toFixed(1)} tym/s)...`;
        progStatus.style.color = "#f43f5e";
      }

      // Tần suất nhịp: 100ms (10 nhịp / giây) để chuyển động cực kỳ mượt mà, không lag UI
      const tickIntervalMs = 100;
      const totalTicks = Math.max(1, Math.floor(durationMs / tickIntervalMs));
      let currentTick = 0;

      this.autoLike.intervalId = setInterval(() => {
        if (!this.autoLike.isActive) {
          clearInterval(this.autoLike.intervalId);
          return;
        }

        currentTick++;
        const now = performance.now();
        const elapsedMs = now - this.autoLike.startTime;
        const targetSent = Math.min(totalLikes, Math.round((currentTick / totalTicks) * totalLikes));
        const batchToSend = targetSent - this.autoLike.sentLikes;

        if (batchToSend > 0) {
          this.dispatchAutoLikeBatch(targetMode, batchToSend);
          this.autoLike.sentLikes += batchToSend;
        }

        // Cập nhật tiến trình thời gian thực
        const pct = Math.min(100, Math.round((this.autoLike.sentLikes / totalLikes) * 100));
        const elapsedSec = Math.min(durationSec, elapsedMs / 1000).toFixed(1);
        const curRate = (elapsedSec > 0 ? this.autoLike.sentLikes / elapsedSec : 0).toFixed(1);

        const progFill = document.getElementById("tsProgFill");
        const progPercent = document.getElementById("tsProgPercent");
        const progCount = document.getElementById("tsProgCount");
        const progTime = document.getElementById("tsProgTime");
        const progRate = document.getElementById("tsProgRate");

        if (progFill) progFill.style.width = `${pct}%`;
        if (progPercent) progPercent.innerText = `${pct}%`;
        if (progCount) progCount.innerText = `Đã thả: ${this.autoLike.sentLikes.toLocaleString()} / ${totalLikes.toLocaleString()} Tym`;
        if (progTime) progTime.innerText = `Thời gian: ${elapsedSec}s / ${durationSec}.0s`;
        if (progRate) progRate.innerText = `Tốc độ: ${curRate}/s`;

        this.updateCardUI();

        // Khi hoàn thành đủ số lượng và thời gian
        if (currentTick >= totalTicks || this.autoLike.sentLikes >= totalLikes) {
          this.finishAutoLike();
        }
      }, tickIntervalMs);
    }

    // Bắn một lượt batch tym đến phe/tướng mục tiêu
    dispatchAutoLikeBatch(targetMode, count) {
      if (!this.game) return;

      if (targetMode === "selected") {
        const u = this.getGiftOriginUnit();
        if (u && u.isAlive) {
          this.game.triggerUnitLikesBatch(u, count);
        } else {
          this.game.triggerTeamLike(Math.random() < 0.5 ? "LEFT" : "RIGHT");
        }
      } else if (targetMode === "left") {
        const allies = (this.game.units || []).filter((u) => u.team === "LEFT" && u.isAlive);
        if (allies.length > 0) {
          const u = allies[Math.floor(Math.random() * allies.length)];
          this.game.triggerUnitLikesBatch(u, count);
        } else {
          this.game.triggerTeamLike("LEFT");
        }
      } else if (targetMode === "right") {
        const allies = (this.game.units || []).filter((u) => u.team === "RIGHT" && u.isAlive);
        if (allies.length > 0) {
          const u = allies[Math.floor(Math.random() * allies.length)];
          this.game.triggerUnitLikesBatch(u, count);
        } else {
          this.game.triggerTeamLike("RIGHT");
        }
      } else if (targetMode === "both") {
        const half = Math.max(1, Math.floor(count / 2));
        this.dispatchAutoLikeBatch("left", half);
        this.dispatchAutoLikeBatch("right", count - half);
      }
    }

    stopAutoLike(reason = "Đã dừng") {
      if (!this.autoLike.isActive) return;
      this.autoLike.isActive = false;
      if (this.autoLike.intervalId) {
        clearInterval(this.autoLike.intervalId);
        this.autoLike.intervalId = null;
      }

      const startBtn = document.getElementById("tsAutoLikeStartBtn");
      const stopBtn = document.getElementById("tsAutoLikeStopBtn");
      if (startBtn) startBtn.disabled = false;
      if (stopBtn) stopBtn.disabled = true;

      const progStatus = document.getElementById("tsProgStatus");
      if (progStatus) {
        progStatus.innerText = `Đã dừng (${reason})`;
        progStatus.style.color = "#94a3b8";
      }
    }

    finishAutoLike() {
      this.autoLike.isActive = false;
      if (this.autoLike.intervalId) {
        clearInterval(this.autoLike.intervalId);
        this.autoLike.intervalId = null;
      }

      const startBtn = document.getElementById("tsAutoLikeStartBtn");
      const stopBtn = document.getElementById("tsAutoLikeStopBtn");
      if (startBtn) startBtn.disabled = false;
      if (stopBtn) stopBtn.disabled = true;

      const progStatus = document.getElementById("tsProgStatus");
      const progFill = document.getElementById("tsProgFill");
      const progPercent = document.getElementById("tsProgPercent");

      if (progStatus) {
        progStatus.innerText = `🎉 Hoàn thành xuất sắc: ${this.autoLike.totalLikes.toLocaleString()} Tym trong ${this.autoLike.durationSec}s!`;
        progStatus.style.color = "#10b981";
      }
      if (progFill) {
        progFill.style.width = "100%";
        progFill.style.background = "#10b981";
      }
      if (progPercent) progPercent.innerText = "100%";

      if (window.soundEngine) window.soundEngine.playLevelUp();
      if (this.game) {
        this.game.pushNotification(
          `🎉 Hoàn thành tự động thả ${this.autoLike.totalLikes.toLocaleString()} Tym trong ${this.autoLike.durationSec} giây!`,
          "#10b981"
        );
      }
    }
  }

  // Khởi tạo và gắn vào window
  window.testStudio = new TestStudioHUD();

  // Tự động gắn kết khi game khởi động
  document.addEventListener("DOMContentLoaded", () => {
    if (window.tiktokGame) {
      window.testStudio.init(window.tiktokGame);
    } else {
      const checkGame = setInterval(() => {
        if (window.tiktokGame) {
          clearInterval(checkGame);
          window.testStudio.init(window.tiktokGame);
        }
      }, 100);
    }
  });
})();
