const fs = require('fs');
const path = require('path');
const { ServerConfig } = require('../config/ServerConfig');

const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav'
});

/**
 * StaticFileServer
 * - Chống Directory Traversal tuyệt đối bằng path containment check
 * - Hỗ trợ ETag & 304 Not Modified
 * - Stream file thay vì load toàn bộ vào RAM
 */
class StaticFileServer {
  /**
   * @param {string} rootDir
   */
  constructor(rootDir) {
    this.rootDir = path.resolve(rootDir);
  }

  /**
   * Phục vụ file tĩnh
   * @param {import('http').IncomingMessage} req
   * @param {import('http').ServerResponse} res
   * @param {Function} onNotFound - Callback nếu không tìm thấy file
   */
  serve(req, res, onNotFound) {
    const parsedUrl = new URL(req.url, 'http://localhost');
    let reqPath = parsedUrl.pathname;

    if (reqPath === '/' || reqPath === '') reqPath = '/index.html';
    if (reqPath === '/test' || reqPath === '/test/') reqPath = '/test.html';

    // Bảo mật: chuẩn hóa và ngăn path traversal (tương thích cả Windows & macOS/Linux)
    const safePath = path.normalize(reqPath).replace(/^(\.\.[\/\\])+/, '');
    const absoluteFilePath = path.resolve(this.rootDir, '.' + safePath);

    // Kiểm tra containment: file phải nằm trong rootDir (hỗ trợ case-insensitive cho Windows drive letters C:\ vs c:\)
    const normalizedAbs = path.normalize(absoluteFilePath).toLowerCase();
    const normalizedRoot = path.normalize(this.rootDir).toLowerCase();
    if (!normalizedAbs.startsWith(normalizedRoot)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Access denied' }));
      return;
    }

    fs.stat(absoluteFilePath, (err, stats) => {
      if (err || !stats.isFile()) {
        if (typeof onNotFound === 'function') {
          return onNotFound(req, res);
        }
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found' }));
        return;
      }

      // ETag & Cache validation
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
        'Last-Modified': stats.mtime.toUTCString()
      };

      // Vô hiệu hóa cache cho môi trường streaming live để browser luôn nhận code mới nhất
      headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
      headers['Pragma'] = 'no-cache';
      headers['Expires'] = '0';

      res.writeHead(200, headers);
      fs.createReadStream(absoluteFilePath).pipe(res);
    });
  }
}

module.exports = { StaticFileServer };
