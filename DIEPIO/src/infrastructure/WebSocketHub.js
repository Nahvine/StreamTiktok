const { WebSocketServer } = require('ws');
const { ServerConfig } = require('../config/ServerConfig');

/**
 * WebSocketHub (Observer & Dispatcher Pattern)
 * - Quản lý danh sách kết nối client game
 * - Broadcast tối ưu với memoized string serialization (O(1) serialization thay vì O(N))
 * - Backpressure handling (bỏ qua hoặc ngắt client quá tải)
 * - Heartbeat (ping/pong) dọn zombie socket định kỳ
 */
class WebSocketHub {
  /**
   * @param {Object} options
   * @param {number} [options.port]
   * @param {Function} [options.getInitialState]
   */
  constructor(options = {}) {
    this.port = options.port || ServerConfig.WS_PORT;
    this.getInitialState = options.getInitialState || (() => ({ type: 'status', connected: false, username: 'Not configured' }));
    this.wss = null;
    this.heartbeatInterval = null;
  }

  start() {
    this.wss = new WebSocketServer({ port: this.port });
    console.log(`[WebSocketHub] Running at ws://localhost:${this.port}`);

    this.wss.on('connection', (ws) => {
      ws.isAlive = true;
      ws.on('pong', () => { ws.isAlive = true; });

      // Tắt Nagle's Algorithm (TCP_NODELAY): gửi gói tin WebSocket ngay lập tức không chờ gom buffer TCP
      if (ws._socket && typeof ws._socket.setNoDelay === 'function') {
        ws._socket.setNoDelay(true);
      }

      console.log('[WebSocketHub] Game client connected to WebSocket');
      const initialState = this.getInitialState();
      if (initialState) {
        ws.send(JSON.stringify(initialState));
      }

      ws.on('error', (err) => {
        console.warn('[WebSocketHub] Client socket error:', err.message);
      });
    });

    // Liveness checking để dọn dẹp các socket bị ngắt đột ngột không gửi FIN packet
    this.heartbeatInterval = setInterval(() => {
      if (!this.wss) return;
      this.wss.clients.forEach((ws) => {
        if (ws.isAlive === false) {
          console.warn('[WebSocketHub] Terminating dead client socket');
          return ws.terminate();
        }
        ws.isAlive = false;
        ws.ping();
      });
    }, ServerConfig.HEARTBEAT_INTERVAL_MS);

    return this;
  }

  /**
   * Broadcast message đến tất cả client đang kết nối
   * @param {Object|string} data - Payload object hoặc pre-stringified JSON
   */
  broadcast(data) {
    if (!this.wss) return;

    // Memoize JSON.stringify: chỉ serialize một lần duy nhất cho toàn bộ N clients
    const payload = typeof data === 'string' ? data : JSON.stringify(data);

    this.wss.clients.forEach((client) => {
      // 1 = WebSocket.OPEN
      if (client.readyState === 1) {
        // Backpressure check: nếu client bị đầy buffer (lag mạng/máy treo), tránh dồn thêm memory
        if (client.bufferedAmount > ServerConfig.MAX_BUFFERED_AMOUNT_BYTES) {
          console.warn('[WebSocketHub] Client buffer full, skipping packet to protect event loop');
          return;
        }
        client.send(payload);
      }
    });
  }

  close() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    if (this.wss) {
      this.wss.close();
      this.wss = null;
    }
  }
}

module.exports = { WebSocketHub };
