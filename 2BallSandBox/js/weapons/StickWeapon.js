import { BaseWeapon } from './BaseWeapon.js';
import { soundManager } from '../audio/SoundManager.js';

/**
 * Vũ khí: Gậy Năng Lượng Cơ Bản (Style 0: Mặc Định)
 * Cây gậy năng lượng vung tròn quanh bóng, mỗi đòn đánh trúng sẽ kích hoạt gậy dài thêm một nấc.
 */
export class StickWeapon extends BaseWeapon {
    constructor() {
        super({
            id: 'stick',
            name: 'Gậy Năng Lượng (Mặc định)',
            style: 0,
            styleName: 'Cơ bản',
            styleTagClass: 'style-stick',
            previewClass: 'stick-preview',
            imgClass: '',
            iconType: 'div',
            cd: 10,
            spinMult: 1.0
        });
    }

    getReach(ball) {
        return ball.r * 1.9 + (ball.stickLengthBonus || 0);
    }

    getSegment(ball) {
        const totalReach = this.getReach(ball);
        return {
            x1: ball.x,
            y1: ball.y,
            x2: ball.x + Math.cos(ball.angle) * totalReach,
            y2: ball.y + Math.sin(ball.angle) * totalReach
        };
    }

    canClash() {
        return true;
    }

    checkAttack(attacker, defender, physics, onDamage) {
        if (attacker.cd > 0) return;
        const totalReach = this.getReach(attacker);
        const tipX = attacker.x + Math.cos(attacker.angle) * totalReach;
        const tipY = attacker.y + Math.sin(attacker.angle) * totalReach;
        const reach = defender.r + 5;

        const dist = Math.hypot(tipX - defender.x, tipY - defender.y);
        if (dist < reach) {
            defender.hp -= physics.cfg.dmg;
            attacker.cd = this.cd;
            attacker.stickLengthBonus = (attacker.stickLengthBonus || 0) + 12; // Gậy dài thêm khi đánh trúng
            soundManager.playWeaponHit(this.id, physics.cfg.sound);
            if (onDamage) onDamage();
        }
    }

    draw(ctx, b, renderer) {
        const totalReach = this.getReach(b);
        const tipX = b.x + Math.cos(b.angle) * totalReach;
        const tipY = b.y + Math.sin(b.angle) * totalReach;

        ctx.strokeStyle = '#e9edf5';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        ctx.shadowColor = b.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    reset() {}
}
