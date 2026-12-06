import { BaseWeapon } from './BaseWeapon.js';
import { soundManager } from '../audio/SoundManager.js';

/**
 * Vũ khí: Bút Lông Cổ Phong (Style 4: Thư Pháp & Rune)
 * - Nét bút thư pháp màu trắng sáng phát quang nổi bật trên nền tối.
 * - Chỉ khi đánh trúng địch mới bắn ra chùm ký tự Rune cổ ngẫu nhiên tuyệt đẹp.
 * - Nhịp đánh dứt khoát, không bị kẹt lặp slow-motion.
 */
export class BrushPenWeapon extends BaseWeapon {
    constructor() {
        super({
            id: 'brush_pen',
            name: 'Bút Lông Trảm (Cổ Phong)',
            style: 4,
            styleName: 'Style 4: Thư Pháp & Rune',
            styleTagClass: 'style-pen',
            previewClass: 'pen-preview',
            imgClass: 'pen-img',
            iconType: 'img',
            iconSrc: 'assets/weapons/pens/brush_pen.png?v=2',
            cd: 16,
            spinMult: 1.15
        });

        this.penImg = new Image();
        this.penImg.src = 'assets/weapons/pens/pen_oriented.png?v=2';

        // Hệ thống hạt độc lập
        this.inkTrails = [];
        this.inkDrops = [];
        this.flyingRunes = [];
        this.runeBursts = [];
        this.damagePopups = [];

        this.MAX_INK_POINTS = 160;
        this.MAX_INK_DROPS = 40;
        this.MAX_RUNES = 30;
        this.RUNE_DAMAGE = 0.5; // Mỗi ký tự rune gây 0.5 sát thương khi lao trúng đích
    }

    getReach(ball) {
        const penLen = Math.max(78, ball.r * 2.8);
        return ball.r * 0.75 + penLen * 0.96;
    }

    getSegment(ball) {
        const penLen = Math.max(78, ball.r * 2.8);
        const gripOffset = ball.r * 0.75;
        const cos = Math.cos(ball.angle);
        const sin = Math.sin(ball.angle);
        return {
            x1: ball.x + cos * gripOffset,
            y1: ball.y + sin * gripOffset,
            x2: ball.x + cos * (gripOffset + penLen * 0.96),
            y2: ball.y + sin * (gripOffset + penLen * 0.96)
        };
    }

    canClash() {
        return true;
    }

    onSubstep(ball, otherBall, dt, physics, onDamage) {
        // Nét mực phát ra trực tiếp từ ĐẦU NGÒI BÚT (chứ không phải tâm bóng người chơi)
        const totalReach = this.getReach(ball);
        const tipX = ball.x + Math.cos(ball.angle) * totalReach;
        const tipY = ball.y + Math.sin(ball.angle) * totalReach;

        const lastPt = this.inkTrails[this.inkTrails.length - 1];
        const movedSq = lastPt ? (tipX - lastPt.x) ** 2 + (tipY - lastPt.y) ** 2 : 999;

        if (movedSq >= 10 && this.inkTrails.length < this.MAX_INK_POINTS) {
            const speed = Math.hypot(ball.vx, ball.vy);
            const strokeWidth = Math.max(3.5, Math.min(14, 15 - speed * 1.3));
            this.inkTrails.push({
                x: tipX,
                y: tipY,
                width: strokeWidth,
                life: 1.0,
                decay: 0.014,
                ownerId: ball.id
            });
        }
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
            attacker.cd = this.cd; // Cooldown gọn gàng
            soundManager.playWeaponHit(this.id, physics.cfg.sound);

            // Bắn tóe nét mực trắng sáng phát quang
            this.triggerInkSlash(tipX, tipY);

            // CHỈ KHI ĐÁNH TRÚNG: BẮN ĐÚNG 5 CHỮ RUNE, LƠ LỬNG 2S RỒI LAO VÀO TẤN CÔNG ĐỊCH (0.5 DAME/CHỮ)
            this.spawnRunesOnHit(tipX, tipY, attacker, defender);

            // 0ms freeze, 0ms slow: TUYỆT ĐỐI KHÔNG BỊ SLOW-MOTION, 100% mượt mà 60 FPS
            if (onDamage) onDamage(0, 0, { type: 'ink_slash', x: tipX, y: tipY, attacker });
        }
    }

    /**
     * Bắn ra đúng 5 ký tự Rune cổ TO ĐẸP, nổ bung tỏa ngẫu nhiên như PHÁO HOA lơ lửng ~1 giây rồi mượt mà lao vào kẻ địch (0.5 dame/con)
     */
    spawnRunesOnHit(x, y, attacker, defender) {
        const runeGlyphs = ['ᚦ', 'ᚱ', 'ᛃ', 'ᛋ', 'ᛏ', 'ᛒ', 'ᛗ', 'ᛟ', 'ᚲ', 'ᚹ', 'ᚠ', 'ᚢ', 'ᚨ', 'ᚺ', 'ᚾ'];
        const colorPalette = [
            '#38bdf8', // Lam ngọc
            '#818cf8', // Chàm huyền bí
            '#c084fc', // Thạch anh tím
            '#f472b6', // Hồng tinh vân
            '#2dd4bf', // Lục bảo
            '#fde047', // Hoàng kim
            '#ffffff'  // Bạch kim
        ];

        // Đánh trúng 1 phát bắn ra đúng 5 ký tự rune
        const count = 5;

        // Góc cơ sở ngẫu nhiên để mỗi lần trúng đòn pháo hoa nổ bung một hướng khác nhau hoàn toàn tự nhiên
        const randomStartAngle = Math.random() * Math.PI * 2;

        for (let k = 0; k < count; k++) {
            if (this.flyingRunes.length >= this.MAX_RUNES) {
                this.flyingRunes.shift();
            }

            // Phân bổ góc bung tự nhiên quanh 360 độ kèm độ lệch ngẫu nhiên như pháo hoa nổ tung
            const angleStep = (Math.PI * 2) / count;
            const spreadAngle = randomStartAngle + k * angleStep + (Math.random() - 0.5) * 0.45;
            
            // Khoảng cách bung tỏa ngẫu nhiên xa - gần (55px đến 115px) tạo chiều sâu 3D sống động
            const burstDist = 55 + Math.random() * 60;
            const burstSpeed = 6.5 + Math.random() * 4.5;

            const glyph = runeGlyphs[Math.floor(Math.random() * runeGlyphs.length)];
            const color = colorPalette[Math.floor(Math.random() * colorPalette.length)];
            
            // Kích cỡ chữ Rune TO RÕ NÉT (1.35x - 1.85x) theo yêu cầu của bạn
            const scale = 1.35 + Math.random() * 0.45;

            this.flyingRunes.push({
                x,
                y,
                // Vị trí mục tiêu neo lơ lửng phân tán tự nhiên như cụm pháo hoa
                anchorX: x + Math.cos(spreadAngle) * burstDist,
                anchorY: y + Math.sin(spreadAngle) * burstDist,
                vx: Math.cos(spreadAngle) * burstSpeed,
                vy: Math.sin(spreadAngle) * burstSpeed,
                glyph,
                color,
                angle: spreadAngle,
                rotSpeed: (Math.random() - 0.5) * 0.09,
                scale,
                life: 1.0,
                maxLife: 180,
                hoverTime: 60, // Đúng 1 giây lơ lửng trong không khí
                curLife: 0,
                homingSpeed: 3.5,
                targetBall: defender,
                trail: [],
                pulsePhase: Math.random() * Math.PI * 2,
                floatPhase: Math.random() * Math.PI * 2 + k * 1.3,
                alive: true
            });
        }

        // Bắn thêm chùm hạt bụi sao pháo hoa lấp lánh tại điểm nổ ban đầu
        for (let s = 0; s < 12; s++) {
            if (this.inkDrops.length >= this.MAX_INK_DROPS) break;
            const sparkAngle = Math.random() * Math.PI * 2;
            const sparkSpd = 2.5 + Math.random() * 5.0;
            this.inkDrops.push({
                x,
                y,
                vx: Math.cos(sparkAngle) * sparkSpd,
                vy: Math.sin(sparkAngle) * sparkSpd,
                r: 1.5 + Math.random() * 2.2,
                life: 1.0,
                decay: 0.038
            });
        }
    }

    triggerInkSlash(x, y) {
        // Văng vài giọt mực trắng sáng phát quang khi chém trúng
        for (let i = 0; i < 7; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = 2 + Math.random() * 4;
            this.inkDrops.push({
                x,
                y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd - 0.8,
                r: 2 + Math.random() * 2.5,
                life: 1.0,
                decay: 0.045
            });
        }
    }

    triggerRuneBurst(x, y, color = '#c084fc', scale = 1.0) {
        const shards = [];
        for (let i = 0; i < 5; i++) {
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
            r: 7 * scale,
            color,
            alpha: 1.0,
            shards
        });
    }

    draw(ctx, b, renderer) {
        const img = (this.penImg && this.penImg.complete) ? this.penImg : renderer.penImg;
        if (!img || !img.complete) return;

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);

        const penLen = Math.max(78, b.r * 2.8);
        const penH = penLen * (354 / 726);
        const gripOffset = b.r * 0.75;

        // Vẽ bút lông mượt mà không dùng shadowBlur nặng nề
        ctx.drawImage(img, gripOffset, -penH / 2, penLen, penH);

        // Điểm sáng ướt mực trắng ở đầu ngòi bút
        const tipX = gripOffset + penLen * 0.98;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(tipX, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Chuôi bút ngọc
        ctx.beginPath();
        ctx.arc(gripOffset + penLen * 0.12, 0, Math.max(5.5, b.r * 0.26), 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#4a044e';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();
    }

    drawEffects(ctx, renderer) {
        // ====================================================================
        // 1. DẢI NÉT MỰC THƯ PHÁP TRẮNG SÁNG (ZERO SHADOW-BLUR CHO 60 FPS MƯỢT TUYỆT ĐỐI)
        // ====================================================================
        const tLen = this.inkTrails.length;
        if (tLen > 1) {
            // Cập nhật tuổi thọ hạt mực
            let writeInk = 0;
            for (let i = 0; i < tLen; i++) {
                const pt = this.inkTrails[i];
                pt.life -= pt.decay;

                if (pt.life <= 0.16 && pt.life > 0.10 && this.inkDrops.length < this.MAX_INK_DROPS) {
                    if (Math.random() < 0.25) {
                        this.inkDrops.push({
                            x: pt.x + (Math.random() - 0.5) * 4,
                            y: pt.y + (Math.random() - 0.5) * 4,
                            vx: (Math.random() - 0.5) * 0.5,
                            vy: -0.6 - Math.random() * 0.7,
                            r: 1.2 + Math.random() * 1.8,
                            life: 1.0,
                            decay: 0.04
                        });
                    }
                }

                if (pt.life > 0) {
                    this.inkTrails[writeInk++] = pt;
                }
            }
            this.inkTrails.length = writeInk;

            const curLen = this.inkTrails.length;
            if (curLen > 1) {
                ctx.save();
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';

                // LỚP 1: Quầng sáng trắng ngọc mềm mại phủ ngoài (Zero shadow-blur)
                for (let i = 0; i < curLen - 1; i++) {
                    const p1 = this.inkTrails[i];
                    const p2 = this.inkTrails[i + 1];
                    if (p1.ownerId !== p2.ownerId) continue;

                    ctx.beginPath();
                    ctx.moveTo(p1.x, p1.y);
                    ctx.lineTo(p2.x, p2.y);
                    ctx.lineWidth = p1.width * p1.life + 8;
                    ctx.strokeStyle = `rgba(255, 255, 255, ${p1.life * 0.18})`;
                    ctx.stroke();
                }

                // LỚP 2: Lõi mực trắng tinh khiết nổi bật trên nền tối
                for (let i = 0; i < curLen - 1; i++) {
                    const p1 = this.inkTrails[i];
                    const p2 = this.inkTrails[i + 1];
                    if (p1.ownerId !== p2.ownerId) continue;

                    ctx.beginPath();
                    ctx.moveTo(p1.x, p1.y);
                    ctx.lineTo(p2.x, p2.y);
                    ctx.lineWidth = Math.max(1.5, p1.width * p1.life);
                    ctx.strokeStyle = `rgba(255, 255, 255, ${p1.life * 0.95})`;
                    ctx.stroke();
                }

                ctx.restore();
            }
        }

        // ====================================================================
        // 2. HẠT MỰC LI TI PHÁT QUANG
        // ====================================================================
        if (this.inkDrops.length > 0) {
            ctx.save();
            let writeDrop = 0;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            for (let i = 0; i < this.inkDrops.length; i++) {
                const d = this.inkDrops[i];
                d.x += d.vx;
                d.y += d.vy;
                d.life -= d.decay;

                if (d.life > 0) {
                    this.inkDrops[writeDrop++] = d;
                    const r = d.r * d.life;
                    ctx.moveTo(d.x + r, d.y);
                    ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
                }
            }
            this.inkDrops.length = writeDrop;
            ctx.fill();
            ctx.restore();
        }

        // ====================================================================
        // 3. KÝ TỰ RUNE BAY LƯỢN TẤN CÔNG ĐỊCH (5 CON, MỖI CON 0.5 DAME)
        // ====================================================================
        if (this.flyingRunes.length > 0) {
            ctx.save();
            ctx.font = '900 26px "Segoe UI Historic", "Courier New", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            let writeRune = 0;
            for (let i = 0; i < this.flyingRunes.length; i++) {
                const r = this.flyingRunes[i];
                if (!r.alive) continue;

                r.curLife++;
                const hoverTime = r.hoverTime || 60; // Đúng 1 giây (60 frames)
                if (r.curLife < hoverTime) {
                    r.life = 1.0;
                } else {
                    const homingProgress = (r.curLife - hoverTime) / Math.max(1, r.maxLife - hoverTime);
                    r.life = Math.max(0, 1.0 - homingProgress);
                }

                // Khi hết tuổi thọ tự tan
                if (r.curLife >= r.maxLife) {
                    this.triggerRuneBurst(r.x, r.y, r.color, r.scale);
                    r.alive = false;
                    continue;
                }

                // ============================================================
                // GIAI ĐOẠN 1: TÁCH CỤM & LƠ LỬNG LẤP LÁNH TUYỆT ĐẸP (~1 GIÂY)
                // ============================================================
                if (r.curLife < hoverTime) {
                    // Dịch chuyển mượt mà tới điểm neo (anchor) tạo hình cánh quạt tách rời nhau
                    if (r.anchorX !== undefined && r.anchorY !== undefined) {
                        const pullFactor = 0.12;
                        r.vx += (r.anchorX - r.x) * pullFactor;
                        r.vy += (r.anchorY - r.y) * pullFactor;
                        r.vx *= 0.72;
                        r.vy *= 0.72;
                    } else {
                        r.vx *= 0.88;
                        r.vy *= 0.88;
                    }
                    r.x += r.vx;
                    r.y += r.vy;

                    // Dao động lơ lửng bồng bềnh êm dịu
                    r.floatPhase = (r.floatPhase || 0) + 0.07;
                    const bobY = Math.sin(r.floatPhase) * 0.55;
                    const bobX = Math.cos(r.floatPhase * 0.7) * 0.35;
                    r.x += bobX;
                    r.y += bobY;
                    r.angle += r.rotSpeed * 0.4;

                    // Bụi sao ma thuật lấp la lấp lới bay lên
                    if (Math.random() < 0.10 && this.inkDrops.length < this.MAX_INK_DROPS) {
                        this.inkDrops.push({
                            x: r.x + (Math.random() - 0.5) * 6,
                            y: r.y + (Math.random() - 0.5) * 6,
                            vx: (Math.random() - 0.5) * 0.3,
                            vy: -0.4 - Math.random() * 0.5,
                            r: 1.0 + Math.random() * 1.4,
                            life: 0.75,
                            decay: 0.04
                        });
                    }
                }
                // ============================================================
                // GIAI ĐOẠN 2: LƯỢN MƯỢT MÀ LAO VÀO KẺ ĐỊCH (SMOOTH HOMING MISSILE)
                // ============================================================
                else if (r.targetBall) {
                    // Nếu mục tiêu là phân thân đã chết hoặc tan biến, chuyển hướng sang bóng chính
                    if (r.targetBall.index !== undefined && (r.targetBall.life <= 0 || r.targetBall.hp <= 0)) {
                        if (otherBall) r.targetBall = otherBall;
                    }

                    const tX = r.targetBall.x;
                    const tY = r.targetBall.y;
                    const dx = tX - r.x;
                    const dy = tY - r.y;
                    const dist = Math.hypot(dx, dy) || 1;

                    // Tăng tốc dần mượt mà (smooth acceleration)
                    r.homingSpeed = Math.min(16.5, (r.homingSpeed || 4) + 0.55);

                    // Lực kéo đàn hồi tự nhiên về phía kẻ địch (steering force thay vì bẻ góc giật cục)
                    const targetVx = (dx / dist) * r.homingSpeed;
                    const targetVy = (dy / dist) * r.homingSpeed;

                    // Nội suy trơn (Smooth lerp) vận tốc cho chuyển động uốn lượn uyển chuyển
                    const steerFactor = 0.16;
                    r.vx += (targetVx - r.vx) * steerFactor;
                    r.vy += (targetVy - r.vy) * steerFactor;

                    // Hướng quay tự xoay mượt theo quỹ đạo bay
                    r.angle = Math.atan2(r.vy, r.vx);

                    r.x += r.vx;
                    r.y += r.vy;

                    // Vệt đuôi sao băng mềm mại khi bay
                    r.trail.push({ x: r.x, y: r.y });
                    if (r.trail.length > 7) r.trail.shift();

                    // KHI RUNE CHẠM TRÚNG THÂN KẺ ĐỊCH: GÂY ĐÚNG 0.5 SÁT THƯƠNG!
                    if (dist < r.targetBall.r + 14) {
                        r.targetBall.hp = Math.max(0, r.targetBall.hp - this.RUNE_DAMAGE); // Đúng 0.5 dame mỗi rune!
                        if (r.targetBall.index !== undefined) {
                            r.targetBall.damageTaken = (r.targetBall.damageTaken || 0) + this.RUNE_DAMAGE;
                            r.targetBall.damagedCd = 0.25;
                            if (r.targetBall.hp <= 0) r.targetBall.life = 0;
                        }

                        this.triggerRuneBurst(r.x, r.y, r.color, r.scale);
                        soundManager.playSound('rune_hit', 0.28);

                        // Hiện số sát thương bay lên trực quan (-0.5)
                        this.damagePopups.push({
                            x: r.targetBall.x + (Math.random() - 0.5) * 16,
                            y: r.targetBall.y - 10,
                            text: `-${this.RUNE_DAMAGE.toFixed(1)}`,
                            color: r.color,
                            life: 1.0
                        });

                        r.alive = false;
                        continue;
                    }
                }

                // Vẽ vệt đuôi khi đang bay
                const trLen = r.trail.length;
                if (trLen > 1) {
                    ctx.save();
                    ctx.beginPath();
                    ctx.moveTo(r.trail[0].x, r.trail[0].y);
                    for (let t = 1; t < trLen; t++) {
                        ctx.lineTo(r.trail[t].x, r.trail[t].y);
                    }
                    ctx.lineWidth = 2.8 * r.scale;
                    ctx.strokeStyle = r.color;
                    ctx.globalAlpha = r.life * 0.6;
                    ctx.stroke();
                    ctx.restore();
                }

                // Dựng hình ký tự rune ma thuật phát sáng lấp la lấp lới
                ctx.save();
                ctx.translate(r.x, r.y);
                ctx.rotate(r.angle);

                r.pulsePhase = (r.pulsePhase || 0) + 0.12;
                const shimmerPulse = 1.0 + Math.sin(r.pulsePhase) * 0.14;
                const pulseScale = r.scale * shimmerPulse;
                ctx.scale(pulseScale, pulseScale);

                // Quầng sáng hào quang mềm mại bao quanh rune
                const glowGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
                glowGrad.addColorStop(0, r.color);
                glowGrad.addColorStop(1, 'transparent');
                ctx.fillStyle = glowGrad;
                ctx.globalAlpha = r.life * (0.28 + Math.sin(r.pulsePhase) * 0.12);
                ctx.beginPath();
                ctx.arc(0, 0, 26, 0, Math.PI * 2);
                ctx.fill();

                // Vòng ma trận ma thuật 1 xoay quanh
                ctx.beginPath();
                ctx.arc(0, 0, 18, 0, Math.PI * 2);
                ctx.strokeStyle = r.color;
                ctx.lineWidth = 1.4;
                ctx.setLineDash([4, 4]);
                ctx.globalAlpha = r.life * (0.55 + Math.sin(r.pulsePhase) * 0.25);
                ctx.stroke();

                // Vòng ma trận ma thuật 2 ngoài cùng
                ctx.beginPath();
                ctx.arc(0, 0, 23, 0, Math.PI * 2);
                ctx.strokeStyle = r.color;
                ctx.lineWidth = 1.0;
                ctx.setLineDash([2, 5]);
                ctx.globalAlpha = r.life * 0.38;
                ctx.stroke();
                ctx.setLineDash([]);

                // Ký tự Rune (3 pass: viền bóng mờ + hào quang mềm + lõi chữ trắng tinh khôi to rõ)
                ctx.globalAlpha = r.life * 0.45;
                ctx.fillStyle = r.color;
                ctx.fillText(r.glyph, 2.0, 2.0);

                ctx.globalAlpha = r.life * (0.75 + Math.sin(r.pulsePhase) * 0.2);
                ctx.fillStyle = r.color;
                ctx.fillText(r.glyph, -1.0, -1.0);

                ctx.globalAlpha = r.life * 0.99;
                ctx.fillStyle = '#ffffff';
                ctx.fillText(r.glyph, 0, 0);

                ctx.restore();
                this.flyingRunes[writeRune++] = r;
            }
            this.flyingRunes.length = writeRune;
            ctx.restore();
        }

        // ====================================================================
        // 4. SỐ SÁT THƯƠNG BAY LÊN TRỰC QUAN (-0.5 DAME)
        // ====================================================================
        if (this.damagePopups.length > 0) {
            ctx.save();
            ctx.font = 'bold 12px "Courier New", monospace';
            ctx.textAlign = 'center';
            let writePop = 0;
            for (let i = 0; i < this.damagePopups.length; i++) {
                const pop = this.damagePopups[i];
                pop.y -= 0.8;
                pop.life -= 0.035;

                if (pop.life > 0) {
                    ctx.globalAlpha = Math.max(0, pop.life);
                    ctx.fillStyle = pop.color || '#38bdf8';
                    ctx.fillText(pop.text, pop.x, pop.y);
                    this.damagePopups[writePop++] = pop;
                }
            }
            this.damagePopups.length = writePop;
            ctx.restore();
        }

        // ====================================================================
        // 5. RUNE BURSTS (Nổ tung hạt lấp lánh khi trúng đích)
        // ====================================================================
        if (this.runeBursts.length > 0) {
            ctx.save();
            let writeBurst = 0;
            for (let i = 0; i < this.runeBursts.length; i++) {
                const b = this.runeBursts[i];
                b.r += 1.8;
                b.alpha -= 0.09;

                if (b.alpha <= 0) continue;

                // Vòng sáng loé
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
                ctx.strokeStyle = b.color;
                ctx.lineWidth = 1.8;
                ctx.globalAlpha = Math.max(0, b.alpha);
                ctx.stroke();

                // Batch vẽ toàn bộ shards
                if (b.shards && b.shards.length > 0) {
                    ctx.beginPath();
                    ctx.fillStyle = b.color;
                    for (const sh of b.shards) {
                        sh.x += sh.vx;
                        sh.y += sh.vy;
                        sh.life -= 0.1;
                        if (sh.life > 0) {
                            ctx.moveTo(sh.x + 1.8, sh.y);
                            ctx.arc(sh.x, sh.y, 1.8, 0, Math.PI * 2);
                        }
                    }
                    ctx.fill();
                }

                this.runeBursts[writeBurst++] = b;
            }
            this.runeBursts.length = writeBurst;
            ctx.restore();
        }
    }

    handleEvent(type, data, renderer) {
        if (type === 'ink_slash') {
            this.triggerInkSlash(data.x, data.y);
            return true;
        }
        if (type === 'rune_burst') {
            this.triggerRuneBurst(data.x, data.y, data.color, data.scale);
            return true;
        }
        return false;
    }

    reset() {
        this.inkTrails.length = 0;
        this.inkDrops.length = 0;
        this.flyingRunes.length = 0;
        this.runeBursts.length = 0;
        this.damagePopups.length = 0;
    }
}
