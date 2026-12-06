const { ServerConfig } = require('../config/ServerConfig');

/**
 * DonateQueue
 * - Hàng đợi FIFO điều phối sự kiện donate
 * - Chống nghẽn & drop spike khi có bão donate trên TikTok Live
 * - Nhả sự kiện đều đặn theo DONATE_DISPATCH_INTERVAL_MS
 */
class DonateQueue {
  /**
   * @param {Object} options
   * @param {Function} options.onDispatch Callback nhận event để broadcast qua WebSocket
   */
  constructor({ onDispatch }) {
    this.onDispatch = onDispatch;
    this.queue = [];
    this.timer = null;
    this.isProcessing = false;
    this.totalReceived = 0;
    this.totalDispatched = 0;
    this.totalDropped = 0;
  }

  /**
   * Thêm sự kiện donate vào hàng đợi
   * @param {Object} donateEvent
   * @returns {boolean} true nếu thành công
   */
  enqueue(donateEvent) {
    this.totalReceived++;

    if (this.queue.length >= ServerConfig.DONATE_QUEUE_MAX_SIZE) {
      this.totalDropped++;
      console.warn(`[DonateQueue] Hàng đợi đầy (${ServerConfig.DONATE_QUEUE_MAX_SIZE}), bỏ qua sự kiện từ ${donateEvent.user?.name}`);
      return false;
    }

    this.queue.push(donateEvent);
    this.ensureDispatchLoop();
    return true;
  }

  ensureDispatchLoop() {
    if (this.timer) return;

    this.timer = setInterval(() => {
      if (this.queue.length === 0) {
        clearInterval(this.timer);
        this.timer = null;
        return;
      }

      const event = this.queue.shift();
      if (event && typeof this.onDispatch === 'function') {
        this.totalDispatched++;
        this.onDispatch(event);
      }
    }, ServerConfig.DONATE_DISPATCH_INTERVAL_MS);
  }

  getStats() {
    return {
      pending: this.queue.length,
      totalReceived: this.totalReceived,
      totalDispatched: this.totalDispatched,
      totalDropped: this.totalDropped
    };
  }

  clear() {
    this.queue = [];
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}

module.exports = { DonateQueue };
