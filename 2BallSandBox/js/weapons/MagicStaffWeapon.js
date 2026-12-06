import { BaseWeapon } from './BaseWeapon.js';
import { soundManager } from '../audio/SoundManager.js';

/**
 * Vũ khí: Trượng Ma Pháp (Style 10: Tự ngắm - Tích tụ - Bắn đạn - Sóng âm)
 * 1. Hình dáng cây gậy phép:
 *    - Thân gậy: cây trượng mảnh, hơi thuôn, màu gỗ tím than ma mị với đai khấc vàng kim và vân xoắn ma thuật.
 *    - Đầu gậy: một viên pha lê Arcane (tím / cyan) lơ lửng hơi tách khỏi thân, đốm bụi phép xoay quanh.
 *    - Tư thế: gắn cạnh bóng, đầu pha lê luôn tự ngắm chĩa thẳng về phía bóng địch.
 *    - Tính chất: quả cầu sáng dịu lúc chờ, phình to rực sáng khi nạp phép.
 * 2. Hiệu ứng chiến đấu theo 5 nhịp:
 *    - Nhịp 1: Nạp phép (~1.0s) - Quả cầu sáng dần, phình to, bụi phép bị hút tụ về, vòng sáng mảnh co lại báo hiệu sắp bắn.
 *    - Nhịp 2: Bắn đạn thẳng - Quả cầu phóng thẳng viên đạn phép kéo theo vệt đuôi sao băng bay nhanh, thẳng tắp.
 *    - Nhịp 3: Chạm & nổ (không bao giờ ra ngoài map) - Trúng bóng địch hoặc chạm tường thì dừng và nổ ngay tại mép, chớp sáng ở tâm.
 *    - Nhịp 4: Sóng âm lan ra (Đòn thật) - Bung ra 2-3 vòng tròn sóng âm đồng tâm mờ lan rộng, quét trúng địch gây sát thương và hất văng ra xa theo hướng từ tâm nổ.
 *    - Nhịp 5: Nạp lại - Quả cầu trở về sáng yếu, gậy tiếp tục xoay ngắm chuẩn bị phát sau.
 */
export class MagicStaffWeapon extends BaseWeapon {
    constructor() {
        super({
            id: 'magic_staff',
            name: 'Trượng Ma Pháp',
            style: 10,
            styleName: 'Style 10: Trượng Ma Pháp',
            styleTagClass: 'style-staff',
            previewClass: 'staff-preview',
            imgClass: '',
            iconType: 'html',
            iconHtml: `
                <div class="staff-icon">
                    <div class="staff-rod"></div>
                    <div class="staff-crescent"></div>
                    <div class="staff-crystal"></div>
                    <div class="staff-sparkle" style="top: 2px; left: 4px;"></div>
                    <div class="staff-sparkle" style="top: 8px; right: 2px;"></div>
                </div>
            `,
            cd: 15,
            spinMult: 1.0
        });

        this.bullets = [];
        this.shockwaves = [];
        this.flashes = [];
        this.damagePopups = [];
    }

    getReach(ball) {
        const staffLen = Math.max(72, ball.r * 2.6);
        return ball.r * 0.72 + staffLen + 16;
    }

    getSegment(ball) {
        const staffLen = Math.max(72, ball.r * 2.6);
        const gripOffset = ball.r * 0.72;
        const cos = Math.cos(ball.angle);
        const sin = Math.sin(ball.angle);
        return {
            x1: ball.x + cos * gripOffset,
            y1: ball.y + sin * gripOffset,
            x2: ball.x + cos * (gripOffset + staffLen),
            y2: ball.y + sin * (gripOffset + staffLen)
        };
    }

    canClash() {
        return true;
    }

    /**
     * Vô hiệu hóa đòn đánh cận chiến: Trượng Ma Pháp chỉ tấn công tầm xa bằng Đạn Phép & Sóng Âm
     */
    checkAttack(attacker, defender, physics, onDamage) {
        // Không gây sát thương cận chiến, tránh xung đột và đứng hình
    }

    /**
     * Tự ngắm: Đầu gậy và quả cầu pha lê luôn xoay chĩa về phía bóng địch
     */
    updateAngle(ball, dt, config, balls) {
        const enemy = balls ? balls.find(b => b && b !== ball) : null;
        if (enemy) {
            const targetAngle = Math.atan2(enemy.y - ball.y, enemy.x - ball.x);
            let diff = targetAngle - ball.angle;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;
            // Xoay bám mục tiêu nhanh nhạy, mượt mà
            ball.angle += diff * Math.min(1, 14 * dt);
        } else {
            ball.angle += (config ? config.spin : 0.12) * ball.spinDir * dt;
        }
    }

    /**
     * Nhịp 1 & 2: Quản lý chu kỳ nạp phép (1.5 giây = 90 frames) và phóng đạn
     */
    onSubstep(ball, otherBall, dt, physics, onDamage) {
        if (!ball || !otherBall) return;

        // Chu kỳ nạp phép: Chuẩn 1.5 giây (90 frames) bắn 1 phát, nhịp nhàng uy lực, không spam
        if (ball.staffCharge === undefined) ball.staffCharge = 0;
        ball.staffCharge += dt / 90; // 90 frames = 1.5 giây

        // Khi nạp đầy: Bắn đạn thẳng (Nhịp 2)
        if (ball.staffCharge >= 1.0) {
            ball.staffCharge = 0;
            this.fireBullet(ball, otherBall, physics);
        }

        // ====================================================================
        // NHỊP 3: VIÊN ĐẠN BAY & VA CHẠM (KHÔNG BAO GIỜ RA NGOÀI MAP)
        // ====================================================================
        const W = physics && physics.bounds ? physics.bounds.width : 640;
        const H = physics && physics.bounds ? physics.bounds.height : 640;

        // Lấy toàn bộ mục tiêu của đối phương (bóng chính + các phân thân)
        const targets = (physics && typeof physics.getTargets === 'function') 
            ? physics.getTargets(otherBall) 
            : [otherBall];

        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const b = this.bullets[i];
            if (b.owner !== ball || !b.alive) continue;

            b.x += b.vx * dt;
            b.y += b.vy * dt;

            // Lưu vệt đuôi sao băng
            b.trail.push({ x: b.x, y: b.y });
            if (b.trail.length > 8) b.trail.shift();

            let collided = false;
            let hitTarget = null;
            let hitX = b.x;
            let hitY = b.y;

            // Chạm mép tường map -> dừng và nổ ngay tại mép, không bay ra ngoài
            if (b.x <= b.r) {
                hitX = b.r;
                collided = true;
            } else if (b.x >= W - b.r) {
                hitX = W - b.r;
                collided = true;
            }

            if (b.y <= b.r) {
                hitY = b.r;
                collided = true;
            } else if (b.y >= H - b.r) {
                hitY = H - b.r;
                collided = true;
            }

            // Chạm bất kỳ mục tiêu nào (bóng địch hoặc phân thân)
            if (!collided) {
                for (const target of targets) {
                    const distT = Math.hypot(b.x - target.x, b.y - target.y);
                    if (distT <= target.r + b.r) {
                        hitX = b.x;
                        hitY = b.y;
                        collided = true;
                        hitTarget = target;
                        break;
                    }
                }
            }

            if (collided) {
                b.alive = false;

                // NẾU TRÚNG MỤC TIÊU: MẤT 1 MÁU
                if (hitTarget) {
                    hitTarget.hp = Math.max(0, hitTarget.hp - 1);
                    if (hitTarget.index !== undefined) {
                        hitTarget.damageTaken = (hitTarget.damageTaken || 0) + 1;
                        hitTarget.damagedCd = 0.25;
                        if (hitTarget.hp <= 0) hitTarget.life = 0;
                    }
                    soundManager.playWeaponHit('magic_staff', physics.cfg.sound);
                    if (onDamage) onDamage(0, 0);

                    // Hiện số sát thương bay lên từ cú đâm đạn (-1)
                    this.damagePopups.push({
                        x: hitTarget.x + (Math.random() - 0.5) * 16,
                        y: hitTarget.y - 18,
                        text: '-1',
                        color: '#38bdf8',
                        life: 1.0
                    });
                }

                this.triggerExplosion(hitX, hitY, ball, otherBall, physics, onDamage);
            }
        }

        // ====================================================================
        // NHỊP 4: SÓNG ÂM LAN RỘNG & HẤT VĂNG ĐỊCH (TRÚNG SÓNG ÂM = 1 MÁU)
        // ====================================================================
        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const sw = this.shockwaves[i];
            if (sw.owner !== ball || !sw.alive) continue;

            sw.age += dt;
            let allDone = true;

            for (const ring of sw.rings) {
                if (sw.age >= ring.delay) {
                    ring.r += ring.speed * dt;
                    const prog = Math.min(1, ring.r / ring.maxR);
                    ring.alpha = Math.max(0, (1 - Math.pow(prog, 1.8)) * ring.baseAlpha);
                    if (ring.r < ring.maxR) allDone = false;
                } else {
                    allDone = false;
                }
            }

            // Quét trúng toàn bộ mục tiêu địch (bóng chính + phân thân): gây sát thương + hất văng
            for (let rIdx = 0; rIdx < sw.rings.length; rIdx++) {
                const ring = sw.rings[rIdx];
                if (sw.age >= ring.delay && ring.r >= 8) {
                    if (!ring.hitTargets) ring.hitTargets = new Set();

                    for (const target of targets) {
                        if (ring.hitTargets.has(target)) continue;
                        const d = Math.hypot(target.x - sw.x, target.y - sw.y);

                        // Khi vòng sóng chạm tới biên thân mục tiêu
                        if (ring.r + target.r >= d) {
                            ring.hitTargets.add(target);

                            // TỪNG VÒNG SÓNG ÂM GÂY 0.2 SÁT THƯƠNG
                            target.hp = Math.max(0, Math.round((target.hp - 0.2) * 10) / 10);
                            if (target.index !== undefined) {
                                target.damageTaken = (target.damageTaken || 0) + 0.2;
                                target.damagedCd = 0.25;
                                if (target.hp <= 0) target.life = 0;
                            }

                            soundManager.playWeaponHit('magic_staff', physics.cfg.sound);
                            if (onDamage) onDamage(0, 0);

                            // Hất văng mục tiêu nhịp nhàng theo hướng từ tâm nổ -> ra ngoài
                            let nx = d > 0.001 ? (target.x - sw.x) / d : (Math.random() - 0.5);
                            let ny = d > 0.001 ? (target.y - sw.y) / d : -1;
                            const pushMaxR = sw.maxRadius || 600;
                            const pushForce = Math.max(2.0, 4.2 - (d / pushMaxR) * 2.0);
                            target.vx += nx * pushForce;
                            target.vy += ny * pushForce;

                            // Hiện số sát thương bay lên từ từng vòng sóng âm (-0.2)
                            this.damagePopups.push({
                                x: target.x + (Math.random() - 0.5) * 16,
                                y: target.y - 12 - rIdx * 3,
                                text: '-0.2',
                                color: ring.color || '#c084fc',
                                life: 1.0
                            });
                        }
                    }
                }
            }

            if (allDone) {
                sw.alive = false;
            }
        }

        // ====================================================================
        // DỌN DẸP MẢNG (GARBAGE PRUNING) - TRIỆT TIÊU HOÀN TOÀN HIỆN TƯỢNG LAG
        // ====================================================================
        let bWrite = 0;
        for (let i = 0; i < this.bullets.length; i++) {
            if (this.bullets[i].alive) {
                this.bullets[bWrite++] = this.bullets[i];
            }
        }
        this.bullets.length = bWrite;

        let swWrite = 0;
        for (let i = 0; i < this.shockwaves.length; i++) {
            if (this.shockwaves[i].alive) {
                this.shockwaves[swWrite++] = this.shockwaves[i];
            }
        }
        this.shockwaves.length = swWrite;
    }

    /**
     * Bắn đạn thẳng theo hướng gậy đang chĩa
     */
    fireBullet(ball, enemy, physics) {
        const W = physics && physics.bounds ? physics.bounds.width : 640;
        const H = physics && physics.bounds ? physics.bounds.height : 640;
        const staffLen = Math.max(72, ball.r * 2.6);
        const orbDist = ball.r * 0.72 + staffLen + 14;
        let tipX = ball.x + Math.cos(ball.angle) * orbDist;
        let tipY = ball.y + Math.sin(ball.angle) * orbDist;

        // Giữ vị trí bắn nằm gọn trong khung map
        tipX = Math.max(12, Math.min(W - 12, tipX));
        tipY = Math.max(12, Math.min(H - 12, tipY));

        // Vận tốc đạn thẳng tắp, bay nhanh
        const bulletSpeed = 15.0;
        this.bullets.push({
            x: tipX,
            y: tipY,
            vx: Math.cos(ball.angle) * bulletSpeed,
            vy: Math.sin(ball.angle) * bulletSpeed,
            r: 6.5,
            owner: ball,
            target: enemy,
            trail: [],
            alive: true
        });

        // Chớp sáng tức thì ở đầu gậy
        this.flashes.push({
            x: tipX,
            y: tipY,
            r: 18,
            life: 1.0,
            color: '#38bdf8'
        });

        // SÓNG ÂM KHI BẮN RA (Muzzle Sonic Shockwaves):
        // Bung chuỗi 3 vòng sóng âm đồng tâm rực rỡ từ đầu gậy lan tỏa ra
        this.shockwaves.push({
            x: tipX,
            y: tipY,
            owner: ball,
            alive: true,
            age: 0,
            rings: [
                { r: 8, maxR: 110, speed: 14, delay: 0, color: '#38bdf8', baseAlpha: 0.95, width: 3.5 },
                { r: 6, maxR: 145, speed: 12, delay: 3, color: '#c084fc', baseAlpha: 0.85, width: 2.8 },
                { r: 5, maxR: 180, speed: 10, delay: 6, color: '#a855f7', baseAlpha: 0.75, width: 2.2 }
            ]
        });

        // Phát âm thanh bắn đạn phép
        if (soundManager.playArcaneShoot) {
            soundManager.playArcaneShoot(physics.cfg.sound);
        } else {
            soundManager.playSound('scroll_tome_hit', 0.28, physics.cfg.sound);
        }
    }

    /**
     * Nhịp 3 & 4: Nổ và bung chuỗi sóng âm lan tỏa rộng khắp toàn bộ map
     */
    triggerExplosion(x, y, attacker, defender, physics, onDamage) {
        const W = physics && physics.bounds ? physics.bounds.width : 640;
        const H = physics && physics.bounds ? physics.bounds.height : 640;
        // Bán kính phủ vượt góc chéo xa nhất của toàn bộ map để chắc chắn tràn viền
        const maxDistToCorner = Math.max(
            Math.hypot(x, y),
            Math.hypot(W - x, y),
            Math.hypot(x, H - y),
            Math.hypot(W - x, H - y)
        );
        const maxRadius = Math.max(maxDistToCorner + 80, 950);

        // Chớp sáng tinh tế ở tâm khi nổ
        this.flashes.push({
            x,
            y,
            r: 32,
            life: 1.0,
            color: '#38bdf8'
        });

        // Chuỗi sóng âm tần số cao lan tỏa toàn bộ map:
        // Tốc độ cao, giữ alpha rõ nét (ease-out fade) để sóng chạy kín khắp toàn bộ màn hình
        // Từng vòng sóng âm độc lập gây 0.2 sát thương khi chạm vào địch
        this.shockwaves.push({
            x,
            y,
            maxRadius,
            owner: attacker,
            target: defender,
            age: 0,
            rings: [
                { r: 6, speed: 13.5, delay: 0, maxR: maxRadius, baseAlpha: 1.0, alpha: 1.0, width: 3.5, color: '#38bdf8', hit: false },
                { r: 6, speed: 12.8, delay: 6, maxR: maxRadius, baseAlpha: 0.9, alpha: 0.9, width: 2.8, color: '#06b6d4', hit: false },
                { r: 6, speed: 12.0, delay: 12, maxR: maxRadius, baseAlpha: 0.8, alpha: 0.8, width: 2.4, color: '#818cf8', hit: false },
                { r: 6, speed: 11.2, delay: 18, maxR: maxRadius, baseAlpha: 0.7, alpha: 0.7, width: 2.0, color: '#a855f7', hit: false },
                { r: 6, speed: 10.4, delay: 24, maxR: maxRadius, baseAlpha: 0.6, alpha: 0.6, width: 1.8, color: '#c084fc', hit: false }
            ],
            alive: true
        });

        // Âm thanh nổ sóng âm
        if (soundManager.playSonicBlast) {
            soundManager.playSonicBlast(physics.cfg.sound);
        }
    }

    /**
     * Vẽ cây trượng, giá đỡ vầng trăng, quả cầu pha lê và các đốm bụi phép nạp năng lượng
     */
    draw(ctx, b, renderer) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);

        const staffLen = Math.max(72, b.r * 2.6);
        const gripOffset = b.r * 0.72;
        const orbDist = gripOffset + staffLen + 14;

        const charge = Math.min(1, Math.max(0, b.staffCharge || 0));

        // ====================================================================
        // 1. THÂN GẬY: Cây trượng mảnh, thuôn, màu gỗ tím than ma mị
        // ====================================================================
        const staffGrad = ctx.createLinearGradient(gripOffset, -3, gripOffset + staffLen, 3);
        staffGrad.addColorStop(0, '#160b24');
        staffGrad.addColorStop(0.5, '#2e124d');
        staffGrad.addColorStop(1, '#1b0d2c');

        ctx.fillStyle = staffGrad;
        ctx.beginPath();
        // Thân gậy thuôn dần từ gốc đến ngọn
        ctx.moveTo(gripOffset, -3.2);
        ctx.lineTo(gripOffset + staffLen, -2.0);
        ctx.lineTo(gripOffset + staffLen, 2.0);
        ctx.lineTo(gripOffset, 3.2);
        ctx.closePath();
        ctx.fill();

        // Đai khấc vàng kim ma thuật
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(gripOffset + 10, -3.5, 3.5, 7.0);
        ctx.fillRect(gripOffset + staffLen * 0.5, -3.0, 3.0, 6.0);
        ctx.fillRect(gripOffset + staffLen - 4, -2.5, 2.5, 5.0);

        // Vân xoắn ma thuật khắc dọc thân trượng phát quang tím
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let seg = 0; seg < 4; seg++) {
            const startX = gripOffset + 18 + seg * 14;
            ctx.moveTo(startX, -1.8);
            ctx.quadraticCurveTo(startX + 6, 2.2, startX + 11, -1.8);
        }
        ctx.stroke();

        // Giá đỡ vầng trăng khuyết ôm quanh quả cầu pha lê
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(gripOffset + staffLen + 6, 0, 9, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();

        // ====================================================================
        // 2. ĐẦU GẬY: Quả cầu pha lê lơ lửng, phát sáng rực rỡ khi nạp
        // ====================================================================
        const orbR = 7.0 + charge * 3.5;
        const glowBlur = 12 + charge * 32;

        ctx.shadowColor = charge > 0.7 ? '#38bdf8' : '#a855f7';
        ctx.shadowBlur = glowBlur;

        const orbGrad = ctx.createRadialGradient(orbDist - 2, -2, 1, orbDist, 0, orbR);
        orbGrad.addColorStop(0, '#ffffff');
        orbGrad.addColorStop(0.35, '#38bdf8');
        orbGrad.addColorStop(0.8, '#a855f7');
        orbGrad.addColorStop(1, '#581c87');

        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(orbDist, 0, orbR, 0, Math.PI * 2);
        ctx.fill();

        // ====================================================================
        // 3. ĐỐM BỤI PHÉP XOAY QUANH & BỊ HÚT TỤ VỀ KHI NẠP PHÉP
        // ====================================================================
        const now = performance.now() * 0.005;
        const dustCount = 5;
        const dustOrbitR = Math.max(9, 22 - charge * 12); // Bị hút tụ về khi nạp

        for (let k = 0; k < dustCount; k++) {
            const dustAngle = now + (k * Math.PI * 2) / dustCount;
            const dx = orbDist + Math.cos(dustAngle) * dustOrbitR;
            const dy = Math.sin(dustAngle) * dustOrbitR * 0.65;

            ctx.shadowColor = k % 2 === 0 ? '#38bdf8' : '#fde047';
            ctx.shadowBlur = 8;
            ctx.fillStyle = k % 2 === 0 ? '#ffffff' : '#fef08a';
            ctx.beginPath();
            ctx.arc(dx, dy, 1.8 + charge * 1.2, 0, Math.PI * 2);
            ctx.fill();
        }

        // ====================================================================
        // 4. VÒNG SÁNG MẢNH CO LẠI BÁO HIỆU "SẮP BẮN" (NHỊP 1)
        // ====================================================================
        if (charge > 0.12) {
            const ringR = Math.max(orbR + 2, 34 - charge * 22);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.6;
            ctx.globalAlpha = charge;
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(orbDist, 0, ringR, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.restore();
    }

    /**
     * Vẽ hiệu ứng đạn bay, vệt đuôi sao băng, chớp nổ và các vòng sóng âm
     */
    drawEffects(ctx, renderer) {
        // 1. Vẽ vệt đuôi & viên đạn phép (Nhịp 2)
        for (const b of this.bullets) {
            if (!b.alive) continue;

            // Vệt đuôi sao băng
            const tLen = b.trail.length;
            for (let j = 0; j < tLen; j++) {
                const p = b.trail[j];
                const alpha = (j + 1) / tLen;
                ctx.save();
                ctx.beginPath();
                ctx.arc(p.x, p.y, b.r * alpha * 0.8, 0, Math.PI * 2);
                ctx.fillStyle = alpha > 0.5 ? '#38bdf8' : '#a855f7';
                ctx.globalAlpha = alpha * 0.55;
                ctx.shadowColor = '#a855f7';
                ctx.shadowBlur = 8;
                ctx.fill();
                ctx.restore();
            }

            // Viên đạn chính
            ctx.save();
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 18;
            const bulletGrad = ctx.createRadialGradient(b.x - 1, b.y - 1, 1, b.x, b.y, b.r);
            bulletGrad.addColorStop(0, '#ffffff');
            bulletGrad.addColorStop(0.4, '#38bdf8');
            bulletGrad.addColorStop(0.85, '#a855f7');
            bulletGrad.addColorStop(1, '#6b21a8');
            ctx.fillStyle = bulletGrad;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // 2. Chớp sáng ở tâm khi nổ (Nhịp 3)
        let writeFlash = 0;
        for (let i = 0; i < this.flashes.length; i++) {
            const f = this.flashes[i];
            f.life -= 0.08;
            if (f.life > 0) {
                ctx.save();
                ctx.globalAlpha = Math.max(0, f.life);
                ctx.shadowColor = f.color || '#ffffff';
                ctx.shadowBlur = 24;
                ctx.fillStyle = f.color || '#ffffff';
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r * (2.0 - f.life), 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
                this.flashes[writeFlash++] = f;
            }
        }
        this.flashes.length = writeFlash;

        // 3. Các vòng sóng âm lan rộng (Nhịp 4)
        for (const sw of this.shockwaves) {
            if (!sw.alive) continue;
            for (const ring of sw.rings) {
                if (ring.r > 4 && ring.alpha > 0.02) {
                    ctx.save();
                    ctx.beginPath();
                    ctx.arc(sw.x, sw.y, ring.r, 0, Math.PI * 2);
                    ctx.strokeStyle = ring.color;
                    ctx.globalAlpha = ring.alpha;
                    ctx.lineWidth = ring.width;
                    ctx.shadowColor = ring.color;
                    ctx.shadowBlur = 14 * ring.alpha;
                    ctx.stroke();

                    // Đường gợn viền sáng bên trong tạo hiệu ứng sóng âm lập thể
                    ctx.beginPath();
                    ctx.arc(sw.x, sw.y, Math.max(0, ring.r - 2.5), 0, Math.PI * 2);
                    ctx.strokeStyle = '#ffffff';
                    ctx.globalAlpha = ring.alpha * 0.45;
                    ctx.lineWidth = 1;
                    ctx.stroke();
                    ctx.restore();
                }
            }
        }

        // 4. Số sát thương bay lên
        if (this.damagePopups.length > 0) {
            ctx.save();
            ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
            ctx.textAlign = 'center';
            let writePop = 0;
            for (let i = 0; i < this.damagePopups.length; i++) {
                const pop = this.damagePopups[i];
                pop.y -= 0.85;
                pop.life -= 0.035;
                if (pop.life > 0) {
                    ctx.globalAlpha = Math.max(0, pop.life);
                    ctx.fillStyle = pop.color || '#c084fc';
                    ctx.shadowColor = '#581c87';
                    ctx.shadowBlur = 8;
                    ctx.fillText(pop.text, pop.x, pop.y);
                    this.damagePopups[writePop++] = pop;
                }
            }
            this.damagePopups.length = writePop;
            ctx.restore();
        }
    }

    reset() {
        this.bullets = [];
        this.shockwaves = [];
        this.flashes = [];
        this.damagePopups = [];
    }
}
