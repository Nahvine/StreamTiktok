import { BaseWeapon } from './BaseWeapon.js';
import { soundManager } from '../audio/SoundManager.js';

/**
 * Vũ khí: Bí Kíp Phong Ấn (Style 5: Cuộn Giấy Hé Mở & Bắn Ký Tự Rune)
 * Cuộn giấy cổ hé mở bừng sáng khi chạm địch và phóng chùm ký tự Rune vàng kim dứt khoát.
 */
export class ScrollTomeWeapon extends BaseWeapon {
    constructor() {
        super({
            id: 'scroll_tome',
            name: 'Bí Kíp Phong Ấn (Cuộn Giấy)',
            style: 5,
            styleName: 'Style 5: Hé Cuộn & Bắn Chữ',
            styleTagClass: 'style-scroll',
            previewClass: 'scroll-preview',
            imgClass: 'scroll-img',
            iconType: 'img',
            iconSrc: 'assets/weapons/scrolls/scroll_open.png',
            cd: 10,
            spinMult: 1.0
        });

        this.scrollClosedImg = new Image();
        this.scrollClosedImg.src = 'assets/weapons/scrolls/scroll_closed.png?v=1';
        this.scrollOpenImg = new Image();
        this.scrollOpenImg.src = 'assets/weapons/scrolls/scroll_open.png?v=1';

        this.scrollRunes = [];
        this.runeBursts = [];
    }

    getReach(ball) {
        const scrollLen = Math.max(82, ball.r * 2.9);
        return ball.r * 0.75 + scrollLen * 0.98;
    }

    getSegment(ball) {
        const scrollLen = Math.max(82, ball.r * 2.9);
        const gripOffset = ball.r * 0.75;
        const cos = Math.cos(ball.angle);
        const sin = Math.sin(ball.angle);
        return {
            x1: ball.x + cos * gripOffset,
            y1: ball.y + sin * gripOffset,
            x2: ball.x + cos * (gripOffset + scrollLen * 0.98),
            y2: ball.y + sin * (gripOffset + scrollLen * 0.98)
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
        const reach = defender.r + 14;

        const dist = Math.hypot(tipX - defender.x, tipY - defender.y);
        if (dist < reach) {
            defender.hp -= physics.cfg.dmg;
            attacker.cd = this.cd;
            attacker.scrollOpenTimer = 45; // Hé mở cuộn giấy trong 45 frames (~0.75s)
            soundManager.playWeaponHit(this.id, physics.cfg.sound);

            // Bắn 3 ký tự rune vàng kim
            this.triggerScrollStrike(tipX, tipY, attacker, defender);

            if (onDamage) onDamage(70, 360, { type: 'scroll_strike', x: tipX, y: tipY, attacker, defender });
        }
    }

    triggerScrollStrike(x, y, attacker, defender) {
        const glyphs = ['ᚦ', 'ᚱ', 'ᛋ', 'ᛏ', 'ᛒ', 'ᛗ', 'ᛟ', 'ᚲ', 'ᚹ'];
        attacker.currentScrollGlyph = glyphs[Math.floor(Math.random() * glyphs.length)];

        for (let k = 0; k < 3; k++) {
            const spread = (k - 1) * 0.28;
            const dirAngle = Math.atan2(defender.y - y, defender.x - x) + spread;
            const initSpd = 4.5 + Math.random() * 2.5;

            this.scrollRunes.push({
                x,
                y,
                vx: Math.cos(dirAngle) * initSpd,
                vy: Math.sin(dirAngle) * initSpd,
                glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
                targetBall: defender,
                maxSpeed: 14 + Math.random() * 4,
                curSpeed: initSpd,
                angle: dirAngle,
                trail: []
            });
        }
    }

    triggerRuneBurst(x, y, color = '#fbbf24', scale = 1.0) {
        const shards = [];
        for (let i = 0; i < 6; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = 1.5 + Math.random() * 3.5;
            shards.push({
                x,
                y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                life: 1.0
            });
        }
        this.runeBursts.push({
            x,
            y,
            r: 8 * scale,
            color,
            alpha: 1.0,
            shards
        });
    }

    draw(ctx, b, renderer) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);

        const scrollLen = Math.max(82, b.r * 2.9);
        const gripOffset = b.r * 0.75;
        const isOpen = (b.scrollOpenTimer || 0) > 0;
        if (b.scrollOpenTimer > 0) b.scrollOpenTimer--;

        // Cán ngắn gắn cuộn giấy
        ctx.strokeStyle = '#2d241e';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.r * 0.35, 0);
        ctx.lineTo(gripOffset + 8, 0);
        ctx.stroke();

        // Bàn tay cầm chuôi
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(gripOffset * 0.8, 0, Math.max(5, b.r * 0.25), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const openImg = (this.scrollOpenImg && this.scrollOpenImg.complete) ? this.scrollOpenImg : renderer.scrollOpenImg;
        const closedImg = (this.scrollClosedImg && this.scrollClosedImg.complete) ? this.scrollClosedImg : renderer.scrollClosedImg;

        if (isOpen && openImg && openImg.complete) {
            // Hé cuộn bừng sáng
            const openW = scrollLen * 0.95;
            const openH = openW * (344 / 376);

            ctx.shadowColor = '#fbbf24';
            ctx.shadowBlur = 18;
            ctx.drawImage(openImg, gripOffset, -openH / 2, openW, openH);

            b.currentScrollGlyph = b.currentScrollGlyph || 'ᚦ';
            ctx.font = '900 24px "Segoe UI Historic", "Courier New", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 12;
            ctx.fillText(b.currentScrollGlyph, gripOffset + openW * 0.52, 0);

            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 1.5;
            ctx.strokeText(b.currentScrollGlyph, gripOffset + openW * 0.52, 0);
        } else if (closedImg && closedImg.complete) {
            // Cuộn kín xoay quanh bóng
            const closedW = scrollLen;
            const closedH = closedW * (80 / 300);

            b.glowPhase = (b.glowPhase || 0) + 0.08;
            const edgeGlow = Math.max(0, Math.sin(b.glowPhase));
            if (edgeGlow > 0.4) {
                ctx.shadowColor = '#fbbf24';
                ctx.shadowBlur = (edgeGlow - 0.4) * 22;
            } else {
                ctx.shadowColor = '#f59e0b';
                ctx.shadowBlur = 6;
            }

            ctx.drawImage(closedImg, gripOffset, -closedH / 2, closedW, closedH);

            if (edgeGlow > 0.5) {
                ctx.strokeStyle = `rgba(255, 245, 180, ${(edgeGlow - 0.5) * 1.8})`;
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(gripOffset + closedW * 0.15, -closedH * 0.35);
                ctx.lineTo(gripOffset + closedW * 0.85, -closedH * 0.35);
                ctx.stroke();
            }
        }

        ctx.restore();
    }

    drawEffects(ctx, renderer) {
        // 1. Ký tự rune vàng kim
        if (this.scrollRunes.length > 0) {
            ctx.save();
            for (let i = this.scrollRunes.length - 1; i >= 0; i--) {
                const sr = this.scrollRunes[i];

                if (sr.targetBall) {
                    const tX = sr.targetBall.x;
                    const tY = sr.targetBall.y;
                    const dx = tX - sr.x;
                    const dy = tY - sr.y;
                    const dist = Math.hypot(dx, dy) || 1;

                    sr.curSpeed = Math.min(sr.maxSpeed, sr.curSpeed + 1.2);
                    sr.vx = (dx / dist) * sr.curSpeed;
                    sr.vy = (dy / dist) * sr.curSpeed;
                    sr.angle = Math.atan2(dy, dx);

                    if (dist < sr.targetBall.r + 8) {
                        this.triggerRuneBurst(sr.x, sr.y, '#fbbf24', 1.15);
                        this.scrollRunes.splice(i, 1);
                        continue;
                    }
                }

                sr.x += sr.vx;
                sr.y += sr.vy;

                sr.trail.push({ x: sr.x, y: sr.y });
                if (sr.trail.length > 7) sr.trail.shift();

                if (sr.trail.length > 1) {
                    const tLen = sr.trail.length;
                    for (let t = 0; t < tLen - 1; t++) {
                        const pt1 = sr.trail[t];
                        const pt2 = sr.trail[t + 1];
                        const a = (t + 1) / tLen;
                        ctx.beginPath();
                        ctx.moveTo(pt1.x, pt1.y);
                        ctx.lineTo(pt2.x, pt2.y);
                        ctx.lineWidth = Math.max(1, 2.5 * a);
                        ctx.strokeStyle = '#f59e0b';
                        ctx.shadowColor = '#fbbf24';
                        ctx.shadowBlur = 6;
                        ctx.globalAlpha = a * 0.75;
                        ctx.stroke();
                    }
                }

                ctx.save();
                ctx.translate(sr.x, sr.y);
                ctx.rotate(sr.angle);

                ctx.shadowColor = '#fbbf24';
                ctx.shadowBlur = 16;
                ctx.fillStyle = '#ffffff';
                ctx.font = '900 22px "Segoe UI Historic", "Courier New", monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.globalAlpha = 1.0;
                ctx.fillText(sr.glyph, 0, 0);

                ctx.strokeStyle = '#f59e0b';
                ctx.lineWidth = 1.6;
                ctx.strokeText(sr.glyph, 0, 0);

                ctx.restore();
            }
            ctx.restore();
            ctx.globalAlpha = 1;
        }

        // 2. Rune bursts
        if (this.runeBursts.length > 0) {
            ctx.save();
            for (let i = this.runeBursts.length - 1; i >= 0; i--) {
                const b = this.runeBursts[i];
                b.r += 2.2;
                b.alpha -= 0.08;

                if (b.alpha <= 0) {
                    this.runeBursts.splice(i, 1);
                    continue;
                }

                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
                ctx.strokeStyle = b.color;
                ctx.lineWidth = 2.0;
                ctx.shadowColor = b.color;
                ctx.shadowBlur = 8;
                ctx.globalAlpha = Math.max(0, b.alpha);
                ctx.stroke();

                for (const sh of b.shards) {
                    sh.x += sh.vx;
                    sh.y += sh.vy;
                    sh.life -= 0.09;
                    if (sh.life > 0) {
                        ctx.beginPath();
                        ctx.arc(sh.x, sh.y, 2, 0, Math.PI * 2);
                        ctx.fillStyle = b.color;
                        ctx.globalAlpha = Math.max(0, sh.life * b.alpha);
                        ctx.fill();
                    }
                }
            }
            ctx.restore();
            ctx.globalAlpha = 1;
        }
    }

    handleEvent(type, data, renderer) {
        if (type === 'scroll_strike') {
            this.triggerScrollStrike(data.x, data.y, data.attacker, data.defender);
            return true;
        }
        return false;
    }

    reset() {
        this.scrollRunes.length = 0;
        this.runeBursts.length = 0;
    }
}
