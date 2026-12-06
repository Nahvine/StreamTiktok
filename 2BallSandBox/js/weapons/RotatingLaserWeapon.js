import { BaseWeapon } from './BaseWeapon.js';
import { soundManager } from '../audio/SoundManager.js';

/**
 * Vũ khí: Tia Laser Xoay (Style 12)
 * 1. Hình dáng:
 *    - Cạnh bóng gắn hộp phát nhỏ kim loại tối (như đèn pha mini), giữa là thấu kính đỏ rực phát sáng.
 *    - Miệng thấu kính có quầng đỏ khẽ đập (pulsing) báo hiệu đang hoạt động và rất "nóng".
 * 2. Hiệu ứng chiến đấu theo 3 nhịp:
 *    - Nhịp 1: Phát tia - Lõi trắng-đỏ ở giữa + vầng sáng đỏ mờ tỏa 2 bên (glow), khẽ rung li ti nên nhìn rất "sống".
 *    - Nhịp 2: Quét vòng - Cả cây tia xoay chậm quanh bóng như ngọn hải đăng. Đầu tia chạm tường tạo chấm sáng trắng
 *      cháy xèo, chạy dọc tường để lại vệt cháy mờ + tàn lửa nhỏ bắn ra + sợi khói mảnh bay lên rồi tan.
 *    - Nhịp 3: Quét trúng địch - Điểm chạm bùng trắng lóa, tóe tia lửa + bốc khói, địch bị rê mất máu liên tục
 *      chừng nào còn nằm trong tia. Ra khỏi tia là ngừng.
 */
export class RotatingLaserWeapon extends BaseWeapon {
    constructor() {
        super({
            id: 'rotating_laser',
            name: 'Tia Laser Xoay',
            style: 12,
            styleName: 'Style 12: Tia Laser Xoay',
            styleTagClass: 'style-laser',
            previewClass: 'laser-preview',
            imgClass: 'laser-img',
            iconType: 'img',
            iconSrc: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0OCA0OCIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ij4KICA8ZGVmcz4KICAgIDxyYWRpYWxHcmFkaWVudCBpZD0ibGFzR2xvdyIgY3g9IjUwJSIgY3k9IjUwJSIgcj0iNTAlIj4KICAgICAgPHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iI2ZmZmZmZiIvPgogICAgICA8c3RvcCBvZmZzZXQ9IjM1JSIgc3RvcC1jb2xvcj0iI2VmNDQ0NCIvPgogICAgICA8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9InJnYmEoMjM5LCA2OCwgNjgsIDApIi8+CiAgICA8L3JhZGlhbEdyYWRpZW50PgogICAgPGxpbmVhckdyYWRpZW50IGlkPSJsYXNCZWFtIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+CiAgICAgIDxzdG9wIG9mZnNldD0iMCUiIHN0b3AtY29sb3I9IiNmZmZmZmYiLz4KICAgICAgPHN0b3Agb2Zmc2V0PSI0MCUiIHN0b3AtY29sb3I9IiNlZjQ0NDQiLz4KICAgICAgPHN0b3Agb2Zmc2V0PSIxMDAlIiBzdG9wLWNvbG9yPSIjOTkxYjFiIi8+CiAgICA8L2xpbmVhckdyYWRpZW50PgogIDwvZGVmcz4KICA8Y2lyY2xlIGN4PSIyNCIgY3k9IjI0IiByPSIyMiIgZmlsbD0iIzBiMGYxOSIgc3Ryb2tlPSIjZWY0NDQ0IiBzdHJva2Utd2lkdGg9IjEuNiIvPgogIDxjaXJjbGUgY3g9IjE2IiBjeT0iMzIiIHI9IjEwIiBmaWxsPSIjMWUyOTNiIiBzdHJva2U9IiMzMzQxNTUiIHN0cm9rZS13aWR0aD0iMS41Ii8+CiAgPHJlY3QgeD0iMjAiIHk9IjI0IiB3aWR0aD0iOSIgaGVpZ2h0PSI3IiByeD0iMS41IiBmaWxsPSIjMzM0MTU1IiBzdHJva2U9IiMwZjE3MmEiIHN0cm9rZS13aWR0aD0iMSIgdHJhbnNmb3JtPSJyb3RhdGUoLTM1IDI0IDI3KSIvPgogIDxjaXJjbGUgY3g9IjI3IiBjeT0iMjIiIHI9IjMuNSIgZmlsbD0iI2VmNDQ0NCIvPgogIDxjaXJjbGUgY3g9IjI3IiBjeT0iMjIiIHI9IjEuOCIgZmlsbD0iI2ZmZmZmZiIvPgogIDxsaW5lIHgxPSIyNyIgeTE9IjIyIiB4Mj0iNDQiIHkyPSIxMCIgc3Ryb2tlPSIjZWY0NDQ0IiBzdHJva2Utd2lkdGg9IjYiIG9wYWNpdHk9IjAuNCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+CiAgPGxpbmUgeDE9IjI3IiB5MT0iMjIiIHgyPSI0NCIgeTI9IjEwIiBzdHJva2U9IiNmY2E1YTUiIHN0cm9rZS13aWR0aD0iMi41IiBzdHJva2UtbGluZWNhcD0icm91bmQiLz4KICA8bGluZSB4MT0iMjciIHkxPSIyMiIgeDI9IjQ0IiB5Mj0iMTAiIHN0cm9rZT0iI2ZmZmZmZiIgc3Ryb2tlLXdpZHRoPSIxIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz4KICA8Y2lyY2xlIGN4PSI0MyIgY3k9IjExIiByPSIyLjIiIGZpbGw9IiNmZmZmZmYiLz4KICA8Y2lyY2xlIGN4PSI0MSIgY3k9IjciIHI9IjEiIGZpbGw9IiNmZWYwOGEiLz4KICA8Y2lyY2xlIGN4PSI0NSIgY3k9IjE0IiByPSIwLjkiIGZpbGw9IiNmY2E1YTUiLz4KPC9zdmc+',
            cd: 0,
            spinMult: 0.52 // Quét chậm rãi như ngọn hải đăng
        });

        // Danh sách hiệu ứng đốt cháy
        this.wallScorchMarks = [];
        this.sparks = [];
        this.smokeWisps = [];
        this.beams = [];
        this.isRanged = true;
    }

    canClash() {
        // Tia laser là ánh sáng quang học, không phải vũ khí cơ học cứng
        // -> Tuyệt đối không va chạm kiếm (clash), không bị chặn, không bao giờ đảo chiều xoay!
        return false;
    }

    getReach(ball) {
        return 0; // Laser không dùng tầm kiếm thông thường
    }

    getSegment(ball) {
        return null;
    }

    /**
     * Cập nhật góc quét laser: Xoay tròn đều đặn chậm rãi như ngọn hải đăng
     */
    updateAngle(ball, dt, config, balls) {
        ball.angle += config.spin * this.spinMult * ball.spinDir * dt;
        ball.laserPulse = (Math.sin(performance.now() * 0.007) + 1) * 0.5;
    }

    /**
     * Tính toán bắn tia laser (Raycast) chạm tường hoặc chạm mục tiêu gần nhất (bóng địch hoặc phân thân)
     */
    castLaser(ball, defender, bounds, physics) {
        const cos = Math.cos(ball.angle);
        const sin = Math.sin(ball.angle);
        const ox = ball.x + cos * (ball.r + 8);
        const oy = ball.y + sin * (ball.r + 8);

        const W = bounds ? bounds.width : 640;
        const H = bounds ? bounds.height : 640;

        // 1. Tính điểm va chạm với 4 bức tường
        let tWall = 2000;
        let nx = 0;
        let ny = 0;

        if (cos > 1e-5) {
            const t = (W - ox) / cos;
            if (t > 0 && t < tWall) { tWall = t; nx = -1; ny = 0; }
        } else if (cos < -1e-5) {
            const t = (0 - ox) / cos;
            if (t > 0 && t < tWall) { tWall = t; nx = 1; ny = 0; }
        }

        if (sin > 1e-5) {
            const t = (H - oy) / sin;
            if (t > 0 && t < tWall) { tWall = t; nx = 0; ny = -1; }
        } else if (sin < -1e-5) {
            const t = (0 - oy) / sin;
            if (t > 0 && t < tWall) { tWall = t; nx = 0; ny = 1; }
        }

        const wallX = ox + cos * tWall;
        const wallY = oy + sin * tWall;

        // 2. Kiểm tra tia laser cắt qua mục tiêu nào gần nhất (bóng chính hoặc phân thân)
        let hitType = 'wall';
        let hitTarget = null;
        let endX = wallX;
        let endY = wallY;
        let minTHit = tWall;

        const targets = (physics && typeof physics.getTargets === 'function')
            ? physics.getTargets(defender)
            : (defender ? [defender] : []);

        for (const target of targets) {
            const toTgtX = target.x - ox;
            const toTgtY = target.y - oy;
            const proj = toTgtX * cos + toTgtY * sin;

            if (proj > 0 && proj < minTHit + target.r) {
                const perpSq = (toTgtX - proj * cos) ** 2 + (toTgtY - proj * sin) ** 2;
                const rSq = target.r * target.r;
                if (perpSq <= rSq) {
                    const halfChord = Math.sqrt(Math.max(0, rSq - perpSq));
                    const tHit = Math.max(0, proj - halfChord);
                    if (tHit < minTHit) {
                        minTHit = tHit;
                        hitType = 'defender';
                        hitTarget = target;
                        endX = ox + cos * tHit;
                        endY = oy + sin * tHit;
                        nx = -cos;
                        ny = -sin;
                    }
                }
            }
        }

        return {
            ox,
            oy,
            endX,
            endY,
            hitType,
            hitTarget,
            nx,
            ny,
            cos,
            sin
        };
    }

    /**
     * Nhịp 3: Quét trúng địch & Nhịp 2: Quét dọc tường
     */
    checkAttack(attacker, defender, physics, onDamage) {
        const beam = this.castLaser(attacker, defender, physics.bounds, physics);
        attacker.currentLaserBeam = beam;

        // 1. Quét trúng mục tiêu (bóng chính hoặc phân thân): Bị đốt liên tục + bùng sáng + tóe lửa
        if (beam.hitType === 'defender' && beam.hitTarget) {
            const target = beam.hitTarget;
            const dDmg = Math.max(0.08, (physics.cfg.dmg || 1) * 0.096);
            target.hp -= dDmg;
            target.laserBurn = 1.0;

            if (target.index !== undefined) {
                target.damageTaken = (target.damageTaken || 0) + dDmg;
                target.damagedCd = 0.25;
                if (target.hp <= 0) target.life = 0;
            }

            // Âm thanh đốt cháy
            this.playLaserSound(physics.cfg.sound);

            // Bùng tia lửa sáng lóa tại điểm tiếp xúc trên thân địch
            for (let i = 0; i < 2; i++) {
                const spd = 2 + Math.random() * 5;
                const ang = Math.random() * Math.PI * 2;
                this.sparks.push({
                    x: beam.endX,
                    y: beam.endY,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd,
                    life: 1.0,
                    size: 2.2,
                    color: Math.random() > 0.4 ? '#ffffff' : '#f87171'
                });
            }

            // Sợi khói mảnh bốc lên từ chỗ bị đốt
            if (Math.random() < 0.4) {
                this.smokeWisps.push({
                    x: beam.endX + (Math.random() - 0.5) * 4,
                    y: beam.endY,
                    vx: (Math.random() - 0.5) * 0.8,
                    vy: -1.2 - Math.random() * 0.8,
                    r: 2.5,
                    maxR: 9,
                    life: 1.0
                });
            }

            if (onDamage) {
                onDamage(0, 0, {
                    type: 'laser_burn',
                    x: beam.endX,
                    y: beam.endY
                });
            }
        }
        // 2. Quét dọc tường: Chấm sáng trắng cháy xèo, để lại vệt cháy mờ + tàn lửa + khói
        else {
            // Lưu vệt cháy dọc tường (Wall Scorch Mark)
            if (this.wallScorchMarks.length < 80) {
                this.wallScorchMarks.push({
                    x: beam.endX,
                    y: beam.endY,
                    nx: beam.nx,
                    ny: beam.ny,
                    life: 1.0,
                    maxLife: 1.0
                });
            }

            // Tàn lửa nhỏ bắn ra từ tường
            if (Math.random() < 0.6) {
                const spd = 1.5 + Math.random() * 3.5;
                const baseAng = Math.atan2(beam.ny, beam.nx);
                const ang = baseAng + (Math.random() - 0.5) * 1.2;
                this.sparks.push({
                    x: beam.endX,
                    y: beam.endY,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd,
                    life: 1.0,
                    size: 1.8,
                    color: Math.random() > 0.5 ? '#fef08a' : '#ef4444'
                });
            }

            // Sợi khói mảnh bay lên rồi tan
            if (Math.random() < 0.28) {
                this.smokeWisps.push({
                    x: beam.endX,
                    y: beam.endY,
                    vx: (Math.random() - 0.5) * 0.6,
                    vy: -1.0 - Math.random() * 0.6,
                    r: 2,
                    maxR: 7.5,
                    life: 1.0
                });
            }
        }
    }

    playLaserSound(enabled = true) {
        if (!enabled) return;
        try {
            if (soundManager && typeof soundManager.playLaserSizzle === 'function') {
                soundManager.playLaserSizzle(enabled);
                return;
            }
            if (soundManager && typeof soundManager.playHitSynth === 'function') {
                soundManager.playHitSynth(enabled);
            }
        } catch (e) {}
    }

    /**
     * Vẽ hộp phát Laser gắn cạnh bóng:
     * - Hộp kim loại tối (Graphite metal)
     * - Thấu kính đỏ rực phát sáng
     * - Miệng thấu kính có quầng đỏ khẽ đập (pulsing) báo hiệu đang "nóng"
     */
    draw(ctx, ball, renderer) {
        ctx.save();
        ctx.translate(ball.x, ball.y);
        ctx.rotate(ball.angle);

        const r = ball.r;
        const boxW = 14;
        const boxH = 11;
        const boxX = r * 0.85;
        const boxY = -boxH / 2;

        // 1. Đế gắn hộp phát bằng kim loại tối
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 2.5);
        ctx.fill();
        ctx.stroke();

        // Viền bắt sáng kim loại
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.strokeRect(boxX + 1.5, boxY + 1.5, boxW - 3, boxH - 3);

        // 2. Ống miệng thấu kính vươn ra ngoài
        const nozzleX = boxX + boxW;
        const nozzleW = 5;
        const nozzleH = 7.5;
        ctx.fillStyle = '#334155';
        ctx.fillRect(nozzleX, -nozzleH / 2, nozzleW, nozzleH);
        ctx.strokeStyle = '#0f172a';
        ctx.strokeRect(nozzleX, -nozzleH / 2, nozzleW, nozzleH);

        // 3. Quầng đỏ khẽ đập (Pulsing Heat Aura) quanh miệng thấu kính
        const pulse = ball.laserPulse || 0.5;
        const auraR = 8 + pulse * 6;
        const auraGrad = ctx.createRadialGradient(nozzleX + nozzleW, 0, 1, nozzleX + nozzleW, 0, auraR);
        auraGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        auraGrad.addColorStop(0.3, 'rgba(239, 68, 68, 0.7)');
        auraGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');

        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(nozzleX + nozzleW, 0, auraR, 0, Math.PI * 2);
        ctx.fill();

        // 4. Thấu kính đỏ rực phát sáng
        ctx.fillStyle = '#ef4444';
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(nozzleX + nozzleW - 1, 0, 3, 0, Math.PI * 2);
        ctx.fill();

        // Tâm thấu kính trắng nóng
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(nozzleX + nozzleW - 1, 0, 1.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    /**
     * Vẽ toàn bộ hiệu ứng Tia Laser, Vệt cháy tường, Khói và Tia lửa
     */
    drawEffects(ctx, renderer) {
        // 1. Vẽ các vệt cháy mờ dọc tường (Wall Scorch Marks)
        for (let i = this.wallScorchMarks.length - 1; i >= 0; i--) {
            const sm = this.wallScorchMarks[i];
            sm.life -= 0.018;
            if (sm.life <= 0) {
                this.wallScorchMarks.splice(i, 1);
                continue;
            }

            ctx.save();
            ctx.globalAlpha = sm.life * 0.75;
            // Vệt cháy than đen
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(sm.x, sm.y, 4 * sm.life + 1.5, 0, Math.PI * 2);
            ctx.fill();

            // Lõi than hồng đỏ rực còn âm ỉ
            if (sm.life > 0.4) {
                ctx.fillStyle = `rgba(239, 68, 68, ${(sm.life - 0.4) * 1.4})`;
                ctx.shadowColor = '#ef4444';
                ctx.shadowBlur = 4;
                ctx.beginPath();
                ctx.arc(sm.x, sm.y, 2 * sm.life, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // 2. Vẽ khói bốc lên từ tường và từ thân địch
        for (let i = this.smokeWisps.length - 1; i >= 0; i--) {
            const smk = this.smokeWisps[i];
            smk.x += smk.vx;
            smk.y += smk.vy;
            smk.r += (smk.maxR - smk.r) * 0.08;
            smk.life -= 0.032;
            if (smk.life <= 0) {
                this.smokeWisps.splice(i, 1);
                continue;
            }

            ctx.save();
            ctx.fillStyle = `rgba(148, 163, 184, ${smk.life * 0.35})`;
            ctx.beginPath();
            ctx.arc(smk.x, smk.y, smk.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // 3. Vẽ tia lửa nhỏ tóe ra
        for (let i = this.sparks.length - 1; i >= 0; i--) {
            const sp = this.sparks[i];
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.vx *= 0.92;
            sp.vy *= 0.92;
            sp.life -= 0.055;
            if (sp.life <= 0) {
                this.sparks.splice(i, 1);
                continue;
            }

            ctx.save();
            ctx.fillStyle = sp.color;
            ctx.shadowColor = sp.color;
            ctx.shadowBlur = 6;
            ctx.globalAlpha = sp.life;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.size * sp.life, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // 4. Vẽ CÂY TIA LASER ĐỎ RỰC (Phát tia + Quét vòng + Quét trúng địch)
        const balls = renderer.balls || [];
        for (const b of balls) {
            const wType = b.weaponType || renderer.cfg.weaponType;
            if (wType !== 'rotating_laser') continue;

            const beam = b.currentLaserBeam;
            if (!beam) continue;

            const jitter = (Math.random() - 0.5) * 0.45; // Khẽ rung li ti tạo sức sống
            ctx.save();
            ctx.lineCap = 'round';

            // Lớp 1: Vầng sáng đỏ mờ tỏa 2 bên (Outer diffuse glow)
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.22)';
            ctx.lineWidth = 14 + jitter * 2;
            ctx.shadowColor = '#ef4444';
            ctx.shadowBlur = 18;
            ctx.beginPath();
            ctx.moveTo(beam.ox, beam.oy);
            ctx.lineTo(beam.endX, beam.endY);
            ctx.stroke();

            // Lớp 2: Thân tia laser đỏ rực (Mid plasma beam)
            ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
            ctx.lineWidth = 4.2 + jitter;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.moveTo(beam.ox, beam.oy);
            ctx.lineTo(beam.endX, beam.endY);
            ctx.stroke();

            // Lớp 3: Lõi trắng-đỏ chói sáng ở giữa (Core white laser)
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.6 + jitter * 0.5;
            ctx.shadowBlur = 4;
            ctx.beginPath();
            ctx.moveTo(beam.ox, beam.oy);
            ctx.lineTo(beam.endX, beam.endY);
            ctx.stroke();

            // 5. Điểm chạm tia (Impact Spot):
            // Nếu chạm tường: Chấm sáng trắng cháy xèo
            if (beam.hitType === 'wall') {
                ctx.fillStyle = '#ffffff';
                ctx.shadowColor = '#ef4444';
                ctx.shadowBlur = 14;
                ctx.beginPath();
                ctx.arc(beam.endX, beam.endY, 3.8 + Math.random() * 1.5, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#f87171';
                ctx.beginPath();
                ctx.arc(beam.endX, beam.endY, 6 + Math.random() * 2, 0, Math.PI * 2);
                ctx.fill();
            }
            // Nếu quét trúng địch: Chỗ chạm bùng trắng lóa, sáng rực cả vùng
            else if (beam.hitType === 'defender') {
                ctx.fillStyle = '#ffffff';
                ctx.shadowColor = '#ffffff';
                ctx.shadowBlur = 24;
                ctx.beginPath();
                ctx.arc(beam.endX, beam.endY, 6.5 + Math.random() * 2.5, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = 'rgba(239, 68, 68, 0.65)';
                ctx.shadowColor = '#ef4444';
                ctx.shadowBlur = 18;
                ctx.beginPath();
                ctx.arc(beam.endX, beam.endY, 13 + Math.random() * 4, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.restore();
        }
    }

    reset() {
        this.wallScorchMarks = [];
        this.sparks = [];
        this.smokeWisps = [];
    }
}
