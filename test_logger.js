/**
 * TEST LOG LIVE DATA TIKTOK (CHUẨN 100% PROTOBUF V2.5.0)
 * Ghi nhận đúng từng lượt tap tim đơn lẻ hoặc cụm thực tế từ TikTok
 */

const fs = require('fs');
const path = require('path');
const { TikTokLiveConnection } = require('tiktok-live-connector');

const targetUser = process.argv[2] ? process.argv[2].replace('@', '') : '_bevish_';
const logFilePath = path.join(__dirname, 'live_events.log');

fs.writeFileSync(logFilePath, `=== THEO DÕI LIVE THẬT TỪ TIKTOK: @${targetUser} [${new Date().toLocaleString('vi-VN')}] ===\n\n`, 'utf8');

const conn = new TikTokLiveConnection(targetUser, {});

function appendLog(line) {
  const timestamp = new Date().toLocaleTimeString('vi-VN');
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
  appendLog(`>>> KẾT NỐI THÀNH CÔNG! Room ID: ${conn.roomId}`);
}).catch(err => {
  appendLog(`>>> LỖI KẾT NỐI: ${err.message || err}`);
  process.exit(1);
});

// Sự kiện like trực tiếp từ TikTok
conn.on('like', data => {
  const name = data.user?.nickname || 'Khán giả';
  const handle = data.user?.displayId ? `@${data.user.displayId}` : '';
  const avatar = getAvatarUrl(data.user);
  const count = data.count || 1;
  const total = data.total || data.totalLikeCount || '';

  // Log rõ ràng cả gói tin TikTok gửi về
  appendLog(`[THẢ TIM TIKTOK] ${name} (${handle}) vừa gửi ${count} tim | Tổng phòng hiện tại: ${total} | Avatar: ${avatar ? 'Có ảnh' : 'Không có'}`);
});

// Sự kiện bình luận
conn.on('chat', data => {
  const name = data.user?.nickname || 'Khán giả';
  const handle = data.user?.displayId ? `@${data.user.displayId}` : '';
  const avatar = getAvatarUrl(data.user);
  const comment = data.content || data.comment || '';

  appendLog(`[BÌNH LUẬN] ${name} (${handle}): "${comment}" | Avatar: ${avatar ? avatar.substring(0, 50) + '...' : 'Không có'}`);
});

// Sự kiện tặng quà
conn.on('gift', data => {
  const name = data.user?.nickname || 'Mạnh thường quân';
  const handle = data.user?.displayId ? `@${data.user.displayId}` : '';
  const giftName = data.giftDetails?.giftName || data.gift?.name || data.giftName || 'Quà';
  const diamonds = data.giftDetails?.diamondCount || data.gift?.diamondCount || data.diamondCount || 1;

  appendLog(`[TẶNG QUÀ] ${name} (${handle}) tặng ${giftName} (${diamonds} xu)`);
});
