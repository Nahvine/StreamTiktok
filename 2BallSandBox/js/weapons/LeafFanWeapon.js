import { BaseWeapon } from './BaseWeapon.js';
import { soundManager } from '../audio/SoundManager.js';

/**
 * Vũ khí: Quạt Diệp Vũ (Style 3: Lá Bay)
 * Quạt 4 nan lá tỏa rợp, chém nổ cụm lá chao lượn và rải vệt bụi lá gây sát thương.
 */
export class LeafFanWeapon extends BaseWeapon {
    constructor() {
        super({
            id: 'leaf_fan',
            name: 'Quạt Diệp Vũ (Lá Bay)',
            style: 3,
            styleName: 'Style 3: Lá Bay',
            styleTagClass: 'style-leaf',
            previewClass: 'leaf-preview',
            imgClass: 'leaf-img',
            iconType: 'img',
            iconSrc: 'assets/weapons/leaves/leaf_sprite.png',
            cd: 12,
            spinMult: 1.25
        });

        this.leafImg = new Image();
        this.leafImg.src = 'assets/weapons/leaves/leaf_oriented.png';

        // Hệ thống hạt độc lập của Quạt Diệp Vũ (Lá Độc & Sóng Xung Kích)
        this.flutteringLeaves = [];
        this.leafDusts = [];
        this.leafShockwaves = [];
        this.poisonSpores = [];
    }

    getReach(ball) {
        return ball.r * 2.3;
    }

    getSegment(ball) {
        const fanReach = ball.r * 2.3;
        const cos = Math.cos(ball.angle);
        const sin = Math.sin(ball.angle);
        return {
            x1: ball.x + cos * ball.r,
            y1: ball.y + sin * ball.r,
            x2: ball.x + cos * fanReach,
            y2: ball.y + sin * fanReach
        };
    }

    canClash() {
        return true;
    }

    onSubstep(ball, otherBall, dt, physics, onDamage) {
        // 1. Rải vụn lá độc xoay tròn (toxic leaf flakes) sắc bén từ đầu nan quạt khi bay/chém
        const fanReach = this.getReach(ball);
        const tipX = ball.x + Math.cos(ball.angle) * fanReach;
        const tipY = ball.y + Math.sin(ball.angle) * fanReach;

        if (Math.random() < 0.45) {
            this.leafDusts.push({
                x: tipX + (Math.random() - 0.5) * 12,
                y: tipY + (Math.random() - 0.5) * 12,
                vx: -ball.vx * 0.12 + (Math.random() - 0.5) * 2.5,
                vy: -ball.vy * 0.12 + (Math.random() - 0.5) * 2.5,
                size: 6 + Math.random() * 6,
                angle: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 0.35,
                color: Math.random() > 0.4 ? '#22c55e' : '#a3e635',
                life: 1.0,
                decay: 0.018 + Math.random() * 0.012,
                ownerId: ball.id
            });
            if (this.leafDusts.length > 70) this.leafDusts.shift();
        }

        // 2. Xử lý mục tiêu bị trúng độc Diệp Vũ (Poison Leaves DOT cân bằng: 1 nhịp rút nhẹ)
        const targets = (physics && typeof physics.getTargets === 'function')
            ? physics.getTargets(otherBall)
            : (otherBall ? [otherBall] : []);

        for (const target of targets) {
            if (!target) continue;

            // Rút máu độc: đúng 1 nhịp sau khoảng 50 frames (~0.8 giây) rút 1 máu nhẹ nhàng
            if (target.poisonTicks > 0) {
                target.poisonTimer = (target.poisonTimer || 0) + dt;

                // Tỏa bọt độc và vụn lá độc nhẹ xung quanh thân nạn nhân
                if (Math.random() < 0.25) {
                    this.spawnPoisonSpore(target.x, target.y);
                }

                if (target.poisonTimer >= (target.poisonInterval || 50)) {
                    target.poisonTimer = 0;
                    target.poisonTicks--;
                    target.hp = Math.max(0, target.hp - 1);
                    soundManager.beep(720 + Math.random() * 100, physics.cfg.sound);
                    this.spawnPoisonBurst(target.x, target.y, 6);
                    if (onDamage) onDamage(0, 0);
                }
            }
        }
    }

    checkAttack(attacker, defender, physics, onDamage) {
        if (attacker.cd > 0) return;
        const totalReach = this.getReach(attacker);
        const tipX = attacker.x + Math.cos(attacker.angle) * totalReach;
        const tipY = attacker.y + Math.sin(attacker.angle) * totalReach;
        const reach = defender.r + attacker.r * 0.9;

        const dist = Math.hypot(tipX - defender.x, tipY - defender.y);
        if (dist < reach) {
            defender.hp -= physics.cfg.dmg;
            attacker.cd = this.cd;
            soundManager.playWeaponHit(this.id, physics.cfg.sound);

            // Kích hoạt nổ cụm lá chao lượn và sóng xung kích
            this.triggerLeafBurst(tipX, tipY);

            // Áp hiệu ứng TRÚNG ĐỘC LÁ DIỆP VŨ: Đúng 1 nhịp rút sau 50 frames (chuẩn cân bằng ngày xưa)
            defender.poisonTicks = 1;
            defender.poisonInterval = 50;
            defender.poisonTimer = 0;
            this.spawnPoisonBurst(defender.x, defender.y, 14);

            if (onDamage) onDamage(0, 0, { type: 'leaf_burst', x: tipX, y: tipY, attacker, defender });
        }
    }


    spawnPoisonSpore(x, y) {
        this.poisonSpores.push({
            x: x + (Math.random() - 0.5) * 26,
            y: y + (Math.random() - 0.5) * 26,
            vx: (Math.random() - 0.5) * 2.2,
            vy: -1.0 - Math.random() * 2.2,
            r: 3.5 + Math.random() * 3.5,
            life: 1.0,
            decay: 0.02 + Math.random() * 0.015
        });
        if (this.poisonSpores.length > 50) this.poisonSpores.shift();
    }

    spawnPoisonBurst(x, y, count = 16) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 2.0 + Math.random() * 4.5;
            this.poisonSpores.push({
                x,
                y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 1.2,
                r: 4.0 + Math.random() * 4.0,
                life: 1.0,
                decay: 0.016 + Math.random() * 0.012
            });
        }
    }

    triggerLeafBurst(x, y) {
        // Sóng xung kích xanh ngọc nở to
        this.leafShockwaves.push({
            x,
            y,
            r: 8,
            maxR: 65,
            alpha: 1.0
        });

        // Bắn tung tóe 14 vụn lá chao lượn rực rỡ
        const count = 14;
        for (let i = 0; i < count; i++) {
            const spreadAngle = (Math.PI * 2 / count) * i + (Math.random() - 0.5) * 0.4;
            const spd = 3.0 + Math.random() * 5.0;
            this.flutteringLeaves.push({
                x,
                y,
                vx: Math.cos(spreadAngle) * spd,
                vy: Math.sin(spreadAngle) * spd - 2.5,
                w: 24 + Math.random() * 12,
                h: 14 + Math.random() * 7,
                angle: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 0.22,
                wobblePhase: Math.random() * Math.PI * 2,
                wobbleSpeed: 0.06 + Math.random() * 0.04,
                scaleX: 1.0,
                life: 1.0,
                decay: 0.007 + Math.random() * 0.005
            });
        }

        // Bắn thêm cụm vụn lá độc nhỏ bay tỏa ra
        for (let i = 0; i < 12; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 2.5 + Math.random() * 4.0;
            this.leafDusts.push({
                x,
                y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 1.5,
                size: 7 + Math.random() * 6,
                angle: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 0.4,
                color: Math.random() > 0.4 ? '#22c55e' : '#a3e635',
                life: 1.0,
                decay: 0.015 + Math.random() * 0.01,
                ownerId: null
            });
        }
    }

    draw(ctx, b, renderer) {
        const img = (this.leafImg && this.leafImg.complete) ? this.leafImg : renderer.leafImg;

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);

        const leafOffsets = [-0.38, -0.13, 0.13, 0.38];
        const fanDist = b.r * 1.15;
        const leafW = Math.max(34, b.r * 1.05);
        const leafH = leafW * (92 / 180);

        // Cuống lá phát sáng độc tố xanh ngọc
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
            const ang = leafOffsets[i];
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(ang) * (fanDist * 0.9), Math.sin(ang) * (fanDist * 0.9));
        }
        ctx.stroke();

        // 4 nan lá tỏa rợp
        for (let i = 0; i < 4; i++) {
            const ang = leafOffsets[i];
            ctx.save();
            ctx.translate(Math.cos(ang) * fanDist, Math.sin(ang) * fanDist);
            ctx.rotate(ang + (i < 2 ? -0.05 : 0.05));
            ctx.shadowColor = '#4ade80';
            ctx.shadowBlur = 10;
            if (img && img.complete) {
                ctx.drawImage(img, -leafW * 0.15, -leafH / 2, leafW, leafH);
            } else {
                // Procedural poison leaf fallback sắc nét
                ctx.fillStyle = '#22c55e';
                ctx.beginPath();
                ctx.ellipse(leafW * 0.3, 0, leafW * 0.42, leafH * 0.42, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#15803d';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
            ctx.restore();
        }
        ctx.restore();
    }

    drawEffects(ctx, renderer) {
        const H = renderer.canvas.height;

        // 1. Sóng xung kích
        if (this.leafShockwaves.length > 0) {
            ctx.save();
            for (let i = this.leafShockwaves.length - 1; i >= 0; i--) {
                const sw = this.leafShockwaves[i];
                sw.r += 4.5;
                sw.alpha -= 0.045;
                if (sw.alpha <= 0 || sw.r >= sw.maxR) {
                    this.leafShockwaves.splice(i, 1);
                    continue;
                }
                ctx.beginPath();
                ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(130, 240, 60, ${sw.alpha * 0.8})`;
                ctx.lineWidth = 2.5;
                ctx.shadowColor = '#adff2f';
                ctx.shadowBlur = 14;
                ctx.stroke();
            }
            ctx.restore();
        }

        // 2. Lá rơi chao liệng
        if (this.flutteringLeaves.length > 0) {
            ctx.save();
            const img = (this.leafImg && this.leafImg.complete) ? this.leafImg : renderer.leafImg;
            for (let i = this.flutteringLeaves.length - 1; i >= 0; i--) {
                const lf = this.flutteringLeaves[i];
                lf.vx *= 0.94;
                lf.vy = lf.vy * 0.94 + 0.08;
                lf.wobblePhase += lf.wobbleSpeed;
                lf.x += lf.vx + Math.sin(lf.wobblePhase) * 1.6;
                lf.y += lf.vy;
                lf.angle += lf.rotSpeed;
                lf.scaleX = Math.cos(lf.wobblePhase * 1.4);
                lf.life -= lf.decay;

                if (lf.life <= 0 || lf.y > H + 40) {
                    this.flutteringLeaves.splice(i, 1);
                    continue;
                }

                const c = Math.cos(lf.angle);
                const s = Math.sin(lf.angle);
                const sx = lf.scaleX;
                ctx.setTransform(c * sx, s * sx, -s, c, lf.x, lf.y);
                ctx.globalAlpha = Math.max(0, Math.min(1, lf.life * 1.2));

                if (img && img.complete) {
                    ctx.drawImage(img, -lf.w / 2, -lf.h / 2, lf.w, lf.h);
                } else {
                    ctx.fillStyle = '#66cc22';
                    ctx.beginPath();
                    ctx.ellipse(0, 0, lf.w * 0.5, lf.h * 0.35, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.restore();
            ctx.globalAlpha = 1;
        }

        // 3. Vụn lá độc xoay tròn (Toxic Leaf Shards & Jagged Flakes)
        if (this.leafDusts.length > 0) {
            ctx.save();
            for (let i = this.leafDusts.length - 1; i >= 0; i--) {
                const d = this.leafDusts[i];
                d.x += d.vx;
                d.y += d.vy;
                d.vx *= 0.96;
                d.vy = d.vy * 0.96 + 0.06; // Rơi nhẹ lượn theo gió
                d.angle = (d.angle || 0) + (d.rotSpeed || 0.15);
                d.life -= d.decay;
                if (d.life <= 0) {
                    this.leafDusts.splice(i, 1);
                    continue;
                }

                ctx.save();
                ctx.translate(d.x, d.y);
                ctx.rotate(d.angle);
                const sz = Math.max(2, d.size * Math.min(1, d.life * 1.3));

                // Vẽ mảnh lá nhọn hình quả trám / thoi phát quang độc tố sắc nét
                ctx.fillStyle = d.color || '#22c55e';
                ctx.shadowColor = '#4ade80';
                ctx.shadowBlur = 10;
                ctx.globalAlpha = Math.max(0, Math.min(1, d.life * 1.2));

                ctx.beginPath();
                ctx.moveTo(0, -sz);
                ctx.quadraticCurveTo(sz * 0.55, 0, 0, sz);
                ctx.quadraticCurveTo(-sz * 0.55, 0, 0, -sz);
                ctx.fill();

                // Gân lá độc phát sáng
                ctx.strokeStyle = '#bbf7d0';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(0, -sz * 0.7);
                ctx.lineTo(0, sz * 0.7);
                ctx.stroke();

                ctx.restore();
            }
            ctx.restore();
        }

        // 4. Bào tử lá độc và bọt độc xanh (Poison Spores & Venom Bubbles)
        if (this.poisonSpores.length > 0) {
            ctx.save();
            for (let i = this.poisonSpores.length - 1; i >= 0; i--) {
                const sp = this.poisonSpores[i];
                sp.x += sp.vx;
                sp.y += sp.vy;
                sp.vx *= 0.95;
                sp.vy = sp.vy * 0.95 - 0.08; // Khí độc bay bốc lên cao
                sp.life -= sp.decay;
                if (sp.life <= 0) {
                    this.poisonSpores.splice(i, 1);
                    continue;
                }
                const curR = Math.max(1.5, sp.r * sp.life);
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, curR, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(34, 197, 94, ${sp.life * 0.9})`;
                ctx.shadowColor = '#22c55e';
                ctx.shadowBlur = 9;
                ctx.fill();

                // Viền sáng bọt độc
                ctx.strokeStyle = `rgba(187, 247, 208, ${sp.life * 0.8})`;
                ctx.lineWidth = 1.2;
                ctx.stroke();
            }
            ctx.restore();
        }

        // 5. Hiệu ứng khí độc bao phủ quanh bóng nạn nhân bị trúng độc
        const balls = renderer.balls || (renderer.game ? renderer.game.balls : []);
        if (balls && balls.length > 0) {
            const now = performance.now() * 0.005;
            ctx.save();
            for (const b of balls) {
                if (!b || !b.poisonTicks || b.poisonTicks <= 0) continue;

                // Vòng hào quang độc tố lục bảo bao quanh bóng
                const pulseR = b.r + 5 + Math.sin(now * 3) * 3;
                ctx.beginPath();
                ctx.arc(b.x, b.y, pulseR, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(74, 222, 128, 0.85)';
                ctx.lineWidth = 2.5;
                ctx.shadowColor = '#22c55e';
                ctx.shadowBlur = 12;
                ctx.stroke();

                // 3 đốm độc xoay quanh bóng
                for (let k = 0; k < 3; k++) {
                    const ang = now * 2.5 + (k * Math.PI * 2 / 3);
                    const ox = b.x + Math.cos(ang) * (b.r + 9);
                    const oy = b.y + Math.sin(ang) * (b.r + 9);
                    ctx.beginPath();
                    ctx.arc(ox, oy, 3.5, 0, Math.PI * 2);
                    ctx.fillStyle = '#a3e635';
                    ctx.shadowColor = '#a3e635';
                    ctx.shadowBlur = 8;
                    ctx.fill();
                }

                // Chữ hiển thị POISON trên thanh máu
                ctx.font = '800 11px monospace';
                ctx.fillStyle = '#4ade80';
                ctx.textAlign = 'center';
                ctx.shadowColor = '#000000';
                ctx.shadowBlur = 4;
                ctx.fillText(`☠️ TRÚNG ĐỘC (${b.poisonTicks})`, b.x, b.y - b.r - 24);
            }
            ctx.restore();
        }
    }

    handleEvent(type, data, renderer) {
        if (type === 'leaf_burst') {
            this.triggerLeafBurst(data.x, data.y);
            return true;
        }
        return false;
    }

    reset() {
        this.flutteringLeaves = [];
        this.leafDusts = [];
        this.leafShockwaves = [];
        this.poisonSpores = [];
    }
}
