import { CONFIG } from '../config.js';
import { SceneBuilder } from '../scene/SceneBuilder.js';
import { ServoSound } from '../audio/ServoSound.js';
import { DonateReceiver } from '../network/DonateReceiver.js';

/**
 * GameController (GĐ0 - MVP Luồng Nghiệp Vụ)
 * - Điều phối luồng donate → servo → animation van mở → cối tăng tốc
 * - Đồng bộ với giao diện UI người dùng
 */
export class GameController {
  constructor() {
    this.sceneBuilder = new SceneBuilder();
    this.servoSound = new ServoSound();
    this.donateReceiver = null;

    this.stats = {
      totalDonates: 0,
      totalSand: 0,
      activeTubeIndex: null
    };

    // UI elements cache
    this.ui = {
      wsBadge: null,
      wsText: null,
      bowlSpeedText: null,
      totalDonatesText: null,
      feedContainer: null,
      activeTubeBadge: null
    };
  }

  async init() {
    // 1. Dựng scene 3D
    const scene = this.sceneBuilder.build();

    // 2. Cache UI elements
    this.cacheUI();

    // 3. Khởi tạo Servo sound
    await this.servoSound.init();

    // 4. Kết nối WebSocket nhận donate
    this.donateReceiver = new DonateReceiver({
      port: CONFIG.WS_PORT,
      onDonate: (event) => this.handleDonateEvent(event),
      onStatusChange: (status) => this.updateConnectionStatus(status)
    });
    this.donateReceiver.connect();

    // 5. Đăng ký sự kiện nút bấm UI
    this.bindUIEvents();

    return scene;
  }

  cacheUI() {
    this.ui.wsBadge = document.getElementById('ws-badge');
    this.ui.wsText = document.getElementById('ws-text');
    this.ui.bowlSpeedText = document.getElementById('bowl-speed-val');
    this.ui.totalDonatesText = document.getElementById('total-donates-val');
    this.ui.feedContainer = document.getElementById('donate-feed');
    this.ui.activeTubeBadge = document.getElementById('active-tube-badge');
  }

  bindUIEvents() {
    // 6 nút test donate cho 6 ống màu
    CONFIG.TUBES.forEach((tube) => {
      const btn = document.getElementById(`btn-test-tube-${tube.index}`);
      if (btn) {
        btn.addEventListener('click', () => {
          this.triggerTestDonate(tube.index);
        });
      }
    });

    // Form kết nối TikTok
    const tiktokForm = document.getElementById('tiktok-connect-form');
    if (tiktokForm) {
      tiktokForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('tiktok-username-input');
        if (input && input.value.trim()) {
          this.connectTikTok(input.value.trim());
        }
      });
    }

    // Tương tác đầu tiên mở khóa Web Audio Tone.js
    const unlockAudio = () => {
      this.servoSound.ensureAudioContext();
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
    window.addEventListener('click', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
  }

  /**
   * Xử lý sự kiện donate nhận được từ WebSocket
   */
  handleDonateEvent(event) {
    this.stats.totalDonates++;
    this.stats.totalSand += event.amount || 50;
    this.stats.activeTubeIndex = event.tubeIndex;

    const tubeDef = CONFIG.TUBES[event.tubeIndex] || CONFIG.TUBES[0];

    // 1. Bật nhấp nháy ống tương ứng (báo hiệu mở van)
    this.sceneBuilder.flashTube(event.tubeIndex, 1.3);

    // 2. Phát âm thanh servo Tone.js
    this.servoSound.play(event.tubeIndex, event.amount);

    // 3. Tăng tốc độ quay cối
    this.sceneBuilder.boostBowl(event.amount);

    // 4. Cập nhật UI
    this.addFeedItem(event, tubeDef);
    this.updateStatsUI();
  }

  /**
   * Kích hoạt test donate ngay từ giao diện hoặc HTTP API
   */
  async triggerTestDonate(tubeIndex = 0, amount = 60) {
    const tubeDef = CONFIG.TUBES[tubeIndex] || CONFIG.TUBES[0];
    const testNames = ['Minh Long', 'Thanh Hằng', 'Bảo Nam', 'Thu Trang', 'Đức Huy', 'Khánh Linh'];
    const randomName = testNames[Math.floor(Math.random() * testNames.length)];

    // Gửi request tới server API để kiểm thử trọn vẹn luồng Server → Queue → WebSocket → Client
    try {
      const res = await fetch(`/api/test-donate?tube=${tubeIndex}&amount=${amount}&name=${encodeURIComponent(randomName)}&gift=${encodeURIComponent(tubeDef.name)}`);
      if (!res.ok) {
        throw new Error(`HTTP error ${res.status}`);
      }
    } catch (err) {
      // Fallback cục bộ nếu server chưa bật hoặc fetch bị chặn
      console.warn('[GameController] Fallback trực tiếp client-side:', err.message);
      this.handleDonateEvent({
        type: 'donate',
        tubeIndex,
        color: tubeDef.hex,
        colorName: tubeDef.name,
        amount,
        giftName: `Quà ${tubeDef.name}`,
        user: { name: randomName }
      });
    }
  }

  async connectTikTok(username) {
    const statusEl = document.getElementById('tiktok-status-msg');
    if (statusEl) {
      statusEl.textContent = `Đang kết nối tới @${username}...`;
      statusEl.className = 'status-msg loading';
    }

    try {
      const res = await fetch(`/api/connect?user=${encodeURIComponent(username)}`);
      const data = await res.json();
      if (data.status === 'connected') {
        if (statusEl) {
          statusEl.textContent = `Đã kết nối Live: @${data.user}`;
          statusEl.className = 'status-msg success';
        }
      } else {
        if (statusEl) {
          statusEl.textContent = `Lỗi: ${data.message || 'Không thể kết nối'}`;
          statusEl.className = 'status-msg error';
        }
      }
    } catch (err) {
      if (statusEl) {
        statusEl.textContent = `Lỗi gọi API: ${err.message}`;
        statusEl.className = 'status-msg error';
      }
    }
  }

  updateConnectionStatus(status) {
    if (!this.ui.wsBadge || !this.ui.wsText) return;

    if (status.connected) {
      this.ui.wsBadge.className = 'status-indicator connected';
      this.ui.wsText.textContent = 'WebSocket Đã kết nối';
    } else {
      this.ui.wsBadge.className = 'status-indicator disconnected';
      this.ui.wsText.textContent = 'Mất kết nối WebSocket...';
    }

    if (status.tiktok) {
      const tiktokStatusEl = document.getElementById('tiktok-status-msg');
      if (tiktokStatusEl && status.tiktok.connected) {
        tiktokStatusEl.textContent = `Đang stream: @${status.tiktok.username}`;
        tiktokStatusEl.className = 'status-msg success';
      }
    }
  }

  addFeedItem(event, tubeDef) {
    if (!this.ui.feedContainer) return;

    const item = document.createElement('div');
    item.className = 'feed-item';
    item.style.setProperty('--accent-color', tubeDef.hex);

    const userName = event.user?.name || 'Người ủng hộ';
    const giftText = event.giftName || `Ống ${tubeDef.name}`;
    const amountText = `${event.amount || 50} hạt`;

    item.innerHTML = `
      <div class="feed-color-dot" style="background-color: ${tubeDef.hex}; box-shadow: 0 0 10px ${tubeDef.hex};"></div>
      <div class="feed-content">
        <div class="feed-top">
          <span class="feed-user">${this.escapeHtml(userName)}</span>
          <span class="feed-time">Vừa xong</span>
        </div>
        <div class="feed-bottom">
          <span class="feed-gift">${this.escapeHtml(giftText)}</span>
          <span class="feed-amount" style="color: ${tubeDef.hex}">+${amountText}</span>
        </div>
      </div>
    `;

    this.ui.feedContainer.prepend(item);

    // Giới hạn hiển thị 6 item gần nhất
    while (this.ui.feedContainer.children.length > 6) {
      this.ui.feedContainer.removeChild(this.ui.feedContainer.lastChild);
    }
  }

  updateStatsUI() {
    if (this.ui.totalDonatesText) {
      this.ui.totalDonatesText.textContent = this.stats.totalDonates.toLocaleString();
    }
  }

  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  update(deltaTime) {
    this.sceneBuilder.update(deltaTime);

    // Cập nhật tốc độ cối trên HUD
    if (this.ui.bowlSpeedText) {
      const speed = this.sceneBuilder.getBowlSpeed();
      this.ui.bowlSpeedText.textContent = `${speed.toFixed(2)} rad/s`;
    }
  }
}
