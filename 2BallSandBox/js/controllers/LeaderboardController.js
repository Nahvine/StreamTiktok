/**
 * LeaderboardController.js
 * Quản lý Bảng Xếp Hạng Top 10 người chơi có số trận thắng nhiều nhất
 */
export class LeaderboardController {
    constructor(options = {}) {
        this.storageKey = '2ball_tiktok_leaderboard_v1';
        this.containerEl = options.containerEl || null;
        this.records = this.loadRecords();
    }

    setContainer(containerEl) {
        this.containerEl = containerEl;
        this.render();
    }

    loadRecords() {
        try {
            const data = localStorage.getItem(this.storageKey);
            return data ? JSON.parse(data) : {};
        } catch (e) {
            return {};
        }
    }

    saveRecords() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.records));
        } catch (e) {}
    }

    /**
     * Ghi nhận 1 trận thắng cho người chơi
     */
    recordWin(user) {
        if (!user || !user.id) return;
        if (!this.records[user.id]) {
            this.records[user.id] = {
                id: user.id,
                name: user.name || 'Người Chơi',
                avatar: user.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(user.id)}`,
                wins: 0,
                streak: 0,
                maxStreak: 0,
                lastSeen: Date.now()
            };
        }

        const r = this.records[user.id];
        r.name = user.name || r.name;
        if (user.avatar) r.avatar = user.avatar;
        r.wins += 1;
        r.streak = (r.streak || 0) + 1;
        r.maxStreak = Math.max(r.maxStreak || 0, r.streak);
        r.lastSeen = Date.now();

        this.saveRecords();
        this.render();
        return r;
    }

    /**
     * Ghi nhận 1 trận thua (đặt lại chuỗi thắng hiện tại về 0)
     */
    recordLoss(user) {
        if (!user || !user.id || !this.records[user.id]) return;
        this.records[user.id].streak = 0;
        this.records[user.id].lastSeen = Date.now();
        this.saveRecords();
        this.render();
    }

    getTop(limit = 10) {
        const list = Object.values(this.records);
        list.sort((a, b) => {
            if (b.wins !== a.wins) return b.wins - a.wins;
            return (b.maxStreak || 0) - (a.maxStreak || 0);
        });
        return list.slice(0, limit);
    }

    clear() {
        this.records = {};
        this.saveRecords();
        this.render();
    }

    render() {
        if (!this.containerEl) return;

        const topList = this.getTop(10);
        if (topList.length === 0) {
            this.containerEl.innerHTML = `
                <div class="lb-empty">No champions yet. Start the first battle!</div>
            `;
            return;
        }

        let html = '<div class="lb-list">';
        topList.forEach((player, idx) => {
            const rank = idx + 1;
            let rankClass = 'rank-other';
            let medal = `#${rank}`;
            if (rank === 1) {
                rankClass = 'rank-1';
                medal = '🥇';
            } else if (rank === 2) {
                rankClass = 'rank-2';
                medal = '🥈';
            } else if (rank === 3) {
                rankClass = 'rank-3';
                medal = '🥉';
            }

            html += `
                <div class="lb-row ${rankClass}">
                    <div class="lb-rank">${medal}</div>
                    <div class="lb-avatar-wrap">
                        <img class="lb-avatar" src="${player.avatar}" alt="${player.name}" onerror="this.src='https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(player.id)}'"/>
                    </div>
                    <div class="lb-info">
                        <div class="lb-name" title="${player.name}">${this.truncateName(player.name, 12)}</div>
                        <div class="lb-sub">Best Streak: ${player.maxStreak || player.wins}🔥</div>
                    </div>
                    <div class="lb-score">
                        <span class="lb-win-num">${player.wins}</span>
                        <span class="lb-win-label">Wins</span>
                    </div>
                </div>
            `;
        });
        html += '</div>';

        this.containerEl.innerHTML = html;
    }

    truncateName(str, max = 12) {
        if (!str) return 'Viewer';
        return str.length > max ? str.substring(0, max) + '..' : str;
    }
}
