const { TikTokLiveConnection } = require('tiktok-live-connector');
const { UserDTO, TikTokEventFactory } = require('../domain/TikTokEvent');

/**
 * TikTokConnector (Adapter & Lifecycle Manager)
 * - Kết nối TikTok Live
 * - Lắng nghe sự kiện quà tặng và đưa vào hàng đợi DonateQueue
 * - Quản lý trạng thái và phòng ngừa memory leak
 */
class TikTokConnector {
  /**
   * @param {Object} options
   * @param {Function} options.onBroadcast
   * @param {import('../controllers/DonateQueue').DonateQueue} options.donateQueue
   */
  constructor({ onBroadcast, donateQueue }) {
    this.onBroadcast = onBroadcast;
    this.donateQueue = donateQueue;
    this.currentConnection = null;
    this.isConnected = false;
    this.currentUser = null;
    this.activeRoomId = null;
    this.isConnecting = false;
  }

  static sanitizeUsername(input) {
    if (!input) return null;
    let str = String(input).trim();
    const atMatch = str.match(/@([a-zA-Z0-9_.-]+)/);
    if (atMatch) return atMatch[1];

    str = str.replace(/^https?:\/\//i, '');
    str = str.replace(/^(?:www\.|live\.)?tiktok\.com\//i, '');
    str = str.replace(/^@/, '');
    str = str.split('/')[0].split('?')[0].split('#')[0].trim();
    return str || null;
  }

  getStatus() {
    return {
      connected: Boolean(this.isConnected),
      username: this.currentUser || null,
      roomId: this.activeRoomId || null
    };
  }

  async connect(targetUser) {
    const cleanUser = TikTokConnector.sanitizeUsername(targetUser);
    if (!cleanUser) {
      const err = new Error('Username TikTok không hợp lệ');
      this.onBroadcast(TikTokEventFactory.createStatusEvent(false, '', err.message));
      throw err;
    }

    this.currentUser = cleanUser;
    console.log(`[TikTokConnector] Đang kết nối tới TikTok Live của @${this.currentUser}...`);

    this.disconnect();

    const conn = new TikTokLiveConnection(this.currentUser, {
      processInitialData: false
    });
    this.currentConnection = conn;
    this.isConnecting = true;

    this.registerEventListeners(conn);

    try {
      await conn.connect();
      if (this.currentConnection !== conn) {
        return { success: false, username: this.currentUser, roomId: conn.roomId };
      }

      this.isConnected = true;
      this.isConnecting = false;
      this.activeRoomId = conn.roomId;

      console.log(`[TikTokConnector] ĐÃ KẾT NỐI tới @${this.currentUser} (Room ID: ${conn.roomId})`);
      this.onBroadcast(TikTokEventFactory.createStatusEvent(true, this.currentUser, null, {
        roomId: conn.roomId
      }));

      return { success: true, username: this.currentUser, roomId: conn.roomId };
    } catch (err) {
      if (this.currentConnection === conn) {
        this.isConnected = false;
        this.isConnecting = false;
        console.error(`[TikTokConnector] Lỗi kết nối tới @${this.currentUser}:`, err.message || err);
        this.onBroadcast(TikTokEventFactory.createStatusEvent(false, this.currentUser, err.message || String(err)));
      }
      throw err;
    }
  }

  registerEventListeners(conn) {
    conn.on('gift', (data) => {
      if (this.currentConnection !== conn) return;
      const userDTO = UserDTO.fromTikTokUser(data.user || data, 'donor');
      const donateEvent = TikTokEventFactory.mapGiftToDonate(userDTO, data);

      if (this.donateQueue) {
        this.donateQueue.enqueue(donateEvent);
      } else {
        this.onBroadcast(donateEvent);
      }
    });

    conn.on('chat', (data) => {
      if (this.currentConnection !== conn) return;
      const userDTO = UserDTO.fromTikTokUser(data.user, 'chat');
      this.onBroadcast({
        type: 'comment',
        user: { id: userDTO.id, name: userDTO.name, avatar: userDTO.avatar },
        text: String(data.content || data.comment || '')
      });
    });

    conn.on('streamEnd', () => {
      if (this.currentConnection !== conn) return;
      console.log(`[TikTokConnector] Phiên live của @${this.currentUser} đã kết thúc`);
      this.isConnected = false;
      this.onBroadcast(TikTokEventFactory.createStatusEvent(false, this.currentUser, 'Phiên live đã kết thúc'));
    });

    conn.on('disconnected', () => {
      if (this.currentConnection !== conn) return;
      this.isConnected = false;
      this.onBroadcast(TikTokEventFactory.createStatusEvent(false, this.currentUser, 'Mất kết nối TikTok'));
    });

    conn.on('error', (err) => {
      if (this.currentConnection !== conn) return;
      console.warn(`[TikTokConnector] Cảnh báo luồng:`, err?.message || err);
    });
  }

  disconnect() {
    if (this.currentConnection) {
      try {
        this.currentConnection.removeAllListeners();
        this.currentConnection.disconnect();
      } catch (e) {
        // bỏ qua lỗi cleanup
      }
      this.currentConnection = null;
    }
    this.isConnected = false;
    this.isConnecting = false;
  }
}

module.exports = { TikTokConnector };
