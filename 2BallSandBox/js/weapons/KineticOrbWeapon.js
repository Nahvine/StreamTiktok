import { BaseWeapon } from './BaseWeapon.js';
import { soundManager } from '../audio/SoundManager.js';

/**
 * Vũ khí: The Flash (Style 7: The Flash)
 * Không dùng binh khí ngoài. Chuyển hóa toàn bộ động năng va chạm thành tốc độ kinh hoàng và hào quang sấm sét.
 */
export class KineticOrbWeapon extends BaseWeapon {
    constructor() {
        super({
            id: 'kinetic_orb',
            name: 'The Flash',
            style: 7,
            styleName: 'Style 7: The Flash',
            styleTagClass: 'style-kinetic',
            previewClass: 'kinetic-preview',
            imgClass: 'kinetic-img',
            iconType: 'img',
            iconSrc: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIiB3aWR0aD0iMTIwIiBoZWlnaHQ9IjEyMCI+CiAgPGRlZnM+CiAgICA8cmFkaWFsR3JhZGllbnQgaWQ9ImZsYXNoQmciIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+CiAgICAgIDxzdG9wIG9mZnNldD0iMCUiIHN0b3AtY29sb3I9IiNlZjQ0NDQiIHN0b3Atb3BhY2l0eT0iMC4zNSIvPgogICAgICA8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiMwMDAwMDAiIHN0b3Atb3BhY2l0eT0iMCIvPgogICAgPC9yYWRpYWxHcmFkaWVudD4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0ibGlnaHRuaW5nR3JhZCIgeDE9IjIwJSIgeTE9IjAlIiB4Mj0iODAlIiB5Mj0iMTAwJSI+CiAgICAgIDxzdG9wIG9mZnNldD0iMCUiIHN0b3AtY29sb3I9IiNmZmZmZmYiLz4KICAgICAgPHN0b3Agb2Zmc2V0PSIzNSUiIHN0b3AtY29sb3I9IiNmZGUwNDciLz4KICAgICAgPHN0b3Agb2Zmc2V0PSIxMDAlIiBzdG9wLWNvbG9yPSIjZjk3MzE2Ii8+CiAgICA8L2xpbmVhckdyYWRpZW50PgogICAgPGZpbHRlciBpZD0iZmxhc2hHbG93IiB4PSItMjAlIiB5PSItMjAlIiB3aWR0aD0iMTQwJSIgaGVpZ2h0PSIxNDAlIj4KICAgICAgPGZlR2F1c3NpYW5CbHVyIHN0ZERldmlhdGlvbj0iMy41IiByZXN1bHQ9ImJsdXIiLz4KICAgICAgPGZlTWVyZ2U+CiAgICAgICAgPGZlTWVyZ2VOb2RlIGluPSJibHVyIi8+CiAgICAgICAgPGZlTWVyZ2VOb2RlIGluPSJTb3VyY2VHcmFwaGljIi8+CiAgICAgIDwvZmVNZXJnZT4KICAgIDwvZmlsdGVyPgogIDwvZGVmcz4KICA8cmVjdCB3aWR0aD0iMTIwIiBoZWlnaHQ9IjEyMCIgcng9IjI2IiBmaWxsPSIjMDkwOTBiIi8+CiAgPGNpcmNsZSBjeD0iNjAiIGN5PSI2MCIgcj0iNTAiIGZpbGw9InVybCgjZmxhc2hCZykiLz4KICA8Y2lyY2xlIGN4PSI2MCIgY3k9IjYwIiByPSI0MiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZjU5ZTBiIiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWRhc2hhcnJheT0iMTAgNiIgZmlsdGVyPSJ1cmwoI2ZsYXNoR2xvdykiLz4KICA8Y2lyY2xlIGN4PSI2MCIgY3k9IjYwIiByPSIyOCIgZmlsbD0iI2RjMjYyNiIgc3Ryb2tlPSIjZmRlMDQ3IiBzdHJva2Utd2lkdGg9IjMiIGZpbHRlcj0idXJsKCNmbGFzaEdsb3cpIi8+CiAgPHBvbHlnb24gcG9pbnRzPSI2MywyNiA0NSw1OCA1OSw1OCA1Myw5NCA3OSw1MiA2NSw1MiIgZmlsbD0idXJsKCNsaWdodG5pbmdHcmFkKSIgZmlsdGVyPSJ1cmwoI2ZsYXNoR2xvdykiLz4KPC9zdmc+',
            cd: 12,
            spinMult: 1.0
        });
    }

    getReach(ball) {
        return ball.r;
    }

    getSegment(ball) {
        return {
            x1: ball.x,
            y1: ball.y,
            x2: ball.x,
            y2: ball.y
        };
    }

    canClash() {
        // The Flash không mang kiếm kim loại -> Không bị keng clash
        return false;
    }

    onBallCollide(ball, otherBall, speedBeforeOther, physics, onDamage) {
        // Càng ngày càng nhanh: Tích lũy gia tốc bền bỉ, hành trình kéo dài ~45-60s
        ball.kineticSpeedBonus = Math.min(22, (ball.kineticSpeedBonus || 0) + 0.35);
        const curSpd = Math.hypot(ball.vx, ball.vy);
        const targetSpd = Math.max(curSpd * 1.025, physics.cfg.speed + ball.kineticSpeedBonus);
        if (curSpd > 0) {
            ball.vx = (ball.vx / curSpd) * targetSpd;
            ball.vy = (ball.vy / curSpd) * targetSpd;
        }

        // Đối thủ không bị nhận thêm động năng siêu tốc từ The Flash
        if (otherBall.weaponType !== 'kinetic_orb') {
            const spdOther = Math.hypot(otherBall.vx, otherBall.vy);
            const targetSpdOther = Math.max(physics.cfg.speed, Math.min(physics.cfg.speed * 1.2, speedBeforeOther));
            if (spdOther > 0) {
                otherBall.vx = (otherBall.vx / spdOther) * targetSpdOther;
                otherBall.vy = (otherBall.vy / spdOther) * targetSpdOther;
            }
        }

        if ((ball.cd || 0) <= 0) {
            otherBall.hp -= physics.cfg.dmg;
            ball.cd = 6;
            soundManager.beep(420 + Math.random() * 240, physics.cfg.sound);
            if (onDamage) onDamage(20, 100);
        }
    }

    // Khi The Flash bị chém / bị trúng đòn: Hấp thu động năng gia tốc lũy tiến có kiểm soát
    onDamageTaken(ball, attacker, physics) {
        ball.kineticSpeedBonus = Math.min(22, (ball.kineticSpeedBonus || 0) + 0.40);
        const curSpd = Math.hypot(ball.vx, ball.vy);
        const boostSpd = Math.max(curSpd * 1.03, physics.cfg.speed + ball.kineticSpeedBonus);
        if (curSpd > 0) {
            ball.vx = (ball.vx / curSpd) * boostSpd;
            ball.vy = (ball.vy / curSpd) * boostSpd;
        }
    }

    checkAttack(attacker, defender, physics, onDamage) {
        if (attacker.cd > 0) return;
        const dist = Math.hypot(defender.x - attacker.x, defender.y - attacker.y);
        const reach = attacker.r + defender.r + 6;

        if (dist <= reach) {
            defender.hp -= physics.cfg.dmg;
            attacker.cd = this.cd;

            // Gia tốc lũy tiến khi tấn công trúng đối thủ (+0.4 bonus, tối đa 22)
            attacker.kineticSpeedBonus = Math.min(22, (attacker.kineticSpeedBonus || 0) + 0.40);
            const curSpd = Math.hypot(attacker.vx, attacker.vy);
            const boostSpd = Math.max(curSpd * 1.03, physics.cfg.speed + attacker.kineticSpeedBonus);
            if (curSpd > 0) {
                attacker.vx = (attacker.vx / curSpd) * boostSpd;
                attacker.vy = (attacker.vy / curSpd) * boostSpd;
            }

            soundManager.playWeaponHit(this.id, physics.cfg.sound);
            if (onDamage) onDamage(15, 90);
        }
    }

    draw(ctx, b, renderer) {
        const speed = Math.hypot(b.vx, b.vy);
        const now = Date.now() * 0.008;

        ctx.save();
        ctx.translate(b.x, b.y);

        // HIỂN THỊ RÕ RỆT 4 GIAI ĐOẠN TIẾN HÓA SỨC MẠNH:
        // Giai đoạn 1: Bình thường (speed < 13)
        // Giai đoạn 2: Tăng tốc / Cao (13 <= speed < 20)
        // Giai đoạn 3: Siêu nhanh (20 <= speed < 28)
        // Giai đoạn 4: Max nhanh - The Flash Cực Hạn (speed >= 28)

        if (speed < 13) {
            // TIER 1: BÌNH THƯỜNG - Vòng xung mỏng, êm đềm, thuần khiết
            const pulseR = b.r + 3 + (Math.sin(now * 2) + 1) * 1.2;
            ctx.beginPath();
            ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 4]);
            ctx.lineDashOffset = -now * 4;
            ctx.stroke();
            ctx.setLineDash([]);
        } else if (speed < 20) {
            // TIER 2: CAO / TĂNG TỐC - Vòng vàng chanh xoay, 2 tia sét hồ quang nhỏ
            const pulseR = b.r + 4 + (Math.sin(now * 3.5) + 1) * 2.2;
            ctx.beginPath();
            ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.8;
            ctx.shadowColor = '#fbbf24';
            ctx.shadowBlur = 8;
            ctx.setLineDash([6, 5]);
            ctx.lineDashOffset = -now * 10;
            ctx.stroke();
            ctx.setLineDash([]);

            // 2 tia sét nhỏ chớp vàng quanh thân
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.2;
            ctx.shadowColor = '#fde047';
            ctx.shadowBlur = 6;
            for (let k = 0; k < 2; k++) {
                const ang = now * 5 + k * Math.PI;
                const r1 = b.r + 1;
                const r2 = b.r + 7;
                const midAng = ang + (Math.random() - 0.5) * 0.3;
                ctx.beginPath();
                ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
                ctx.lineTo(Math.cos(midAng) * (r1 + r2) * 0.5, Math.sin(midAng) * (r1 + r2) * 0.5);
                ctx.lineTo(Math.cos(ang + 0.1) * r2, Math.sin(ang + 0.1) * r2);
                ctx.stroke();
            }
        } else if (speed < 28) {
            // TIER 3: SIÊU NHANH - Vòng kép xoay đối xứng, 4 tia sét hồ quang chói lọi
            const pulseR = b.r + 5 + (Math.sin(now * 5) + 1) * 3.2;
            ctx.beginPath();
            ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2.4;
            ctx.shadowColor = '#fbbf24';
            ctx.shadowBlur = 15;
            ctx.setLineDash([8, 6]);
            ctx.lineDashOffset = -now * 16;
            ctx.stroke();

            // Vòng phụ đối xứng xoay ngược
            ctx.beginPath();
            ctx.arc(0, 0, pulseR + 3, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.7)';
            ctx.lineWidth = 1.4;
            ctx.setLineDash([5, 6]);
            ctx.lineDashOffset = now * 12;
            ctx.stroke();
            ctx.setLineDash([]);

            // 4 tia sét hồ quang điện nứt toé quanh thân bóng
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.shadowColor = '#fbbf24';
            ctx.shadowBlur = 10;
            for (let k = 0; k < 4; k++) {
                const ang = now * 7 + k * (Math.PI / 2);
                const r1 = b.r + 2;
                const r2 = b.r + 11;
                const midAng = ang + (Math.random() - 0.5) * 0.38;
                ctx.beginPath();
                ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
                ctx.lineTo(Math.cos(midAng) * (r1 + r2) * 0.5, Math.sin(midAng) * (r1 + r2) * 0.5);
                ctx.lineTo(Math.cos(ang + 0.15) * r2, Math.sin(ang + 0.15) * r2);
                ctx.stroke();
            }
        } else {
            // TIER 4: MAX NHANH (THE FLASH CỰC HẠN) - Hào quang Speed Force rực lửa cam vàng, 6 tia sấm sét
            const pulseR1 = b.r + 6 + (Math.sin(now * 7) + 1) * 3.8;
            ctx.beginPath();
            ctx.arc(0, 0, pulseR1, 0, Math.PI * 2);
            ctx.strokeStyle = '#ea580c';
            ctx.lineWidth = 3.2;
            ctx.shadowColor = '#f97316';
            ctx.shadowBlur = 24;
            ctx.setLineDash([10, 5]);
            ctx.lineDashOffset = -now * 24;
            ctx.stroke();

            const pulseR2 = b.r + 10 + (Math.cos(now * 7) + 1) * 3.0;
            ctx.beginPath();
            ctx.arc(0, 0, pulseR2, 0, Math.PI * 2);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.0;
            ctx.shadowColor = '#eab308';
            ctx.shadowBlur = 18;
            ctx.setLineDash([6, 8]);
            ctx.lineDashOffset = now * 20;
            ctx.stroke();
            ctx.setLineDash([]);

            // 6 tia sấm sét cuồn cuộn bao trùm thân bóng
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.8;
            ctx.shadowColor = '#fde047';
            ctx.shadowBlur = 15;
            for (let k = 0; k < 6; k++) {
                const ang = now * 9 + k * (Math.PI / 3);
                const r1 = b.r + 3;
                const r2 = b.r + 15;
                const midAng = ang + (Math.random() - 0.5) * 0.45;
                ctx.beginPath();
                ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
                ctx.lineTo(Math.cos(midAng) * (r1 + r2) * 0.5, Math.sin(midAng) * (r1 + r2) * 0.5);
                ctx.lineTo(Math.cos(ang + 0.2) * r2, Math.sin(ang + 0.2) * r2);
                ctx.stroke();
            }
        }

        ctx.restore();
    }

    getTargetFloorSpeed(ball, baseSpeed) {
        const MAX_KINETIC_BONUS = 22;
        return Math.min(30, baseSpeed + Math.min(MAX_KINETIC_BONUS, ball.kineticSpeedBonus || 0));
    }

    getMaxSpeedCap(ball) {
        return 35;
    }

    onBounceFloor(ball, baseVy, physics) {
        ball.kineticSpeedBonus = Math.min(22, (ball.kineticSpeedBonus || 0) + 0.06);
        const currentVy = Math.abs(ball.vy);
        const curSpd = Math.hypot(ball.vx, ball.vy);
        const chaosRatio = Math.max(0, Math.min(1.0, (curSpd - 12) / 18));

        const keepVy = Math.max(currentVy * 1.008, baseVy + (ball.kineticSpeedBonus || 0));
        ball.vy = -keepVy;
        const boostVx = Math.max(Math.abs(ball.vx) * 1.008, (physics.cfg.speed + ball.kineticSpeedBonus) * 0.7);

        let sign = ball.vx >= 0 ? 1 : -1;
        if (chaosRatio > 0.35 && Math.random() < chaosRatio * 0.25) {
            sign = -sign;
        }
        const jitterVx = (Math.random() - 0.5) * chaosRatio * 8;
        ball.vx = sign * boostVx + jitterVx;
    }

    onBounceTop(ball, physics) {
        if ((ball.hammerBounces || 0) > 0) {
            return super.onBounceTop(ball, physics);
        }
        ball.kineticSpeedBonus = Math.min(22, (ball.kineticSpeedBonus || 0) + 0.04);
        const curSpd = Math.hypot(ball.vx, ball.vy) * 1.005;
        const chaos = Math.max(0, Math.min(1.0, (curSpd - 12) / 18));
        let ang = Math.atan2(Math.abs(ball.vy), ball.vx); // Luôn hướng xuống dưới
        ang += (Math.random() - 0.5) * chaos * 0.95;
        ball.vy = Math.max(curSpd * 0.25, Math.sin(ang) * curSpd);
        ball.vx = Math.cos(ang) * curSpd;
    }

    onBounceCeiling(ball, baseVy, physics) {
        ball.vy = baseVy;
        ball.vx = (ball.vx >= 0 ? 1 : -1) * Math.max(Math.abs(ball.vx), physics.cfg.speed * 0.7);
    }

    onBounceWall(ball, wallSide, physics) {
        ball.kineticSpeedBonus = Math.min(22, (ball.kineticSpeedBonus || 0) + 0.04);
        const curSpd = Math.hypot(ball.vx, ball.vy) * 1.005;
        const chaos = Math.max(0, Math.min(1.0, (curSpd - 12) / 18));
        const normalAng = wallSide === 'left' ? 0 : Math.PI;
        let ang = Math.atan2(ball.vy, Math.abs(ball.vx) * (wallSide === 'left' ? 1 : -1));
        ang += (Math.random() - 0.5) * chaos * 0.95;
        if (wallSide === 'left') {
            ang = Math.max(-Math.PI * 0.42, Math.min(Math.PI * 0.42, ang));
        } else {
            ang = Math.max(Math.PI * 0.58, Math.min(Math.PI * 1.42, ang));
        }
        ball.vx = Math.cos(ang) * curSpd;
        ball.vy = Math.sin(ang) * curSpd;
    }

    recordTrail(ball) {
        if (!ball.trail) ball.trail = [];
        if (ball.trail.length < 16) {
            ball.trail.push({ x: ball.x, y: ball.y });
        } else {
            const first = ball.trail[ball.trailHead || 0];
            first.x = ball.x;
            first.y = ball.y;
            ball.trailHead = ((ball.trailHead || 0) + 1) % 16;
        }
    }

    drawTrail(ctx, b, renderer) {
        if (!b.trail || b.trail.length === 0) return;
        const speed = Math.hypot(b.vx, b.vy);
        const tLen = b.trail.length;
        const head = b.trailHead || 0;

        let trailAlphaMult = 0.12;
        let trailGlow = false;
        if (speed >= 28) {
            trailAlphaMult = 0.42;
            trailGlow = true;
        } else if (speed >= 20) {
            trailAlphaMult = 0.28;
            trailGlow = true;
        } else if (speed >= 13) {
            trailAlphaMult = 0.18;
        }

        ctx.save();
        if (trailGlow) {
            ctx.shadowColor = speed >= 28 ? '#f97316' : '#fbbf24';
            ctx.shadowBlur = speed >= 28 ? 14 : 8;
        }
        for (let i = 0; i < tLen; i++) {
            const idx = (head + i) % tLen;
            const t = b.trail[idx];
            if (!t) continue;
            const a = (i + 1) / tLen;
            ctx.beginPath();
            ctx.arc(t.x, t.y, b.r * a * (0.6 + a * 0.35), 0, Math.PI * 2);
            ctx.fillStyle = speed >= 28 && i > tLen - 4 ? '#fde047' : b.color;
            ctx.globalAlpha = a * trailAlphaMult;
            ctx.fill();
        }
        ctx.restore();
    }

    reset() {}
}

