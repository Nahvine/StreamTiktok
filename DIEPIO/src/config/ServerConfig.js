/**
 * Application & Server Configurations
 */

const ServerConfig = Object.freeze({
  WS_PORT: parseInt(process.env.WS_PORT, 10) || 8878,
  HTTP_PORT: parseInt(process.env.HTTP_PORT, 10) || 8879,
  MAX_BODY_SIZE_BYTES: 1024 * 1024, // 1MB payload limit to prevent memory exhaustion
  MAX_BUFFERED_AMOUNT_BYTES: 1024 * 1024, // 1MB backpressure threshold per WS client
  HEARTBEAT_INTERVAL_MS: 30000,
  CLIENT_TIMEOUT_MS: 35000,
  STATIC_CACHE_MAX_AGE_SEC: 3600 // 1 hour for static assets
});

module.exports = { ServerConfig };
