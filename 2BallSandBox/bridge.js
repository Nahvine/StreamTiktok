/**
 * TIKTOK LIVE BRIDGE SERVER
 * -------------------------
 * Cầu nối trung gian đọc dữ liệu trực tiếp từ TikTok Live và truyền về game qua WebSocket.
 * Sử dụng kiến trúc OOP / SOLID / Clean Architecture.
 *
 * Cách dùng:
 *   node bridge.js @_bevish_
 */

const path = require('path');
const { BridgeServer } = require('./server/BridgeServer');

const initialUser = process.argv[2] || null;
const app = new BridgeServer({
  initialUser,
  rootDir: path.resolve(__dirname)
});

app.start();

// Graceful shutdown handling
process.on('SIGINT', () => {
  app.stop();
  process.exit(0);
});

process.on('SIGTERM', () => {
  app.stop();
  process.exit(0);
});
