const { ServerConfig } = require('../config/ServerConfig');
const { TikTokConnector } = require('../infrastructure/TikTokConnector');

/**
 * ApiController
 * - Xử lý routing cho các REST API
 * - Bảo vệ chống DoS payload lớn (MAX_BODY_SIZE_BYTES)
 * - Đảm bảo chính xác 100% hợp đồng API: status code, header, schema JSON
 */
class ApiController {
  /**
   * @param {Object} dependencies
   * @param {import('../infrastructure/WebSocketHub').WebSocketHub} dependencies.wsHub
   * @param {import('../infrastructure/TikTokConnector').TikTokConnector} dependencies.connector
   */
  constructor({ wsHub, connector }) {
    this.wsHub = wsHub;
    this.connector = connector;
  }

  /**
   * Dispatch HTTP requests
   * @param {import('http').IncomingMessage} req
   * @param {import('http').ServerResponse} res
   * @returns {boolean} true nếu route được xử lý bởi API controller
   */
  handle(req, res) {
    const parsedUrl = new URL(req.url, `http://localhost:${ServerConfig.HTTP_PORT}`);
    const pathname = parsedUrl.pathname;

    if (req.method === 'POST' && pathname === '/api/event') {
      this.handlePostEvent(req, res);
      return true;
    }

    if (req.method === 'GET' && pathname === '/api/connect') {
      this.handleGetConnect(req, res, parsedUrl);
      return true;
    }

    if (req.method === 'GET' && pathname === '/api/status') {
      this.handleGetStatus(req, res);
      return true;
    }

    return false;
  }

  /**
   * POST /api/event
   */
  handlePostEvent(req, res) {
    let body = '';
    let size = 0;

    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > ServerConfig.MAX_BODY_SIZE_BYTES) {
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Payload too large' }));
        req.destroy();
        return;
      }
      body += chunk;
    });

    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        this.wsHub.broadcast(payload);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok' }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
  }

  /**
   * GET /api/connect?user=xxx
   */
  async handleGetConnect(req, res, parsedUrl) {
    const targetUser = parsedUrl.searchParams.get('user');
    if (!targetUser) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'error', message: 'No username provided' }));
      return;
    }

    try {
      const info = await this.connector.connect(targetUser);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        status: 'connected',
        user: info.username,
        roomId: info.roomId
      }));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        status: 'error',
        user: TikTokConnector.sanitizeUsername(targetUser),
        message: err.message || 'Failed to connect to TikTok Live'
      }));
    }
  }

  /**
   * GET /api/status
   */
  handleGetStatus(req, res) {
    const status = this.connector.getStatus();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'online',
      wsPort: ServerConfig.WS_PORT,
      tiktokUser: status.username,
      connected: status.connected
    }));
  }
}

module.exports = { ApiController };
