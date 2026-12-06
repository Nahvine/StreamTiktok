/**
 * DonateReceiver - Quản lý kết nối WebSocket nhận sự kiện donate
 */

export class DonateReceiver {
  /**
   * @param {Object} options
   * @param {number} [options.port]
   * @param {Function} [options.onDonate]
   * @param {Function} [options.onStatusChange]
   * @param {Function} [options.onRawMessage]
   */
  constructor(options = {}) {
    this.port = options.port || 8891;
    this.onDonate = options.onDonate || (() => {});
    this.onStatusChange = options.onStatusChange || (() => {});
    this.onRawMessage = options.onRawMessage || (() => {});

    this.ws = null;
    this.isConnected = false;
    this.reconnectTimer = null;
    this.reconnectIntervalMs = 2500;
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const host = window.location.hostname || 'localhost';
    const wsUrl = `ws://${host}:${this.port}`;
    console.log(`[DonateReceiver] Đang kết nối tới ${wsUrl}...`);

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('[DonateReceiver] ĐÃ KẾT NỐI WebSocket');
        this.isConnected = true;
        this.onStatusChange({ connected: true, serverOnline: true });
        if (this.reconnectTimer) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.onRawMessage(data);

          if (data.type === 'donate') {
            this.onDonate(data);
          } else if (data.type === 'status') {
            this.onStatusChange({ connected: true, tiktok: data });
          }
        } catch (err) {
          console.warn('[DonateReceiver] Lỗi parse JSON:', err);
        }
      };

      this.ws.onclose = () => {
        if (this.isConnected) {
          console.warn('[DonateReceiver] Mất kết nối WebSocket. Sẽ tự động kết nối lại...');
        }
        this.isConnected = false;
        this.onStatusChange({ connected: false });
        this.scheduleReconnect();
      };

      this.ws.onerror = (err) => {
        console.warn('[DonateReceiver] Lỗi WebSocket:', err);
      };
    } catch (err) {
      console.warn('[DonateReceiver] Không thể tạo kết nối:', err);
      this.scheduleReconnect();
    }
  }

  scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, this.reconnectIntervalMs);
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
  }
}
