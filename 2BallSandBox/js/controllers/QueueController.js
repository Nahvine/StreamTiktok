/**
 * QueueController.js
 * Manages 5-slot Fighter Queue with VIP Gift Locking & Priority Queueing
 *
 * Rules:
 * 1. Players currently in arena cannot join queue.
 *    If an in-arena player donates a gift, their weapon is instantly swapped!
 * 2. Gift Donors get VIP priority over non-donors.
 * 3. Higher coin gifts beat lower coin gifts.
 * 4. FAIRNESS RULE FOR EQUAL GIFTS: If a new donor donates the same coin value
 *    as an existing donor, the earlier donor keeps their position!
 * 5. Non-gift interactors (like/chat/share) queue behind donors, sorted by newest first.
 * 6. Donating a gift pre-assigns the corresponding weapon when entering the arena!
 */

export const TIKTOK_GIFT_MAP = {
    // 1 Coin Gifts (Official TikTok Live)
    rose: { name: 'Rose', coins: 1, icon: 'assets/gifts/rose.png', emoji: '🌹', weaponId: 'fire_sword', weaponName: 'Fire Sword' },
    tiktok: { name: 'TikTok', coins: 1, icon: 'assets/gifts/tiktok.png', emoji: '🎵', weaponId: 'ice_sword', weaponName: 'Ice Sword' },
    icecream: { name: 'Ice Cream Cone', coins: 1, icon: 'assets/gifts/icecream.png', emoji: '🍦', weaponId: 'leaf_fan', weaponName: 'Leaf Fan' },
    icecreamcone: { name: 'Ice Cream Cone', coins: 1, icon: 'assets/gifts/icecream.png', emoji: '🍦', weaponId: 'leaf_fan', weaponName: 'Leaf Fan' },
    gg: { name: 'GG', coins: 1, icon: 'assets/gifts/gg.png', emoji: '🎮', weaponId: 'magic_staff', weaponName: 'Magic Staff' },
    weights: { name: 'Weights', coins: 1, icon: 'assets/gifts/weights.png', emoji: '🏋️', weaponId: 'kinetic_orb', weaponName: 'Kinetic Orb' },
    dumbbell: { name: 'Weights', coins: 1, icon: 'assets/gifts/weights.png', emoji: '🏋️', weaponId: 'kinetic_orb', weaponName: 'Kinetic Orb' },
    minispeaker: { name: 'Mini Speaker', coins: 1, icon: 'assets/gifts/minispeaker.png', emoji: '📢', weaponId: 'reverse_gravity', weaponName: 'Anti-Gravity' },
    speaker: { name: 'Mini Speaker', coins: 1, icon: 'assets/gifts/minispeaker.png', emoji: '📢', weaponId: 'reverse_gravity', weaponName: 'Anti-Gravity' },
    football: { name: 'Football', coins: 1, icon: 'assets/gifts/football.png', emoji: '⚽', weaponId: 'kinetic_orb', weaponName: 'Kinetic Orb' },
    tennis: { name: 'Tennis', coins: 1, icon: 'assets/gifts/tennis.png', emoji: '🎾', weaponId: 'leaf_fan', weaponName: 'Leaf Fan' },

    // 5 Coin Gifts (Official TikTok Live)
    fingerheart: { name: 'Finger Heart', coins: 5, icon: 'assets/gifts/fingerheart.png', emoji: '🫰', weaponId: 'vampire_fangs', weaponName: 'Vampire Fangs' },
    handheart: { name: 'Finger Heart', coins: 5, icon: 'assets/gifts/fingerheart.png', emoji: '🫰', weaponId: 'vampire_fangs', weaponName: 'Vampire Fangs' },
    panda: { name: 'Panda', coins: 5, icon: 'assets/gifts/panda.png', emoji: '🐼', weaponId: 'war_hammer', weaponName: 'War Hammer' },
    hi: { name: 'Hi', coins: 5, icon: 'assets/gifts/hi.png', emoji: '👋', weaponId: 'scroll_tome', weaponName: 'Scroll Tome' },
    wave: { name: 'Hi', coins: 5, icon: 'assets/gifts/hi.png', emoji: '👋', weaponId: 'scroll_tome', weaponName: 'Scroll Tome' },
    mic: { name: 'Mic', coins: 5, icon: 'assets/gifts/mic.png', emoji: '🎤', weaponId: 'rotating_laser', weaponName: 'Rotating Laser' },
    microphone: { name: 'Mic', coins: 5, icon: 'assets/gifts/mic.png', emoji: '🎤', weaponId: 'rotating_laser', weaponName: 'Rotating Laser' },
    miccheck: { name: 'Mic', coins: 5, icon: 'assets/gifts/mic.png', emoji: '🎤', weaponId: 'rotating_laser', weaponName: 'Rotating Laser' },

    // Higher tier gifts mapped with authentic TikTok coin costs
    perfume: { name: 'Perfume', coins: 20, icon: 'assets/gifts/perfume.png', emoji: '✨', weaponId: 'rotating_laser', weaponName: 'Rotating Laser' },
    donut: { name: 'Donut', coins: 30, icon: 'assets/gifts/donut.png', emoji: '🍩', weaponId: 'war_hammer', weaponName: 'War Hammer' },
    doughnut: { name: 'Donut', coins: 30, icon: 'assets/gifts/donut.png', emoji: '🍩', weaponId: 'war_hammer', weaponName: 'War Hammer' },
    sunglasses: { name: 'Sunglasses', coins: 199, icon: 'assets/gifts/sunglasses.png', emoji: '🕶️', weaponId: 'vampire_fangs', weaponName: 'Vampire Fangs' },
    corgi: { name: 'Corgi', coins: 299, icon: 'assets/gifts/corgi.png', emoji: '🐶', weaponId: 'shadow_clone', weaponName: 'Shadow Clone' },
    bracelet: { name: 'Bracelet', coins: 10, icon: 'assets/gifts/bracelet.png', emoji: '📿', weaponId: 'reverse_gravity', weaponName: 'Anti-Gravity' }
};

export function resolveGift(giftName, diamondCount = 1) {
    if (!giftName) return null;
    const cleanKey = giftName.toLowerCase().replace(/[\s_-]+/g, '');
    const found = TIKTOK_GIFT_MAP[cleanKey];
    if (found) {
        return { ...found, coins: Math.max(found.coins, diamondCount || 1) };
    }
    // Generic fallback strictly within 1c or 5c
    const coins = (diamondCount && diamondCount >= 5) ? 5 : 1;
    let weaponId = coins === 5 ? 'vampire_fangs' : 'fire_sword';
    let weaponName = coins === 5 ? 'Vampire Fangs' : 'Fire Sword';
    let icon = coins === 5 ? 'assets/gifts/fingerheart.png' : 'assets/gifts/rose.png';
    let emoji = coins === 5 ? '🫰' : '🌹';

    return {
        name: giftName,
        coins,
        icon,
        emoji,
        weaponId,
        weaponName
    };
}

export class QueueController {
    constructor(options = {}) {
        this.maxSlots = options.maxSlots || 5;
        this.queue = []; // Array of { id, name, avatar, action, actionType, timestamp, coins, giftName, giftIcon, assignedWeapon, avatarImg }
        this.containerEl = options.containerEl || null;
        this.isInArenaCheck = options.isInArenaCheck || (() => false);
        this.onArenaGift = options.onArenaGift || null; // Callback when an in-arena player donates
        this.onChangeCallbacks = new Set();
    }

    setContainer(containerEl) {
        this.containerEl = containerEl;
        this.render();
    }

    setInArenaCheck(fn) {
        this.isInArenaCheck = fn;
    }

    setOnArenaGift(fn) {
        this.onArenaGift = fn;
    }

    onChange(cb) {
        this.onChangeCallbacks.add(cb);
    }

    notifyChange() {
        this.render();
        for (const cb of this.onChangeCallbacks) {
            try {
                cb(this.queue);
            } catch (e) {
                console.error('[QueueController] Callback error:', e);
            }
        }
    }

    enqueue(user, actionType = 'like', extraData = {}) {
        if (user && (user.action || user.actionType)) {
            return this.handleInteraction(
                { id: user.id, name: user.name, avatar: user.avatar },
                user.actionType || user.action,
                { giftName: user.giftName, diamondCount: user.coins }
            );
        }
        return this.handleInteraction(user, actionType, extraData);
    }

    /**
     * Handle incoming interaction (Chat, Like, Gift, Share)
     */
    handleInteraction(user, actionType = 'like', extraData = {}) {
        if (!user || !user.id) return;

        const isGift = actionType === 'gift';
        let giftInfo = null;
        if (isGift) {
            giftInfo = resolveGift(extraData.giftName || 'Rose', extraData.diamondCount || 1);
        }

        // 1. If user is currently fighting in the arena:
        if (this.isInArenaCheck(user.id)) {
            if (isGift && giftInfo && this.onArenaGift) {
                this.onArenaGift(user.id, giftInfo);
            }
            return; // In-arena players are not added to the queue
        }

        const actionIcons = {
            comment: '💬',
            like: '❤️',
            gift: giftInfo ? giftInfo.emoji : '🎁',
            share: '↗️',
            follow: '⭐'
        };
        const actionLabel = actionIcons[actionType] || '⚡';

        // 2. Check if already in queue
        const existingIdx = this.queue.findIndex(item => item.id === user.id);
        let queueItem;

        if (existingIdx !== -1) {
            queueItem = this.queue.splice(existingIdx, 1)[0];
            queueItem.name = user.name || queueItem.name;
            queueItem.action = actionLabel;
            queueItem.actionType = actionType;
            if (user.avatar && user.avatar !== queueItem.avatar) {
                queueItem.avatar = user.avatar;
                this.loadAvatar(queueItem);
            }
            if (isGift && giftInfo) {
                queueItem.coins = Math.max(queueItem.coins || 0, giftInfo.coins);
                queueItem.giftName = giftInfo.name;
                queueItem.giftIcon = giftInfo.icon;
                queueItem.assignedWeapon = giftInfo.weaponId;
            }
        } else {
            queueItem = {
                id: user.id,
                name: user.name || 'Viewer',
                avatar: user.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(user.id)}`,
                action: actionLabel,
                actionType: actionType,
                timestamp: Date.now(),
                coins: isGift && giftInfo ? giftInfo.coins : 0,
                giftName: isGift && giftInfo ? giftInfo.name : null,
                giftIcon: isGift && giftInfo ? giftInfo.icon : null,
                assignedWeapon: isGift && giftInfo ? giftInfo.weaponId : null,
                avatarImg: null
            };
            this.loadAvatar(queueItem);
        }

        // 3. PRIORITY SORTING WITH FAIRNESS RULE
        if (queueItem.coins > 0) {
            // Donor insertion:
            // Find insertion position among current queue:
            // 1) All items with higher coins stay ahead.
            // 2) FAIRNESS: All items with EQUAL coins that arrived earlier stay ahead!
            // 3) Lower coins or 0-coin items go behind.
            let insertIdx = 0;
            while (insertIdx < this.queue.length) {
                const other = this.queue[insertIdx];
                if (other.coins > queueItem.coins) {
                    insertIdx++;
                } else if (other.coins === queueItem.coins) {
                    // Existing donor keeps priority (First-come first-served for equal coins)
                    insertIdx++;
                } else {
                    break;
                }
            }
            this.queue.splice(insertIdx, 0, queueItem);
        } else {
            // Non-gift interaction:
            // Must go behind all gift donors (coins > 0), but at the front of non-gift interactors
            const firstNonGiftIdx = this.queue.findIndex(item => item.coins === 0);
            if (firstNonGiftIdx === -1) {
                // All current items are donors, append to the end
                this.queue.push(queueItem);
            } else {
                // Insert at the front of non-gift players
                this.queue.splice(firstNonGiftIdx, 0, queueItem);
            }
        }

        // 4. Limit to maxSlots
        if (this.queue.length > this.maxSlots) {
            this.queue = this.queue.slice(0, this.maxSlots);
        }

        this.notifyChange();
    }

    loadAvatar(item) {
        if (!item.avatar) return;
        if (typeof Image !== 'undefined') {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.src = item.avatar;
            item.avatarImg = img;
        }
    }

    popNextChallenger() {
        if (this.queue.length === 0) return null;
        const next = this.queue.shift();
        this.notifyChange();
        return next;
    }

    peekNextChallenger() {
        return this.queue.length > 0 ? this.queue[0] : null;
    }

    getQueue() {
        return [...this.queue];
    }

    clear() {
        this.queue = [];
        this.notifyChange();
    }

    render() {
        if (!this.containerEl) return;

        let html = '';
        for (let i = 0; i < this.maxSlots; i++) {
            const item = this.queue[i];
            const isFirst = i === 0;
            const slotNumber = i + 1;

            if (item) {
                const isDonor = item.coins > 0;
                let badgeText = isFirst ? '⚔️ NEXT' : `#${slotNumber}`;
                if (isDonor) {
                    badgeText = isFirst ? `👑 #1 (${item.coins}c)` : `💎 #${slotNumber} (${item.coins}c)`;
                }

                const weaponTag = item.assignedWeapon ? `<span class="weapon-preview-badge" title="${item.giftName || 'Gift Weapon'}">⚔️ ${item.giftName || 'Gift'}</span>` : '';

                html += `
                    <div class="queue-slot occupied ${isFirst ? 'next-fighter' : ''} ${isDonor ? 'donor-slot' : ''}" data-slot="${slotNumber}">
                        <div class="slot-badge ${isDonor ? 'badge-vip' : ''}">${badgeText}</div>
                        <div class="avatar-wrap ${isDonor ? 'donor-avatar' : ''}">
                            <img class="avatar-img" src="${item.avatar}" alt="${item.name}" onerror="this.src='https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(item.id)}'"/>
                            <span class="action-tag">${item.action}</span>
                        </div>
                        <div class="slot-name" title="${item.name}">${this.truncateName(item.name, 9)}</div>
                        ${weaponTag}
                    </div>
                `;
            } else {
                html += `
                    <div class="queue-slot empty" data-slot="${slotNumber}">
                        <div class="slot-badge">#${slotNumber}</div>
                        <div class="avatar-wrap empty-wrap">
                            <span class="empty-icon">+</span>
                        </div>
                        <div class="slot-name empty-text">Waiting...</div>
                    </div>
                `;
            }
        }

        this.containerEl.innerHTML = html;
    }

    truncateName(str, max = 9) {
        if (!str) return 'Viewer';
        return str.length > max ? str.substring(0, max) + '..' : str;
    }
}
