const http = require('http');
const { ServerConfig } = require('./config/ServerConfig');
const { WebSocketHub } = require('./infrastructure/WebSocketHub');
const { StaticFileServer } = require('./infrastructure/StaticFileServer');
const { TikTokConnector } = require('./infrastructure/TikTokConnector');
const { ApiController } = require('./controllers/ApiController');

/**
 * BridgeServer (Composition Root)
 * - Khởi tạo toàn bộ dependency
 * - Thiết lập pipeline HTTP & WebSocket
 * - Quản lý graceful shutdown
 */
class BridgeServer {
  /**
   * @param {Object} [options]
   * @param {string} [options.initialUser]
   * @param {string} [options.rootDir]
   */
  constructor(options = {}) {
    this.initialUser = TikTokConnector.sanitizeUsername(options.initialUser);
    this.rootDir = options.rootDir || process.cwd();

    // 1. Khởi tạo TikTok Connector
    this.connector = new TikTokConnector({
      onBroadcast: (event) => this.wsHub.broadcast(event)
    });

    // 2. Khởi tạo WebSocket Hub
    this.wsHub = new WebSocketHub({
      port: ServerConfig.WS_PORT,
      getInitialState: () => {
        const current = this.connector.getStatus();
        return {
          type: 'status',
          connected: current.connected,
          username: current.username || 'Not configured'
        };
      }
    });

    // 3. Khởi tạo Controllers & Services
    this.apiController = new ApiController({
      wsHub: this.wsHub,
      connector: this.connector
    });

    this.staticServer = new StaticFileServer(this.rootDir);
    this.httpServer = null;
  }

  start() {
    // Khởi động WebSocket Hub
    this.wsHub.start();

    // Khởi động HTTP & Static Server
    this.httpServer = http.createServer((req, res) => {
      // CORS Headers chuẩn
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      // 1. Kiểm tra route API trước
      const handled = this.apiController.handle(req, res);
      if (handled) return;

      // 2. Phục vụ static file, nếu không tìm thấy file thì fallback JSON status (tương thích 100% bản cũ)
      this.staticServer.serve(req, res, (_fallbackReq, fallbackRes) => {
        const current = this.connector.getStatus();
        fallbackRes.writeHead(200, { 'Content-Type': 'application/json' });
        fallbackRes.end(JSON.stringify({
          status: 'online',
          wsPort: ServerConfig.WS_PORT,
          tiktokUser: current.username,
          connected: current.connected
        }));
      });
    });

    this.httpServer.listen(ServerConfig.HTTP_PORT, () => {
      console.log(`[Bridge] Web Game & HTTP API Server running at http://localhost:${ServerConfig.HTTP_PORT}`);
    });

    // Tự động kết nối TikTok nếu có username từ tham số CLI
    if (this.initialUser) {
      this.connector.connect(this.initialUser).catch(() => {});
    } else {
      console.log('[Bridge] No username specified. Ready for web connection or run: node bridge.js @username');
    }

    return this;
  }

  stop() {
    console.log('[Bridge] Shutting down BridgeServer...');
    this.connector.disconnect();
    this.wsHub.close();
    if (this.httpServer) {
      this.httpServer.close();
    }
  }
}

module.exports = { BridgeServer };
