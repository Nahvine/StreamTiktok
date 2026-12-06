import { BaseWeapon } from './BaseWeapon.js';
import { soundManager } from '../audio/SoundManager.js';

/**
 * Vũ khí: Nanh Ma Cà Rồng (Style 8: Dracula)
 * - Tự động há miệng khi lại gần con mồi.
 * - Cắn dính chặt lấy con mồi trong 3 giây.
 * - Hút 3 máu của địch, hồi 3 máu cho bản thân (1 máu/giây).
 * - Sợi chỉ máu đỏ tươi bay từ con mồi sang kẻ săn.
 * - Sau 3 giây tự nhả, đẩy nhẹ bung ra.
 */
export class VampireFangsWeapon extends BaseWeapon {
    constructor() {
        super({
            id: 'vampire_fangs',
            name: 'Nanh Ma Cà Rồng (Dracula)',
            style: 8,
            styleName: 'Style 8: Nanh Dracula',
            styleTagClass: 'style-fangs',
            previewClass: 'fangs-preview',
            imgClass: 'fangs-img',
            iconType: 'img',
            iconSrc: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIiB3aWR0aD0iMTIwIiBoZWlnaHQ9IjEyMCI+PGRlZnM+PHJhZGlhbEdyYWRpZW50IGlkPSJmYW5nQW1iaWVudCIgY3g9IjUwJSIgY3k9IjUwJSIgcj0iNTAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdG9wLWNvbG9yPSIjOTkwMDAwIiBzdG9wLW9wYWNpdHk9IjAuNjUiLz48c3RvcCBvZmZzZXQ9IjgwJSIgc3RvcC1jb2xvcj0iIzRlMDAwMCIgc3RvcC1vcGFjaXR5PSIwLjM1Ii8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdG9wLWNvbG9yPSIjMWIwMDAwIiBzdG9wLW9wYWNpdHk9IjAiLz48L3JhZGlhbEdyYWRpZW50PjxmaWx0ZXIgaWQ9ImZhbmdHbG93Ij48ZmVHYXVzc2lhbkJsdXIgc3RkRGV2aWF0aW9uPSIzLjUiIHJlc3VsdD0iYmx1ciIvPjxmZU1lcmdlPjxmZU1lcmdlTm9kZSBpbj0iYmx1ciIvPjxmZU1lcmdlTm9kZSBpbj0iU291cmNlR3JhcGhpYyIvPjwvZmVNZXJnZT48L2ZpbHRlcj48ZmlsdGVyIGlkPSJnbGludEdsb3ciPjxmZUdhdXNzaWFuQmx1ciBzdGREZXZpYXRpb249IjIuNSIgcmVzdWx0PSJibHVyIi8+PGZlTWVyZ2U+PGZlTWVyZ2VOb2RlIGluPSJibHVyIi8+PGZlTWVyZ2VOb2RlIGluPSJTb3VyY2VHcmFwaGljIi8+PC9mZU1lcmdlPjwvZmlsdGVyPjwvZGVmcz48Y2lyY2xlIGN4PSI2MCIgY3k9IjYwIiByPSI1NCIgZmlsbD0idXJsKCNmYW5nQW1iaWVudCkiLz48Y2lyY2xlIGN4PSI1MiIgY3k9IjYwIiByPSIyNiIgZmlsbD0iIzcxMGIwYiIgc3Ryb2tlPSIjZWY0NDQ0IiBzdHJva2Utd2lkdGg9IjEuNSIgZmlsdGVyPSJ1cmwoI2ZhbmdHbG93KSIvPjxwYXRoIGQ9Ik0gNzIgNTAgTCA3MiA1OCBMIDk4IDU0IFoiIGZpbGw9IiNmZmZmZmYiIGZpbHRlcj0idXJsKCNmYW5nR2xvdykiLz48cGF0aCBkPSJNIDcyIDYyIEwgNzIgNzAgTCA5OCA2NiBaIiBmaWxsPSIjZmZmZmZmIiBmaWx0ZXI9InVybCgjZmFuZ0dsb3cpIi8+PGNpcmNsZSBjeD0iOTgiIGN5PSI1NCIgcj0iMiIgZmlsbD0iI2ZmZmZmZiIgZmlsdGVyPSJ1cmwoI2dsaW50R2xvdykiLz48Y2lyY2xlIGN4PSI5OCIgY3k9IjY2IiByPSIyIiBmaWxsPSIjZmZmZmZmIiBmaWx0ZXI9InVybCgjZ2xpbnRHbG93KSIvPjwvc3ZnPg==',
            cd: 10,
            spinMult: 1.0
        });

        // Hạt hiệu ứng riêng của Vampire Fangs
        this.biteImpacts = [];
        this.bloodStreams = [];
        this.bloodDrops = [];
        this.floatingTexts = [];
    }

    addFloatingText(x, y, text, color = '#ef4444') {
        this.floatingTexts.push({
            x,
            y,
            text,
            color,
            alpha: 1.0,
            vy: -1.4,
            life: 1.0
        });
    }

    canClash() {
        // Nanh ma cà rồng không phải kiếm kim loại -> Không bị đụng kiếm nảy ra (Clash)
        return false;
    }

    getReach(ball) {
        return ball.r + Math.max(16, ball.r * 0.75);
    }

    getSegment(ball) {
        const fangLen = Math.max(16, ball.r * 0.75);
        const cos = Math.cos(ball.angle);
        const sin = Math.sin(ball.angle);
        return {
            x1: ball.x + cos * ball.r,
            y1: ball.y + sin * ball.r,
            x2: ball.x + cos * (ball.r + fangLen),
            y2: ball.y + sin * (ball.r + fangLen)
        };
    }

    updateAngle(ball, dt, config, balls) {
        if (ball.bittenTarget) {
            // Khi đang cắn dính: Cặp răng ghim chặt hướng về tâm con mồi
            ball.angle = Math.atan2(ball.bittenTarget.y - ball.y, ball.bittenTarget.x - ball.x);
        } else {
            // Khi bay: Gắn chặt theo góc lăn xoay của thân bóng
            ball.angle = ball.ballAngle + ball.swordFixedAngle;
        }
    }

    onSubstep(attacker, defender, dt, physics, onDamage) {
        if (!attacker || !defender) return;
        // CHỈ XỬ LÝ KHI ĐANG CẮN DÍNH CON MỒI NÀY - TUYỆT ĐỐI KHÔNG HÚT KHI ĐANG BAY TỰ DO
        if (attacker.bittenTarget !== defender) return;

        // Nếu một trong hai bên đã hết máu hoặc bị chết: Nhả ngay tức khắc
        if (attacker.hp <= 0 || defender.hp <= 0) {
            attacker.bittenTarget = null;
            defender.bittenBy = null;
            attacker.biteTimer = 0;
            attacker.bitesDone = 0;
            return;
        }

        // Nếu bị búa chiến đập văng cực mạnh hoặc chấn động quá lớn -> Bung nhả răng tức thì
        if ((attacker.hammerLaunched || 0) > 0 || (defender.hammerLaunched || 0) > 0) {
            attacker.bittenTarget = null;
            defender.bittenBy = null;
            attacker.biteTimer = 0;
            attacker.bitesDone = 0;
            attacker.cd = 60;
            this.triggerBloodDropBurst(attacker.x, attacker.y);
            return;
        }

        // Tăng thời gian cắn (dt theo frame chuẩn 60 fps, tổng dt trong 1 frame = 1.0)
        attacker.biteTimer = (attacker.biteTimer || 0) + dt;

        // ====================================================================
        // KHÓA DÍNH VẬT LÝ KHI ĐÃ CẮN: GIỮ 2 BÓNG TIẾP XÚC NHAU
        // ====================================================================
        const targetDist = attacker.r + defender.r;
        const dx = defender.x - attacker.x;
        const dy = defender.y - attacker.y;
        const curDist = Math.hypot(dx, dy) || targetDist;
        const nx = dx / curDist;
        const ny = dy / curDist;

        // Khóa chặt khoảng cách tiếp xúc vỏ bóng
        const diff = curDist - targetDist;
        attacker.x += nx * diff * 0.5;
        attacker.y += ny * diff * 0.5;
        defender.x -= nx * diff * 0.5;
        defender.y -= ny * diff * 0.5;

        // Cân bằng vận tốc để 2 quả bóng chuyển động đồng bộ như một khối
        const totalM = attacker.mass + defender.mass;
        const comVx = (attacker.vx * attacker.mass + defender.vx * defender.mass) / totalM;
        const comVy = (attacker.vy * attacker.mass + defender.vy * defender.mass) / totalM;
        attacker.vx = comVx;
        attacker.vy = comVy;
        defender.vx = comVx;
        defender.vy = comVy;

        // Con mồi bị răng cắm chặt, vũ khí bị kẹt không thể chém liên hoàn vào kẻ hút máu
        defender.cd = Math.max(defender.cd || 0, 20);

        // ====================================================================
        // NHỊP 2: HÚT MÁU TRONG ĐÚNG 1 GIÂY (60 frames) - HÚT 3 MÁU ĐỊCH, HỒI 3 MÁU MÌNH
        // Phát 1: frame 15 (~0.25s)
        // Phát 2: frame 35 (~0.58s)
        // Phát 3: frame 55 (~0.92s)
        // ====================================================================
        attacker.bitesDone = attacker.bitesDone || 0;
        const timer = attacker.biteTimer;

        // Luồng máu đỏ liên tục bay từ vết cắn sang miệng ma cà rồng trong suốt 1s cắn dính
        if (Math.random() < 0.6) {
            const bitePtX = attacker.x + nx * (attacker.r + 4);
            const bitePtY = attacker.y + ny * (attacker.r + 4);
            this.triggerBloodStream(bitePtX, bitePtY, defender, attacker, 3);
        }

        const checkBite = (pulseIndex, frameTarget) => {
            if (timer >= frameTarget && attacker.bitesDone < pulseIndex) {
                attacker.bitesDone = pulseIndex;

                // 1. Trừ 1 máu địch, cộng 1 máu cho mình
                defender.hp = Math.max(0, defender.hp - 1);
                attacker.hp = Math.min(attacker.maxhp, attacker.hp + 1);

                // 2. Hiệu ứng đếm máu nổi rõ rệt (-1 / +1)
                this.addFloatingText(defender.x, defender.y - defender.r - 14, '-1', '#ef4444');
                this.addFloatingText(attacker.x, attacker.y - attacker.r - 14, '+1', '#22c55e');

                // 3. Hiệu ứng hình ảnh
                attacker.vampGlowPulse = 1.0;
                defender.vampDrainPulse = 1.0;
                attacker.fangClamping = 1.0; // Răng siết chụp vào

                soundManager.playWeaponHit('vampire_fangs', physics.cfg.sound);

                // 4. Sinh cụm dòng máu đỏ bay dồn dập từ vết cắn của địch sang ma cà rồng
                const bitePtX = attacker.x + nx * (attacker.r + 4);
                const bitePtY = attacker.y + ny * (attacker.r + 4);
                this.triggerBloodStream(bitePtX, bitePtY, defender, attacker, 16);
                this.triggerBiteImpact(bitePtX, bitePtY, attacker.angle, defender, attacker);

                if (onDamage) {
                    onDamage(0, 0, {
                        type: 'vampire_bite_pulse',
                        x: bitePtX,
                        y: bitePtY,
                        attacker,
                        defender
                    });
                }
            }
        };

        checkBite(1, 15);
        checkBite(2, 35);
        checkBite(3, 55);

        // Giảm dần độ siết răng sau mỗi nhịp
        if (attacker.fangClamping > 0) {
            attacker.fangClamping = Math.max(0, attacker.fangClamping - 0.05);
        }

        // ====================================================================
        // NHỊP 3: SAU ĐÚNG 1 GIÂY (60 frames) -> NHẢ RA, BUNG TÁCH RỜI
        // ====================================================================
        if (timer >= 60) {
            const bitePtX = attacker.x + nx * (attacker.r + 4);
            const bitePtY = attacker.y + ny * (attacker.r + 4);

            // Bắn giọt máu đỏ rơi xuống mờ dần
            this.triggerBloodDropBurst(bitePtX, bitePtY);

            // Đẩy mạnh 2 bóng tách rời nhau ra xa
            attacker.vx -= nx * 7.5;
            attacker.vy -= ny * 7.5;
            defender.vx += nx * 7.5;
            defender.vy += ny * 7.5;

            attacker.bittenTarget = null;
            defender.bittenBy = null;
            attacker.biteTimer = 0;
            attacker.bitesDone = 0;
            attacker.cd = 120; // Cooldown 2 giây hồi chiêu mới cắn tiếp được
            defender.cd = 30;
            attacker.vampGlowPulse = 1.5; // No máu sáng rực một nhịp
        }
    }


    checkAttack(attacker, defender, physics, onDamage) {
        // Nếu đang cắn dính hoặc đang trong thời gian hồi chiêu
        if (attacker.bittenTarget) return;
        if (attacker.cd > 0) return;
        if (defender.bittenBy === attacker) return;

        const fangReach = this.getReach(attacker);
        const cos = Math.cos(attacker.angle);
        const sin = Math.sin(attacker.angle);
        const tipX = attacker.x + cos * fangReach;
        const tipY = attacker.y + sin * fangReach;

        // Khoảng cách từ đầu nhọn nanh tới tâm bóng địch
        const distTipToDef = Math.hypot(tipX - defender.x, tipY - defender.y);

        // Góc hướng từ attacker tới defender
        const angleToDef = Math.atan2(defender.y - attacker.y, defender.x - attacker.x);
        let angleDiff = Math.abs(attacker.angle - angleToDef);
        while (angleDiff > Math.PI) angleDiff = Math.abs(angleDiff - Math.PI * 2);

        // Điều kiện cắn dính CHÍNH XÁC:
        // Đầu răng nanh phải thật sự chạm/cắm vào vỏ bóng con mồi và răng đang hướng về phía con mồi
        const isTipPenetrating = distTipToDef <= defender.r + 4;
        const isFacing = angleDiff < 0.75;

        if (isTipPenetrating && isFacing) {
            // NHỊP 1: CẮN DÍNH!
            attacker.bittenTarget = defender;
            defender.bittenBy = attacker;
            attacker.biteTimer = 0;
            attacker.bitesDone = 0;
            attacker.fangClamping = 1.0;
            defender.cd = 30;

            const biteX = (tipX + defender.x) / 2;
            const biteY = (tipY + defender.y) / 2;

            this.triggerBiteImpact(biteX, biteY, attacker.angle, defender, attacker);
            soundManager.playWeaponHit('vampire_fangs', physics.cfg.sound);

            if (onDamage) {
                onDamage(0, 0, {
                    type: 'vampire_bite_start',
                    x: biteX,
                    y: biteY,
                    attacker,
                    defender
                });
            }
        }
    }

    triggerBiteImpact(x, y, angle, defender = null, attacker = null) {
        this.biteImpacts.push({
            x,
            y,
            defender,
            attacker,
            r: 6,
            maxR: 38,
            alpha: 1.0,
            angle
        });
    }

    triggerBloodStream(startX, startY, fromBall, toBall, count = 12) {
        for (let i = 0; i < count; i++) {
            const spread = (Math.random() - 0.5) * 8;
            // Cung lượn rộng tỏa ra hai bên (32 - 68px) để tạo hình dải cánh cung hút máu vòng cung rõ rệt
            const side = (i % 2 === 0 ? 1 : -1);
            const arcDist = side * (32 + Math.random() * 34);
            this.bloodStreams.push({
                x: startX + spread,
                y: startY + spread,
                startX,
                startY,
                fromBall,
                toBall,
                progress: -i * 0.045,
                speed: 0.038 + Math.random() * 0.022,
                size: 3.5 + Math.random() * 3.2,
                curveOffset: arcDist,
                wavePhase: Math.random() * Math.PI * 2,
                side
            });
        }
    }


    triggerBloodDropBurst(x, y) {
        const count = 10;
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 1.5 + Math.random() * 4.0;
            this.bloodDrops.push({
                x,
                y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 1.5,
                r: 1.8 + Math.random() * 2.2,
                alpha: 1.0,
                decay: 0.025 + Math.random() * 0.02
            });
        }
    }

    draw(ctx, b, renderer) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);

        const r = b.r;
        const fangLen = Math.max(16, r * 0.75);
        const fangBaseW = Math.max(8, r * 0.32);

        // Nhịp 0: Khi hai bóng lại gần, cặp răng há ra một chút (tách rộng gap)
        let openFactor = 0;
        if (renderer && renderer.balls) {
            const enemy = renderer.balls.find(other => other !== b);
            if (enemy) {
                const dist = Math.hypot(enemy.x - b.x, enemy.y - b.y);
                const nearThreshold = b.r + enemy.r + 85;
                if (dist < nearThreshold) {
                    openFactor = Math.max(0, 1 - (dist - (b.r + enemy.r)) / 85);
                }
            }
        }

        // Nhịp 2: Răng siết một cái (fangClamping)
        const clamping = b.fangClamping || 0;
        const baseGap = Math.max(5, r * 0.22);
        const gap = Math.max(2, (baseGap + openFactor * 10) * (1 - clamping * 0.5));

        const yTop = -gap / 2;
        const yBottom = gap / 2;
        const xBase = r * 0.88;
        const xTip = xBase + fangLen + (clamping * 3.5);

        // Điểm sáng lóe theo nhịp (glint)
        const now = performance.now() * 0.005;
        const pulse = (Math.sin(now * 3) + 1) * 0.5;
        const glintRadius = 1.6 + pulse * 1.8;
        const glintAlpha = 0.65 + pulse * 0.35;

        // Vẽ 2 chiếc răng (tam giác trắng sứ sắc nhọn)
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = clamping > 0.3 ? '#ef4444' : 'rgba(255, 255, 255, 0.85)';
        ctx.shadowBlur = clamping > 0.3 ? 14 : 8;

        // Răng trên
        ctx.beginPath();
        ctx.moveTo(xBase, yTop - fangBaseW);
        ctx.lineTo(xBase, yTop);
        ctx.lineTo(xTip, yTop - fangBaseW * 0.35);
        ctx.closePath();
        ctx.fill();

        // Răng dưới
        ctx.beginPath();
        ctx.moveTo(xBase, yBottom);
        ctx.lineTo(xBase, yBottom + fangBaseW);
        ctx.lineTo(xTip, yBottom + fangBaseW * 0.35);
        ctx.closePath();
        ctx.fill();

        // Điểm sáng nhỏ ở đầu mỗi răng (glint lóe lên theo nhịp sắc lạnh)
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 10 + pulse * 8;
        ctx.fillStyle = `rgba(255, 255, 255, ${glintAlpha})`;

        ctx.beginPath();
        ctx.arc(xTip, yTop - fangBaseW * 0.35, glintRadius, 0, Math.PI * 2);
        ctx.arc(xTip, yBottom + fangBaseW * 0.35, glintRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    drawEffects(ctx, renderer) {
        // 1. Vòng sáng đỏ loé quanh vết cắn & hai chấm đỏ nhỏ
        if (this.biteImpacts.length > 0) {
            ctx.save();
            for (let i = this.biteImpacts.length - 1; i >= 0; i--) {
                const bi = this.biteImpacts[i];
                bi.r += 2.8;
                bi.alpha -= 0.045;
                if (bi.alpha <= 0 || bi.r >= bi.maxR) {
                    this.biteImpacts.splice(i, 1);
                    continue;
                }

                // Tính vị trí vết cắn bám sát theo bóng đang chuyển động
                let bx = bi.x;
                let by = bi.y;
                if (bi.defender && bi.attacker) {
                    const dx = bi.attacker.x - bi.defender.x;
                    const dy = bi.attacker.y - bi.defender.y;
                    const d = Math.hypot(dx, dy) || 1;
                    bx = bi.defender.x + (dx / d) * bi.defender.r;
                    by = bi.defender.y + (dy / d) * bi.defender.r;
                }

                ctx.beginPath();
                ctx.arc(bx, by, bi.r, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(239, 68, 68, ${bi.alpha * 0.9})`;
                ctx.lineWidth = 2.5;
                ctx.shadowColor = '#ef4444';
                ctx.shadowBlur = 14;
                ctx.stroke();

                ctx.fillStyle = `rgba(255, 30, 30, ${bi.alpha})`;
                ctx.shadowColor = '#ff0000';
                ctx.shadowBlur = 8;
                const perpX = -Math.sin(bi.angle) * 4;
                const perpY = Math.cos(bi.angle) * 4;
                ctx.beginPath();
                ctx.arc(bx + perpX, by + perpY, 2.4, 0, Math.PI * 2);
                ctx.arc(bx - perpX, by - perpY, 2.4, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // 2. Dòng/sợi chỉ máu đỏ bay từ con mồi sang kẻ săn (Nhịp 2: Hút máu)
        const balls = renderer?.balls || [];
        const activeAttacker = balls.find(b => b.bittenTarget && (b.weaponType || this.id) === 'vampire_fangs');
        const activeDefender = activeAttacker?.bittenTarget;

        if (activeAttacker && activeDefender) {
            const dx = activeAttacker.x - activeDefender.x;
            const dy = activeAttacker.y - activeDefender.y;
            const d = Math.hypot(dx, dy) || (activeDefender.r + activeAttacker.r);
            const ux = dx / d;
            const uy = dy / d;
            const nx = -uy;
            const ny = ux;

            // Điểm nguồn: Tâm/thân của con mồi
            const srcX = activeDefender.x;
            const srcY = activeDefender.y;

            // Điểm đích: Miệng / ngàm răng ma cà rồng
            const fangCos = Math.cos(activeAttacker.angle);
            const fangSin = Math.sin(activeAttacker.angle);
            const mouthX = activeAttacker.x + fangCos * (activeAttacker.r * 0.88);
            const mouthY = activeAttacker.y + fangSin * (activeAttacker.r * 0.88);

            const midX = (srcX + mouthX) / 2;
            const midY = (srcY + mouthY) / 2;

            const now = performance.now() * 0.005;
            ctx.save();

            // Vẽ 2 dải cánh cung máu đỏ rực uốn lượn rộng bao quanh hai bên thân bóng
            [-1, 1].forEach((side, idx) => {
                const pulse = Math.sin(now * 4 + idx * Math.PI) * 10;
                const arcDist = side * (activeDefender.r * 2.1 + pulse);
                const cX = midX + nx * arcDist;
                const cY = midY + ny * arcDist;

                // Dải phát sáng đỏ neon (Aura)
                ctx.beginPath();
                ctx.moveTo(srcX, srcY);
                ctx.quadraticCurveTo(cX, cY, mouthX, mouthY);
                ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
                ctx.lineWidth = 5.0;
                ctx.shadowColor = '#ff0038';
                ctx.shadowBlur = 22;
                ctx.stroke();

                // Lõi sáng trắng hồng dòng máu tươi sủi bọt
                ctx.beginPath();
                ctx.moveTo(srcX, srcY);
                ctx.quadraticCurveTo(cX, cY, mouthX, mouthY);
                ctx.strokeStyle = 'rgba(255, 200, 200, 0.95)';
                ctx.lineWidth = 2.0;
                ctx.stroke();

                // Các hạt giọt máu phát sáng chạy liên tục dọc theo 2 nhánh cánh cung
                for (let k = 0; k < 8; k++) {
                    const beadT = ((now * 1.6 + k * 0.125 + idx * 0.06) % 1.0);
                    const invT = 1 - beadT;
                    const bx = invT * invT * srcX + 2 * invT * beadT * cX + beadT * beadT * mouthX;
                    const by = invT * invT * srcY + 2 * invT * beadT * cY + beadT * beadT * mouthY;
                    const beadR = 4.0 + Math.sin(beadT * Math.PI) * 3.0;

                    ctx.beginPath();
                    ctx.arc(bx, by, beadR, 0, Math.PI * 2);
                    ctx.fillStyle = '#ff1744';
                    ctx.shadowColor = '#ff0038';
                    ctx.shadowBlur = 14;
                    ctx.fill();

                    // Chấm sáng trắng lấp lánh ở tâm hạt máu
                    ctx.beginPath();
                    ctx.arc(bx - beadR * 0.25, by - beadR * 0.25, beadR * 0.4, 0, Math.PI * 2);
                    ctx.fillStyle = '#ffffff';
                    ctx.fill();
                }
            });
            ctx.restore();
        }

        if (this.bloodStreams.length > 0) {
            ctx.save();
            const now = performance.now() * 0.005;
            for (let i = this.bloodStreams.length - 1; i >= 0; i--) {
                const bs = this.bloodStreams[i];
                bs.progress += bs.speed;

                if (bs.progress < 0) continue;
                if (bs.progress >= 1.0) {
                    this.bloodStreams.splice(i, 1);
                    continue;
                }

                const t = bs.progress;
                const def = bs.fromBall;
                const atk = bs.toBall;
                if (!def || !atk) continue;

                // Tính toán vị trí vết cắn bám theo vị trí thực tế của 2 bóng
                const dx = atk.x - def.x;
                const dy = atk.y - def.y;
                const d = Math.hypot(dx, dy) || (def.r + atk.r);
                const ux = dx / d;
                const uy = dy / d;

                // Điểm bắt đầu: Vết cắn trên bề mặt con mồi
                const p0x = def.x + ux * (def.r * 0.95);
                const p0y = def.y + uy * (def.r * 0.95);

                // Điểm đích: Ngàm răng / miệng của Ma Cà Rồng
                const p2x = atk.x - ux * (atk.r * 0.85);
                const p2y = atk.y - uy * (atk.r * 0.85);

                const midX = (p0x + p2x) / 2;
                const midY = (p0y + p2y) / 2;
                // Vector pháp tuyến vuông góc với trục nối 2 bóng để uốn cong cánh cung ra 2 bên
                const nx = -uy;
                const ny = ux;
                const p1x = midX + nx * bs.curveOffset;
                const p1y = midY + ny * bs.curveOffset;

                const oneMinusT = 1 - t;
                const baseCurX = oneMinusT * oneMinusT * p0x + 2 * oneMinusT * t * p1x + t * t * p2x;
                const baseCurY = oneMinusT * oneMinusT * p0y + 2 * oneMinusT * t * p1y + t * t * p2y;

                // Thêm độ gợn sóng lượn sóng động của dòng máu đang bị hút mạnh
                const waveAmp = Math.sin(t * Math.PI) * 7.0;
                const curX = baseCurX + Math.sin(t * 10 + (bs.wavePhase || 0)) * waveAmp;
                const curY = baseCurY + Math.cos(t * 10 + (bs.wavePhase || 0)) * waveAmp;

                // Sợi chỉ sáng đỏ rực nối giữa 2 bóng hình cánh cung
                if (i % 2 === 0) {
                    ctx.beginPath();
                    ctx.moveTo(p0x, p0y);
                    ctx.quadraticCurveTo(p1x, p1y, p2x, p2y);
                    ctx.strokeStyle = `rgba(239, 68, 68, ${0.4 + (1 - t) * 0.4})`;
                    ctx.lineWidth = 3.0;
                    ctx.shadowColor = '#ff0038';
                    ctx.shadowBlur = 14;
                    ctx.stroke();

                    // Lõi phát sáng trắng/hồng ở giữa tia máu
                    ctx.beginPath();
                    ctx.moveTo(p0x, p0y);
                    ctx.quadraticCurveTo(p1x, p1y, p2x, p2y);
                    ctx.strokeStyle = `rgba(255, 140, 140, ${0.3 + (1 - t) * 0.3})`;
                    ctx.lineWidth = 1.2;
                    ctx.stroke();
                }

                // Hạt giọt máu đỏ tươi chuyển động
                const dropAlpha = 1.0 - t * 0.25;
                ctx.beginPath();
                ctx.arc(curX, curY, bs.size * (1 - t * 0.3), 0, Math.PI * 2);
                ctx.fillStyle = `rgba(239, 68, 68, ${dropAlpha})`;
                ctx.shadowColor = '#ff0038';
                ctx.shadowBlur = 14;
                ctx.fill();

                // Lõi sáng trắng bóng
                ctx.beginPath();
                ctx.arc(curX, curY, bs.size * 0.38, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 255, 255, ${dropAlpha})`;
                ctx.fill();
            }

            // Hiệu ứng phễu xoáy hút máu (Vortex) ngay trước miệng ma cà rồng khi đang cắn
            const attacker = this.bloodStreams[0]?.toBall;
            if (attacker && attacker.bittenTarget) {
                const fangCos = Math.cos(attacker.angle);
                const fangSin = Math.sin(attacker.angle);
                const mouthX = attacker.x + fangCos * (attacker.r * 0.9);
                const mouthY = attacker.y + fangSin * (attacker.r * 0.9);

                const vortexPulse = (Math.sin(now * 4) + 1) * 0.5;
                ctx.save();
                ctx.translate(mouthX, mouthY);
                ctx.rotate(now * 5);
                ctx.strokeStyle = `rgba(239, 68, 68, ${0.6 + vortexPulse * 0.3})`;
                ctx.shadowColor = '#ff0038';
                ctx.shadowBlur = 12;
                ctx.lineWidth = 2.2;

                ctx.beginPath();
                for (let a = 0; a < Math.PI * 4; a += 0.2) {
                    const r = 2 + (a / (Math.PI * 4)) * (12 + vortexPulse * 6);
                    const vx = Math.cos(a) * r;
                    const vy = Math.sin(a) * r;
                    if (a === 0) ctx.moveTo(vx, vy);
                    else ctx.lineTo(vx, vy);
                }
                ctx.stroke();
                ctx.restore();
            }

            ctx.restore();
        }

        // 3. Giọt máu rơi xuống khi nhả răng
        if (this.bloodDrops.length > 0) {
            ctx.save();
            for (let i = this.bloodDrops.length - 1; i >= 0; i--) {
                const bd = this.bloodDrops[i];
                bd.x += bd.vx;
                bd.y += bd.vy;
                bd.vy += 0.14;
                bd.alpha -= bd.decay;

                if (bd.alpha <= 0) {
                    this.bloodDrops.splice(i, 1);
                    continue;
                }

                ctx.beginPath();
                ctx.arc(bd.x, bd.y, bd.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(220, 38, 38, ${bd.alpha})`;
                ctx.shadowColor = '#ef4444';
                ctx.shadowBlur = 6;
                ctx.fill();
            }
            ctx.restore();
        }

        // 4. Số nổi đếm máu (-1 / +1)
        if (this.floatingTexts.length > 0) {
            ctx.save();
            ctx.font = '900 17px "Courier New", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
                const ft = this.floatingTexts[i];
                ft.y += ft.vy;
                ft.alpha -= 0.024;
                if (ft.alpha <= 0) {
                    this.floatingTexts.splice(i, 1);
                    continue;
                }
                ctx.save();
                ctx.globalAlpha = Math.max(0, ft.alpha);
                ctx.fillStyle = ft.color;
                ctx.shadowColor = ft.color;
                ctx.shadowBlur = 10;
                ctx.fillText(ft.text, ft.x, ft.y);
                ctx.restore();
            }
            ctx.restore();
        }
    }

    /**
     * Quầng hào quang Dracula đỏ thẫm riêng quanh thân bóng Ma Cà Rồng
     */
    drawBallAura(ctx, b, renderer) {
        const vampGlow = b.vampGlowPulse || 0;
        const now = performance.now() * 0.003;
        const auraPulse = (Math.sin(now * 2.5) + 1) * 0.5;
        const totalGlow = 28 + auraPulse * 16 + vampGlow * 35;

        ctx.save();
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = totalGlow;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 4 + auraPulse * 3 + vampGlow * 4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(220, 38, 38, ${0.35 + vampGlow * 0.35})`;
        ctx.fill();
        ctx.restore();
    }

    reset() {
        this.biteImpacts = [];
        this.bloodStreams = [];
        this.bloodDrops = [];
        this.floatingTexts = [];
    }
}

