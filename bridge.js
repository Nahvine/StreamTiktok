/**
 * TIKTOK LIVE BRIDGE SERVER
 * -------------------------
 * Cầu nối trung gian đọc dữ liệu trực tiếp từ TikTok Live và truyền về game qua WebSocket.
 * Sử dụng TikTokLiveConnection (v2.5.0).
 * 
 * Cách dùng:
 *   node bridge.js @_bevish_
 */

const http = require('http');
const { WebSocketServer } = require('ws');
const { TikTokLiveConnection } = require('tiktok-live-connector');

const WS_PORT = 8878;
const HTTP_PORT = 8879;

let tiktokUsername = process.argv[2] ? process.argv[2].replace('@', '') : null;

// Khởi tạo WebSocket Server cho Web Game kết nối
const wss = new WebSocketServer({ port: WS_PORT });
console.log(`[Bridge] WebSocket Server đang chạy tại ws://localhost:${WS_PORT}`);

function broadcast(data) {
  const jsonStr = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === 1) { // OPEN
      client.send(jsonStr);
    }
  });
}

let tiktokConnection = null;
let tiktokConnectionState = false;

wss.on('connection', (ws) => {
  console.log('[Bridge] Game client đã kết nối vào WebSocket');
  ws.send(JSON.stringify({
    type: 'status',
    connected: Boolean(tiktokConnectionState),
    username: tiktokUsername || 'Chưa cấu hình'
  }));
});

// HTTP API Server (Hỗ trợ đổi kênh TikTok trực tiếp từ Web UI hoặc Webhook)
const server = http.createServer((req, res) => {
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
  console.log(`[Bridge] HTTP API Server đang chạy tại http://localhost:${HTTP_PORT}`);
});

function extractAvatar(user) {
  if (!user) return null;
  return (
    user.avatarThumb?.urlList?.[0] ||
    user.avatarMedium?.urlList?.[0] ||
    user.avatarLarge?.urlList?.[0] ||
    user.avatarThumb?.urlListList?.[0] ||
    user.profilePicture?.urlListList?.[0] ||
    null
  );
}

function connectToTikTok(user) {
  tiktokUsername = user.replace('@', '');
  console.log(`[Bridge] Đang kết nối tới TikTok Live của @${tiktokUsername}...`);

  if (tiktokConnection) {
    try {
      tiktokConnection.disconnect();
    } catch (e) {}
  }

  tiktokConnection = new TikTokLiveConnection(tiktokUsername, {});

  tiktokConnection.connect().then(state => {
    tiktokConnectionState = true;
    console.log(`[Bridge] KẾT NỐI THÀNH CÔNG tới phòng livestream của @${tiktokUsername} (Room ID: ${tiktokConnection.roomId})`);
    broadcast({
      type: 'status',
      connected: true,
      username: tiktokUsername,
      roomId: tiktokConnection.roomId
    });
  }).catch(err => {
    tiktokConnectionState = false;
    console.error(`[Bridge] Lỗi kết nối tới @${tiktokUsername}:`, err.message || err);
    broadcast({
      type: 'status',
      connected: false,
      username: tiktokUsername,
      error: err.message
    });
  });

  // Bắt sự kiện bình luận (Chat)
  tiktokConnection.on('chat', data => {
    const userId = data.user?.displayId || data.user?.id || 'user_' + Math.random().toString(36).substr(2, 6);
    const userName = data.user?.nickname || data.user?.displayId || 'Khán giả';
    const comment = data.content || data.comment || '';
    const avatar = extractAvatar(data.user);

    console.log(`[Chat] @${userId} (${userName}): "${comment}"`);
    broadcast({
      type: 'comment',
      user: {
        id: userId,
        name: userName,
        avatar: avatar
      },
      text: comment
    });
  });

  // Bắt sự kiện thả tim (Like)
  tiktokConnection.on('like', data => {
    const userId = data.user?.displayId || data.user?.id || 'liker_' + Math.random().toString(36).substr(2, 6);
    const userName = data.user?.nickname || data.user?.displayId || 'Khán giả';
    const avatar = extractAvatar(data.user);
    const count = data.count || 1;
    const total = data.total || data.totalLikeCount || count;

    console.log(`[Like] @${userId} (${userName}) thả ${count} tim (Tổng phòng: ${total})`);
    broadcast({
      type: 'like',
      user: {
        id: userId,
        name: userName,
        avatar: avatar
      },
      count: count,
      totalLikes: total
    });
  });

  // Bắt sự kiện gửi quà (Gift)
  tiktokConnection.on('gift', data => {
    const userId = data.user?.displayId || data.user?.id || 'donor_' + Math.random().toString(36).substr(2, 6);
    const userName = data.user?.nickname || data.user?.displayId || 'Mạnh thường quân';
    const avatar = extractAvatar(data.user);
    const giftName = data.giftDetails?.giftName || data.gift?.name || data.giftName || 'Quà';
    const diamondCount = data.giftDetails?.diamondCount || data.gift?.diamondCount || data.diamondCount || 1;

    console.log(`[Gift] @${userId} (${userName}) tặng ${giftName} (Kim cương: ${diamondCount})`);
    broadcast({
      type: 'gift',
      user: {
        id: userId,
        name: userName,
        avatar: avatar
      },
      giftName: giftName,
      diamondCount: diamondCount,
      repeatCount: data.repeatCount || 1
    });
  });

  // Bắt sự kiện chia sẻ luồng live (Share)
  tiktokConnection.on('share', data => {
    const userId = data.user?.displayId || data.user?.id || 'sharer_' + Math.random().toString(36).substr(2, 6);
    const userName = data.user?.nickname || data.user?.displayId || 'Khán giả';
    const avatar = extractAvatar(data.user);

    console.log(`[Share] @${userId} (${userName}) đã chia sẻ livestream`);
    broadcast({
      type: 'share',
      user: {
        id: userId,
        name: userName,
        avatar: avatar
      }
    });
  });

  tiktokConnection.on('disconnected', () => {
    tiktokConnectionState = false;
    console.log('[Bridge] Phòng TikTok Live đã ngắt kết nối.');
    broadcast({
      type: 'status',
      connected: false,
      username: tiktokUsername
    });
  });

  tiktokConnection.on('streamEnd', () => {
    tiktokConnectionState = false;
    console.log('[Bridge] Buổi livestream đã kết thúc.');
    broadcast({
      type: 'status',
      connected: false,
      username: tiktokUsername
    });
  });
}

// Nếu truyền username hoặc mặc định test
if (tiktokUsername) {
  connectToTikTok(tiktokUsername);
} else {
  console.log('[Bridge] Chưa có username. Bạn có thể truyền qua: node bridge.js @_bevish_ hoặc kết nối qua giao diện web.');
}
