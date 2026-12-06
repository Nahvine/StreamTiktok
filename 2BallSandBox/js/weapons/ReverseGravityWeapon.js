import { BaseWeapon } from './BaseWeapon.js';
import { soundManager } from '../audio/SoundManager.js';

/**
 * Vũ khí 14: Nghịch Trọng Lực (Reverse Gravity / Gravity Inverter)
 * 
 * - Hình dáng: Biểu tượng vòng tròn hai mũi tên xoay ngược chiều lơ lửng cạnh bóng,
 *   khẽ quay đều và phát sáng nhẹ. Khi sắp đánh trúng thì sáng bừng lên một nhịp.
 * - Hiệu ứng:
 *   1. Chạm & lật: Lóe gợn sáng lật ngang qua thân địch + 3-4 mũi tên nhỏ chỉ thẳng LÊN xoay quanh nó.
 *   2. Rơi ngược: Trọng lực địch bị đảo chiều (gravMul = -1, flipTimer = 3.5s), địch rơi ngược lên trần
 *      và nảy loạn ở nửa trên khung trong khi bóng mình nảy ở đáy bình thường.
 *   3. Lơ lửng: 0.6s cuối, gravMul nội suy mượt từ -1 -> +1 (qua 0), địch lơ lửng trên cao, mũi tên mờ dần.
 *   4. Rơi thịch: Trả về trọng lực bình thường (+1), địch rơi nhanh thịch xuống sàn và nảy tiếp.
 */
export class ReverseGravityWeapon extends BaseWeapon {
    constructor() {
        super({
            id: 'reverse_gravity',
            name: 'Nghịch Trọng Lực',
            style: 14,
            styleName: 'Đảo Chiều Vật Lý',
            styleTagClass: 'style-gravity',
            previewClass: 'gravity-preview',
            iconType: 'div',
            iconHtml: `
                <div class="gravity-card-icon">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                        <path d="M3 3v5h5"/>
                        <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/>
                        <path d="M16 21h5v-5"/>
                    </svg>
                </div>
            `,
            cd: 18,
            spinMult: 1.05
        });

        this.flipRipples = [];     // Gợn sáng lật ngang qua thân khi trúng đòn
        this.gravitySparks = [];   // Hạt bụi năng lượng phản trọng lực
        this.damagePopups = [];    // Số sát thương bay lên
        this.cosmicDust = [];      // Bụi vũ trụ bay lơ lửng hướng lên
        this.ceilingCracks = [];   // Vết nứt trần phát sáng tím (Wall Slam)
        this.floorImpacts = [];    // Sóng xung kích chấn động sàn (Meteor Drop)
        this.pendingShake = 0;     // Rung màn hình chờ kích hoạt
    }

    getReach(ball) {
        return ball.r * 1.65;
    }

    canClash() {
        return true;
    }

    reset() {
        this.flipRipples = [];
        this.gravitySparks = [];
        this.damagePopups = [];
        this.cosmicDust = [];
        this.ceilingCracks = [];
        this.floorImpacts = [];
        this.pendingShake = 0;
    }

    /**
     * Kích hoạt hiệu ứng va đập trần (Wall Slam)
     */
    triggerCeilingSlam(x, y, dmg, vy) {
        // 1. Tạo chùm vết nứt trần phát sáng neon tím
        const branches = 3 + Math.floor(Math.random() * 2);
        const segments = [];
        for (let b = 0; b < branches; b++) {
            let curX = x;
            let curY = y;
            const pts = [{ x: curX, y: curY }];
            const steps = 3 + Math.floor(Math.random() * 2);
            for (let s = 0; s < steps; s++) {
                curX += (Math.random() - 0.5) * 22;
                curY += 6 + Math.random() * 8;
                pts.push({ x: curX, y: curY });
            }
            segments.push(pts);
        }

        this.ceilingCracks.push({
            x,
            y,
            segments,
            life: 1.0
        });

        // 2. Tia lửa năng lượng tím/cyan bắn rơi xuống từ trần
        for (let i = 0; i < 9; i++) {
            const ang = Math.PI * 0.2 + Math.random() * Math.PI * 0.6; // Hướng xuống
            const spd = 2.5 + Math.random() * 5.0;
            this.gravitySparks.push({
                x: x + (Math.random() - 0.5) * 16,
                y: y + 2,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                color: Math.random() > 0.4 ? '#c084fc' : '#38bdf8',
                life: 1.0,
                size: 2.0 + Math.random() * 2.2
            });
        }

        // 3. Số sát thương bay ra dưới trần
        this.damagePopups.push({
            x: x,
            y: y + 26,
            text: `-${dmg}`,
            color: '#c084fc',
            life: 1.0
        });

        this.pendingShake = Math.max(this.pendingShake, 4 + dmg * 2);
    }

    /**
     * Kích hoạt hiệu ứng cú rơi thịch thiên thạch đập đất (Meteor Drop / Floor Impact)
     */
    triggerFloorImpact(x, y, dmg, ballR) {
        // 1. Sóng xung kích chấn động hình elip trên sàn đấu
        this.floorImpacts.push({
            x,
            y,
            r: 8,
            maxR: (ballR || 18) * 3.4,
            life: 1.0,
            dmg
        });

        // 2. Mảnh vỡ năng lượng tím-cyan văng vút lên sàn đấu
        for (let i = 0; i < 14; i++) {
            const ang = -Math.PI * 0.12 - Math.random() * Math.PI * 0.76; // Hướng bung lên
            const spd = 3.5 + Math.random() * 6.5;
            this.gravitySparks.push({
                x: x + (Math.random() - 0.5) * 24,
                y: y - 2,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                color: Math.random() > 0.4 ? '#c084fc' : '#38bdf8',
                life: 1.1,
                size: 2.2 + Math.random() * 2.6
            });
        }

        // 3. Popup số damage dứt điểm nổi bật
        this.damagePopups.push({
            x: x,
            y: y - 32,
            text: `-${dmg} SLAM!`,
            color: '#c084fc',
            life: 1.2
        });

        this.pendingShake = Math.max(this.pendingShake, 8);
    }

    /**
     * Kiểm tra đòn đánh khi chạm mục tiêu (bóng chính hoặc phân thân)
     */
    checkAttack(attacker, defender, physics, onDamage) {
        if (attacker.cd > 0) return;

        const totalReach = this.getReach(attacker);
        const iconX = attacker.x + Math.cos(attacker.angle) * totalReach;
        const iconY = attacker.y + Math.sin(attacker.angle) * totalReach;
        const reach = defender.r + 14;

        const dist = Math.hypot(iconX - defender.x, iconY - defender.y);
        if (dist < reach) {
            const dmg = physics.cfg.dmg || 1;
            defender.hp = Math.max(0, defender.hp - dmg);
            attacker.cd = this.cd;

            // Kích hoạt / gia hạn Nghịch Trọng Lực:
            defender.gravMul = -1;
            defender.flipTimer = 3.5; // Duy trì 3.5 giây
            defender.ceilingSlamCd = 0;
            defender.isMeteorDrop = false;

            // Đẩy nhẹ hướng lên để kích hoạt cú vọt ngược trần ngay tức thì
            defender.vy = Math.min(defender.vy, -7.0);

            // Nếu defender là phân thân: đánh dấu mất máu
            if (defender.index !== undefined) {
                defender.damageTaken = (defender.damageTaken || 0) + dmg;
                defender.damagedCd = 0.25;
                if (defender.hp <= 0) defender.life = 0;
            }

            // Âm thanh quét tần số đảo chiều trọng lực
            soundManager.playGravityInvert(physics.cfg.sound);

            // 1. Gợn sáng lật ngang qua thân địch (Polarity flip ripple)
            this.flipRipples.push({
                x: defender.x,
                y: defender.y,
                r: defender.r,
                maxR: defender.r * 2.4,
                angle: attacker.angle,
                life: 1.0
            });

            // 2. Tia sáng năng lượng tím/cyan bắn ra
            for (let i = 0; i < 14; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 2.5 + Math.random() * 5.0;
                this.gravitySparks.push({
                    x: iconX,
                    y: iconY,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd,
                    color: Math.random() > 0.4 ? '#c084fc' : '#38bdf8',
                    life: 1.0,
                    size: 2.2 + Math.random() * 2
                });
            }

            // 3. Số sát thương bay lên
            this.damagePopups.push({
                x: defender.x,
                y: defender.y - defender.r - 8,
                text: `-${dmg}`,
                color: '#c084fc',
                life: 1.0
            });

            // Gọi onDamage với hiệu ứng đảo trọng lực (phân thân không slow-motion)
            if (onDamage) {
                if (defender.index !== undefined) {
                    onDamage(0, 0, { type: 'gravity_invert', x: iconX, y: iconY });
                } else {
                    onDamage(35, 180, { type: 'gravity_invert', x: iconX, y: iconY });
                }
            }
        }
    }

    /**
     * Vẽ biểu tượng vòng tròn hai mũi tên xoay ngược nhau lơ lửng cạnh bóng chủ
     */
    draw(ctx, ball, renderer) {
        const totalReach = this.getReach(ball);
        const iconX = ball.x + Math.cos(ball.angle) * totalReach;
        const iconY = ball.y + Math.sin(ball.angle) * totalReach;
        const now = performance.now() * 0.003;

        ctx.save();

        // 1. Dây nối năng lượng mờ nối từ tâm bóng ra biểu tượng lơ lửng
        ctx.beginPath();
        ctx.moveTo(ball.x + Math.cos(ball.angle) * (ball.r * 0.8), ball.y + Math.sin(ball.angle) * (ball.r * 0.8));
        ctx.lineTo(iconX, iconY);
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.4)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([3, 3]);
        ctx.lineDashOffset = -now * 15;
        ctx.stroke();
        ctx.setLineDash([]);

        // 2. Vầng hào quang phát sáng nhẹ, sáng bừng lên khi sẵn sàng ra đòn
        const readyGlow = ball.cd <= 0 ? 1.0 : 0.45;
        const pulse = 0.85 + Math.sin(now * 4) * 0.15;
        const auraR = 15 * pulse;

        const grad = ctx.createRadialGradient(iconX, iconY, 2, iconX, iconY, auraR * 1.5);
        grad.addColorStop(0, `rgba(216, 180, 254, ${0.85 * readyGlow})`);
        grad.addColorStop(0.5, `rgba(168, 85, 247, ${0.45 * readyGlow})`);
        grad.addColorStop(1, 'rgba(168, 85, 247, 0)');

        ctx.beginPath();
        ctx.arc(iconX, iconY, auraR * 1.5, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        // 3. Vòng tròn nền biểu tượng đảo chiều
        ctx.translate(iconX, iconY);
        const spinAngle = now * 1.8;
        ctx.rotate(spinAngle);

        const iconR = 10;
        ctx.beginPath();
        ctx.arc(0, 0, iconR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(26, 10, 46, 0.88)';
        ctx.fill();
        ctx.strokeStyle = readyGlow > 0.8 ? '#e9d5ff' : '#c084fc';
        ctx.lineWidth = 1.6;
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = readyGlow > 0.8 ? 10 : 5;
        ctx.stroke();

        // 4. Hai mũi tên cong xoay ngược chiều nhau (Inversion / Recycle symbol)
        this.drawCurvedArrow(ctx, iconR * 0.72, 0, Math.PI * 0.82, '#38bdf8');
        this.drawCurvedArrow(ctx, iconR * 0.72, Math.PI, Math.PI * 1.82, '#c084fc');

        // 5. Điểm nhân cực trọng lực ở giữa
        ctx.beginPath();
        ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 6;
        ctx.fill();

        ctx.restore();
    }

    /**
     * Vẽ một mũi tên cong dạng cung tròn kèm đầu nhọn
     */
    drawCurvedArrow(ctx, radius, startAngle, endAngle, color) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.shadowColor = color;
        ctx.shadowBlur = 4;

        // Cung tròn cong
        ctx.beginPath();
        ctx.arc(0, 0, radius, startAngle, endAngle, false);
        ctx.stroke();

        // Đầu mũi tên ở cuối cung
        const tipX = Math.cos(endAngle) * radius;
        const tipY = Math.sin(endAngle) * radius;
        const tangent = endAngle + Math.PI / 2;

        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(
            tipX - Math.cos(tangent - 0.55) * 4.5,
            tipY - Math.sin(tangent - 0.55) * 4.5
        );
        ctx.lineTo(
            tipX - Math.cos(tangent + 0.55) * 4.5,
            tipY - Math.sin(tangent + 0.55) * 4.5
        );
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    /**
     * Vẽ hiệu ứng diễn hoạt toàn cục (Global particle & status effects)
     */
    drawEffects(ctx, renderer) {
        if (this.pendingShake > 0) {
            if (renderer && renderer.triggerShake) {
                renderer.triggerShake(this.pendingShake);
            }
            this.pendingShake = 0;
        }

        const balls = [];
        if (renderer.balls) {
            for (const b of renderer.balls) {
                balls.push(b);
                if (b.cloneData && Array.isArray(b.cloneData.clones)) {
                    for (const c of b.cloneData.clones) {
                        balls.push(c);
                    }
                }
            }
        }
        const now = performance.now() * 0.003;

        // ====================================================================
        // A. VẼ HIỆU ỨNG ĐANG BỊ ĐẢO TRỌNG LỰC TRÊN CÁC BÓNG (STATUS EFFECT)
        // ====================================================================
        for (const b of balls) {
            // Kiểm tra bóng chính hoặc phân thân có hiệu ứng flipTimer hoặc đang lao thiên thạch
            const isFlipped = (b.flipTimer > 0) || (b.gravMul !== undefined && b.gravMul < 0.95) || b.isMeteorDrop;
            if (!isFlipped) continue;

            const timer = b.flipTimer || 0;
            // Độ mờ khi trả về ở 0.6s cuối
            const alpha = timer > 0.6 ? 1.0 : Math.max(0.2, timer / 0.6);

            ctx.save();
            ctx.globalAlpha = b.isMeteorDrop ? 1.0 : alpha;

            // 1. Vòng trường năng lượng phản trọng lực ôm quanh thân
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r + 6, 0, Math.PI * 2);
            ctx.strokeStyle = b.isMeteorDrop ? 'rgba(192, 132, 252, 0.85)' : 'rgba(192, 132, 252, 0.55)';
            ctx.lineWidth = b.isMeteorDrop ? 2.0 : 1.6;
            ctx.setLineDash([4, 4]);
            ctx.lineDashOffset = -now * (b.isMeteorDrop ? 40 : 22);
            ctx.shadowColor = '#c084fc';
            ctx.shadowBlur = 8;
            ctx.stroke();
            ctx.setLineDash([]);

            // 2. DÀN MŨI TÊN VECTOR ĐỘNG NĂNG ĐA TẦNG (KINETIC CHEVRON STREAMS)
            // Hiển thị trực quan hướng lực hút: lướt lên khi bị đảo, lướt dồn dập xuống khi bị nện xuống sàn
            const isDown = b.isMeteorDrop || (b.gravMul > 1.2);
            const streamDir = isDown ? 1 : -1; // 1 = rơi xuống, -1 = bay lên
            const streamSpeed = isDown ? 65 : 28;
            const primaryColor = isDown ? '#c084fc' : '#38bdf8';
            const accentColor = isDown ? '#ffffff' : '#a855f7';
            const arrowSize = isDown ? 18 : 14; // To rõ ràng (trước là 4.5 - 5.5px)

            // 3 cột mũi tên chevron (Trái, Giữa, Phải) trượt theo dòng trọng trường
            const colOffsets = [-b.r - 16, 0, b.r + 16];
            const numPerCol = isDown ? 4 : 3;
            const colSpacing = isDown ? 26 : 28;
            const animPhase = (now * streamSpeed) % colSpacing;

            for (let c = 0; c < colOffsets.length; c++) {
                const colX = b.x + colOffsets[c];
                const phaseShift = (c % 2 === 0 ? 0 : colSpacing * 0.5);
                const colPhase = (animPhase + phaseShift) % colSpacing;

                for (let k = -1; k <= numPerCol; k++) {
                    const progress = (k * colSpacing + colPhase) / (numPerCol * colSpacing);
                    if (progress < 0 || progress > 1) continue;

                    const startY = isDown ? (b.y - b.r * 2.2) : (b.y + b.r * 2.2);
                    const totalDist = isDown ? (b.r * 4.4) : (-b.r * 4.4);
                    const arrowY = startY + progress * totalDist;

                    const edgeFade = Math.sin(progress * Math.PI);
                    const arrowAlpha = alpha * edgeFade * (isDown ? 0.95 : 0.85);
                    const arrowColor = (k + c) % 2 === 0 ? primaryColor : accentColor;

                    this.drawChevron(ctx, colX, arrowY, arrowSize, streamDir, arrowColor, arrowAlpha, false);
                }
            }

            // Mũi tên dẫn hướng lớn đặc biệt phía trước quả bóng (Leader Chevron)
            const leaderY = isDown ? (b.y + b.r + 20) : (b.y - b.r - 20);
            const leaderPulse = 0.9 + Math.sin(now * 14) * 0.12;
            this.drawChevron(ctx, b.x, leaderY, arrowSize * 1.35 * leaderPulse, streamDir, isDown ? '#ffffff' : '#38bdf8', alpha * 0.95, true);

            // 3. TIA XÉ GIÓ ÁP SUẤT SIÊU THANH (HYPERSONIC FLUX SPEEDLINES)
            const numLines = isDown ? 6 : 4;
            for (let l = 0; l < numLines; l++) {
                const lineX = b.x + (l - (numLines - 1) / 2) * (b.r * 0.65);
                const linePhase = ((now * streamSpeed * 1.8 + l * 29) % 60) / 60;
                const lineAlpha = Math.sin(linePhase * Math.PI) * (isDown ? 0.85 : 0.55) * alpha;

                const lineStartY = isDown
                    ? (b.y - b.r * 2.2 + linePhase * b.r * 3.5)
                    : (b.y + b.r * 2.2 - linePhase * b.r * 3.5);
                const lineLen = isDown ? (28 + (l % 3) * 16) : (18 + (l % 2) * 12);
                const lineEndY = lineStartY + lineLen * streamDir;

                ctx.save();
                ctx.globalAlpha = lineAlpha;
                ctx.beginPath();
                ctx.moveTo(lineX, lineStartY);
                ctx.lineTo(lineX, lineEndY);
                ctx.strokeStyle = (l % 2 === 0) ? '#ffffff' : primaryColor;
                ctx.lineWidth = isDown ? 2.2 : 1.6;
                ctx.shadowColor = primaryColor;
                ctx.shadowBlur = 8;
                ctx.stroke();
                ctx.restore();
            }

            // 4. MÀNG XUNG KÍCH NÉN KHÍ ĐỘNG HỌC Ở MŨI BÓNG KHI LAO XUỐNG (BOW SHOCKWAVE CREST)
            if (isDown) {
                ctx.save();
                ctx.globalAlpha = alpha * 0.92;
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r + 3, Math.PI * 0.18, Math.PI * 0.82, false);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2.2;
                ctx.shadowColor = '#c084fc';
                ctx.shadowBlur = 10;
                ctx.stroke();

                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r + 7, Math.PI * 0.22, Math.PI * 0.78, false);
                ctx.strokeStyle = 'rgba(192, 132, 252, 0.7)';
                ctx.lineWidth = 1.4;
                ctx.stroke();
                ctx.restore();
            }

            // 5. NẾU ĐANG Ở GIAI ĐOẠN LƠ LỬNG (0.6s -> 0.3s): VÒNG TỪ TRƯỜNG CO THẮT NÉN NĂNG LƯỢNG
            if (timer > 0.3 && timer <= 0.6) {
                const implodeT = (0.6 - timer) / 0.3; // 0 -> 1
                const shrinkR = (b.r + 22) * (1 - implodeT * 0.45);
                ctx.save();
                ctx.globalAlpha = Math.sin(implodeT * Math.PI) * 0.85;
                ctx.beginPath();
                ctx.arc(b.x, b.y, shrinkR, 0, Math.PI * 2);
                ctx.strokeStyle = '#c084fc';
                ctx.lineWidth = 1.8;
                ctx.setLineDash([3, 3]);
                ctx.lineDashOffset = -now * 30;
                ctx.shadowColor = '#38bdf8';
                ctx.shadowBlur = 8;
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.restore();
            }

            // 6. Bụi lượng tử vũ trụ bay ngược lên trần khi đang bị nghịch trọng lực
            if (!isDown && Math.random() < 0.35) {
                this.cosmicDust.push({
                    x: b.x + (Math.random() - 0.5) * (b.r * 1.6),
                    y: b.y + (Math.random() - 0.5) * (b.r * 0.8),
                    vy: -2.5 - Math.random() * 2.5,
                    vx: (Math.random() - 0.5) * 0.8,
                    life: 1.0,
                    size: 1.5 + Math.random() * 2.0,
                    color: Math.random() > 0.5 ? '#e9d5ff' : '#38bdf8'
                });
            }

            ctx.restore();
        }

        // ====================================================================
        // B. GỢN SÁNG LẬT NGANG QUA THÂN ĐỊCH (POLARITY FLIP WAVE - 0.0s)
        // ====================================================================
        for (let i = this.flipRipples.length - 1; i >= 0; i--) {
            const rip = this.flipRipples[i];
            rip.life -= 0.055;
            if (rip.life <= 0) {
                this.flipRipples.splice(i, 1);
                continue;
            }

            const prog = 1 - rip.life;
            const currentR = rip.r + (rip.maxR - rip.r) * Math.sin(prog * Math.PI * 0.5);

            ctx.save();
            ctx.translate(rip.x, rip.y);
            ctx.globalAlpha = Math.max(0, rip.life);

            // Gợn sóng lật elip trải ngang qua thân bóng
            ctx.beginPath();
            ctx.ellipse(0, 0, currentR * 1.35, currentR * 0.45, 0, 0, Math.PI * 2);
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 2.8 * rip.life;
            ctx.shadowColor = '#e9d5ff';
            ctx.shadowBlur = 12;
            ctx.stroke();

            // Đường cắt đảo cực ngang qua tâm
            ctx.beginPath();
            ctx.moveTo(-currentR * 1.45, 0);
            ctx.lineTo(currentR * 1.45, 0);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.8 * rip.life;
            ctx.stroke();

            ctx.restore();
        }

        // ====================================================================
        // C. TIA SÁNG BẬT NẢY PHẢN TRỌNG LỰC (GRAVITY SPARKS)
        // ====================================================================
        for (let i = this.gravitySparks.length - 1; i >= 0; i--) {
            const sp = this.gravitySparks[i];
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.life -= 0.045;
            if (sp.life <= 0) {
                this.gravitySparks.splice(i, 1);
                continue;
            }

            ctx.save();
            ctx.globalAlpha = Math.max(0, sp.life);
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.size * sp.life, 0, Math.PI * 2);
            ctx.fillStyle = sp.color;
            ctx.shadowColor = sp.color;
            ctx.shadowBlur = 8;
            ctx.fill();
            ctx.restore();
        }

        // ====================================================================
        // D. BỤI VŨ TRỤ BAY NGƯỢC LÊN TRẦN (COSMIC DUST)
        // ====================================================================
        for (let i = this.cosmicDust.length - 1; i >= 0; i--) {
            const dust = this.cosmicDust[i];
            dust.x += dust.vx;
            dust.y += dust.vy;
            dust.life -= 0.038;
            if (dust.life <= 0 || dust.y < 0) {
                this.cosmicDust.splice(i, 1);
                continue;
            }

            ctx.save();
            ctx.globalAlpha = Math.max(0, dust.life * 0.75);
            ctx.beginPath();
            ctx.arc(dust.x, dust.y, dust.size * dust.life, 0, Math.PI * 2);
            ctx.fillStyle = dust.color;
            ctx.shadowColor = dust.color;
            ctx.shadowBlur = 6;
            ctx.fill();
            ctx.restore();
        }

        // ====================================================================
        // E. SỐ SÁT THƯƠNG BAY LÊN (DAMAGE POPUPS)
        // ====================================================================
        for (let i = this.damagePopups.length - 1; i >= 0; i--) {
            const pop = this.damagePopups[i];
            pop.y -= 0.8;
            pop.life -= 0.032;
            if (pop.life <= 0) {
                this.damagePopups.splice(i, 1);
                continue;
            }

            ctx.save();
            ctx.globalAlpha = Math.max(0, pop.life);
            ctx.font = 'bold 15px "Courier New", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = pop.color;
            ctx.shadowColor = pop.color;
            ctx.shadowBlur = 8;
            ctx.fillText(pop.text, pop.x, pop.y);
            ctx.restore();
        }

        // ====================================================================
        // F. VẾT NỨT TRẦN (WALL SLAM CEILING CRACKS - Ý TƯỞNG 1)
        // ====================================================================
        for (let i = this.ceilingCracks.length - 1; i >= 0; i--) {
            const crack = this.ceilingCracks[i];
            crack.life -= 0.032;
            if (crack.life <= 0) {
                this.ceilingCracks.splice(i, 1);
                continue;
            }

            ctx.save();
            ctx.globalAlpha = Math.max(0, crack.life);
            ctx.shadowColor = '#c084fc';
            ctx.shadowBlur = 10;
            ctx.lineWidth = 1.8 * crack.life;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            for (const pts of crack.segments) {
                if (pts.length < 2) continue;
                ctx.beginPath();
                ctx.moveTo(pts[0].x, pts[0].y);
                for (let p = 1; p < pts.length; p++) {
                    ctx.lineTo(pts[p].x, pts[p].y);
                }
                ctx.strokeStyle = '#c084fc';
                ctx.stroke();

                // Lõi trắng sắc nét ở điểm va đập trần
                ctx.beginPath();
                ctx.moveTo(pts[0].x, pts[0].y);
                ctx.lineTo(pts[1].x, pts[1].y);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.2 * crack.life;
                ctx.stroke();
            }
            ctx.restore();
        }

        // ====================================================================
        // G. SÓNG XUNG KÍCH CHẤN ĐỘNG SÀN (METEOR DROP FLOOR IMPACTS - Ý TƯỞNG 3)
        // ====================================================================
        for (let i = this.floorImpacts.length - 1; i >= 0; i--) {
            const imp = this.floorImpacts[i];
            imp.life -= 0.038;
            if (imp.life <= 0) {
                this.floorImpacts.splice(i, 1);
                continue;
            }

            const prog = 1 - imp.life;
            const currentR = imp.r + (imp.maxR - imp.r) * Math.sin(prog * Math.PI * 0.5);

            ctx.save();
            ctx.globalAlpha = Math.max(0, imp.life);

            // Vòng sóng chính phẳng dẹt lan tỏa trên mặt sàn (Tím neon phối trắng bạc sang trọng)
            ctx.beginPath();
            ctx.ellipse(imp.x, imp.y - 2, currentR * 1.5, currentR * 0.32, 0, 0, Math.PI * 2);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.2 * imp.life;
            ctx.shadowColor = '#c084fc';
            ctx.shadowBlur = 12;
            ctx.stroke();

            // Vòng sóng phụ màu tím phản trọng lực
            ctx.beginPath();
            ctx.ellipse(imp.x, imp.y - 2, currentR * 1.15, currentR * 0.24, 0, 0, Math.PI * 2);
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 2.8 * imp.life;
            ctx.shadowColor = '#c084fc';
            ctx.shadowBlur = 8;
            ctx.stroke();

            ctx.restore();
        }
    }

    /**
     * Vẽ một mũi tên neon nhỏ chỉ thẳng LÊN
     */
    drawUpwardArrow(ctx, x, y, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 6;
        ctx.lineWidth = 1.8;

        // Thân mũi tên
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.lineTo(0, -3);
        ctx.stroke();

        // Đầu mũi tên chỉ lên
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(-3.5, -2);
        ctx.lineTo(3.5, -2);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    /**
     * Vẽ một mũi tên neon nhỏ chỉ thẳng XUỐNG
     */
    drawDownwardArrow(ctx, x, y, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 6;
        ctx.lineWidth = 1.8;

        // Thân mũi tên
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(0, 3);
        ctx.stroke();

        // Đầu mũi tên chỉ xuống
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.lineTo(-3.5, 2);
        ctx.lineTo(3.5, 2);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    /**
     * Vẽ mũi tên chevron vector đậm nét, phát sáng rực rỡ, to rõ ràng từ xa
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x
     * @param {number} y
     * @param {number} size
     * @param {number} dir -1: hướng lên trần, 1: hướng xuống sàn
     * @param {string} color
     * @param {number} alpha
     * @param {boolean} isLeader Mũi tên dẫn hướng lớn đặc biệt
     */
    drawChevron(ctx, x, y, size, dir, color, alpha = 1.0, isLeader = false) {
        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = Math.max(0, Math.min(1.0, alpha));

        const w = size * 0.95;
        const tipY = (size * 0.65) * dir;
        const baseY = -(size * 0.42) * dir;
        const notchY = -(size * 0.12) * dir;

        // 1. Thân mũi tên đổ bóng phát quang mờ
        ctx.beginPath();
        ctx.moveTo(0, tipY);
        ctx.lineTo(w, baseY);
        ctx.lineTo(w * 0.72, baseY - 3 * dir);
        ctx.lineTo(0, notchY);
        ctx.lineTo(-w * 0.72, baseY - 3 * dir);
        ctx.lineTo(-w, baseY);
        ctx.closePath();

        ctx.fillStyle = color;
        ctx.globalAlpha = Math.min(1.0, alpha * 0.32);
        ctx.fill();

        // 2. Viền ngoài phát sáng neon nổi bật, nét dày rõ ràng
        ctx.globalAlpha = Math.max(0, Math.min(1.0, alpha));
        ctx.strokeStyle = color;
        ctx.lineWidth = isLeader ? 3.2 : 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = color;
        ctx.shadowBlur = isLeader ? 14 : 10;
        ctx.stroke();

        // 3. Đường lõi trắng phản quang cực sáng ở sống mũi tên
        ctx.beginPath();
        ctx.moveTo(-w * 0.6, baseY + (notchY - baseY) * 0.5);
        ctx.lineTo(0, notchY + (tipY - notchY) * 0.65);
        ctx.lineTo(w * 0.6, baseY + (notchY - baseY) * 0.5);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 5;
        ctx.stroke();

        ctx.restore();
    }
}
