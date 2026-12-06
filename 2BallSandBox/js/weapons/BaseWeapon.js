import { soundManager } from '../audio/SoundManager.js';

/**
 * Lớp cơ sở trừu tượng cho tất cả vũ khí trong game (OOP Pattern)
 * Mọi vũ khí mới chỉ cần kế thừa lớp này trong file riêng!
 */
export class BaseWeapon {
    constructor(options = {}) {
        this.id = options.id || 'base';
        this.name = options.name || 'Vũ khí';
        this.style = options.style ?? 0;
        this.styleName = options.styleName || '';
        this.styleTagClass = options.styleTagClass || '';
        this.previewClass = options.previewClass || '';
        this.imgClass = options.imgClass || '';
        this.iconType = options.iconType || 'div'; // 'img' | 'div'
        this.iconSrc = options.iconSrc || '';
        this.iconHtml = options.iconHtml || '';
        this.cd = options.cd ?? 10;
        this.spinMult = options.spinMult ?? 1.0;
        this.isRanged = options.isRanged ?? false;
    }

    /**
     * Tầm với vũ khí tính từ tâm bóng
     */
    getReach(ball) {
        return ball.r * 1.5;
    }

    /**
     * Đoạn thẳng biểu diễn vũ khí (cho va chạm / hiển thị)
     */
    getSegment(ball) {
        return {
            x1: ball.x,
            y1: ball.y,
            x2: ball.x + Math.cos(ball.angle) * this.getReach(ball),
            y2: ball.y + Math.sin(ball.angle) * this.getReach(ball)
        };
    }

    /**
     * Vũ khí có tham gia va chạm đấu kiếm (Clash - Keng) không?
     */
    canClash() {
        return true;
    }

    /**
     * Cập nhật góc quay vũ khí theo từng substep
     */
    updateAngle(ball, dt, config, balls) {
        ball.angle += config.spin * this.spinMult * ball.spinDir * dt;
    }

    /**
     * Độ dày vũ khí khi va chạm kiếm (Clash tolerance)
     */
    getClashThickness() {
        return 18;
    }

    /**
     * Lực giật văng bóng khi 2 vũ khí va chạm nhau
     */
    getClashRecoil() {
        return 6.0;
    }

    /**
     * Độ long chuôi / bung vũ khí gây ra cho đối thủ khi va chạm
     */
    getDislodgeInflicted() {
        return 10.0;
    }

    /**
     * Xử lý va chạm viền tường dọc (trái / phải)
     */
    onBounceWall(ball, wallSide, physics) {
        if ((ball.hammerBounces || 0) > 0) {
            ball.hammerBounces--;
            const spd = Math.hypot(ball.vx, ball.vy) * (0.92 + Math.random() * 0.15);
            if (wallSide === 'left') {
                const ang = (Math.random() - 0.5) * Math.PI * 0.75;
                ball.vx = Math.max(spd * 0.35, Math.cos(ang) * spd);
                ball.vy = Math.sin(ang) * spd;
            } else {
                const ang = Math.PI + (Math.random() - 0.5) * Math.PI * 0.75;
                ball.vx = Math.min(-spd * 0.35, Math.cos(ang) * spd);
                ball.vy = Math.sin(ang) * spd;
            }
        } else {
            ball.vx = wallSide === 'left' ? Math.abs(ball.vx) : -Math.abs(ball.vx);
        }
    }

    /**
     * Xử lý va chạm trần (Top edge)
     */
    onBounceTop(ball, physics) {
        if ((ball.hammerBounces || 0) > 0) {
            ball.hammerBounces--;
            const spd = Math.hypot(ball.vx, ball.vy) * (0.92 + Math.random() * 0.15);
            const ang = Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 0.75; // Lẩy góc xéo xuống
            ball.vx = Math.cos(ang) * spd;
            ball.vy = Math.max(spd * 0.35, Math.sin(ang) * spd);
            return;
        }

        if ((ball.gravMul || 1) < 0 && Math.abs(physics.cfg.grav) > 0.02) {
            // Sát thương va đập trần (Reverse Gravity Wall Slam)
            const impactVy = Math.abs(ball.vy);
            if (!ball.ceilingSlamCd || ball.ceilingSlamCd <= 0) {
                ball.ceilingSlamCd = 0.22;
                const baseDmg = physics.cfg.dmg || 1;
                const slamDmg = Math.max(1, Math.min(2, Math.round(impactVy * 0.1 * baseDmg)));
                ball.hp = Math.max(0, ball.hp - slamDmg);
                if (ball.index !== undefined) {
                    ball.damageTaken = (ball.damageTaken || 0) + slamDmg;
                    if (ball.hp <= 0) ball.life = 0;
                }
                soundManager.playCeilingSlam(physics.cfg.sound);
                const revWep = physics.getWeaponDef({ weaponType: 'reverse_gravity' });
                if (revWep && revWep.triggerCeilingSlam) {
                    revWep.triggerCeilingSlam(ball.x, 0, slamDmg, impactVy);
                }
            }
            physics.launchDown(ball);
        } else {
            ball.vy = Math.abs(ball.vy);
        }
    }

    /**
     * Xử lý va chạm sàn (Bottom edge)
     */
    onBounceBottom(ball, physics) {
        if (ball.isMeteorDrop) {
            ball.isMeteorDrop = false;
            ball.gravMul = 1;
            const baseDmg = physics.cfg.dmg || 1;
            const meteorDmg = Math.max(2, Math.min(3, Math.round(baseDmg * 2)));
            ball.hp = Math.max(0, ball.hp - meteorDmg);
            if (ball.index !== undefined) {
                ball.damageTaken = (ball.damageTaken || 0) + meteorDmg;
                if (ball.hp <= 0) ball.life = 0;
            }
            soundManager.playGravityMeteorImpact(physics.cfg.sound);
            const revWep = physics.getWeaponDef({ weaponType: 'reverse_gravity' });
            if (revWep && revWep.triggerFloorImpact) {
                revWep.triggerFloorImpact(ball.x, physics.bounds.height, meteorDmg, ball.r);
            }
        }

        if ((ball.hammerBounces || 0) > 0) {
            ball.hammerBounces--;
            const spd = Math.hypot(ball.vx, ball.vy) * (0.92 + Math.random() * 0.15);
            const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 0.75; // Lẩy góc xéo lên
            ball.vx = Math.cos(ang) * spd;
            ball.vy = Math.min(-spd * 0.35, Math.sin(ang) * spd);
        } else if ((ball.gravMul || 1) >= 0 && physics.cfg.grav > 0.02) {
            physics.launchUp(ball);
        } else {
            ball.vy = -Math.abs(ball.vy);
        }
    }

    /**
     * Xử lý va chạm vật lý giữa 2 quả bóng (nếu vũ khí có cơ chế đặc biệt như Kinetic Orb)
     */
    onBallCollide(ball, otherBall, speedBeforeOther, physics, onDamage) {}

    /**
     * Xử lý khi vũ khí va chạm với vũ khí của đối phương (clash)
     */
    onClash(ball, otherBall, physics) {}

    /**
     * Hook khi vũ khí gây sát thương thành công lên mục tiêu
     */
    onDamageDealt(attacker, defender, damage, physics, onDamage) {}

    /**
     * Hook khi bóng mang vũ khí này nhận sát thương
     */
    onDamageTaken(defender, attacker, physics) {}

    /**
     * Bộ điều phối sự kiện riêng của vũ khí (OOP Event Handling)
     */
    handleEvent(eventType, event, renderer) {
        const handlerName = 'on' + eventType.charAt(0).toUpperCase() + eventType.slice(1);
        if (typeof this[handlerName] === 'function') {
            this[handlerName](event, renderer);
        } else if (typeof this[eventType] === 'function') {
            this[eventType](event, renderer);
        }
    }

    /**
     * Xử lý vật lý riêng theo từng substep (nếu có, ví dụ giữ dính, co giãn...)
     */
    onSubstep(ball, otherBall, dt, physics, onDamage) {}

    /**
     * Kiểm tra và thực hiện đòn tấn công khi chạm mục tiêu
     */
    checkAttack(attacker, defender, physics, onDamage) {
        if (attacker.cd > 0) return;
        const totalReach = this.getReach(attacker);
        const tipX = attacker.x + Math.cos(attacker.angle) * totalReach;
        const tipY = attacker.y + Math.sin(attacker.angle) * totalReach;
        const reach = defender.r + 10;

        const dist = Math.hypot(tipX - defender.x, tipY - defender.y);
        if (dist < reach) {
            defender.hp -= physics.cfg.dmg;
            attacker.cd = this.cd;
            soundManager.playWeaponHit(this.id, physics.cfg.sound);
            if (onDamage) onDamage();
        }
    }

    /**
     * Vận tốc tối thiểu / năng lượng sàn cho bóng
     */
    getTargetFloorSpeed(ball, baseSpeed) {
        return Math.min(22, baseSpeed + Math.min(14, ball.kineticSpeedBonus || 0));
    }

    /**
     * Giới hạn trần vận tốc an toàn
     */
    getMaxSpeedCap(ball) {
        return ((ball.hammerLaunched || 0) > 0 || (ball.hammerBounces || 0) > 0) ? 72 : 26;
    }

    /**
     * Hook nảy sàn vọt lên
     */
    onBounceFloor(ball, baseVy, physics) {
        ball.vy = -baseVy;
        const boostSpeed = Math.min(24, physics.cfg.speed + Math.min(14, ball.kineticSpeedBonus || 0));
        ball.vx += (Math.random() - 0.5) * boostSpeed * 0.8;
    }

    /**
     * Hook nảy trần dội xuống
     */
    onBounceCeiling(ball, baseVy, physics) {
        ball.vy = baseVy;
        const boostSpeed = Math.min(24, physics.cfg.speed + Math.min(14, ball.kineticSpeedBonus || 0));
        ball.vx += (Math.random() - 0.5) * boostSpeed * 0.8;
    }

    /**
     * Cập nhật góc lăn tự nhiên của thân bóng
     */
    updateBallAngle(ball, dt) {
        ball.ballAngle += (ball.vx / Math.max(10, ball.r)) * dt * 0.7;
    }

    /**
     * Cập nhật trạng thái bóng theo frame (cooldown, thrust...)
     */
    updateBallState(ball) {
    }

    /**
     * Ghi nhận vệt đuôi (trail) của bóng
     */
    recordTrail(ball) {
        ball.trail.length = 0;
    }

    /**
     * Vẽ vệt đuôi riêng của bóng (nếu có)
     */
    drawTrail(ctx, ball, renderer) {}

    /**
     * Vẽ quầng hào quang phát sáng riêng quanh thân bóng (nếu có)
     */
    drawBallAura(ctx, ball, renderer) {}

    /**
     * Vẽ hiệu ứng tầng dưới bóng (nếu có, e.g. đường ray xe lửa)
     */
    drawUnder(ctx, renderer) {}

    /**
     * Vẽ vũ khí lên Canvas
     */
    draw(ctx, ball, renderer) {}

    /**
     * Khởi tạo lại trạng thái khi ván chơi bắt đầu lại
     */
    reset() {}

    /**
     * Vẽ hiệu ứng hạt / kỹ năng riêng của vũ khí (nếu có)
     */
    drawEffects(ctx, renderer) {}
}

