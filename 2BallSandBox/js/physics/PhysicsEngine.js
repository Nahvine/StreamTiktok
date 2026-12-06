import { soundManager } from '../audio/SoundManager.js';
import { WEAPON_REGISTRY } from '../weapons/WeaponRegistry.js';

/**
 * Xử lý toàn bộ logic vật lý: Trọng lực, nảy tường, va chạm đàn hồi, tương tác vũ khí
 */
export class PhysicsEngine {
    constructor(config, bounds) {
        this.cfg = config;
        this.bounds = bounds; // { width, height }
        this.bbCd = 0; // Cooldown va chạm bóng - bóng khi tắt vũ khí
        this.clashCd = 0; // Cooldown va chạm kiếm - kiếm
    }

    /**
     * Lấy toàn bộ thực thể mục tiêu của một phe (bóng chính + phân thân còn sống)
     */
    getTargets(targetBall) {
        if (!targetBall) return [];
        const list = [targetBall];
        if (targetBall.cloneData && Array.isArray(targetBall.cloneData.clones)) {
            for (let i = 0; i < targetBall.cloneData.clones.length; i++) {
                const c = targetBall.cloneData.clones[i];
                if (c && c.life > 0 && c.hp > 0) {
                    list.push(c);
                }
            }
        }
        return list;
    }

    /**
     * Lấy instance định nghĩa vũ khí của một quả bóng
     */
    getWeaponDef(ball) {
        if (!ball) return null;
        const type = ball.weaponType || this.cfg.weaponType;
        return WEAPON_REGISTRY[type] || WEAPON_REGISTRY.stick;
    }

    /**
     * Giữ sàn năng lượng tối thiểu (không bao giờ xìu)
     */
    keepEnergy(ball) {
        const wType = ball.weaponType || this.cfg.weaponType;
        const wDef = WEAPON_REGISTRY[wType] || WEAPON_REGISTRY.stick;
        const targetFloorSpeed = (wDef && wDef.getTargetFloorSpeed)
            ? wDef.getTargetFloorSpeed(ball, this.cfg.speed)
            : Math.min(22, this.cfg.speed + Math.min(14, ball.kineticSpeedBonus || 0));

        // Luôn giữ 1 lượng vận tốc ngang tối thiểu để không nảy dọc 1 chỗ
        const minH = targetFloorSpeed * 0.45;
        if (Math.abs(ball.vx) < minH) {
            ball.vx = (ball.vx >= 0 ? 1 : -1) * minH;
        }

        // Sàn và trần tốc độ cho bóng (chống NaN hoặc đứng im)
        let speed = Math.hypot(ball.vx, ball.vy);
        if (isNaN(speed) || speed === 0) {
            ball.vx = targetFloorSpeed * 0.7;
            ball.vy = -targetFloorSpeed * 0.7;
            speed = targetFloorSpeed;
        }

        if (speed < targetFloorSpeed && speed > 0) {
            ball.vx = (ball.vx / speed) * targetFloorSpeed;
            ball.vy = (ball.vy / speed) * targetFloorSpeed;
        }

        // Ngưỡng chặn trên an toàn: Bị Búa Chiến nện văng cực mạnh 72px/frame; The Flash 35px/frame; Bình thường 26px/frame
        const isHammerLaunched = (ball.hammerLaunched || 0) > 0 || (ball.hammerBounces || 0) > 0;
        const MAX_SPEED_CAP = isHammerLaunched ? 72 : ((wDef && wDef.getMaxSpeedCap) ? wDef.getMaxSpeedCap(ball) : 26);
        if (speed > MAX_SPEED_CAP) {
            ball.vx = (ball.vx / speed) * MAX_SPEED_CAP;
            ball.vy = (ball.vy / speed) * MAX_SPEED_CAP;
        }
    }

    /**
     * Phóng bóng vọt lên cao khi chạm sàn (v = sqrt(2gh))
     */
    launchUp(ball) {
        const g = Math.max(this.cfg.grav, 0.06);
        const frac = 0.65 + Math.random() * 0.35; // Nảy cao 65%..100% khung
        const h = frac * (this.bounds.height - 2 * ball.r);
        const baseVy = Math.sqrt(2 * g * h);
        const wType = ball.weaponType || this.cfg.weaponType;
        const wDef = WEAPON_REGISTRY[wType] || WEAPON_REGISTRY.stick;

        if (wDef && wDef.onBounceFloor) {
            wDef.onBounceFloor(ball, baseVy, this);
        } else {
            ball.vy = -baseVy;
            const boostSpeed = Math.min(24, this.cfg.speed + Math.min(14, ball.kineticSpeedBonus || 0));
            ball.vx += (Math.random() - 0.5) * boostSpeed * 0.8;
        }
    }

    /**
     * Phóng bóng dội ngược xuống dưới khi chạm trần trong trạng thái nghịch trọng lực (v = sqrt(2|g|h))
     */
    launchDown(ball) {
        const effG = Math.max(Math.abs(this.cfg.grav * (ball.gravMul || -1)), 0.06);
        const frac = 0.65 + Math.random() * 0.35; // Nảy sâu 65%..100% khung
        const h = frac * (this.bounds.height - 2 * ball.r);
        const baseVy = Math.sqrt(2 * effG * h);
        const wType = ball.weaponType || this.cfg.weaponType;
        const wDef = WEAPON_REGISTRY[wType] || WEAPON_REGISTRY.stick;

        if (wDef && wDef.onBounceCeiling) {
            wDef.onBounceCeiling(ball, baseVy, this);
        } else {
            ball.vy = baseVy; // Hướng xuống sàn
            const boostSpeed = Math.min(24, this.cfg.speed + Math.min(14, ball.kineticSpeedBonus || 0));
            ball.vx += (Math.random() - 0.5) * boostSpeed * 0.8;
        }
    }


    /**
     * Tích phân chuyển động cho 1 bước thời gian dt
     */
    integrate(ball, dt) {
        // Cập nhật đếm ngược và trạng thái Nghịch Trọng Lực (Reverse Gravity)
        if (ball.ceilingSlamCd > 0) {
            ball.ceilingSlamCd -= dt / 60;
        }

        if (ball.flipTimer > 0) {
            const dtSec = dt / 60;
            ball.flipTimer -= dtSec;
            if (ball.flipTimer > 0.6) {
                ball.gravMul = -1; // Hút hoàn toàn lên trần
                ball.isMeteorDrop = false;
            } else if (ball.flipTimer > 0.3) {
                // 0.6s -> 0.3s: Lơ lửng, hãm phanh nhẹ giữa không trung (Ý tưởng 3: Meteor Drop setup)
                ball.gravMul = 0;
                ball.vy *= Math.pow(0.85, dt * 60);
                ball.isMeteorDrop = false;
            } else if (ball.flipTimer > 0) {
                // 0.3s -> 0.0s: Cú giáng "Rơi Thịch" thiên thạch gia tốc 2.6x
                ball.gravMul = 2.6;
                ball.isMeteorDrop = true;
            } else {
                ball.flipTimer = 0;
            }
        } else if (!ball.isMeteorDrop) {
            ball.gravMul = 1;
        }

        // Tự động tắt cờ isMeteorDrop an toàn nếu bay quá 1.2s mà không chạm sàn
        if (ball.isMeteorDrop) {
            ball.meteorDropTimer = (ball.meteorDropTimer || 0) + dt / 60;
            if (ball.meteorDropTimer > 1.2) {
                ball.isMeteorDrop = false;
                ball.meteorDropTimer = 0;
                ball.gravMul = 1;
            }
        } else {
            ball.meteorDropTimer = 0;
        }

        const effGrav = this.cfg.grav * (ball.gravMul !== undefined ? ball.gravMul : 1);
        ball.vy += effGrav * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        const wDef = this.getWeaponDef(ball);
        if (ball.x - ball.r < 0) {
            ball.x = ball.r;
            wDef.onBounceWall(ball, 'left', this);
        } else if (ball.x + ball.r > this.bounds.width) {
            ball.x = this.bounds.width - ball.r;
            wDef.onBounceWall(ball, 'right', this);
        }

        // Va chạm trần: Ủy quyền cho Class vũ khí OOP
        if (ball.y - ball.r < 0) {
            ball.y = ball.r;
            wDef.onBounceTop(ball, this);
        }

        // Va chạm sàn: Ủy quyền cho Class vũ khí OOP
        if (ball.y + ball.r > this.bounds.height) {
            ball.y = this.bounds.height - ball.r;
            wDef.onBounceBottom(ball, this);
        }

        // Lăn tự nhiên của bóng theo vận tốc ngang (ủy quyền cho Class vũ khí)
        if (wDef && wDef.updateBallAngle) {
            wDef.updateBallAngle(ball, dt);
        } else {
            ball.ballAngle += (ball.vx / Math.max(10, ball.r)) * dt * 0.7;
        }


        // Vết tàn ảnh (Motion Blur Trail) & độ văng loạn xạ khi bị Búa Chiến giáng trúng
        if (ball.hammerLaunched > 0) {
            if (!ball.hammerSmashTrail) ball.hammerSmashTrail = [];
            ball.hammerSmashTrail.push({ x: ball.x, y: ball.y });
            if (ball.hammerSmashTrail.length > 12) ball.hammerSmashTrail.shift();
            ball.hammerLaunched -= dt * 60;
            if (ball.hammerLaunched <= 0) {
                ball.hammerLaunched = 0;
            }
        } else if (ball.hammerSmashTrail && ball.hammerSmashTrail.length > 0) {
            ball.hammerSmashTrail.shift();
        }

        if (this.cfg.keepE) {
            this.keepEnergy(ball);
        }
    }

    /**
     * Va chạm đàn hồi 2 bóng
     */
    collideBalls(a, b, onDamage) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.r + b.r;

        // Nếu một trong 2 bóng đang cắn dính đối phương thì không tách hay nảy đàn hồi
        if (a.bittenTarget === b || b.bittenTarget === a) return;

        if (dist === 0 || dist >= minDist) return;

        // Tách 2 bóng không bị chồng đè
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) / 2;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        // Tính vận tốc tiếp tuyến / hướng tâm
        const va = a.vx * nx + a.vy * ny;
        const vb = b.vx * nx + b.vy * ny;
        if (vb - va > 0) return; // Đang di chuyển xa nhau

        const m1 = a.mass;
        const m2 = b.mass;
        const va2 = (va * (m1 - m2) + 2 * m2 * vb) / (m1 + m2);
        const vb2 = (vb * (m2 - m1) + 2 * m1 * va) / (m1 + m2);

        // Lưu lại tốc độ trước va chạm của đối thủ thông thường
        const speedBeforeA = Math.hypot(a.vx, a.vy);
        const speedBeforeB = Math.hypot(b.vx, b.vy);

        a.vx += (va2 - va) * nx;
        a.vy += (va2 - va) * ny;
        b.vx += (vb2 - vb) * nx;
        b.vy += (vb2 - vb) * ny;

        // Gọi xử lý va chạm riêng của vũ khí (OOP BaseWeapon.onBallCollide)
        const typeA = a.weaponType || this.cfg.weaponType;
        const typeB = b.weaponType || this.cfg.weaponType;
        const wDefA = WEAPON_REGISTRY[typeA] || WEAPON_REGISTRY.stick;
        const wDefB = WEAPON_REGISTRY[typeB] || WEAPON_REGISTRY.stick;

        if (wDefA.onBallCollide) wDefA.onBallCollide(a, b, speedBeforeB, this, onDamage);
        if (wDefB.onBallCollide) wDefB.onBallCollide(b, a, speedBeforeA, this, onDamage);

        // Nếu chế độ chạm-bóng-trừ-máu đang bật (khi tắt vũ khí)
        if (!this.cfg.weapon && this.bbCd <= 0) {
            a.hp -= this.cfg.dmg;
            b.hp -= this.cfg.dmg;
            this.bbCd = 10;
            soundManager.beep(200 + Math.random() * 160, this.cfg.sound);
            if (onDamage) onDamage();
        }
    }

    checkWeaponAttack(attacker, defender, onDamage) {
        const weaponType = attacker.weaponType || this.cfg.weaponType;
        const wDef = WEAPON_REGISTRY[weaponType] || WEAPON_REGISTRY.stick;

        const hpBefore = defender.hp;
        if (wDef && wDef.checkAttack) {
            wDef.checkAttack(attacker, defender, this, onDamage);
        }

        // Nếu defender bị trúng đòn (mất máu hoặc kích hoạt hit): gọi onDamageTaken
        if (defender.hp < hpBefore) {
            const defWeaponType = defender.weaponType || this.cfg.weaponType;
            const wDefDefender = WEAPON_REGISTRY[defWeaponType];
            if (wDefDefender && wDefDefender.onDamageTaken) {
                wDefDefender.onDamageTaken(defender, attacker, this);
            }
        }
    }

    /**
     * Lấy đoạn thẳng lưỡi kiếm [Start, End] của bóng từ WEAPON_REGISTRY
     */
    getSwordSegment(ball) {
        const weaponType = ball.weaponType || this.cfg.weaponType;
        const wDef = WEAPON_REGISTRY[weaponType] || WEAPON_REGISTRY.stick;
        return wDef.getSegment(ball);
    }

    /**
     * Khoảng cách từ một điểm (px, py) tới đoạn thẳng (x1, y1) - (x2, y2)
     */
    distToSegment(px, py, x1, y1, x2, y2) {
        const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
        if (l2 === 0) return Math.hypot(px - x1, py - y1);
        let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
        t = Math.max(0, Math.min(1, t));
        return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
    }

    /**
     * Khoảng cách ngắn nhất giữa hai đoạn thẳng lưỡi kiếm
     */
    distBetweenSegments(s1, s2) {
        const distToSegment = (px, py, x1, y1, x2, y2) => this.distToSegment(px, py, x1, y1, x2, y2);

        // Kiểm tra xem 2 đoạn thẳng có cắt nhau không
        function ccw(ax, ay, bx, by, cx, cy) {
            return (cy - ay) * (bx - ax) > (by - ay) * (cx - ax);
        }
        const intersect = (
            ccw(s1.x1, s1.y1, s2.x1, s2.y1, s2.x2, s2.y2) !== ccw(s1.x2, s1.y2, s2.x1, s2.y1, s2.x2, s2.y2) &&
            ccw(s1.x1, s1.y1, s1.x2, s1.y2, s2.x1, s2.y1) !== ccw(s1.x1, s1.y1, s1.x2, s1.y2, s2.x2, s2.y2)
        );
        if (intersect) return 0;

        return Math.min(
            distToSegment(s1.x1, s1.y1, s2.x1, s2.y1, s2.x2, s2.y2),
            distToSegment(s1.x2, s1.y2, s2.x1, s2.y1, s2.x2, s2.y2),
            distToSegment(s2.x1, s2.y1, s1.x1, s1.y1, s1.x2, s1.y2),
            distToSegment(s2.x2, s2.y2, s1.x1, s1.y1, s1.x2, s1.y2)
        );
    }

    /**
     * Kiểm tra 2 thanh kiếm chạm nhau (Đấu kiếm / Kiếm kích)
     * - Phát âm thanh "Keng" thanh thoát êm tai
     * - Không mất máu
     * - Đảo ngược chiều xoay (spinDir) của cả 2 bóng
     */
    checkSwordClash(a, b, onClash) {
        if (this.clashCd > 0) return;

        const typeA = a.weaponType || this.cfg.weaponType;
        const typeB = b.weaponType || this.cfg.weaponType;

        const wDefA = WEAPON_REGISTRY[typeA] || WEAPON_REGISTRY.stick;
        const wDefB = WEAPON_REGISTRY[typeB] || WEAPON_REGISTRY.stick;

        // Nếu một trong 2 bên không tham gia đấu kiếm (canClash === false)
        if ((wDefA.canClash && !wDefA.canClash()) || (wDefB.canClash && !wDefB.canClash())) return;

        const segA = this.getSwordSegment(a);
        const segB = this.getSwordSegment(b);
        if (!segA || !segB) return;
        const d = this.distBetweenSegments(segA, segB);
        // Bề dày lưỡi kiếm/vũ khí + tolerance mở rộng khi tốc độ cao để bắt dính 100%
        const speedA = Math.hypot(a.vx, a.vy);
        const speedB = Math.hypot(b.vx, b.vy);
        const dynamicTolerance = Math.min(16, (speedA + speedB) * 0.8);
        const baseThickness = Math.max(
            wDefA.getClashThickness ? wDefA.getClashThickness() : 18,
            wDefB.getClashThickness ? wDefB.getClashThickness() : 18
        );
        const clashThreshold = baseThickness + dynamicTolerance;

        if (d < clashThreshold) {
            // Đặt cooldown ngắn để tránh va chạm liên tục từng miligiây nhưng không bỏ lỡ đòn
            this.clashCd = 10;

            // Đảo ngược chiều xoay kiếm của cả 2 người
            a.spinDir = -a.spinDir;
            b.spinDir = -b.spinDir;

            // Nảy ngược nhẹ góc kiếm và góc lăn bóng để tách rời và tạo hiệu ứng lực giật vũ khí
            a.angle += a.spinDir * 0.14;
            b.angle += b.spinDir * 0.14;
            a.ballAngle += a.spinDir * 0.16;
            b.ballAngle += b.spinDir * 0.16;

            // Cooldown đánh trúng người để 2 bên không chém trúng bóng trong nhịp đụng kiếm
            a.cd = Math.max(a.cd, 8);
            b.cd = Math.max(b.cd, 8);

            // Hai vũ khí chạm nhau: Đẩy 2 quả bóng dội văng ra xa nhau một chút
            const cdx = b.x - a.x;
            const cdy = b.y - a.y;
            const cdist = Math.hypot(cdx, cdy) || 1;
            const cnx = cdx / cdist;
            const cny = cdy / cdist;
            const clashRecoil = Math.max(
                wDefA.getClashRecoil ? wDefA.getClashRecoil() : 6.0,
                wDefB.getClashRecoil ? wDefB.getClashRecoil() : 6.0
            );
            a.vx -= cnx * clashRecoil;
            a.vy -= cny * clashRecoil;
            b.vx += cnx * clashRecoil;
            b.vy += cny * clashRecoil;

            // Kích hoạt hiệu ứng vũ khí bị bung / long ra khỏi tay cầm (Weapon Dislodge) theo OOP
            const dislodgeForA = wDefB.getDislodgeInflicted ? wDefB.getDislodgeInflicted() : 10;
            const dislodgeForB = wDefA.getDislodgeInflicted ? wDefA.getDislodgeInflicted() : 10;
            a.dislodgeDist = Math.max(a.dislodgeDist || 0, dislodgeForA);
            b.dislodgeDist = Math.max(b.dislodgeDist || 0, dislodgeForB);
            a.dislodgeTimer = 0;
            b.dislodgeTimer = 0;

            // Kích hoạt onClash cho vũ khí (ví dụ Hỏa Long Kiếm tăng tốc độ xoay khi đụng vũ khí địch)
            if (wDefA && wDefA.onClash) wDefA.onClash(a, b);
            if (wDefB && wDefB.onClash) wDefB.onClash(b, a);

            // Phát âm thanh va chạm riêng biệt cho 2 loại vũ khí
            soundManager.playWeaponClash(typeA, typeB, this.cfg.sound);

            // Điểm va chạm trung điểm chính xác giữa 2 đoạn thẳng để vẽ tia lửa
            const clashX = (segA.x2 + segB.x2) / 2;
            const clashY = (segA.y2 + segB.y2) / 2;

            if (onClash) onClash(clashX, clashY);
            return true;
        }
        return false;
    }

    /**
     * Cập nhật 1 frame vật lý với substeps chống tunneling, hỗ trợ scale thời gian
     */
    update(balls, scale, onDamage, onClash) {
        if (scale <= 0) return; // Đứng hình (hit-stop) -> không chạy vật lý
        if (this.bbCd > 0) this.bbCd--;
        if (this.clashCd > 0) this.clashCd--;

        // Tính toán số substep thông minh:
        // Chống tunneling: Khi bóng bay tốc độ cao hoặc vũ khí xoay nhanh, tăng substeps
        const b0 = balls[0];
        const b1 = balls[1];
        const dx = b1.x - b0.x;
        const dy = b1.y - b0.y;
        const distSq = dx * dx + dy * dy;
        const maxSwordReach = Math.max(b0.r * 3.5, b1.r * 3.5);
        const combinedR = b0.r + b1.r + maxSwordReach * 2;
        const nearEachOther = distSq < combinedR * combinedR;

        const maxV = Math.max(Math.hypot(b0.vx, b0.vy), Math.hypot(b1.vx, b1.vy));
        const minR = Math.min(b0.r, b1.r);
        // Tăng substeps chống tunneling, bắt dính 100% va chạm ở tốc độ cao
        const maxSub = nearEachOther ? 14 : 6;
        const sub = Math.min(maxSub, Math.max(4, Math.ceil((maxV * scale) / (minR * 0.28))));
        const dt = scale / sub;

        for (let i = 0; i < sub; i++) {
            this.integrate(b0, dt);
            this.integrate(b1, dt);

            // Cập nhật góc quay vũ khí theo từng substep để phát hiện va chạm góc quét chính xác
            for (let b of balls) {
                const wType = b.weaponType || this.cfg.weaponType;
                const wDef = WEAPON_REGISTRY[wType] || WEAPON_REGISTRY.stick;
                const spinMult = wDef.spinMult || 1.0;

                if (wDef && wDef.updateAngle) {
                    wDef.updateAngle(b, dt, this.cfg, balls);
                } else {
                    b.angle += this.cfg.spin * spinMult * b.spinDir * dt;
                }

                if (b.dizzySpin) {
                    b.ballAngle += b.dizzySpin * dt;
                    b.angle += b.dizzySpin * dt;
                    // Thêm chấn động loạng choạng vật lý trên quỹ đạo bay
                    b.vx += Math.cos(b.ballAngle * 3.5) * 0.45 * Math.abs(b.dizzySpin) * dt * 60;
                    b.vy += Math.sin(b.ballAngle * 3.5) * 0.45 * Math.abs(b.dizzySpin) * dt * 60;
                    b.dizzySpin *= Math.pow(0.94, dt * 60);
                    if (Math.abs(b.dizzySpin) < 0.01) b.dizzySpin = 0;
                }

                // Chấn động lung lay / Bung vũ khí khỏi tay cầm (Weapon Dislodge & Spring-back)
                if (b.dislodgeDist > 0.1) {
                    b.dislodgeDist *= Math.pow(0.89, dt * 60);
                    b.dislodgeTimer = (b.dislodgeTimer || 0) + dt * 60;
                    b.dislodgeWobble = Math.sin(b.dislodgeTimer * 2.2) * (b.dislodgeDist * 0.45);
                    b.dislodgeTilt = Math.sin(b.dislodgeTimer * 1.6) * (b.dislodgeDist * 0.035);
                    if (b.dislodgeDist <= 0.1) {
                        b.dislodgeDist = 0;
                        b.dislodgeWobble = 0;
                        b.dislodgeTilt = 0;
                        b.dislodgeTimer = 0;
                    }
                }
            }

            // Gọi onSubstep cho các vũ khí có ràng buộc vật lý liên tục (như cắn dính Vampire Fangs)
            const wDef0 = WEAPON_REGISTRY[b0.weaponType || this.cfg.weaponType];
            const wDef1 = WEAPON_REGISTRY[b1.weaponType || this.cfg.weaponType];
            if (wDef0 && wDef0.onSubstep) wDef0.onSubstep(b0, b1, dt, this, onDamage);
            if (wDef1 && wDef1.onSubstep) wDef1.onSubstep(b1, b0, dt, this, onDamage);

            if (nearEachOther) {
                this.collideBalls(b0, b1, onDamage);
            }

            // Kiểm tra va chạm kiếm và tấn công ngay trong từng substep (Continuous Collision Detection)
            if (this.cfg.weapon) {
                if (nearEachOther) {
                    this.checkSwordClash(b0, b1, onClash);
                }

                // Kiểm tra đòn tấn công của vũ khí OOP (cận chiến khi gần nhau, hoặc vũ khí tầm xa)
                if (wDef0 && wDef0.checkAttack && (nearEachOther || wDef0.isRanged)) {
                    const hp1Before = b1.hp;
                    wDef0.checkAttack(b0, b1, this, onDamage);
                    if (b1.hp < hp1Before) {
                        if (wDef0.onDamageDealt) wDef0.onDamageDealt(b0, b1, this);
                        if (wDef1 && wDef1.onDamageTaken) {
                            wDef1.onDamageTaken(b1, b0, this);
                        }
                    }
                }
                if (wDef1 && wDef1.checkAttack && (nearEachOther || wDef1.isRanged)) {
                    const hp0Before = b0.hp;
                    wDef1.checkAttack(b1, b0, this, onDamage);
                    if (b0.hp < hp0Before) {
                        if (wDef1.onDamageDealt) wDef1.onDamageDealt(b1, b0, this);
                        if (wDef0 && wDef0.onDamageTaken) {
                            wDef0.onDamageTaken(b0, b1, this);
                        }
                    }
                }
            }
        }

        // Cập nhật trạng thái và cooldown vũ khí riêng cho từng bóng
        for (let i = 0; i < balls.length; i++) {
            const b = balls[i];
            const weaponType = b.weaponType || this.cfg.weaponType;
            const wDef = WEAPON_REGISTRY[weaponType] || WEAPON_REGISTRY.stick;

            if (wDef && wDef.updateBallState) {
                wDef.updateBallState(b);
            } else {
                b.thrustOffset = 0;
            }

            if (b.cd > 0) b.cd--;
            if (b.dustHitCd > 0) b.dustHitCd--;

            // Vệt đuôi (trail) - Quản lý bởi class vũ khí tương ứng
            if (this.cfg.trail && wDef && wDef.recordTrail) {
                wDef.recordTrail(b);
            } else {
                b.trail.length = 0;
            }
        }

        // Tương tác vũ khí đã được xử lý hoàn tất trong từng substep chống tunneling
    }
}
