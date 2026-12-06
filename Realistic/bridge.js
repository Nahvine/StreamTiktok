const { BridgeServer } = require('./server/BridgeServer');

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
