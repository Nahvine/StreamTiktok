const { ServerConfig } = require('../config/ServerConfig');
const { TikTokConnector } = require('../infrastructure/TikTokConnector');
const { TUBE_DEFINITIONS, UserDTO, TikTokEventFactory } = require('../domain/TikTokEvent');

/**
 * ApiController
 * - Xử lý định tuyến REST API cho game
 * - Hỗ trợ endpoint test donate phục vụ GĐ0
 */
class ApiController {
  /**
   * @param {Object} dependencies
   * @param {import('../infrastructure/WebSocketHub').WebSocketHub} dependencies.wsHub
   * @param {import('../infrastructure/TikTokConnector').TikTokConnector} dependencies.connector
   * @param {import('./DonateQueue').DonateQueue} dependencies.donateQueue
   */
  constructor({ wsHub, connector, donateQueue }) {
    this.wsHub = wsHub;
    this.connector = connector;
    this.donateQueue = donateQueue;
  }

  handle(req, res) {
    const parsedUrl = new URL(req.url, `http://localhost:${ServerConfig.HTTP_PORT}`);
    const pathname = parsedUrl.pathname;

    if (req.method === 'GET' && pathname === '/api/tubes') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(TUBE_DEFINITIONS));
      return true;
    }

    if (req.method === 'GET' && pathname === '/api/status') {
      this.handleGetStatus(req, res);
      return true;
    }

    if (req.method === 'GET' && (pathname === '/api/test-donate' || pathname === '/test-donate')) {
      this.handleTestDonate(req, res, parsedUrl);
      return true;
    }

    if (req.method === 'POST' && pathname === '/api/event') {
      this.handlePostEvent(req, res);
      return true;
    }

    if (req.method === 'GET' && pathname === '/api/connect') {
      this.handleGetConnect(req, res, parsedUrl);
      return true;
    }

    return false;
  }

  handleGetStatus(req, res) {
    const current = this.connector.getStatus();
    const queueStats = this.donateQueue ? this.donateQueue.getStats() : {};
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'online',
      httpPort: ServerConfig.HTTP_PORT,
      wsPort: ServerConfig.WS_PORT,
      tiktokUser: current.username,
      connected: current.connected,
      queue: queueStats,
      tubes: TUBE_DEFINITIONS
    }));
  }

  /**
   * Xử lý test donate qua query:
   * /api/test-donate?tube=0&amount=60&name=Tester&gift=Hoa+Hong
   * hoặc ?color=red
   */
  handleTestDonate(req, res, parsedUrl) {
    const tubeParam = parsedUrl.searchParams.get('tube');
    const colorParam = parsedUrl.searchParams.get('color');
    const amountParam = parseInt(parsedUrl.searchParams.get('amount'), 10) || 50;
    const nameParam = parsedUrl.searchParams.get('name') || 'Người ủng hộ';
    const giftParam = parsedUrl.searchParams.get('gift') || 'Quà test';

    let tubeIndex = 0;
    if (tubeParam !== null) {
      tubeIndex = parseInt(tubeParam, 10) || 0;
    } else if (colorParam) {
      const foundIdx = TUBE_DEFINITIONS.findIndex(t => t.key.toLowerCase() === colorParam.toLowerCase());
      if (foundIdx !== -1) tubeIndex = foundIdx;
    }

    const userDTO = new UserDTO({
      id: `test_${Date.now()}`,
      name: nameParam,
      avatar: null
    });

    const event = TikTokEventFactory.createDonateEvent({
      userDTO,
      tubeIndex,
      amount: amountParam,
      giftName: giftParam,
      diamonds: amountParam
    });

    if (this.donateQueue) {
      this.donateQueue.enqueue(event);
    } else {
      this.wsHub.broadcast(event);
    }

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      message: `Đã phát sự kiện donate ống ${event.tubeIndex} (${event.colorName})`,
      event
    }));
  }

  handlePostEvent(req, res) {
    let body = '';
    let size = 0;

    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > ServerConfig.MAX_BODY_SIZE_BYTES) {
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Payload quá lớn' }));
        req.destroy();
        return;
      }
      body += chunk;
    });

    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        if (payload.type === 'donate' && this.donateQueue) {
          this.donateQueue.enqueue(payload);
        } else {
          this.wsHub.broadcast(payload);
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok' }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'JSON không hợp lệ' }));
      }
    });
  }

  async handleGetConnect(req, res, parsedUrl) {
    const targetUser = parsedUrl.searchParams.get('user');
    if (!targetUser) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'error', message: 'Thiếu username TikTok' }));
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
        message: err.message || 'Không thể kết nối tới TikTok Live'
      }));
    }
  }
}

module.exports = { ApiController };
