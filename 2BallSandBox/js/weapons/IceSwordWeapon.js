import { BaseWeapon } from './BaseWeapon.js';
import { soundManager } from '../audio/SoundManager.js';

/**
 * Vũ khí: Băng Tiêm Kiếm (Style 2: Xiên Kiếm / Đâm Xuyên & Slow-Mo)
 * Đặc trưng kinh điển:
 * 1. Cơ chế "Chọc chọc chọc" (Rapid Multi-Thrust):
 *    - Khi giao tranh hoặc tiếp cận đối thủ, mũi kiếm liên tục phóng vút ra phía trước
 *      đâm xuyên sâu vào thân bóng đối phương (thrustOffset vươn dài 45-65px) rồi rút về nhấp nhô liên hoàn.
 * 2. Khả năng đâm xuyên (Piercing Effect):
 *    - Tia băng nhọn (thrust needles) và vụn tinh thể tuyết lam (ice shards) bung xé toạc
 *      xuyên thấu từ trước ra sau thân bóng đối thủ.
 * 3. Hiệu ứng Slow-Motion kịch tính:
 *    - Mỗi cú chọc trúng đích kích hoạt ngay nhịp slow-motion 0.35x đặc trưng, tạo cảm giác
 *      cinematic sắc bén, dồn dập và vô cùng đã mắt.
 */
export class IceSwordWeapon extends BaseWeapon {
    constructor() {
        super({
            id: 'ice_sword',
            name: 'Băng Tiêm Kiếm',
            style: 2,
            styleName: 'Style 2: Xiên (Đâm Xuyên & Slow-Mo)',
            styleTagClass: 'style-ice',
            previewClass: 'ice-preview',
            imgClass: 'ice-img',
            iconType: 'img',
            iconSrc: 'assets/weapons/swords/ice_sword_sprite.png?v=1',
            cd: 5,
            spinMult: 1.05
        });

        this.iceSwordImg = new Image();
        this.iceSwordImg.src = 'assets/weapons/swords/ice_sword_hd.png?v=1';

        // Hạt hiệu ứng đâm xuyên
        this.iceShards = [];
        this.thrustLines = [];
    }

    getReach(ball) {
        const swordLen = Math.max(85, ball.r * 3.2);
        const thrust = ball.thrustOffset || 0;
        return ball.r * 0.75 + thrust + swordLen * 0.98;
    }

    getSegment(ball) {
        const swordLen = Math.max(85, ball.r * 3.2);
        const gripOffset = ball.r * 0.75 + (ball.thrustOffset || 0);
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
        return 20;
    }

    onDamageDealt(attacker, defender, damage, physics, onDamage) {
        const thrustAng = attacker.angle;
        defender.vx += Math.cos(thrustAng) * 9.0;
        defender.vy += Math.sin(thrustAng) * 9.0;
    }

    /**
     * Quản lý chu kỳ đâm chọc (thrusting animation) theo từng frame (60 FPS mượt mà)
     */
    updateBallState(ball) {
        if (ball.isThrusting) {
            // Tăng nhịp đâm chọc đều đặn theo frame
            ball.thrustPhase = (ball.thrustPhase || 0) + 0.32;
            const thrustExt = Math.sin(ball.thrustPhase);
            // Khi vươn tới trước: vươn dài xuyên thấu qua bóng đối thủ (40-60px)
            const maxThrust = Math.max(42, ball.r * 2.2);
            ball.thrustOffset = Math.max(0, thrustExt) * maxThrust;

            // Reset cờ mỗi frame, nếu checkAttack tiếp tục phát hiện đối thủ thì cờ bật lại
            ball.isThrusting = false;
        } else {
            // Khi không ở thế đâm: thu kiếm về nhịp nhàng
            if (ball.thrustOffset > 0.5) {
                ball.thrustOffset *= 0.82;
            } else {
                ball.thrustOffset = 0;
                ball.thrustPhase = 0;
            }
        }
    }

    /**
     * Kiểm tra đòn tấn công đâm xiên liên hoàn ("chọc chọc chọc")
     */
    checkAttack(attacker, defender, physics, onDamage) {
        const seg = this.getSegment(attacker);
        const dist = physics.distToSegment(defender.x, defender.y, seg.x1, seg.y1, seg.x2, seg.y2);

        // Khoảng cách tiếp cận đâm xiên
        const reachThreshold = defender.r + 28;
        const hitBody = dist <= reachThreshold;

        // Vector hướng từ bóng tấn công sang mục tiêu
        const dx = defender.x - attacker.x;
        const dy = defender.y - attacker.y;
        const distCenters = Math.hypot(dx, dy);
        const angleToDef = Math.atan2(dy, dx);

        // Góc lệch giữa hướng chĩa mũi kiếm và hướng tới đối thủ
        let angleDiff = Math.abs(attacker.angle - angleToDef);
        while (angleDiff > Math.PI) angleDiff = Math.abs(angleDiff - Math.PI * 2);

        // Kích hoạt trạng thái "chọc chọc chọc" khi ở cự ly tiếp cận và đang chĩa kiếm về phía địch
        const maxCombatDist = this.getReach(attacker) + defender.r + 35;
        if (distCenters < maxCombatDist && angleDiff < 1.45) {
            attacker.isThrusting = true;
        }

        if (hitBody) {
            attacker.isThrusting = true;

            // Đâm trúng đích khi mũi kiếm vươn dài ra và cooldown đã hồi
            const thrustExt = (attacker.thrustOffset || 0) / Math.max(40, attacker.r * 2.0);
            if ((thrustExt > 0.45 || dist <= defender.r + 8) && attacker.cd <= 0) {
                // 1. Trừ sát thương
                defender.hp -= physics.cfg.dmg;
                // Cooldown ngắn (5 frame) để tạo chuỗi combo xiên dồn dập "chọc - chọc - chọc!"
                attacker.cd = this.cd;

                // 2. Lực hất nhẹ / đẩy lùi đâm xuyên (knockback)
                const thrustCos = Math.cos(attacker.angle);
                const thrustSin = Math.sin(attacker.angle);
                defender.vx += thrustCos * 3.8;
                defender.vy += thrustSin * 3.8;

                // 3. Âm thanh đâm xiên đanh gọn
                soundManager.playWeaponHit(this.id, physics.cfg.sound);

                // 4. Kích hoạt hiệu ứng tia băng xuyên & vụn tinh thể băng
                const impactX = (seg.x2 + defender.x) * 0.5;
                const impactY = (seg.y2 + defender.y) * 0.5;
                this.spawnPierceEffects(impactX, impactY, attacker.angle, defender);

                // 5. KÍCH HOẠT SLOW-MOTION ĐẶC TRƯNG:
                // 0ms freeze (không đứng hình) + 160ms slow-motion kịch tính
                if (onDamage) {
                    onDamage(0, 160, {
                        type: 'ice_pierce',
                        x: impactX,
                        y: impactY,
                        shake: 4
                    });
                }
            }
        }
    }

    /**
     * Sinh các tia băng nhọn đâm xuyên và vụn tinh thể tuyết
     */
    spawnPierceEffects(x, y, angle, defender) {
        // 1. Các tia băng nhọn đâm xuyên thấu qua đối thủ (Thrust lines)
        const lineCount = 4 + Math.floor(Math.random() * 3);
        for (let i = 0; i < lineCount; i++) {
            const spread = (Math.random() - 0.5) * 0.45;
            const pierceAng = angle + spread;
            const len = 25 + Math.random() * 40;
            this.thrustLines.push({
                x1: x - Math.cos(pierceAng) * 15,
                y1: y - Math.sin(pierceAng) * 15,
                x2: x + Math.cos(pierceAng) * len,
                y2: y + Math.sin(pierceAng) * len,
                width: 2.2 + Math.random() * 2.0,
                life: 1.0,
                color: Math.random() > 0.3 ? '#00f0ff' : '#ffffff'
            });
        }

        // 2. Vụn tinh thể băng tuyết văng ra (Ice Shards)
        const shardCount = 8 + Math.floor(Math.random() * 6);
        for (let i = 0; i < shardCount; i++) {
            const shardAng = angle + (Math.random() - 0.5) * 1.5;
            const spd = 2.5 + Math.random() * 6.5;
            this.iceShards.push({
                x: x + (Math.random() - 0.5) * 10,
                y: y + (Math.random() - 0.5) * 10,
                vx: Math.cos(shardAng) * spd,
                vy: Math.sin(shardAng) * spd,
                size: 2.5 + Math.random() * 4.0,
                rot: Math.random() * Math.PI,
                rotSpd: (Math.random() - 0.5) * 0.4,
                life: 1.0,
                color: Math.random() > 0.4 ? '#38bdf8' : '#e0f2fe'
            });
        }
    }

    draw(ctx, b, renderer) {
        const img = (this.iceSwordImg && this.iceSwordImg.complete) ? this.iceSwordImg : renderer.iceSwordImg;
        if (!img || !img.complete) return;

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);

        const swordLen = Math.max(85, b.r * 3.2);
        const swordH = swordLen * (214 / 600);
        const thrustShift = b.thrustOffset || 0;
        const gripOffset = b.r * 0.75 + thrustShift;

        // Aura băng lam ngọc phát sáng rực rỡ
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = thrustShift > 5 ? 24 : 16;
        ctx.drawImage(img, gripOffset, -swordH / 2, swordLen, swordH);

        // Chuôi cầm kiếm
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#000';
        ctx.beginPath();
        ctx.arc(gripOffset + swordLen * 0.08, 0, Math.max(6, b.r * 0.28), 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#005580';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // HIỆU ỨNG TIA BĂNG ĐÂM XUYÊN KHI CHỌC (Thrust Needle Aura)
        if (thrustShift > 6) {
            // Vệt tia năng lượng băng xuyên dài
            ctx.shadowColor = '#ffffff';
            ctx.shadowBlur = 18;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(gripOffset + swordLen * 0.4, 0);
            ctx.lineTo(gripOffset + swordLen * 1.15, 0);
            ctx.stroke();

            // Mũi nhọn đâm xuyên sáng chói
            ctx.fillStyle = '#00f0ff';
            ctx.beginPath();
            const tipX = gripOffset + swordLen * 1.15;
            ctx.moveTo(tipX + 12, 0);
            ctx.lineTo(tipX - 8, -4);
            ctx.lineTo(tipX - 8, 4);
            ctx.closePath();
            ctx.fill();
        }

        ctx.restore();
    }

    /**
     * Vẽ toàn bộ tia đâm xuyên & vụn tinh thể băng tuyết
     */
    drawEffects(ctx, renderer) {
        // 1. Vẽ các tia đâm xuyên (Thrust Piercing Lines)
        let writeLine = 0;
        for (let i = 0; i < this.thrustLines.length; i++) {
            const tl = this.thrustLines[i];
            tl.life -= 0.065;
            if (tl.life > 0) {
                ctx.save();
                ctx.strokeStyle = tl.color;
                ctx.lineWidth = tl.width * tl.life;
                ctx.globalAlpha = Math.max(0, tl.life);
                ctx.shadowColor = '#00f0ff';
                ctx.shadowBlur = 12;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(tl.x1, tl.y1);
                ctx.lineTo(tl.x2, tl.y2);
                ctx.stroke();
                ctx.restore();
                this.thrustLines[writeLine++] = tl;
            }
        }
        this.thrustLines.length = writeLine;

        // 2. Vẽ các mảnh vụn băng pha lê (Ice Shards)
        let writeShard = 0;
        for (let i = 0; i < this.iceShards.length; i++) {
            const sh = this.iceShards[i];
            sh.x += sh.vx;
            sh.y += sh.vy;
            sh.vx *= 0.94;
            sh.vy *= 0.94;
            sh.rot += sh.rotSpd;
            sh.life -= 0.045;

            if (sh.life > 0) {
                ctx.save();
                ctx.translate(sh.x, sh.y);
                ctx.rotate(sh.rot);
                ctx.globalAlpha = Math.max(0, sh.life);
                ctx.fillStyle = sh.color;
                ctx.shadowColor = '#00f0ff';
                ctx.shadowBlur = 8;

                // Vẽ hình thoi tinh thể băng nhọn
                const sz = sh.size * sh.life;
                ctx.beginPath();
                ctx.moveTo(0, -sz * 1.4);
                ctx.lineTo(sz * 0.7, 0);
                ctx.lineTo(0, sz * 1.4);
                ctx.lineTo(-sz * 0.7, 0);
                ctx.closePath();
                ctx.fill();

                ctx.restore();
                this.iceShards[writeShard++] = sh;
            }
        }
        this.iceShards.length = writeShard;
    }

    reset() {
        this.iceShards = [];
        this.thrustLines = [];
    }
}
