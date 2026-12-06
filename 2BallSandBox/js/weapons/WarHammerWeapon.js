import { BaseWeapon } from './BaseWeapon.js';
import { soundManager } from '../audio/SoundManager.js';

/**
 * Vũ khí: Búa Chiến / Búa Tạ Chiến Thần (Style 11)
 * 1. Hình dáng cây búa:
 *    - Đầu búa: một khối chữ nhật to, nặng màu thép xám sẫm (#334155 / #1e293b), mặt trên sáng bắt sáng (#94a3b8),
 *      viền có chấm đinh tán (ri-vê) kim loại khối vuông - phong cách Minecraft.
 *    - Mặt đập: phẳng, vát cạnh rõ ràng, nhìn là thấy chỗ giáng xuống uy lực.
 *    - Cán búa: thanh gỗ nâu (#78350f) có đoạn quấn grip sẫm màu (#18181b), cán dài để đầu búa văng xa tâm bóng.
 *    - Tư thế: búa xoay quanh bóng như kiếm nhưng chậm và nặng hơn (spinMult: 0.72) - cảm giác ì, có đà quán tính.
 *    - Điểm nhấn: khi sắp giáng, đầu búa ánh lên vệt sáng trắng ở mặt đập (nạp lực / charge).
 * 2. Hiệu ứng chiến đấu theo 3 nhịp:
 *    - Nhịp 1: Lấy đà (Anticipation) - Búa khựng lại một nhịp ngắn rồi bổ tới, vệt sáng nạp lực bừng lên.
 *    - Nhịp 2: PHANG trúng địch - Lực cực mạnh (34-38 px/frame) tống bóng địch vọt đi, nảy bùm bùm khắp tường.
 *      Rung màn hình (Screen Shake) + bùng va chạm (tia sao + vạch tốc độ comic + cụm khói bụi xám) + búa giật ngược (recoil).
 *      Âm thanh "BÙM" trầm đục ở đầu + đuôi "keng" kim loại ngân ngắn.
 *    - Nhịp 3: Địch bay có vệt motion blur kéo dài, xoáy loạng choạng (dizzySpin) vài nhịp nảy khắp tường.
 */
export class WarHammerWeapon extends BaseWeapon {
    constructor() {
        super({
            id: 'war_hammer',
            name: 'Búa Chiến',
            style: 11,
            styleName: 'Style 11: Búa Chiến',
            styleTagClass: 'style-hammer',
            previewClass: 'hammer-preview',
            imgClass: 'hammer-img',
            iconType: 'img',
            iconSrc: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0OCA0OCIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ij4KICA8ZGVmcz4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0iaEhlYWQiIHgxPSIwIiB5MT0iMCIgeDI9IjEiIHkyPSIxIj4KICAgICAgPHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzk0YTNiOCIvPgogICAgICA8c3RvcCBvZmZzZXQ9IjUwJSIgc3RvcC1jb2xvcj0iIzQ3NTU2OSIvPgogICAgICA8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiMxZTI5M2IiLz4KICAgIDwvbGluZWFyR3JhZGllbnQ+CiAgICA8bGluZWFyR3JhZGllbnQgaWQ9ImhIYW5kbGUiIHgxPSIwIiB5MT0iMCIgeDI9IjEiIHkyPSIxIj4KICAgICAgPHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iI2I0NTMwOSIvPgogICAgICA8c3RvcCBvZmZzZXQ9IjYwJSIgc3RvcC1jb2xvcj0iIzc4MzUwZiIvPgogICAgICA8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiM0NTFhMDMiLz4KICAgIDwvbGluZWFyR3JhZGllbnQ+CiAgICA8ZmlsdGVyIGlkPSJoR2xvdyIgeD0iLTIwJSIgeT0iLTIwJSIgd2lkdGg9IjE0MCUiIGhlaWdodD0iMTQwJSI+CiAgICAgIDxmZUdhdXNzaWFuQmx1ciBzdGREZXZpYXRpb249IjEuNSIgcmVzdWx0PSJibHVyIi8+CiAgICAgIDxmZU1lcmdlPgogICAgICAgIDxmZU1lcmdlTm9kZSBpbj0iYmx1ciIvPgogICAgICAgIDxmZU1lcmdlTm9kZSBpbj0iU291cmNlR3JhcGhpYyIvPgogICAgICA8L2ZlTWVyZ2U+CiAgICA8L2ZpbHRlcj4KICA8L2RlZnM+CiAgPGNpcmNsZSBjeD0iMjQiIGN5PSIyNCIgcj0iMjIiIGZpbGw9IiMwZjE3MmEiIHN0cm9rZT0iIzQ3NTU2OSIgc3Ryb2tlLXdpZHRoPSIxLjgiLz4KICA8bGluZSB4MT0iMTMiIHkxPSIzNSIgeDI9IjMxIiB5Mj0iMTciIHN0cm9rZT0idXJsKCNoSGFuZGxlKSIgc3Ryb2tlLXdpZHRoPSI0LjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPgogIDxsaW5lIHgxPSIxNCIgeTE9IjM0IiB4Mj0iMjAiIHkyPSIyOCIgc3Ryb2tlPSIjMTgxODFiIiBzdHJva2Utd2lkdGg9IjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPgogIDxyZWN0IHg9IjI5IiB5PSIxNSIgd2lkdGg9IjQiIGhlaWdodD0iNCIgZmlsbD0iIzk0YTNiOCIgdHJhbnNmb3JtPSJyb3RhdGUoLTQ1IDMxIDE3KSIvPgogIDxnIHRyYW5zZm9ybT0icm90YXRlKC00NSAzMyAxNSkiPgogICAgPHJlY3QgeD0iMjMiIHk9IjkiIHdpZHRoPSIyMCIgaGVpZ2h0PSIxMiIgcng9IjIiIGZpbGw9InVybCgjaEhlYWQpIiBzdHJva2U9IiMwZjE3MmEiIHN0cm9rZS13aWR0aD0iMSIvPgogICAgPHJlY3QgeD0iNDEiIHk9IjEwIiB3aWR0aD0iMi41IiBoZWlnaHQ9IjEwIiByeD0iMC41IiBmaWxsPSIjZjhmYWZjIiBmaWx0ZXI9InVybCgjaEdsb3cpIi8+CiAgICA8Y2lyY2xlIGN4PSIyNiIgY3k9IjEyIiByPSIxLjEiIGZpbGw9IiNmMWY1ZjkiLz4KICAgIDxjaXJjbGUgY3g9IjI2IiBjeT0iMTgiIHI9IjEuMSIgZmlsbD0iI2YxZjVmOSIvPgogICAgPGNpcmNsZSBjeD0iMzgiIGN5PSIxMiIgcj0iMS4xIiBmaWxsPSIjZjFmNWY5Ii8+CiAgICA8Y2lyY2xlIGN4PSIzOCIgY3k9IjE4IiByPSIxLjEiIGZpbGw9IiNmMWY1ZjkiLz4KICA8L2c+CiAgPHBhdGggZD0iTTQwIDcgTDQxLjUgMTIgTDQ2IDEzIEw0MiAxNiBMNDMuNSAyMSBMMzkgMTggTDM1LjUgMjEgTDM3IDE2IEwzMyAxMyBMMzcuNSAxMiBaIiBmaWxsPSIjZmJiZjI0IiBvcGFjaXR5PSIwLjg1Ii8+Cjwvc3ZnPg==',
            cd: 18,
            spinMult: 0.72
        });

        // Hạt hiệu ứng tác chiến
        this.starbursts = [];
        this.speedLines = [];
        this.dustPuffs = [];
        this.shockwaves = [];
    }

    getReach(ball) {
        const shaftLen = Math.max(70, ball.r * 2.3);
        const headH = Math.max(38, ball.r * 1.25);
        return ball.r * 0.75 + shaftLen + headH * 0.5 + 8;
    }

    getSegment(ball) {
        const gripOffset = ball.r * 0.75;
        const totalReach = this.getReach(ball);
        const cos = Math.cos(ball.angle);
        const sin = Math.sin(ball.angle);
        return {
            x1: ball.x + cos * gripOffset,
            y1: ball.y + sin * gripOffset,
            x2: ball.x + cos * totalReach,
            y2: ball.y + sin * totalReach
        };
    }

    getClashRecoil() {
        return 15.0; // Búa chiến đập văng cực mạnh khi đụng vũ khí
    }

    getDislodgeInflicted() {
        return 24.0; // Đập bung mạnh vũ khí đối phương khỏi chuôi cầm
    }

    onClash(ball, otherBall) {
        ball.dislodgeDist = Math.max(ball.dislodgeDist || 0, 8); // Búa dội nhẹ
        otherBall.dislodgeDist = Math.max(otherBall.dislodgeDist || 0, 24);
        otherBall.dislodgeTimer = 0;
    }

    /**
     * Cập nhật chuyển động xoay búa:
     * - Trọng lượng ì: quay đầm tay (spinMult: 0.75).
     * - Nạp lực chớp sáng mặt đập khi áp sát bóng địch mà không làm khựng hay đơ game.
     */
    updateAngle(ball, dt, config, balls) {
        // Xử lý giật lùi (recoil) sau cú đập mạnh
        if (ball.hammerRecoil && ball.hammerRecoil > 0) {
            ball.hammerRecoil -= dt * 60;
            if (ball.hammerRecoil <= 0) ball.hammerRecoil = 0;
        }

        // Tìm bóng đối thủ để kích hoạt vệt sáng nạp lực trên mặt đập
        const other = balls ? balls.find(b => b !== ball) : null;
        if (other) {
            const dx = other.x - ball.x;
            const dy = other.y - ball.y;
            const dist = Math.hypot(dx, dy);
            const reach = this.getReach(ball) + other.r;

            if (dist < reach + 30) {
                ball.hammerCharge = Math.min(1.0, (ball.hammerCharge || 0) + 0.15);
            } else {
                ball.hammerCharge = Math.max(0, (ball.hammerCharge || 0) - 0.08);
            }
        }

        // Búa xoay đều đặn, mượt mà 60 FPS theo quán tính đầm
        const spinSpeed = config.spin * this.spinMult * ball.spinDir;
        ball.angle += spinSpeed * dt;
    }

    /**
     * Đập trúng địch:
     * - Không đứng hình (Zero hit-stop freeze) để trải nghiệm luôn mượt mà.
     * - Lực vừa phải (18-24 px/frame) kết hợp góc ngẫu nhiên.
     * - Kích hoạt cơ chế "lẩy lẩy vài lần" (3-5 lần) ngẫu nhiên không đoán trước được.
     */
    checkAttack(attacker, defender, physics, onDamage) {
        if (attacker.cd > 0) return;

        const seg = this.getSegment(attacker);
        const distToSegment = physics.distToSegment(defender.x, defender.y, seg.x1, seg.y1, seg.x2, seg.y2);
        const hitRadius = defender.r + 22;

        if (distToSegment < hitRadius) {
            // 1. Sát thương điều chỉnh thành 2 máu mỗi khi đập trúng kẻ địch
            const dmg = 2.0;
            defender.hp -= dmg;
            attacker.cd = this.cd;

            // 2. Lực văng cực mạnh (gấp 3 lần: 56 - 68 px/frame)
            const launchForce = 56 + Math.random() * 12;
            const randomJitter = (Math.random() - 0.5) * 0.75;
            const swingAngle = Math.atan2(defender.y - seg.y2, defender.x - seg.x2) + randomJitter;
            defender.vx = Math.cos(swingAngle) * launchForce;
            defender.vy = Math.sin(swingAngle) * launchForce;

            // 3. Kích hoạt hiệu ứng "lẩy lẩy vài lần" (4 đến 6 lần nảy điên cuồng khắp tường)
            defender.hammerBounces = 4 + Math.floor(Math.random() * 3);
            defender.hammerLaunched = 60;
            defender.dizzySpin = (attacker.spinDir > 0 ? 1 : -1) * (0.55 + Math.random() * 0.35);
            defender.hammerSmashTrail = [];

            // 4. Búa giật dội lại sau cú phang cực mạnh
            attacker.angle -= attacker.spinDir * 0.35;
            attacker.hammerRecoil = 8;
            attacker.hammerCharge = 0;

            // 5. Âm thanh búa nện uy lực (Safe execution)
            this.playHammerSound(physics.cfg.sound);

            // 6. Hiệu ứng va chạm (sao, vạch comic, khói bụi)
            this.spawnSmashEffects(seg.x2, seg.y2, swingAngle);

            // 7. Rung màn hình mạnh tương xứng lực nện - KHÔNG ĐỨNG HÌNH
            if (onDamage) {
                onDamage(0, 0, {
                    type: 'hammer_smash',
                    shake: 15,
                    x: seg.x2,
                    y: seg.y2
                });
            }
        }
    }

    /**
     * Phát âm thanh búa đập an toàn, có sẵn Fallback Web Audio chống lỗi cache trình duyệt
     */
    playHammerSound(enabled = true) {
        if (!enabled) return;
        try {
            if (soundManager && typeof soundManager.playHammerSmash === 'function') {
                soundManager.playHammerSmash(enabled, 1.15);
                return;
            }
            if (soundManager && typeof soundManager.playHitSynth === 'function') {
                soundManager.playHitSynth(enabled);
                return;
            }
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = soundManager?.ctx || new AudioCtx();
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(145, now);
            osc.frequency.exponentialRampToValueAtTime(32, now + 0.3);
            gain.gain.setValueAtTime(0.5, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.35);
        } catch (e) {}
    }

    /**
     * Tạo chùm hiệu ứng va chạm nổ tung:
     * - Tia sáng hình sao (Starbursts)
     * - Vạch tốc độ kiểu comic (Speed lines)
     * - Cụm khói bụi xám bùng ra (Dust puffs)
     * - Vòng chấn động (Shockwave)
     */
    spawnSmashEffects(x, y, launchAngle) {
        // 1. Vòng shockwave búa nện
        this.shockwaves.push({
            x,
            y,
            r: 10,
            maxR: 90,
            life: 1.0,
            color: '#f8fafc'
        });

        // 2. Tia sáng hình sao (Starburst sparkles)
        for (let i = 0; i < 14; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 4 + Math.random() * 9;
            this.starbursts.push({
                x,
                y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                size: 3 + Math.random() * 4,
                points: Math.random() > 0.5 ? 4 : 6,
                rot: Math.random() * Math.PI,
                rotSpd: (Math.random() - 0.5) * 0.3,
                life: 1.0,
                color: Math.random() > 0.3 ? '#fef08a' : '#ffffff'
            });
        }

        // 3. Vạch tốc độ kiểu truyện tranh (Comic speed lines túa ra ngoài)
        const lineCount = 10;
        for (let i = 0; i < lineCount; i++) {
            const spread = (Math.random() - 0.5) * 1.4;
            const ang = launchAngle + spread;
            const len = 35 + Math.random() * 45;
            const dist = 12 + Math.random() * 18;
            this.speedLines.push({
                x1: x + Math.cos(ang) * dist,
                y1: y + Math.sin(ang) * dist,
                x2: x + Math.cos(ang) * (dist + len),
                y2: y + Math.sin(ang) * (dist + len),
                width: 2.2 + Math.random() * 2.5,
                life: 1.0,
                color: '#ffffff'
            });
        }

        // 4. Cụm khói xám thể tích cuộn trào (Volumetric Cartoon Impact Smoke Clouds)
        const smokeCount = 26;
        for (let i = 0; i < smokeCount; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 1.2 + Math.random() * 6.0;
            const initialR = 12 + Math.random() * 10;
            const targetR = 34 + Math.random() * 26;
            this.dustPuffs.push({
                x: x + (Math.random() - 0.5) * 20,
                y: y + (Math.random() - 0.5) * 20,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 0.85, // Bốc cuộn lên phía trên
                r: initialR,
                maxR: targetR,
                life: 1.0,
                decay: 0.022 + Math.random() * 0.009,
                shade: Math.random() > 0.4 ? 'light' : 'dark'
            });
        }
    }

    /**
     * Búa nện sàn khi tiếp đất - tỏa khói bụi nhẹ dưới chân
     */
    onBounceFloor(ball, baseVy, physics) {
        ball.vy = -baseVy;
        const boostSpeed = Math.min(24, physics.cfg.speed + Math.min(14, ball.kineticSpeedBonus || 0));
        ball.vx += (Math.random() - 0.5) * boostSpeed * 0.8;
        
        const groundY = (physics.bounds ? physics.bounds.height : 640) - ball.r;
        this.spawnGroundDust(ball.x, groundY);
    }

    spawnGroundDust(x, y) {
        for (let i = 0; i < 8; i++) {
            const spd = 2 + Math.random() * 4.5;
            const dir = Math.random() > 0.5 ? 1 : -1;
            this.dustPuffs.push({
                x: x + (Math.random() - 0.5) * 18,
                y: y - Math.random() * 5,
                vx: dir * spd,
                vy: -Math.random() * 2.0,
                r: 8 + Math.random() * 6,
                maxR: 22 + Math.random() * 10,
                life: 0.9,
                decay: 0.032,
                shade: 'light'
            });
        }
    }

    /**
     * Vẽ Búa Chiến (Minecraft / Chiến Binh Heavy Armor Style)
     */
    draw(ctx, ball, renderer) {
        ctx.save();
        ctx.translate(ball.x, ball.y);
        ctx.rotate(ball.angle);

        const shaftLen = Math.max(70, ball.r * 2.3);
        const gripOffset = ball.r * 0.75;
        const shaftW = 6.5;

        // 1. Cán búa bằng gỗ nâu sẫm, chắc nịch
        const handleGrad = ctx.createLinearGradient(gripOffset, -shaftW / 2, gripOffset, shaftW / 2);
        handleGrad.addColorStop(0, '#b45309');
        handleGrad.addColorStop(0.5, '#78350f');
        handleGrad.addColorStop(1, '#451a03');

        ctx.fillStyle = handleGrad;
        ctx.beginPath();
        ctx.roundRect(gripOffset, -shaftW / 2, shaftLen, shaftW, 2);
        ctx.fill();

        // 2. Đoạn quấn grip da sẫm màu ở tay cầm
        const gripLen = shaftLen * 0.42;
        ctx.fillStyle = '#18181b';
        ctx.fillRect(gripOffset + 4, -shaftW / 2 - 0.8, gripLen, shaftW + 1.6);

        // Vòng quấn dây grip chéo kim loại / chỉ viền
        ctx.strokeStyle = '#3f3f46';
        ctx.lineWidth = 1.5;
        for (let g = gripOffset + 10; g < gripOffset + gripLen - 4; g += 9) {
            ctx.beginPath();
            ctx.moveTo(g, -shaftW / 2 - 0.8);
            ctx.lineTo(g + 4, shaftW / 2 + 0.8);
            ctx.stroke();
        }

        // Đuôi cán búa (Pommel tròn kim loại bọc chuôi)
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(gripOffset, 0, shaftW * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.stroke();

        // 3. Đai kim loại (Ferrule) nối cán và đầu búa
        const ferruleX = gripOffset + shaftLen - 3;
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(ferruleX, -shaftW / 2 - 2, 7, shaftW + 4);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.strokeRect(ferruleX, -shaftW / 2 - 2, 7, shaftW + 4);

        // 4. Khối đầu búa (Minecraft Square Metallic Warhead)
        // Chiều dài dọc trục cán = 24px, Chiều rộng vuông góc cán (mặt đập) = 44px
        const headW = 24; // Dọc theo cán
        const headH = Math.max(40, ball.r * 1.35); // Vuông góc cán
        const headX = ferruleX + 4;
        const headY = -headH / 2;

        // Khối thép chính màu xám sẫm
        const steelGrad = ctx.createLinearGradient(headX, headY, headX + headW, headY + headH);
        steelGrad.addColorStop(0, '#64748b');
        steelGrad.addColorStop(0.35, '#334155');
        steelGrad.addColorStop(0.85, '#1e293b');
        steelGrad.addColorStop(1, '#0f172a');

        ctx.fillStyle = steelGrad;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(headX, headY, headW, headH, 3);
        ctx.fill();
        ctx.stroke();

        // Mặt trên sáng hơn để bắt sáng kim loại
        ctx.fillStyle = 'rgba(203, 213, 225, 0.45)';
        ctx.fillRect(headX + 2, headY + 2, headW - 4, 4);

        // Vát cạnh kim cương vát góc (Bevel)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(headX + 2, headY + 2, headW - 4, headH - 4);

        // 5. Mặt đập phẳng bên phía giáng đòn (phía quay tới của búa)
        const isForwardSide = ball.spinDir > 0;
        const strikeSideY = isForwardSide ? headY + headH - 5 : headY;

        // Tấm thép gia cố mặt đập
        ctx.fillStyle = '#475569';
        ctx.fillRect(headX - 2, strikeSideY, headW + 4, 5);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(headX - 2, strikeSideY, headW + 4, 5);

        // 6. Đinh tán ri-vê vuông góc kiểu Minecraft
        const rivetColor = '#f1f5f9';
        const rivetBorder = '#0f172a';
        const drawRivet = (rx, ry) => {
            ctx.fillStyle = rivetColor;
            ctx.beginPath();
            ctx.arc(rx, ry, 1.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = rivetBorder;
            ctx.lineWidth = 0.8;
            ctx.stroke();
        };

        drawRivet(headX + 5, headY + 8);
        drawRivet(headX + headW - 5, headY + 8);
        drawRivet(headX + 5, headY + headH - 8);
        drawRivet(headX + headW - 5, headY + headH - 8);
        drawRivet(headX + headW / 2, headY + headH / 2);

        // 7. Điểm nhấn: Vệt sáng nạp lực (Charge Flash) ở mặt đập khi sắp giáng
        const charge = ball.hammerCharge || 0;
        if (charge > 0.05) {
            ctx.save();
            ctx.shadowColor = '#ffffff';
            ctx.shadowBlur = 12 * charge;
            ctx.fillStyle = `rgba(255, 255, 255, ${0.45 + charge * 0.55})`;
            ctx.fillRect(headX - 4, strikeSideY - 1, headW + 8, 7);

            // Tia phát quang nhỏ lóe lên
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(headX - 6, strikeSideY + 2.5);
            ctx.lineTo(headX + headW + 6, strikeSideY + 2.5);
            ctx.stroke();
            ctx.restore();
        }

        ctx.restore();
    }

    /**
     * Vẽ toàn bộ hiệu ứng chiến đấu (Tia sao, Comic Speed Lines, Bụi, Shockwave)
     */
    drawEffects(ctx, renderer) {
        // 1. Shockwaves
        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const sw = this.shockwaves[i];
            sw.r += (sw.maxR - sw.r) * 0.22;
            sw.life -= 0.07;
            if (sw.life <= 0) {
                this.shockwaves.splice(i, 1);
                continue;
            }
            ctx.save();
            ctx.strokeStyle = sw.color;
            ctx.lineWidth = 3.5 * sw.life;
            ctx.globalAlpha = sw.life * 0.85;
            ctx.shadowColor = '#ffffff';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // 2. Comic Speed Lines (Vạch tốc độ kiểu truyện tranh túa ra)
        for (let i = this.speedLines.length - 1; i >= 0; i--) {
            const sl = this.speedLines[i];
            sl.life -= 0.085;
            if (sl.life <= 0) {
                this.speedLines.splice(i, 1);
                continue;
            }
            ctx.save();
            ctx.strokeStyle = sl.color;
            ctx.lineWidth = sl.width * sl.life;
            ctx.globalAlpha = sl.life * 0.95;
            ctx.shadowColor = '#ffffff';
            ctx.shadowBlur = 8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sl.x1, sl.y1);
            ctx.lineTo(sl.x2, sl.y2);
            ctx.stroke();
            ctx.restore();
        }

        // 3. Tia sáng hình sao (Starburst sparkles)
        for (let i = this.starbursts.length - 1; i >= 0; i--) {
            const sb = this.starbursts[i];
            sb.x += sb.vx;
            sb.y += sb.vy;
            sb.vx *= 0.92;
            sb.vy *= 0.92;
            sb.rot += sb.rotSpd;
            sb.life -= 0.055;
            if (sb.life <= 0) {
                this.starbursts.splice(i, 1);
                continue;
            }
            ctx.save();
            ctx.translate(sb.x, sb.y);
            ctx.rotate(sb.rot);
            ctx.globalAlpha = sb.life;
            ctx.fillStyle = sb.color;
            ctx.shadowColor = sb.color;
            ctx.shadowBlur = 10;

            // Vẽ sao 4 cánh hoặc 6 cánh sắc nhọn
            const pts = sb.points;
            const rOuter = sb.size * sb.life * 2.2;
            const rInner = rOuter * 0.28;
            ctx.beginPath();
            for (let p = 0; p < pts * 2; p++) {
                const a = (p * Math.PI) / pts;
                const r = p % 2 === 0 ? rOuter : rInner;
                const px = Math.cos(a) * r;
                const py = Math.sin(a) * r;
                if (p === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        // 4. Cụm khói xám thể tích cuộn trào (Volumetric Impact Smoke Clouds)
        for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
            const dp = this.dustPuffs[i];
            dp.x += dp.vx;
            dp.y += dp.vy;
            dp.vx *= 0.93;
            dp.vy *= 0.93;
            dp.r += (dp.maxR - dp.r) * 0.09;
            dp.life -= (dp.decay || 0.025);
            if (dp.life <= 0) {
                this.dustPuffs.splice(i, 1);
                continue;
            }
            ctx.save();
            const alpha = Math.max(0, dp.life);
            ctx.globalAlpha = alpha * 0.8;
            ctx.shadowColor = 'rgba(15, 23, 42, 0.5)';
            ctx.shadowBlur = 14;

            // Thân đám khói chính bo tròn mượt mà
            ctx.fillStyle = dp.shade === 'light' ? 'rgba(226, 232, 240, 0.85)' : 'rgba(148, 163, 184, 0.85)';
            ctx.beginPath();
            ctx.arc(dp.x, dp.y, dp.r, 0, Math.PI * 2);
            ctx.fill();

            // Lớp viền mờ sáng phía trên tạo độ dày thể tích cuộn khói
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.beginPath();
            ctx.arc(dp.x - dp.r * 0.22, dp.y - dp.r * 0.22, dp.r * 0.62, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }
    }

    reset() {
        this.starbursts = [];
        this.speedLines = [];
        this.dustPuffs = [];
        this.shockwaves = [];
    }
}
