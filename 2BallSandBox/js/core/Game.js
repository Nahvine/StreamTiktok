import { CONFIG } from '../config.js';
import { Ball } from '../entities/Ball.js';
import { PhysicsEngine } from '../physics/PhysicsEngine.js';
import { Renderer } from '../render/Renderer.js';
import { UIController } from '../controllers/UIController.js';
import { WEAPON_REGISTRY } from '../weapons/WeaponRegistry.js';

import { QueueController } from '../controllers/QueueController.js';
import { LeaderboardController } from '../controllers/LeaderboardController.js';
import { TikTokBridgeClient } from '../services/TikTokBridgeClient.js';

/**
 * Lớp điều phối toàn bộ trò chơi
 */
export class Game {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.config = { ...CONFIG };

        this.physics = new PhysicsEngine(this.config, {
            width: this.canvas.width,
            height: this.canvas.height
        });
        this.renderer = new Renderer(this.canvas, this.config);
        this.physics.renderer = this.renderer;

        this.balls = [];
        this.running = true;
        this.over = false;

        // Cơ chế hit-stop và slow-motion khi trúng đòn
        this.hitStopEnd = 0;
        this.slowEnd = 0;

        // Khởi tạo TikTok Live Bridge & Hàng chờ & Bảng xếp hạng
        this.bridgeClient = new TikTokBridgeClient();
        this.queueController = new QueueController({
            isInArenaCheck: (id) => this.isPlayerInArena(id),
            onArenaGift: (id, giftInfo) => this.handleInArenaGift(id, giftInfo)
        });
        this.leaderboardController = new LeaderboardController();

        this.reset();
        this.ui = new UIController(this, this.config);

        // Gán container DOM
        this.queueController.setContainer(document.getElementById('queueContainer'));
        this.leaderboardController.setContainer(document.getElementById('leaderboardContainer'));

        // Lắng nghe sự kiện tương tác từ TikTok Live
        this.bridgeClient.on('tiktok_event', (event) => {
            if (event.user) {
                this.queueController.handleInteraction(event.user, event.type, {
                    giftName: event.giftName,
                    diamondCount: event.diamondCount
                });
                this.checkAutoFillArena();
            }
        });

        // Tự động kết nối WebSocket
        this.bridgeClient.connectWs();

        this.startLoop();
    }

    isPlayerInArena(id) {
        if (!this.balls || this.balls.length < 2) return false;
        return (this.balls[0].player?.id === id) || (this.balls[1].player?.id === id);
    }

    checkAutoFillArena() {
        if (!this.balls || this.balls.length < 2) return;
        // Nếu đang đếm ngược 10s giữa trận: hàng chờ được nhận liên tục và hiển thị trên banner đếm ngược
        if (this.winnerCountdownInterval) return;
        // Nếu bóng đỏ chưa có người chơi gán và có người trong hàng chờ
        if (!this.balls[0].player && this.queueController.getQueue().length > 0) {
            const player = this.queueController.popNextChallenger();
            if (player) {
                this.assignPlayerToBall(this.balls[0], player);
            }
        }
        // Nếu bóng xanh chưa có người chơi gán và có người trong hàng chờ
        if (!this.balls[1].player && this.queueController.getQueue().length > 0) {
            const player = this.queueController.popNextChallenger();
            if (player) {
                this.assignPlayerToBall(this.balls[1], player);
            }
        }
    }

    handleInArenaGift(userId, giftInfo) {
        const ball = this.balls.find(b => b.player?.id === userId);
        if (!ball || !giftInfo || !giftInfo.weaponId) return;

        // Đổi vũ khí lập tức cho người trong sân
        ball.weaponType = giftInfo.weaponId;
        ball.fireSpinBoost = 0;
        ball.kineticSpeedBonus = 0;

        const w = WEAPON_REGISTRY[giftInfo.weaponId];
        if (w && w.reset) w.reset();

        // Hiệu ứng tia lửa và chớp sáng
        if (this.renderer) {
            this.renderer.triggerFlash();
            this.renderer.triggerClashSparks(ball.x, ball.y);
        }

        // Hiện thông báo HUD
        if (this.ui) {
            this.ui.showGiftWeaponSwapBanner(ball.player?.name || 'Fighter', giftInfo);
        }
    }

    assignPlayerToBall(ball, player) {
        ball.player = {
            id: player.id,
            name: player.name,
            avatar: player.avatar,
            avatarImg: player.avatarImg,
            wins: player.wins || 0,
            streak: player.streak || 0
        };
        if (!ball.player.avatarImg && player.avatar && typeof Image !== 'undefined') {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.src = player.avatar;
            ball.player.avatarImg = img;
        }

        // Nếu người chơi đã donate chọn trước vũ khí trong hàng chờ:
        if (player.assignedWeapon) {
            ball.weaponType = player.assignedWeapon;
            ball.fireSpinBoost = 0;
            ball.kineticSpeedBonus = 0;
            const w = WEAPON_REGISTRY[player.assignedWeapon];
            if (w && w.reset) w.reset();
        } else {
            // Không donate chọn vũ khí: Tự động random vũ khí khi vào chơi
            const randW = this.getRandomWeapon();
            ball.weaponType = randW;
            ball.fireSpinBoost = 0;
            ball.kineticSpeedBonus = 0;
            const w = WEAPON_REGISTRY[randW];
            if (w && w.reset) w.reset();
        }

        if (this.ui) this.ui.updatePlayerNames(this.balls);
    }

    getRandomWeapon(excludeWeapon = null) {
        const pool = [
            'fire_sword',
            'ice_sword',
            'leaf_fan',
            'magic_staff',
            'kinetic_orb',
            'vampire_fangs',
            'war_hammer',
            'scroll_tome',
            'rotating_laser',
            'reverse_gravity'
        ];
        const available = excludeWeapon ? pool.filter(w => w !== excludeWeapon) : pool;
        return available[Math.floor(Math.random() * available.length)];
    }

    triggerHit(customFreeze, customSlow) {
        // Cho phép bỏ qua hoàn toàn slow-motion và flash (ví dụ: phân thân nhận sát thương)
        if (customFreeze === 0 && customSlow === 0) {
            return;
        }

        this.renderer.triggerFlash();

        const now = performance.now();
        // Giữ lại xung lượng vận tốc của các bóng trước khi bị slow-motion
        if (now >= this.slowEnd) {
            this.savedSpeeds = this.balls.map(b => ({
                vx: b.vx,
                vy: b.vy,
                spd: Math.hypot(b.vx, b.vy),
                kineticBonus: b.kineticSpeedBonus || 0
            }));
        }

        const freeze = customFreeze !== undefined ? customFreeze : 60; // Đứng hình ngắn sắc bén
        const slow = customSlow !== undefined ? customSlow : 120; // Slow-motion tạo độ kịch tính khi trúng đòn

        // Chống lặp slow-motion vĩnh viễn khi nhiều đòn đánh liên tiếp
        if (freeze > 0 && now >= this.hitStopEnd) {
            this.hitStopEnd = now + freeze;
        }
        if (slow > 0) {
            const targetSlowEnd = (now < this.hitStopEnd ? this.hitStopEnd : now) + slow;
            this.slowEnd = Math.min(now + 220, Math.max(this.slowEnd, targetSlowEnd));
        }
    }

    timeScaleAt(now) {
        if (now < this.hitStopEnd) return 0;
        if (now < this.slowEnd) {
            const denom = this.slowEnd - this.hitStopEnd;
            if (denom <= 0) return 1;
            const t = Math.max(0, Math.min(1, (now - this.hitStopEnd) / denom));
            return 0.35 + (1 - 0.35) * t; // Tăng dần mượt mà từ 0.35x -> 1.0x nhanh chóng
        }

        // Vừa kết thúc slow-motion: Lập tức phục hồi 100% vận tốc cho bóng, không bao giờ bị giảm tốc
        if (this.savedSpeeds) {
            this.balls.forEach((b, idx) => {
                const s = this.savedSpeeds[idx];
                if (s && s.spd > 0) {
                    const wType = b.weaponType || this.config.weaponType;
                    const wDef = WEAPON_REGISTRY[wType];
                    const floorSpd = (wDef && wDef.getTargetFloorSpeed) ? wDef.getTargetFloorSpeed(b, this.config.speed) : 0;

                    const curSpd = Math.hypot(b.vx, b.vy);
                    // Đảm bảo sau slow-motion tốc độ giữ nguyên vẹn hoặc bằng ngưỡng tích lũy động năng
                    const minPreservedSpd = Math.max(s.spd, floorSpd);
                    if (curSpd > 0 && curSpd < minPreservedSpd) {
                        const ratio = minPreservedSpd / curSpd;
                        b.vx *= ratio;
                        b.vy *= ratio;
                    }
                }
            });
            this.savedSpeeds = null;
        }


        return 1;
    }

    reset() {
        const W = this.canvas.width;
        const H = this.canvas.height;

        const oldPlayer0 = this.balls && this.balls[0] ? this.balls[0].player : null;
        const oldPlayer1 = this.balls && this.balls[1] ? this.balls[1].player : null;

        this.balls = [
            new Ball({
                id: 'red',
                x: W * 0.30,
                y: H * 0.35,
                r: this.config.size,
                color: '#ff3b30',
                vx: this.config.speed * 1,
                vy: -this.config.speed * 0.5,
                hp: this.config.hp,
                spinDir: 1
            }),
            new Ball({
                id: 'blue',
                x: W * 0.70,
                y: H * 0.35,
                r: this.config.size,
                color: '#0a84ff',
                vx: -this.config.speed * 1,
                vy: -this.config.speed * 0.9,
                hp: this.config.hp,
                spinDir: -1
            })
        ];
        this.balls[0].player = oldPlayer0;
        this.balls[1].player = oldPlayer1;
        const w0 = oldPlayer0?.assignedWeapon || this.getRandomWeapon();
        const w1 = oldPlayer1?.assignedWeapon || this.getRandomWeapon(w0);
        this.balls[0].weaponType = w0;
        this.balls[1].weaponType = w1;
        this.balls[0].kineticSpeedBonus = 0;
        this.balls[1].kineticSpeedBonus = 0;

        this.over = false;
        this.running = true;
        this.hitStopEnd = 0;
        this.slowEnd = 0;
        if (this.winnerCountdownInterval) {
            clearInterval(this.winnerCountdownInterval);
            this.winnerCountdownInterval = null;
        }
        if (this.renderer) {
            this.renderer.hitFlash = 0;
        }
        if (this.ui) {
            this.ui.hideWinner();
            this.ui.hideNextMatchBanner();
            this.ui.setPauseButtonText(false);
            this.ui.updatePlayerNames(this.balls);
        }
        Object.values(WEAPON_REGISTRY).forEach(w => {
            if (w && w.reset) w.reset();
        });
    }

    resetRoundPositions() {
        const W = this.canvas.width;
        const H = this.canvas.height;

        this.balls.forEach(b => {
            if (b && typeof b.resetRoundState === 'function') {
                b.resetRoundState(this.config.hp);
            } else if (b) {
                b.hp = this.config.hp;
                b.maxhp = this.config.hp;
                b.cd = 0;
                b.trail = [];
                b.bittenTarget = null;
                b.bittenBy = null;
                b.biteTimer = 0;
                b.poisonTicks = 0;
                b.poisonTimer = 0;
            }
        });

        this.balls[0].x = W * 0.30;
        this.balls[0].y = H * 0.35;
        this.balls[0].vx = this.config.speed * 1;
        this.balls[0].vy = -this.config.speed * 0.5;

        this.balls[1].x = W * 0.70;
        this.balls[1].y = H * 0.35;
        this.balls[1].vx = -this.config.speed * 1;
        this.balls[1].vy = -this.config.speed * 0.9;

        this.hitStopEnd = 0;
        this.slowEnd = 0;
        if (this.renderer) {
            this.renderer.hitFlash = 0;
        }
        Object.values(WEAPON_REGISTRY).forEach(w => {
            if (w && w.reset) w.reset();
        });
        if (this.ui) {
            this.ui.updatePlayerNames(this.balls);
        }
    }

    togglePause() {
        if (this.over) return;
        this.running = !this.running;
        this.ui.setPauseButtonText(!this.running);
    }

    checkGameOver() {
        if (this.balls.some(b => b.hp <= 0)) {
            this.balls.forEach(b => {
                if (b.hp < 0) b.hp = 0;
            });

            const b0 = this.balls[0];
            const b1 = this.balls[1];

            // Xử lý kịch bản hòa nhau (Double K.O): Cả 2 cùng gục ngã cùng lúc
            if (b0.hp <= 0 && b1.hp <= 0) {
                const suddenHp = Math.max(5, Math.round(this.config.hp * 0.3));
                b0.hp = suddenHp;
                b1.hp = suddenHp;
                if (this.ui) {
                    this.ui.showMatchBanner('⚔️ DOUBLE K.O! (HÒA NHAU)', 'Hiệp phụ Sudden Death - Trận đấu tiếp tục!');
                }
                return;
            }

            const b0Won = b0.hp > 0;
            const winnerBall = b0Won ? b0 : b1;
            const loserBall = b0Won ? b1 : b0;

            const winnerName = winnerBall.player?.name || (b0Won ? 'RED' : 'BLUE');

            // Cập nhật BXH
            if (winnerBall.player) {
                this.leaderboardController.recordWin(winnerBall.player);
            }
            if (loserBall.player) {
                this.leaderboardController.recordLoss(loserBall.player);
            }

            // Kích hoạt đếm ngược 10 giây thông báo kẻ chiến thắng & chuẩn bị trận mới
            this.startWinnerCountdown(winnerBall, loserBall, winnerName);
        }
    }

    startWinnerCountdown(winnerBall, loserBall, winnerName) {
        this.over = true;
        this.running = false;

        if (this.winnerCountdownInterval) {
            clearInterval(this.winnerCountdownInterval);
            this.winnerCountdownInterval = null;
        }

        let secondsLeft = 10;
        const winStreak = winnerBall.player?.streak || 1;

        const updateBanner = () => {
            const nextChallenger = this.queueController.peekNextChallenger();
            const challengerName = nextChallenger ? nextChallenger.name : null;
            if (this.ui) {
                this.ui.showWinnerCountdownBanner(winnerName, winStreak, challengerName, secondsLeft);
            }
        };

        updateBanner();

        this.winnerCountdownInterval = setInterval(() => {
            secondsLeft--;
            if (secondsLeft > 0) {
                updateBanner();
            } else {
                clearInterval(this.winnerCountdownInterval);
                this.winnerCountdownInterval = null;
                this.startNextMatchFromQueue(winnerBall, loserBall);
            }
        }, 1000);
    }

    startNextMatchFromQueue(winnerBall, loserBall) {
        const nextChallenger = this.queueController.popNextChallenger();

        // Hồi phục người thắng giữ sân
        winnerBall.hp = this.config.hp;
        winnerBall.maxhp = this.config.hp;

        if (nextChallenger) {
            this.assignPlayerToBall(loserBall, nextChallenger);
        } else {
            // Không có người trong hàng chờ: gán người mới ngẫu nhiên và random vũ khí
            loserBall.player = null;
            const randW = this.getRandomWeapon(winnerBall.weaponType);
            loserBall.weaponType = randW;
            const wDef = WEAPON_REGISTRY[randW];
            if (wDef && wDef.reset) wDef.reset();
        }

        loserBall.hp = this.config.hp;
        loserBall.maxhp = this.config.hp;

        this.resetRoundPositions();
        if (this.ui) {
            this.ui.hideNextMatchBanner();
            this.ui.hideWinner();
            this.ui.updatePlayerNames(this.balls);
        }
        this.over = false;
        this.running = true;
    }

    step(scale) {
        this.physics.update(
            this.balls,
            scale,
            (customFreeze, customSlow, extraData) => {
                this.triggerHit(customFreeze, customSlow);
                if (extraData && this.renderer) {
                    this.renderer.dispatchWeaponEvent(extraData);
                }
                this.checkGameOver();
            },
            (cx, cy) => {
                // Khi 2 kiếm chạm nhau: Bung tia lửa kim loại, không trừ máu, không triggerHit đóng băng
                this.renderer.triggerClashSparks(cx, cy);
            }
        );
    }

    render() {
        this.renderer.render(this.balls);
        this.ui.updateHp(this.balls);
    }

    startLoop() {
        const loop = (now) => {
            now = now || performance.now();
            if (this.running && !this.over) {
                this.step(this.timeScaleAt(now));
            }
            this.render();
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }
}
