const { WebSocketServer } = require('ws');
const { ServerConfig } = require('../config/ServerConfig');

/**
 * WebSocketHub (Observer & Dispatcher Pattern)
 * - Quản lý danh sách kết nối client game
 * - Broadcast tối ưu với O(1) serialization
 * - Backpressure handling & Heartbeat ping/pong dọn socket chết
 */
class WebSocketHub {
  /**
   * @param {Object} options
   * @param {number} [options.port]
   * @param {Function} [options.getInitialState]
   */
  constructor(options = {}) {
    this.port = options.port || ServerConfig.WS_PORT;
    this.getInitialState = options.getInitialState || (() => ({ type: 'status', connected: false, username: 'Chưa cấu hình' }));
    this.wss = null;
    this.heartbeatInterval = null;
  }

  start() {
    this.wss = new WebSocketServer({ port: this.port });
    console.log(`[WebSocketHub] Running at ws://localhost:${this.port}`);

    this.wss.on('connection', (ws) => {
      ws.isAlive = true;
      ws.on('pong', () => { ws.isAlive = true; });

      // TCP_NODELAY: gửi gói tin ngay lập tức không gom trễ buffer TCP
      if (ws._socket && typeof ws._socket.setNoDelay === 'function') {
        ws._socket.setNoDelay(true);
      }

      console.log('[WebSocketHub] Client connected to WebSocket');
      const initialState = this.getInitialState();
      if (initialState) {
        ws.send(JSON.stringify(initialState));
      }

      ws.on('error', (err) => {
        console.warn('[WebSocketHub] Socket error:', err.message);
      });
    });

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

  broadcast(data) {
    if (!this.wss) return;
    const payload = typeof data === 'string' ? data : JSON.stringify(data);

    this.wss.clients.forEach((client) => {
      if (client.readyState === 1) { // 1 = OPEN
        if (client.bufferedAmount > ServerConfig.MAX_BUFFERED_AMOUNT_BYTES) {
          console.warn('[WebSocketHub] Client buffer full, skipping packet');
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
