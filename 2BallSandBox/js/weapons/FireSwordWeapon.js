import { BaseWeapon } from './BaseWeapon.js';
import { soundManager } from '../audio/SoundManager.js';

/**
 * Vũ khí: Hỏa Long Kiếm (Style 1: Xoay theo bóng)
 * Kiếm gắn cố định vào thân bóng, xoay lăn theo chuyển động bóng.
 * - Mỗi lần chém trúng địch hoặc va chạm vũ khí/kiếm địch: tốc độ xoay kiếm & xoay người càng lúc càng nhanh!
 */
export class FireSwordWeapon extends BaseWeapon {
    constructor() {
        super({
            id: 'fire_sword',
            name: 'Hỏa Long Kiếm',
            style: 1,
            styleName: 'Style 1: Xoay theo bóng',
            styleTagClass: 'style-11',
            previewClass: '',
            imgClass: '',
            iconType: 'img',
            iconSrc: 'assets/weapons/swords/fire_sword_sprite.png?v=2',
            cd: 10,
            spinMult: 1.0
        });

        this.swordImg = new Image();
        this.swordImg.src = 'assets/weapons/swords/fire_sword_hd.png?v=2';

        // Hạt tàn lửa rực cháy khi xoay tốc độ cao
        this.sparks = [];
        this.MAX_SPARKS = 80;
    }

    getReach(ball) {
        const swordLen = Math.max(85, ball.r * 3.2);
        return ball.r * 0.75 + swordLen * 0.98;
    }

    getSegment(ball) {
        const swordLen = Math.max(85, ball.r * 3.2);
        const gripOffset = ball.r * 0.75;
        const cos = Math.cos(ball.angle);
        const sin = Math.sin(ball.angle);
        return {
            x1: ball.x + cos * gripOffset,
            y1: ball.y + sin * gripOffset,
            x2: ball.x + cos * (gripOffset + swordLen * 0.98),
            y2: ball.y + sin * (gripOffset + swordLen * 0.98)
        };
    }

    canClash() {
        return true;
    }

    getClashThickness() {
        return 22;
    }

    updateAngle(ball, dt, config, balls) {
        ball.angle = ball.ballAngle + (ball.swordFixedAngle || 0);
    }

    onClash(ball, otherBall) {
        this.boostSpin(ball);
    }

    onDamageDealt(attacker, defender, damage, physics) {
        this.boostSpin(attacker);
    }

    /**
     * Tăng tốc độ xoay kiếm và xoay người đều tuyến tính (+0.02) khi chém trúng địch hoặc va chạm vũ khí
     */
    boostSpin(ball) {
        if (!ball) return;
        if (ball.fireSpinBoost === undefined) ball.fireSpinBoost = 0;
        // Mỗi lần va chạm kiếm hoặc chém trúng địch: tăng đều tuyến tính +0.02 rad/frame, không nhân dồn
        ball.fireSpinBoost = Math.min(0.28, ball.fireSpinBoost + 0.02);
        ball.fireFlare = 0.8;

        // Bắn ra các tia lửa nhiệt bốc lên nhẹ nhàng
        const reach = this.getReach(ball);
        const tipX = ball.x + Math.cos(ball.angle) * reach;
        const tipY = ball.y + Math.sin(ball.angle) * reach;
        const count = 5;
        for (let i = 0; i < count; i++) {
            if (this.sparks.length >= this.MAX_SPARKS) this.sparks.shift();
            const spd = 2 + Math.random() * 3.5;
            const ang = Math.random() * Math.PI * 2;
            this.sparks.push({
                x: tipX + (Math.random() - 0.5) * 10,
                y: tipY + (Math.random() - 0.5) * 10,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 1,
                life: 0.9,
                size: 2.5 + Math.random() * 2.5,
                color: Math.random() < 0.6 ? '#f97316' : (Math.random() < 0.5 ? '#fde047' : '#ef4444')
            });
        }
    }

    /**
     * Xử lý va chạm vũ khí (clash): đụng kiếm địch -> tăng đều tuyến tính
     */
    onClash(ball, otherBall) {
        this.boostSpin(ball);
    }

    updateAngle(ball, dt, config, balls) {
        if (ball.fireSpinBoost === undefined) ball.fireSpinBoost = 0;

        // Tốc độ xoay nền từ cấu hình spin của game
        const baseSpin = (config && config.spin !== undefined) ? config.spin : 0.12;
        // Tốc độ xoay thực tế = nền + tăng cường tuyến tính từ các nhịp chém trúng / đấu kiếm
        const currentSpin = baseSpin + ball.fireSpinBoost;

        // Xoay người (thân bóng) theo hướng spinDir
        ball.ballAngle += currentSpin * (ball.spinDir || 1) * dt;

        // Kiếm cố định vào vỏ bóng, quay đồng bộ theo góc lăn/xoay của bóng
        ball.angle = ball.ballAngle + ball.swordFixedAngle;

        // Khi xoay nhanh: văng ra các vệt tàn lửa dọc theo lưỡi kiếm
        if (ball.fireSpinBoost > 0.04 && Math.random() < 0.4) {
            if (this.sparks.length < this.MAX_SPARKS) {
                const reach = this.getReach(ball);
                const segFrac = 0.3 + Math.random() * 0.7;
                this.sparks.push({
                    x: ball.x + Math.cos(ball.angle) * reach * segFrac,
                    y: ball.y + Math.sin(ball.angle) * reach * segFrac,
                    vx: -Math.sin(ball.angle) * (ball.spinDir || 1) * (currentSpin * 20) + (Math.random() - 0.5) * 2,
                    vy: Math.cos(ball.angle) * (ball.spinDir || 1) * (currentSpin * 20) + (Math.random() - 0.5) * 2,
                    life: 0.8,
                    size: 2 + Math.random() * 2.5,
                    color: Math.random() < 0.5 ? '#fb923c' : '#fef08a'
                });
            }
        }
    }

    /**
     * Hỏa Long Kiếm có cơ chế xoay riêng, không dùng lăn tự nhiên
     */
    updateBallAngle(ball, dt) {
        // Tự quản lý trong updateAngle
    }


    checkAttack(attacker, defender, physics, onDamage) {
        if (attacker.cd > 0) return;
        const seg = this.getSegment(attacker);
        const dist = physics.distToSegment(defender.x, defender.y, seg.x1, seg.y1, seg.x2, seg.y2);
        const hitBody = dist <= defender.r + 14;

        if (hitBody) {
            defender.hp -= physics.cfg.dmg;
            // Cooldown đòn đánh ổn định
            attacker.cd = this.cd;

            // Tăng tốc độ xoay kiếm & xoay người đều tuyến tính khi chém trúng địch
            this.boostSpin(attacker);

            soundManager.playWeaponHit(this.id, physics.cfg.sound);
            if (onDamage) onDamage();
        }
    }

    draw(ctx, b, renderer) {
        const img = (this.swordImg && this.swordImg.complete) ? this.swordImg : renderer.swordImg;
        if (!img || !img.complete) return;

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);

        // Đỏ lật ngược chiều kiếm so với Xanh
        const isRedBall = b.id === 'red' || b.color === '#ff3b30';
        if (isRedBall) {
            ctx.scale(1, -1);
        }

        const swordLen = Math.max(85, b.r * 3.2);
        const swordH = swordLen * (214 / 600);
        const gripOffset = b.r * 0.75;

        const spinBoost = b.fireSpinBoost || 0;
        const flare = b.fireFlare || 0;
        if (b.fireFlare > 0) b.fireFlare = Math.max(0, b.fireFlare - 0.04);

        // Aura lửa rực cháy nhẹ theo tốc độ xoay
        ctx.shadowColor = '#ff2b00';
        ctx.shadowBlur = 20 + spinBoost * 25 + flare * 15;
        ctx.drawImage(img, gripOffset, -swordH / 2, swordLen, swordH);

        // Chuôi cầm
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#000';
        ctx.beginPath();
        ctx.arc(gripOffset + swordLen * 0.08, 0, Math.max(6, b.r * 0.28), 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.restore();
    }

    drawEffects(ctx, renderer) {
        // Vẽ các tia lửa xoay
        if (this.sparks.length === 0) return;
        ctx.save();
        let writeIdx = 0;
        for (let i = 0; i < this.sparks.length; i++) {
            const sp = this.sparks[i];
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.life -= 0.04;
            if (sp.life > 0) {
                ctx.globalAlpha = Math.max(0, sp.life);
                ctx.fillStyle = sp.color;
                ctx.shadowColor = sp.color;
                ctx.shadowBlur = 6;
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, sp.size * sp.life, 0, Math.PI * 2);
                ctx.fill();
                this.sparks[writeIdx++] = sp;
            }
        }
        this.sparks.length = writeIdx;
        ctx.restore();
    }

    reset() {
        this.sparks = [];
    }
}
