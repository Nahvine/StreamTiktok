/*
\\\\\\\\\\\\\\\\\\\\\||||||||||||||||||||||||||||||||||||||||||||||||||||\\\\\\\\\
*
 * TikTokBridgeClient.js
 * Quản lý kết nối WebSocket và HTTP API tới Bridge Server (DIEPIO/server)
 */
export class TikTokBridgeClient {
    constructor(options = {}) {
        this.wsPort = options.wsPort || 8878;
        this.httpPort = options.httpPort || 8879;
        this.ws = null;
        this.connected = false;
        this.reconnectTimer = null;
        this.listeners = new Map(); // event -> Set of callbacks

        this.tiktokStatus = {
            connected: false,
            username: null,
            roomId: null
        };
    }

    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        this.listeners.get(event).add(callback);
    }

    off(event, callback) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).delete(callback);
        }
    }

    emit(event, data) {
        if (this.listeners.has(event)) {
            for (const cb of this.listeners.get(event)) {
                try {
                    cb(data);
                } catch (e) {
                    console.error('[TikTokBridgeClient] Error in listener:', e);
                }
            }
        }
    }

    connectWs() {
        if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
            return;
        }

        const url = `ws://${window.location.hostname || 'localhost'}:${this.wsPort}`;
        try {
            this.ws = new WebSocket(url);

            this.ws.onopen = () => {
                this.connected = true;
                this.emit('bridge_status', { connected: true, wsPort: this.wsPort });
                console.log(`[TikTokBridge] Connected to WebSocket at ${url}`);
                if (this.reconnectTimer) {
                    clearInterval(this.reconnectTimer);
                    this.reconnectTimer = null;
                }
            };

            this.ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.type === 'status') {
                        this.tiktokStatus.connected = Boolean(data.connected);
                        this.tiktokStatus.username = data.username || null;
                        this.tiktokStatus.roomId = data.roomId || null;
                        this.emit('tiktok_status', this.tiktokStatus);
                    } else {
                        // comment, like, gift, share, follow
                        this.emit('tiktok_event', data);
                        if (data.type) {
                            this.emit(data.type, data);
                        }
                    }
                } catch (e) {
                    console.error('[TikTokBridge] Malformed WS message:', event.data);
                }
            };

            this.ws.onclose = () => {
                this.connected = false;
                this.emit('bridge_status', { connected: false, wsPort: this.wsPort });
                this.scheduleReconnect();
            };

            this.ws.onerror = () => {
                this.connected = false;
            };
        } catch (e) {
            this.scheduleReconnect();
        }
    }

    scheduleReconnect() {
        if (this.reconnectTimer) return;
        this.reconnectTimer = setInterval(() => {
            this.connectWs();
        }, 3000);
    }

    async connectTikTok(username) {
        if (!username) throw new Error('Username không được để trống');
        const cleanUser = username.replace(/^@/, '').trim();
        const url = `http://${window.location.hostname || 'localhost'}:${this.httpPort}/api/connect?user=${encodeURIComponent(cleanUser)}`;
        const res = await fetch(url);
        const data = await res.json();
        if (!res.ok || data.status === 'error') {
            throw new Error(data.message || 'Không thể kết nối tới TikTok Live');
        }
        return data;
    }

    /**
     * Giả lập sự kiện tương tác ngay trên trình duyệt (để test hoặc mô phỏng khi chưa live)
     */
    simulateEvent(type = 'like', user = null, extra = {}) {
        const fallbackUsers = [
            { id: 'sim_1', name: 'Ngọc Mai', avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Mai' },
            { id: 'sim_2', name: 'Tuấn Anh 99', avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Tuan' },
            { id: 'sim_3', name: 'Hoàng Long', avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Long' },
            { id: 'sim_4', name: 'Thu Thảo', avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Thao' },
            { id: 'sim_5', name: 'Quốc Bảo', avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Bao' },
            { id: 'sim_6', name: 'Lan Anh', avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Lan' },
            { id: 'sim_7', name: 'Minh Đức', avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Duc' }
        ];

        const targetUser = user || fallbackUsers[Math.floor(Math.random() * fallbackUsers.length)];
        const eventPayload = {
            type,
            user: targetUser,
            timestamp: Date.now(),
            ...extra
        };

        if (type === 'comment' && !extra.text) {
            const comments = ['Chiến đi bạn ơi!', 'Lên top nào!', 'Bóng đỏ thắng chắc', 'Bóng xanh cố lên', 'Spam tim nào'];
            eventPayload.text = comments[Math.floor(Math.random() * comments.length)];
        } else if (type === 'like' && !extra.count) {
            eventPayload.count = Math.floor(Math.random() * 5) + 1;
        } else if (type === 'gift' && !extra.giftName) {
            const gifts = ['Rose', 'TikTok', 'Finger Heart', 'Dumbbell'];
            eventPayload.giftName = gifts[Math.floor(Math.random() * gifts.length)];
            eventPayload.diamondCount = Math.floor(Math.random() * 10) + 1;
        }

        // Phát sóng sự kiện cục bộ
        this.emit('tiktok_event', eventPayload);
        this.emit(type, eventPayload);

        return eventPayload;
    }
}
