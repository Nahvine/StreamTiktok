const fs = require('fs');
const path = require('path');
const { ServerConfig } = require('../config/ServerConfig');

const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.hdr': 'application/octet-stream',
  '.exr': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg'
});

/**
 * StaticFileServer
 * - Chống Directory Traversal với path containment check
 * - ETag & Stream file
 */
class StaticFileServer {
  constructor(rootDir) {
    this.rootDir = path.resolve(rootDir);
  }

  serve(req, res, onNotFound) {
    const parsedUrl = new URL(req.url, 'http://localhost');
    let reqPath = parsedUrl.pathname;

    if (reqPath === '/' || reqPath === '') reqPath = '/index.html';

    // Chuẩn hóa và chống path traversal
    const safePath = path.normalize(reqPath).replace(/^(\.\.[\/\\])+/, '');
    const absoluteFilePath = path.resolve(this.rootDir, '.' + safePath);

    // Kiểm tra containment
    const normalizedAbs = path.normalize(absoluteFilePath).toLowerCase();
    const normalizedRoot = path.normalize(this.rootDir).toLowerCase();
    if (!normalizedAbs.startsWith(normalizedRoot)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Truy cập bị từ chối' }));
      return;
    }

    fs.stat(absoluteFilePath, (err, stats) => {
      if (err || !stats.isFile()) {
        if (typeof onNotFound === 'function') {
          return onNotFound(req, res);
        }
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Không tìm thấy file' }));
        return;
      }

      const etag = `W/"${stats.size}-${stats.mtimeMs}"`;
      const clientETag = req.headers['if-none-match'];

      if (clientETag && clientETag === etag) {
        res.writeHead(304);
        res.end();
        return;
      }

      const ext = path.extname(absoluteFilePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      const headers = {
        'Content-Type': contentType,
        'Content-Length': stats.size,
        'ETag': etag,
        'Last-Modified': stats.mtime.toUTCString(),
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      };

      res.writeHead(200, headers);
      fs.createReadStream(absoluteFilePath).pipe(res);
    });
  }
}

module.exports = { StaticFileServer };
