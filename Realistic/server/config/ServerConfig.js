/**
 * Application & Server Configurations for Realistic Sand Mortar
 */

const ServerConfig = Object.freeze({
  WS_PORT: parseInt(process.env.WS_PORT, 10) || 8891,
  HTTP_PORT: parseInt(process.env.HTTP_PORT, 10) || 8890,
  MAX_BODY_SIZE_BYTES: 1024 * 1024, // 1MB payload limit
  MAX_BUFFERED_AMOUNT_BYTES: 1024 * 1024, // 1MB WS buffer
  HEARTBEAT_INTERVAL_MS: 30000,
  CLIENT_TIMEOUT_MS: 35000,
  STATIC_CACHE_MAX_AGE_SEC: 3600,
  DONATE_QUEUE_MAX_SIZE: 50,
  DONATE_DISPATCH_INTERVAL_MS: 250 // Nhả từng sự kiện cách nhau 250ms chống nghẽn
});

module.exports = { ServerConfig };
