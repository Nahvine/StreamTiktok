const http = require('http');
const path = require('path');
const { ServerConfig } = require('./config/ServerConfig');
const { WebSocketHub } = require('./infrastructure/WebSocketHub');
const { StaticFileServer } = require('./infrastructure/StaticFileServer');
const { TikTokConnector } = require('./infrastructure/TikTokConnector');
const { DonateQueue } = require('./controllers/DonateQueue');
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
    this.rootDir = options.rootDir || path.resolve(__dirname, '..');

    // 1. Khởi tạo WebSocket Hub
    this.wsHub = new WebSocketHub({
      port: ServerConfig.WS_PORT,
      getInitialState: () => {
        const current = this.connector ? this.connector.getStatus() : { connected: false, username: null };
        return {
          type: 'status',
          connected: current.connected,
          username: current.username || 'Chưa cấu hình'
        };
      }
    });

    // 2. Khởi tạo DonateQueue nối vào WebSocketHub broadcast
    this.donateQueue = new DonateQueue({
      onDispatch: (event) => this.wsHub.broadcast(event)
    });

    // 3. Khởi tạo TikTok Connector
    this.connector = new TikTokConnector({
      onBroadcast: (event) => this.wsHub.broadcast(event),
      donateQueue: this.donateQueue
    });

    // 4. Khởi tạo Controllers & Static Server
    this.apiController = new ApiController({
      wsHub: this.wsHub,
      connector: this.connector,
      donateQueue: this.donateQueue
    });

    this.staticServer = new StaticFileServer(this.rootDir);
    this.httpServer = null;
  }

  start() {
    this.wsHub.start();

    this.httpServer = http.createServer((req, res) => {
      // CORS Headers
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      // 1. Kiểm tra API routes
      const handled = this.apiController.handle(req, res);
      if (handled) return;

      // 2. Phục vụ static file
      this.staticServer.serve(req, res, (_fallbackReq, fallbackRes) => {
        const current = this.connector.getStatus();
        fallbackRes.writeHead(200, { 'Content-Type': 'application/json' });
        fallbackRes.end(JSON.stringify({
          status: 'online',
          httpPort: ServerConfig.HTTP_PORT,
          wsPort: ServerConfig.WS_PORT,
          tiktokUser: current.username,
          connected: current.connected
        }));
      });
    });

    this.httpServer.listen(ServerConfig.HTTP_PORT, () => {
      console.log(`[Bridge] Web Game & HTTP API Server running at http://localhost:${ServerConfig.HTTP_PORT}`);
      console.log(`[Bridge] WebSocket Server running at ws://localhost:${ServerConfig.WS_PORT}`);
    });

    if (this.initialUser) {
      this.connector.connect(this.initialUser).catch(() => {});
    }

    return this;
  }

  stop() {
    console.log('[Bridge] Đang tắt BridgeServer...');
    this.connector.disconnect();
    this.donateQueue.clear();
    this.wsHub.close();
    if (this.httpServer) {
      this.httpServer.close();
    }
  }
}

// Nếu chạy trực tiếp từ CLI
if (require.main === module) {
  const targetUser = process.argv[2] || process.env.TIKTOK_USER;
  const server = new BridgeServer({ initialUser: targetUser });
  server.start();

  process.on('SIGINT', () => {
    server.stop();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    server.stop();
    process.exit(0);
  });
}

module.exports = { BridgeServer };
