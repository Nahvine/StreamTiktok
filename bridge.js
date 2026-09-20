/**
 * TIKTOK LIVE BRIDGE SERVER
 * -------------------------
 * Cầu nối trung gian đọc dữ liệu trực tiếp từ TikTok Live và truyền về game qua WebSocket.
 * 
 * Cách dùng:
 *   node bridge.js @ten_tai_khoan_tiktok
 * 
 * Ví dụ:
 *   node bridge.js @streamer_vn
 */

const http = require('http');
const { WebSocketServer } = require('ws');
const { WebcastPushConnection } = require('tiktok-live-connector');

const WS_PORT = 8878;
const HTTP_PORT = 8879;

// Lấy username từ tham số dòng lệnh hoặc mặc định
let tiktokUsername = process.argv[2] ? process.argv[2].replace('@', '') : null;

// Khởi tạo WebSocket Server cho Web Game kết nối
const wss = new WebSocketServer({ port: WS_PORT });
console.log(`[Bridge] WebSocket Server dang chay tai ws://localhost:${WS_PORT}`);

function broadcast(data) {
  const jsonStr = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === 1) { // OPEN
      client.send(jsonStr);
    }
  });
}

wss.on('connection', (ws) => {
  console.log('[Bridge] Game client da ket noi vao WebSocket');
  ws.send(JSON.stringify({
    type: 'status',
    connected: Boolean(tiktokConnectionState),
    username: tiktokUsername || 'Chưa cấu hình'
  }));
});

// Khởi tạo HTTP Server dự phòng (cho phép gửi webhook từ TikFinity hoặc curl test)
const server = http.createServer((req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'POST' && req.url === '/api/event') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        broadcast(payload);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok' }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
    return;
  }

  if (req.method === 'GET' && req.url.startsWith('/api/connect')) {
    const urlParams = new URL(req.url, `http://localhost:${HTTP_PORT}`);
    const targetUser = urlParams.searchParams.get('user');
    if (targetUser) {
      connectToTikTok(targetUser);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'connecting', user: targetUser }));
      return;
    }
  }

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({
    status: 'online',
    wsPort: WS_PORT,
    tiktokUser: tiktokUsername,
    connected: Boolean(tiktokConnectionState)
  }));
});

server.listen(HTTP_PORT, () => {
  console.log(`[Bridge] HTTP API Server dang chay tai http://localhost:${HTTP_PORT}`);
});

let tiktokConnection = null;
let tiktokConnectionState = false;

function connectToTikTok(user) {
  tiktokUsername = user.replace('@', '');
  console.log(`[Bridge] Dang ket noi toi TikTok Live cua @${tiktokUsername}...`);

  if (tiktokConnection) {
    try {
      tiktokConnection.disconnect();
    } catch (e) {}
  }

  tiktokConnection = new WebcastPushConnection(tiktokUsername, {
    processInitialData: false,
    enableExtendedGiftInfo: true,
    requestPollingIntervalMs: 1000
  });

  tiktokConnection.connect().then(state => {
    tiktokConnectionState = true;
    console.log(`[Bridge] Ket noi THANH CONG toi phong livestream cua @${tiktokUsername} (Room ID: ${state.roomId})`);
    broadcast({
      type: 'status',
      connected: true,
      username: tiktokUsername,
      roomId: state.roomId
    });
  }).catch(err => {
    tiktokConnectionState = false;
    console.error(`[Bridge] Loi ket noi toi @${tiktokUsername}:`, err.message || err);
    broadcast({
      type: 'status',
      connected: false,
      username: tiktokUsername,
      error: err.message
    });
  });

  // Sự kiện bình luận (Chat)
  tiktokConnection.on('chat', data => {
    console.log(`[Chat] @${data.uniqueId} (${data.nickname}): ${data.comment}`);
    broadcast({
      type: 'comment',
      user: {
        id: data.uniqueId,
        name: data.nickname || data.uniqueId,
        avatar: data.profilePictureUrl || null
      },
      text: data.comment
    });
  });

  // Sự kiện thả tim (Like)
  tiktokConnection.on('like', data => {
    console.log(`[Like] @${data.uniqueId} tha ${data.likeCount} tim`);
    broadcast({
      type: 'like',
      user: {
        id: data.uniqueId,
        name: data.nickname || data.uniqueId,
        avatar: data.profilePictureUrl || null
      },
      count: data.likeCount || 1,
      totalLikes: data.totalLikeCount
    });
  });

  // Sự kiện gửi quà (Gift / Donate)
  tiktokConnection.on('gift', data => {
    // Chỉ xử lý khi chuỗi tặng quà kết thúc hoặc quà đơn
    if (data.giftType === 1 && !data.repeatEnd) return;

    console.log(`[Gift] @${data.uniqueId} tang ${data.giftName} (Diamonds: ${data.diamondCount})`);
    broadcast({
      type: 'gift',
      user: {
        id: data.uniqueId,
        name: data.nickname || data.uniqueId,
        avatar: data.profilePictureUrl || null
      },
      giftName: data.giftName,
      diamondCount: data.diamondCount || 1,
      repeatCount: data.repeatCount || 1
    });
  });

  // Sự kiện chia sẻ luồng live (Share)
  tiktokConnection.on('share', data => {
    console.log(`[Share] @${data.uniqueId} da chia se luong live`);
    broadcast({
      type: 'share',
      user: {
        id: data.uniqueId,
        name: data.nickname || data.uniqueId,
        avatar: data.profilePictureUrl || null
      }
    });
  });

  // Khi phiên live ngắt kết nối
  tiktokConnection.on('disconnected', () => {
    tiktokConnectionState = false;
    console.log('[Bridge] Phien TikTok Live da dong.');
    broadcast({
      type: 'status',
      connected: false,
      username: tiktokUsername
    });
  });
}

// Nếu đã truyền username từ dòng lệnh, tự kết nối luôn
if (tiktokUsername) {
  connectToTikTok(tiktokUsername);
} else {
  console.log('[Bridge] Chua co username. Ban co the truyen qua: node bridge.js @username hoac ket noi qua giao dien web.');
}
