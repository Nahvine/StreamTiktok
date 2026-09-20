const { TikTokLiveConnection } = require('tiktok-live-connector');
const conn = new TikTokLiveConnection('_bevish_', {});

console.log('--- THEO DÕI GÓI TIN THẬT TỪ TIKTOK ---');

conn.connect().then(() => {
  console.log('Connected! Đang chờ gói tin thả tim từ server TikTok...\n');
});

conn.on('like', data => {
  console.log(`[TIKTOK GỬI VỀ] Khán giả: "${data.user?.nickname}" (@${data.user?.displayId}) vừa tap: +${data.count} tim | Tổng phòng lên: ${data.total}`);
});
