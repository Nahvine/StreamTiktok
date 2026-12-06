const { TikTokLiveConnection } = require('tiktok-live-connector');
const conn = new TikTokLiveConnection('_bevish_', {});

console.log('--- MONITORING REAL TIKTOK PACKETS ---');

conn.connect().then(() => {
  console.log('Connected! Awaiting like packets from TikTok server...\n');
});

conn.on('like', data => {
  console.log(`[TIKTOK INCOMING] Viewer: "${data.user?.nickname}" (@${data.user?.displayId}) tapped: +${data.count} likes | Room total: ${data.total}`);
});
