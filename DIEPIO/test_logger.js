/**
 * TEST LOG LIVE DATA TIKTOK (CHUẨN 100% PROTOBUF V2.5.0)
 * Ghi nhận đúng từng lượt tap tim đơn lẻ hoặc cụm thực tế từ TikTok
 */

const fs = require('fs');
const path = require('path');
const { TikTokLiveConnection } = require('tiktok-live-connector');

const targetUser = process.argv[2] ? process.argv[2].replace('@', '') : '_bevish_';
const logFilePath = path.join(__dirname, 'live_events.log');

fs.writeFileSync(logFilePath, `=== LIVE MONITORING TIKTOK: @${targetUser} [${new Date().toISOString()}] ===\n\n`, 'utf8');

const conn = new TikTokLiveConnection(targetUser, {});

function appendLog(line) {
  const timestamp = new Date().toLocaleTimeString('en-US');
  const formattedLine = `[${timestamp}] ${line}\n`;
  fs.appendFileSync(logFilePath, formattedLine, 'utf8');
  console.log(line);
}

function getAvatarUrl(user) {
  return (
    user?.avatarThumb?.urlList?.[0] ||
    user?.avatarThumb?.urlListList?.[0] ||
    user?.avatarMedium?.urlList?.[0] ||
    null
  );
}

conn.connect().then(() => {
  appendLog(`>>> CONNECTED SUCCESSFULLY! Room ID: ${conn.roomId}`);
}).catch(err => {
  appendLog(`>>> CONNECTION ERROR: ${err.message || err}`);
  process.exit(1);
});

// Like event directly from TikTok
conn.on('like', data => {
  const name = data.user?.nickname || 'Viewer';
  const handle = data.user?.displayId ? `@${data.user.displayId}` : '';
  const avatar = getAvatarUrl(data.user);
  const count = data.count || 1;
  const total = data.total || data.totalLikeCount || '';

  appendLog(`[TIKTOK LIKE] ${name} (${handle}) sent ${count} likes | Room total: ${total} | Avatar: ${avatar ? 'Has image' : 'None'}`);
});

// Chat event
conn.on('chat', data => {
  const name = data.user?.nickname || 'Viewer';
  const handle = data.user?.displayId ? `@${data.user.displayId}` : '';
  const avatar = getAvatarUrl(data.user);
  const comment = data.content || data.comment || '';

  appendLog(`[CHAT] ${name} (${handle}): "${comment}" | Avatar: ${avatar ? avatar.substring(0, 50) + '...' : 'None'}`);
});

// Gift event
conn.on('gift', data => {
  const name = data.user?.nickname || 'Supporter';
  const handle = data.user?.displayId ? `@${data.user.displayId}` : '';
  const giftName = data.giftDetails?.giftName || data.gift?.name || data.giftName || 'Gift';
  const diamonds = data.giftDetails?.diamondCount || data.gift?.diamondCount || data.diamondCount || 1;

  appendLog(`[GIFT] ${name} (${handle}) sent ${giftName} (${diamonds} coins)`);
});
