import { WEAPON_LIST, WEAPON_REGISTRY } from '../weapons/WeaponRegistry.js';

/**
 * UIController.js
 * Manages UI panels, tabs, sliders, scorebar, TikTok Live connections, and banners.
 * Designed with Minimal - Modern - Smooth Animation.
 */
export class UIController {
    constructor(game, config) {
        this.game = game;
        this.cfg = config;

        // Scorebar Elements (Symmetrical structure)
        this.hpRElem = document.getElementById('hpR');
        this.hpBElem = document.getElementById('hpB');
        this.nameRElem = document.getElementById('nameR');
        this.nameBElem = document.getElementById('nameB');
        this.avatarRElem = document.getElementById('avatarR');
        this.avatarBElem = document.getElementById('avatarB');
        this.dotRElem = document.getElementById('dotR');
        this.dotBElem = document.getElementById('dotB');
        this.streakRElem = document.getElementById('streakR');
        this.streakBElem = document.getElementById('streakB');

        // Banners
        this.winnerElem = document.getElementById('winner');
        this.winnerTextElem = document.getElementById('winnerText');
        this.matchBannerElem = document.getElementById('matchBanner');
        this.matchBannerTitle = document.getElementById('matchBannerTitle');
        this.matchBannerBody = document.getElementById('matchBannerBody');
        this.bannerTimer = null;

        // Controls & Buttons
        this.pauseBtn = document.getElementById('pause');
        this.restartBtn = document.getElementById('restart');

        // TikTok Live Elements
        this.tiktokUsernameInput = document.getElementById('tiktokUsername');
        this.btnConnectTikTok = document.getElementById('btnConnectTikTok');
        this.tiktokStatusDot = document.getElementById('tiktokStatusDot');
        this.tiktokStatusText = document.getElementById('tiktokStatusText');

        this.initControls();
        this.initTikTokControls();
    }

    renderWeaponCards(container) {
        container.innerHTML = WEAPON_LIST.map(w => {
            const previewInner = w.iconType === 'img'
                ? `<img src="${w.iconSrc}" alt="${w.name}" class="weapon-img ${w.imgClass || ''}">`
                : (w.iconHtml || `<div class="stick-icon"></div>`);
            return `
                <div class="weapon-card" data-weapon-id="${w.id}">
                    <div class="weapon-preview ${w.previewClass || ''}">
                        ${previewInner}
                    </div>
                    <div class="weapon-info">
                        <div class="weapon-name">${w.name}</div>
                        <div class="weapon-meta">
                            <span class="tag-style ${w.styleTagClass || ''}">${w.styleName}</span>
                            <span class="tag-status status-off">Equip</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    initControls() {
        // 1. Sidebar Tab Switching: Game Controls vs TikTok Live
        const panelTabs = document.querySelectorAll('.panel-tab');
        const tabGameContent = document.getElementById('tabGameContent');
        const tabTikTokContent = document.getElementById('tabTikTokContent');

        panelTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                panelTabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                const target = tab.dataset.tab;
                if (target === 'game') {
                    if (tabGameContent) tabGameContent.style.display = 'flex';
                    if (tabTikTokContent) tabTikTokContent.style.display = 'none';
                } else {
                    if (tabGameContent) tabGameContent.style.display = 'none';
                    if (tabTikTokContent) tabTikTokContent.style.display = 'flex';
                }
            });
        });

        // 2. Slider controls
        this.bindRange('grav', 'grav', 'vGrav', v => v.toFixed(2));
        this.bindRange('speed', 'speed', 'vSpeed', v => v.toFixed(1));
        this.bindRange('spin', 'spin', 'vSpin', v => v.toFixed(2));
        this.bindRange('size', 'size', 'vSize');
        this.bindRange('hp', 'hp', 'vHp');
        this.bindRange('dmg', 'dmg', 'vDmg');

        // 3. Toggle checkboxes
        document.querySelectorAll('.tg').forEach(tg => {
            tg.addEventListener('click', () => {
                tg.classList.toggle('on');
                this.cfg[tg.dataset.t] = tg.classList.contains('on');
            });
        });

        // 4. Action buttons
        this.restartBtn.addEventListener('click', () => this.game.reset());
        this.pauseBtn.addEventListener('click', () => this.game.togglePause());

        // 5. Weapon Armory Cards
        const weaponContainer = document.getElementById('weaponListContainer') || document.querySelector('.weapon-inventory');
        if (weaponContainer) {
            this.renderWeaponCards(weaponContainer);
        }

        this.currentSelectedBall = 'red';
        const tabBtns = document.querySelectorAll('.ball-tab');
        const weaponCards = document.querySelectorAll('.weapon-card');

        const updateArmoryUI = () => {
            const targetBall = this.game.balls.find(b => b.id === this.currentSelectedBall);
            const currentWeapon = targetBall ? targetBall.weaponType : (this.currentSelectedBall === 'red' ? this.cfg.weaponTypeRed : this.cfg.weaponTypeBlue);

            weaponCards.forEach(card => {
                const isActive = card.dataset.weaponId === currentWeapon;
                card.classList.toggle('active', isActive);
                const statusTag = card.querySelector('.tag-status');
                if (statusTag) {
                    if (isActive) {
                        statusTag.textContent = `Equipped (${this.currentSelectedBall === 'red' ? 'Red' : 'Blue'})`;
                        statusTag.classList.remove('status-off');
                    } else {
                        statusTag.textContent = 'Equip';
                        statusTag.classList.add('status-off');
                    }
                }
            });
        };

        tabBtns.forEach(tab => {
            tab.addEventListener('click', () => {
                tabBtns.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                this.currentSelectedBall = tab.dataset.targetBall || 'red';
                updateArmoryUI();
            });
        });

        weaponCards.forEach(card => {
            card.addEventListener('click', () => {
                const weaponId = card.dataset.weaponId;
                if (!weaponId) return;

                const targetBall = this.game.balls.find(b => b.id === this.currentSelectedBall);
                if (targetBall) {
                    targetBall.weaponType = weaponId;
                    targetBall.bittenTarget = null;
                    if (targetBall.bittenBy) {
                        targetBall.bittenBy.bittenTarget = null;
                        targetBall.bittenBy = null;
                    }
                    targetBall.hookedTarget = null;
                    targetBall.fireSpinBoost = 0;
                    targetBall.kineticSpeedBonus = 0;
                    targetBall.laserBurn = 0;
                    targetBall.currentLaserBeam = null;
                }

                if (this.currentSelectedBall === 'red') {
                    this.cfg.weaponTypeRed = weaponId;
                } else {
                    this.cfg.weaponTypeBlue = weaponId;
                }

                this.game.hitStopEnd = 0;
                this.game.slowEnd = 0;
                this.game.savedSpeeds = null;

                const w = WEAPON_REGISTRY[weaponId];
                if (w && w.reset) w.reset();

                updateArmoryUI();
            });
        });

        updateArmoryUI();
    }

    bindRange(id, key, valId, fmt) {
        const el = document.getElementById(id);
        const out = document.getElementById(valId);
        if (!el || !out) return;

        el.addEventListener('input', () => {
            const val = parseFloat(el.value);
            this.cfg[key] = val;
            out.textContent = fmt ? fmt(val) : val;

            if (key === 'size') {
                this.game.balls.forEach(b => b.setSize(val));
            }
            if (key === 'hp') {
                this.game.balls.forEach(b => b.setMaxHp(val));
            }
        });
    }

    updateHp(balls) {
        if (balls[0]) {
            const hpR = Math.max(0, Math.ceil(balls[0].hp));
            if (this.lastHpR !== hpR) {
                this.hpRElem.textContent = hpR;
                this.lastHpR = hpR;
            }
        }
        if (balls[1]) {
            const hpB = Math.max(0, Math.ceil(balls[1].hp));
            if (this.lastHpB !== hpB) {
                this.hpBElem.textContent = hpB;
                this.lastHpB = hpB;
            }
        }
    }

    showWinner(winnerName) {
        this.winnerTextElem.textContent = winnerName === 'DRAW' ? 'DRAW!' : `${winnerName} WINS!`;
        this.winnerElem.classList.add('show');
    }

    hideWinner() {
        this.winnerElem.classList.remove('show');
    }

    initTikTokControls() {
        if (this.btnConnectTikTok && this.tiktokUsernameInput) {
            this.btnConnectTikTok.addEventListener('click', async () => {
                const user = this.tiktokUsernameInput.value.trim();
                if (!user) {
                    alert('Please enter your TikTok username (@username)!');
                    return;
                }
                this.setTikTokStatus('connecting', `Connecting @${user}...`);
                this.btnConnectTikTok.disabled = true;

                try {
                    await this.game.bridgeClient.connectTikTok(user);
                    this.setTikTokStatus('connected-live', `Live: @${user}`);
                } catch (err) {
                    this.setTikTokStatus('error', err.message || 'Live connection failed');
                    alert(`Failed to connect TikTok Live:\n${err.message}\n\nPlease ensure bridge server is running ('npm start' or 'node bridge.js')!`);
                } finally {
                    this.btnConnectTikTok.disabled = false;
                }
            });
        }

        // Bridge server status
        this.game.bridgeClient.on('bridge_status', (status) => {
            if (status.connected) {
                if (!this.game.bridgeClient.tiktokStatus.connected) {
                    this.setTikTokStatus('connected-bridge', 'Bridge ready · Enter @username to connect');
                }
            } else {
                this.setTikTokStatus('disconnected', 'Bridge offline (run node bridge.js)');
            }
        });

        // TikTok Live status
        this.game.bridgeClient.on('tiktok_status', (status) => {
            if (status.connected) {
                this.setTikTokStatus('connected-live', `Live: @${status.username || 'online'}`);
            } else {
                this.setTikTokStatus('connected-bridge', 'Bridge ready · Waiting for Live');
            }
        });

        // Simulation Buttons (Chat, Like, Rose 1c, Heart 5c, Donut 30c, Share)
        document.querySelectorAll('.btn-sim').forEach(btn => {
            btn.addEventListener('click', () => {
                const simType = btn.dataset.sim;
                const giftPresets = {
                    rose: { giftName: 'Rose', diamondCount: 1 },
                    tiktok: { giftName: 'TikTok', diamondCount: 1 },
                    icecream: { giftName: 'Ice Cream Cone', diamondCount: 1 },
                    gg: { giftName: 'GG', diamondCount: 1 },
                    weights: { giftName: 'Weights', diamondCount: 1 },
                    minispeaker: { giftName: 'Mini Speaker', diamondCount: 1 },
                    fingerheart: { giftName: 'Finger Heart', diamondCount: 5 },
                    heart: { giftName: 'Finger Heart', diamondCount: 5 },
                    panda: { giftName: 'Panda', diamondCount: 5 },
                    hi: { giftName: 'Hi', diamondCount: 5 },
                    mic: { giftName: 'Mic', diamondCount: 5 }
                };

                if (giftPresets[simType]) {
                    this.game.bridgeClient.simulateEvent('gift', null, giftPresets[simType]);
                } else {
                    this.game.bridgeClient.simulateEvent(simType);
                }
                btn.classList.add('active-flash');
                setTimeout(() => btn.classList.remove('active-flash'), 250);
            });
        });
    }

    setTikTokStatus(state, message) {
        if (!this.tiktokStatusDot || !this.tiktokStatusText) return;
        this.tiktokStatusDot.className = `status-dot ${state}`;
        this.tiktokStatusText.textContent = message;
    }

    /**
     * Symmetrical Scorebar update:
     * Both sides follow the exact same visual order: [Avatar] [Name + Streak] [HP]
     */
    updatePlayerNames(balls) {
        const b0 = balls && balls[0];
        const b1 = balls && balls[1];

        // Red Fighter
        if (b0) {
            if (b0.player) {
                if (this.nameRElem) this.nameRElem.textContent = b0.player.name;
                if (this.avatarRElem && b0.player.avatar) {
                    this.avatarRElem.src = b0.player.avatar;
                    this.avatarRElem.style.display = 'block';
                    if (this.dotRElem) this.dotRElem.style.display = 'none';
                }
                if (this.streakRElem) {
                    if ((b0.player.streak || 0) > 1) {
                        this.streakRElem.textContent = `🔥 ${b0.player.streak}W`;
                        this.streakRElem.style.display = 'inline-flex';
                    } else {
                        this.streakRElem.style.display = 'none';
                    }
                }
            } else {
                if (this.nameRElem) this.nameRElem.textContent = 'RED';
                if (this.avatarRElem) this.avatarRElem.style.display = 'none';
                if (this.dotRElem) this.dotRElem.style.display = 'block';
                if (this.streakRElem) this.streakRElem.style.display = 'none';
            }
        }

        // Blue Fighter (Symmetrical: Avatar -> Name -> HP)
        if (b1) {
            if (b1.player) {
                if (this.nameBElem) this.nameBElem.textContent = b1.player.name;
                if (this.avatarBElem && b1.player.avatar) {
                    this.avatarBElem.src = b1.player.avatar;
                    this.avatarBElem.style.display = 'block';
                    if (this.dotBElem) this.dotBElem.style.display = 'none';
                }
                if (this.streakBElem) {
                    if ((b1.player.streak || 0) > 1) {
                        this.streakBElem.textContent = `🔥 ${b1.player.streak}W`;
                        this.streakBElem.style.display = 'inline-flex';
                    } else {
                        this.streakBElem.style.display = 'none';
                    }
                }
            } else {
                if (this.nameBElem) this.nameBElem.textContent = 'BLUE';
                if (this.avatarBElem) this.avatarBElem.style.display = 'none';
                if (this.dotBElem) this.dotBElem.style.display = 'block';
                if (this.streakBElem) this.streakBElem.style.display = 'none';
            }
        }
    }

    showWinnerCountdownBanner(winnerName, streak, challengerName, secondsLeft) {
        if (!this.matchBannerElem) return;
        if (this.matchBannerTitle) {
            this.matchBannerTitle.textContent = `👑 ${winnerName} CHIẾN THẮNG!`;
        }
        if (this.matchBannerBody) {
            const challengerText = challengerName
                ? `⚔️ Đấu thủ tiếp theo: <strong class="gold-text">${challengerName}</strong>`
                : `⏳ Đang chờ người vào hàng chờ (chat/like/gift)...`;
            this.matchBannerBody.innerHTML = `
                <div class="banner-streak-row">Chuỗi thắng: <strong class="gold-text">${streak} Trận liên tiếp 🔥</strong></div>
                <div class="banner-challenger-row">${challengerText}</div>
                <div class="banner-countdown-row">Trận mới bắt đầu sau: <span class="countdown-badge">${secondsLeft}s</span></div>
            `;
        }
        this.matchBannerElem.classList.add('show');
    }

    showNextMatchBanner(winnerName, streak, challengerName) {
        if (!this.matchBannerElem) return;
        if (this.matchBannerTitle) {
            this.matchBannerTitle.textContent = `👑 ${winnerName} DEFENDS THE ARENA!`;
        }
        if (this.matchBannerBody) {
            this.matchBannerBody.innerHTML = `
                <div class="banner-streak-row">Win Streak: <strong class="gold-text">${streak} Matches in a row 🔥</strong></div>
                <div class="banner-challenger-row">⚔️ Next Challenger: <strong>${challengerName}</strong></div>
            `;
        }
        this.matchBannerElem.classList.add('show');
    }

    showGiftWeaponSwapBanner(playerName, giftInfo) {
        if (!this.matchBannerElem) return;
        if (this.matchBannerTitle) {
            this.matchBannerTitle.textContent = `🎁 WEAPON UPGRADED!`;
        }
        if (this.matchBannerBody) {
            this.matchBannerBody.innerHTML = `
                <div class="banner-streak-row"><strong>${playerName}</strong> sent <strong>${giftInfo.name}</strong> (${giftInfo.coins}c)</div>
                <div class="banner-challenger-row">Equipped: <strong class="gold-text">${giftInfo.weaponName} ⚔️</strong></div>
            `;
        }
        this.matchBannerElem.classList.add('show');
        clearTimeout(this.bannerTimer);
        this.bannerTimer = setTimeout(() => this.hideNextMatchBanner(), 2500);
    }

    showMatchBanner(title, body, durationMs = 2500) {
        if (!this.matchBannerElem) return;
        if (this.matchBannerTitle) this.matchBannerTitle.textContent = title;
        if (this.matchBannerBody) this.matchBannerBody.innerHTML = `<div class="banner-streak-row">${body}</div>`;
        this.matchBannerElem.classList.add('show');
        clearTimeout(this.bannerTimer);
        if (durationMs > 0) {
            this.bannerTimer = setTimeout(() => this.hideNextMatchBanner(), durationMs);
        }
    }

    hideNextMatchBanner() {
        if (this.matchBannerElem) {
            this.matchBannerElem.classList.remove('show');
        }
    }

    setPauseButtonText(isPaused) {
        this.pauseBtn.textContent = isPaused ? 'Resume' : 'Pause';
    }
}
