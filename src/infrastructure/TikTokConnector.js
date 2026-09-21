const { TikTokLiveConnection } = require('tiktok-live-connector');
const { UserDTO, TikTokEventFactory } = require('../domain/TikTokEvent');

/**
 * TikTokConnector (Adapter & Lifecycle Manager)
 * - Đóng gói logic giao tiếp với SDK tiktok-live-connector
 * - Ngăn chặn rò rỉ listener (removeAllListeners) và race condition kết nối
 * - Chuẩn hóa dữ liệu sự kiện thành DTO sạch sẽ
 */
class TikTokConnector {
  /**
   * @param {Object} options
   * @param {Function} options.onBroadcast
   */
  constructor({ onBroadcast }) {
    this.onBroadcast = onBroadcast;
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
    if (atMatch) {
      return atMatch[1];
    }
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

  /**
   * Kết nối tới phiên TikTok Live
   * @param {string} targetUser
   * @returns {Promise<{ success: boolean, username: string, roomId: string }>}
   */
  async connect(targetUser) {
    const cleanUser = TikTokConnector.sanitizeUsername(targetUser);
    if (!cleanUser) {
      const err = new Error('Invalid TikTok username or link');
      this.onBroadcast(TikTokEventFactory.createStatusEvent(false, '', err.message));
      throw err;
    }

    this.currentUser = cleanUser;
    console.log(`[TikTokConnector] Connecting to TikTok Live of @${this.currentUser}...`);

    // Dọn dẹp kết nối cũ nếu có
    this.disconnect();

    const conn = new TikTokLiveConnection(this.currentUser, {});
    this.currentConnection = conn;
    this.isConnecting = true;

    this.registerEventListeners(conn);

    try {
      const state = await conn.connect();
      if (this.currentConnection !== conn) {
        // Đã có phiên kết nối mới hơn đè lên trong lúc chờ
        return { success: false, username: this.currentUser, roomId: conn.roomId };
      }

      this.isConnected = true;
      this.isConnecting = false;
      this.activeRoomId = conn.roomId;

      console.log(`[TikTokConnector] CONNECTED to @${this.currentUser} (Room ID: ${conn.roomId})`);
      this.onBroadcast(TikTokEventFactory.createStatusEvent(true, this.currentUser, null, {
        roomId: conn.roomId
      }));

      return { success: true, username: this.currentUser, roomId: conn.roomId };
    } catch (err) {
      if (this.currentConnection === conn) {
        this.isConnected = false;
        this.isConnecting = false;
        console.error(`[TikTokConnector] Connection error to @${this.currentUser}:`, err.message || err);
        this.onBroadcast(TikTokEventFactory.createStatusEvent(false, this.currentUser, err.message || String(err)));
      }
      throw err;
    }
  }

  registerEventListeners(conn) {
    conn.on('chat', (data) => {
      if (this.currentConnection !== conn) return;
      const userDTO = UserDTO.fromTikTokUser(data.user, 'user');
      const comment = data.content || data.comment || '';
      console.log(`[Chat] @${userDTO.id} (${userDTO.name}): "${comment}"`);
      this.onBroadcast(TikTokEventFactory.createChatEvent(userDTO, comment));
    });

    conn.on('like', (data) => {
      if (this.currentConnection !== conn) return;
      const userDTO = UserDTO.fromTikTokUser(data.user, 'liker');
      const count = data.count || 1;
      const total = data.total || data.totalLikeCount || count;
      
      const now = Date.now();
      const lastTime = this.lastLikeTimestamps ? (this.lastLikeTimestamps.get(userDTO.id) || 0) : 0;
      const deltaMs = lastTime > 0 ? (now - lastTime) : 0;
      if (!this.lastLikeTimestamps) this.lastLikeTimestamps = new Map();
      this.lastLikeTimestamps.set(userDTO.id, now);

      const isVinh = userDTO.name.toLowerCase().includes('vinh') || userDTO.id.toLowerCase().includes('vinh');
      if (isVinh) {
        console.log(`\x1b[45m\x1b[37m[🎯 BATCH TRACKER - ${userDTO.name}]\x1b[0m +${count} likes | Interval: \x1b[1m\x1b[33m${deltaMs}ms\x1b[0m (${(deltaMs / 1000).toFixed(2)}s) | Est Rate: \x1b[32m${deltaMs > 0 ? (count / (deltaMs / 1000)).toFixed(1) : count} taps/s\x1b[0m | Total: ${total}`);
      } else {
        console.log(`[Like] @${userDTO.id} (${userDTO.name}) +${count} likes (Δt: ${deltaMs > 0 ? deltaMs + 'ms' : 'first batch'}, Room total: ${total})`);
      }

      this.onBroadcast(TikTokEventFactory.createLikeEvent(userDTO, count, total));
    });

    conn.on('gift', (data) => {
      if (this.currentConnection !== conn) return;
      const userDTO = UserDTO.fromTikTokUser(data.user, 'donor');
      const giftName = data.giftDetails?.giftName || data.gift?.name || data.giftName || 'Gift';
      const diamondCount = data.giftDetails?.diamondCount || data.gift?.diamondCount || data.diamondCount || 1;
      const repeatCount = data.repeatCount || 1;
      console.log(`[Gift] @${userDTO.id} (${userDTO.name}) sent ${giftName} (Diamonds: ${diamondCount})`);
      this.onBroadcast(TikTokEventFactory.createGiftEvent(userDTO, giftName, diamondCount, repeatCount));
    });

    conn.on('share', (data) => {
      if (this.currentConnection !== conn) return;
      const userDTO = UserDTO.fromTikTokUser(data.user, 'sharer');
      console.log(`[Share] @${userDTO.id} (${userDTO.name}) shared the live stream`);
      this.onBroadcast(TikTokEventFactory.createShareEvent(userDTO));
    });

    conn.on('follow', (data) => {
      if (this.currentConnection !== conn) return;
      const userDTO = UserDTO.fromTikTokUser(data.user, 'follower');
      console.log(`[Follow] @${userDTO.id} (${userDTO.name}) followed the live stream`);
      this.onBroadcast(TikTokEventFactory.createFollowEvent(userDTO));
    });

    conn.on('disconnected', () => {
      if (this.currentConnection !== conn) return;
      this.isConnected = false;
      console.log(`[TikTokConnector] TikTok Live @${this.currentUser} disconnected.`);
      this.onBroadcast(TikTokEventFactory.createStatusEvent(false, this.currentUser));
    });

    conn.on('streamEnd', () => {
      if (this.currentConnection !== conn) return;
      this.isConnected = false;
      console.log(`[TikTokConnector] Live stream @${this.currentUser} has ended.`);
      this.onBroadcast(TikTokEventFactory.createStatusEvent(false, this.currentUser, null, {
        streamEnded: true
      }));
    });
  }

  disconnect() {
    if (this.currentConnection) {
      try {
        this.currentConnection.removeAllListeners();
        this.currentConnection.disconnect();
      } catch (e) {
        console.warn('[TikTokConnector] Error disconnecting previous session:', e.message);
      }
      this.currentConnection = null;
    }
    this.isConnected = false;
    this.isConnecting = false;
  }
}

module.exports = { TikTokConnector };
