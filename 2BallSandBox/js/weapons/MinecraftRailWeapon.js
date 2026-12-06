import { BaseWeapon } from './BaseWeapon.js';
import { soundManager } from '../audio/SoundManager.js';

// Các hằng số đặc tả kỹ thuật của Đường Ray Minecraft & Đoàn Tàu
const SAMPLE_DIST = 9;      // cứ đi 9px chốt 1 điểm ray -> đường đều, mượt
const RAIL_HALF   = 7;      // nửa khoảng cách giữa 2 thanh ray
const RAIL_W      = 2.5;    // độ dày thanh ray; màu #c2ccd6 (kim loại), highlight #eef3f7
const SLEEPER_STEP= 13;     // cứ 13px đặt 1 tà vẹt
const SLEEPER_LEN = 20;     // chiều dài tà vẹt (ngang qua 2 ray, có nhô ra)
const SLEEPER_W   = 4;      // độ dày tà vẹt; màu #6b4a2b (nâu gỗ), viền #4a3320
const DRAW_TIME   = 4.0;    // 4.0 giây vẽ ray theo bóng di chuyển
const TRAIN_DELAY = 1.0;    // 1.0 giây chuẩn bị sau khi nối ray là xuất phát ngay
const NUM_CARS    = 10;     // 10 toa (Đầu máy + 9 toa Minecart ~280px dài)
const CAR_SIZE    = 24;     // cạnh khối toa
const CAR_GAP     = 28;     // khoảng cách tâm giữa 2 toa (dọc ray)
const TRAIN_SPEED = 4.6;    // px mỗi frame
const TRAIN_DMG   = 1;      // tàu cán trúng địch: -1 máu
const TRAIN_HIT_CD= 15;     // frame giữa 2 lần nhận dame
const KNOCK       = 10.0;   // lực hất văng cực mạnh của bức tường tàu

/**
 * Vũ khí / Chiêu cuối: Đường Ray Minecraft + Đoàn Tàu (Style 9)
 * - Vẽ đường ray procedural bám mượt theo chuyển động của chủ nhân (không dùng sprite).
 * - Tự động nối mượt ra mép map và triệu hồi đoàn tàu 6 toa lao vút trên đường ray.
 * - Sát thương ray và sát thương cán tàu mạnh mẽ có lực hất (knockback).
 */
export class MinecraftRailWeapon extends BaseWeapon {
    constructor() {
        super({
            id: 'minecraft_rail',
            name: 'Đường Ray & Đoàn Tàu (Minecraft)',
            style: 9,
            styleName: 'Style 9: Đường Ray Minecraft',
            styleTagClass: 'style-rail',
            previewClass: 'rail-preview',
            iconType: 'div',
            iconHtml: `<div class="rail-icon"><div class="rail-bar rail-bar-l"></div><div class="rail-ties"><span></span><span></span><span></span></div><div class="rail-bar rail-bar-r"></div><div class="rail-cart-mini"></div></div>`,
            cd: 16,
            spinMult: 1.15
        });

        this.reset();
    }

    reset() {
        this.railActive = true;
        this.railPhase = 'draw'; // 'draw' | 'route' | 'wait' | 'train' | 'end'
        this.railTime = 0;       // thời gian game (giây)
        this.railPts = [];       // [{x, y}]
        this.cumLen = [];        // [0, len1, len2, ...]
        this.totalLen = 0;
        this.train = {
            headDist: 0,
            cars: NUM_CARS
        };
        this.railHitCd = 0;
        this.trainHitCd = 0;
        this.smokeParticles = [];
        this.damagePopups = [];
        this.fadeAlpha = 1.0;
        this.rechargeTimer = 0;
        this.smokeTimer = 0;
    }

    getReach(ball) {
        return ball.r * 1.55;
    }

    getSegment(ball) {
        const reach = this.getReach(ball);
        return {
            x1: ball.x,
            y1: ball.y,
            x2: ball.x + Math.cos(ball.angle) * reach,
            y2: ball.y + Math.sin(ball.angle) * reach
        };
    }

    canClash() {
        return true;
    }

    /**
     * Tính toán khoảng cách tích lũy dọc đường ray (cumLen)
     */
    buildCumLen() {
        this.cumLen = [0];
        const n = this.railPts.length;
        for (let i = 0; i < n - 1; i++) {
            const p1 = this.railPts[i];
            const p2 = this.railPts[i + 1];
            const d = Math.hypot(p2.x - p1.x, p2.y - p1.y);
            this.cumLen.push(this.cumLen[i] + d);
        }
        this.totalLen = this.cumLen[this.cumLen.length - 1] || 0;
    }

    /**
     * Tìm vị trí {x, y, angle} trên đường ray tại quãng đường s
     */
    pointAtDist(s) {
        if (!this.cumLen || this.cumLen.length < 2 || !this.railPts || this.railPts.length < 2) return null;
        const clampedS = Math.max(0, Math.min(this.totalLen, s));

        // Binary search đoạn chứa clampedS
        let low = 0;
        let high = this.cumLen.length - 1;
        while (low <= high) {
            const mid = (low + high) >> 1;
            if (this.cumLen[mid] <= clampedS) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        const i = Math.max(0, Math.min(this.cumLen.length - 2, high));
        const segLen = this.cumLen[i + 1] - this.cumLen[i];
        const t = segLen > 0.0001 ? (clampedS - this.cumLen[i]) / segLen : 0;

        const p1 = this.railPts[i];
        const p2 = this.railPts[i + 1];
        const x = p1.x + (p2.x - p1.x) * t;
        const y = p1.y + (p2.y - p1.y) * t;
        const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

        return { x, y, angle };
    }

    /**
     * Khoảng cách ngắn nhất từ điểm (px, py) tới đoạn thẳng (x1, y1)-(x2, y2)
     */
    distToSegment(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const l2 = dx * dx + dy * dy;
        if (l2 === 0) return Math.hypot(px - x1, py - y1);
        let t = ((px - x1) * dx + (py - y1) * dy) / l2;
        t = Math.max(0, Math.min(1, t));
        const projX = x1 + t * dx;
        const projY = y1 + t * dy;
        return Math.hypot(px - projX, py - projY);
    }

    /**
     * Chốt đường ray (Route to nearest border at 10s)
     */
    routeToNearestBorder(owner, physics) {
        if (this.railPts.length === 0) return;
        const E = this.railPts[this.railPts.length - 1];

        // Hướng bay hiện tại của bóng owner
        const spd = Math.hypot(owner.vx, owner.vy) || 1;
        const dir = { x: owner.vx / spd, y: owner.vy / spd };

        const W = (physics.bounds && physics.bounds.width) || 640;
        const H = (physics.bounds && physics.bounds.height) || 640;

        // Tìm cạnh biên gần nhất
        const dLeft = E.x;
        const dRight = W - E.x;
        const dTop = E.y;
        const dBottom = H - E.y;
        const minD = Math.min(dLeft, dRight, dTop, dBottom);

        let T = { x: E.x, y: E.y };
        if (minD === dLeft) T = { x: 0, y: E.y };
        else if (minD === dRight) T = { x: W, y: E.y };
        else if (minD === dTop) T = { x: E.x, y: 0 };
        else T = { x: E.x, y: H };

        // Nối mượt bằng Bezier bậc 2
        const distET = Math.hypot(T.x - E.x, T.y - E.y);
        const ctrl = {
            x: E.x + dir.x * distET * 0.6,
            y: E.y + dir.y * distET * 0.6
        };

        const steps = Math.max(3, Math.ceil(distET / SAMPLE_DIST));
        for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            const inv = 1 - t;
            const bx = inv * inv * E.x + 2 * inv * t * ctrl.x + t * t * T.x;
            const by = inv * inv * E.y + 2 * inv * t * ctrl.y + t * t * T.y;
            this.railPts.push({ x: bx, y: by });
        }

        this.buildCumLen();
        this.railPhase = 'wait'; // Chờ tới 12s triệu hồi đoàn tàu
    }

    /**
     * Vòng lặp vật lý chính theo từng substep (chống tunneling, chuẩn scale)
     */
    onSubstep(owner, enemy, dt, physics, onDamage) {
        // Cooldown hồi lại chiêu thức sau khi kết thúc một chu kỳ tàu
        if (!this.railActive) {
            this.rechargeTimer += dt / 60;
            if (this.rechargeTimer >= 2.5) { // Hồi chiêu 2.5 giây rồi bắt đầu đợt ray mới
                this.reset();
            }
            return;
        }

        this.railTime += dt / 60;

        // 1. PHA_DRAW (0s -> 10s): Bóng đi tới đâu ghi điểm ray tới đó
        if (this.railPhase === 'draw') {
            const last = this.railPts[this.railPts.length - 1];
            if (!last) {
                this.railPts.push({ x: owner.x, y: owner.y });
            } else if (Math.hypot(owner.x - last.x, owner.y - last.y) >= SAMPLE_DIST) {
                this.railPts.push({ x: owner.x, y: owner.y });
            }

            if (this.railTime >= DRAW_TIME) {
                this.railPhase = 'route';
                this.routeToNearestBorder(owner, physics);
            }
        }
        // 2. PHA_WAIT (10s -> 12s): Chờ 2 giây chuẩn bị xuất phát
        else if (this.railPhase === 'wait') {
            if (this.railTime >= DRAW_TIME + TRAIN_DELAY) {
                this.railPhase = 'train';
                this.train.headDist = 0;
            }
        }
        // 3. PHA_TRAIN (>= 12s): Đoàn tàu chạy dọc đường ray
        else if (this.railPhase === 'train') {
            this.train.headDist += TRAIN_SPEED * dt;
            const tailDist = this.train.headDist - (NUM_CARS - 1) * CAR_GAP;
            if (tailDist > this.totalLen) {
                this.railPhase = 'end';
            }

            // Nhả hạt khói từ ống khói đầu máy
            this.smokeTimer += dt;
            if (this.smokeTimer >= 4) {
                this.smokeTimer = 0;
                const headPt = this.pointAtDist(this.train.headDist);
                if (headPt) {
                    this.smokeParticles.push({
                        x: headPt.x - Math.cos(headPt.angle) * 3,
                        y: headPt.y - Math.sin(headPt.angle) * 3,
                        vx: (Math.random() - 0.5) * 0.4 - Math.cos(headPt.angle) * 0.6,
                        vy: -0.6 - Math.random() * 0.6,
                        r: 2.5 + Math.random() * 2,
                        life: 1.0,
                        decay: 0.035
                    });
                }
            }

            // ============================================================
            // TÀU HỎA HOẠT ĐỘNG NHƯ MỘT BỨC TƯỜNG RẮN CHẮC (SOLID WALL OBSTACLE)
            // Cả người triển khai (owner) lẫn kẻ địch (enemy) chạm vào đều bật nảy lại, không thể xuyên qua
            // Kẻ địch bị cán trúng sẽ nhận thêm -8 sát thương
            // ============================================================
            if (this.trainHitCd > 0) this.trainHitCd -= dt;

            // Kiểm tra va chạm với owner và toàn bộ mục tiêu địch (bóng chính + phân thân)
            const enemyTargets = (physics && typeof physics.getTargets === 'function')
                ? physics.getTargets(enemy)
                : [enemy];

            const ballsToCheck = [
                { ball: owner, isEnemy: false }
            ];
            for (const t of enemyTargets) {
                ballsToCheck.push({ ball: t, isEnemy: true });
            }

            const minCollisionDist = CAR_SIZE * 0.55; // Bán kính khối toa tàu

            for (const { ball, isEnemy } of ballsToCheck) {
                for (let k = 0; k < NUM_CARS; k++) {
                    const carDist = this.train.headDist - k * CAR_GAP;
                    if (carDist < 0 || carDist > this.totalLen) continue;

                    const carPt = this.pointAtDist(carDist);
                    if (!carPt) continue;

                    const dx = ball.x - carPt.x;
                    const dy = ball.y - carPt.y;
                    const dist = Math.hypot(dx, dy);
                    const minDist = minCollisionDist + ball.r;

                    if (dist < minDist) {
                        // 1. CHỐNG XUYÊN QUA (SOLID PENETRATION RESOLUTION):
                        // Đẩy bóng bật ngay ra khỏi thân toa tàu
                        const nx = dist > 0.001 ? dx / dist : Math.cos(carPt.angle + Math.PI / 2);
                        const ny = dist > 0.001 ? dy / dist : Math.sin(carPt.angle + Math.PI / 2);
                        const penetration = minDist - dist;
                        ball.x += nx * penetration;
                        ball.y += ny * penetration;

                        // 2. BẬT NẢY ĐÀN HỒI (ELASTIC BOUNCE KHỎI BỨC TƯỜNG TÀU):
                        // Vận tốc tiếp xúc pháp tuyến
                        const carVx = Math.cos(carPt.angle) * TRAIN_SPEED;
                        const carVy = Math.sin(carPt.angle) * TRAIN_SPEED;
                        const relVx = ball.vx - carVx;
                        const relVy = ball.vy - carVy;
                        const normalVel = relVx * nx + relVy * ny;

                        if (normalVel < 0) {
                            // Bật dội lại với hệ số đàn hồi 1.15
                            const restitution = 1.15;
                            ball.vx -= (1 + restitution) * normalVel * nx;
                            ball.vy -= (1 + restitution) * normalVel * ny;
                        }

                        // Cộng thêm xung lượng quán tính cực mạnh từ đầu tàu
                        ball.vx += nx * 2.5 + Math.cos(carPt.angle) * (KNOCK * 0.4);
                        ball.vy += ny * 2.5 + Math.sin(carPt.angle) * (KNOCK * 0.4);

                        // 3. SÁT THƯƠNG (CHỈ ÁP DỤNG LÊN KẺ ĐỊCH / PHÂN THÂN, OWNER MIỄN NHIỄM SÁT THƯƠNG):
                        if (isEnemy && this.trainHitCd <= 0) {
                            ball.hp = Math.max(0, ball.hp - TRAIN_DMG);
                            if (ball.index !== undefined) {
                                ball.damageTaken = (ball.damageTaken || 0) + TRAIN_DMG;
                                ball.damagedCd = 0.25;
                                if (ball.hp <= 0) ball.life = 0;
                            }

                            this.trainHitCd = TRAIN_HIT_CD;
                            this.damagePopups.push({
                                x: ball.x,
                                y: ball.y - 12,
                                text: '-1',
                                color: '#ef4444',
                                life: 1.2
                            });

                            if (onDamage) {
                                if (ball.index !== undefined) {
                                    // Phân thân không áp dụng slow-motion
                                    onDamage(0, 0, { type: 'train_impact', x: carPt.x, y: carPt.y });
                                } else {
                                    onDamage(40, 240, { type: 'train_impact', x: carPt.x, y: carPt.y });
                                }
                            }
                            soundManager.playSound('sword_hit', 0.8);
                        }

                        soundManager.beep(isEnemy ? 180 : 360, physics.cfg.sound);
                        break; // Đã xử lý va chạm với toa tàu gần nhất cho bóng này
                    }
                }
            }
        }
        // 4. PHA_END: Mờ dần rồi kết thúc
        else if (this.railPhase === 'end') {
            this.fadeAlpha -= 0.03 * dt;
            if (this.fadeAlpha <= 0) {
                this.railActive = false;
                this.rechargeTimer = 0;
            }
        }

        // Cập nhật khói xe lửa
        for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
            const sp = this.smokeParticles[i];
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            sp.r += 0.12 * dt;
            sp.life -= sp.decay * dt;
            if (sp.life <= 0) {
                this.smokeParticles.splice(i, 1);
            }
        }
    }

    /**
     * Đòn tấn công cận chiến xoay tròn bằng cần gạt / xẻng Minecraft gắn vào bóng
     */
    checkAttack(attacker, defender, physics, onDamage) {
        if (attacker.cd > 0) return;
        const totalReach = this.getReach(attacker);
        const tipX = attacker.x + Math.cos(attacker.angle) * totalReach;
        const tipY = attacker.y + Math.sin(attacker.angle) * totalReach;
        const reach = defender.r + 12;

        const dist = Math.hypot(tipX - defender.x, tipY - defender.y);
        if (dist < reach) {
            defender.hp -= physics.cfg.dmg;
            attacker.cd = this.cd;
            soundManager.playWeaponHit(this.id, physics.cfg.sound);
            if (onDamage) onDamage(0, 0);
        }
    }

    /**
     * Vẽ vũ khí gắn vào thân bóng (Chiếc Cuốc Sắt Minecraft phong cách voxel)
     */
    draw(ctx, b, renderer) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);

        const pickLen = Math.max(48, b.r * 1.6);
        const gripOffset = b.r * 0.7;

        // Cán gỗ (Minecraft wooden stick)
        ctx.strokeStyle = '#8d5524';
        ctx.lineWidth = 4;
        ctx.lineCap = 'square';
        ctx.beginPath();
        ctx.moveTo(gripOffset, 0);
        ctx.lineTo(gripOffset + pickLen, 0);
        ctx.stroke();

        // Lưỡi cuốc sắt Minecraft (Iron Pickaxe head)
        const tipX = gripOffset + pickLen;
        ctx.fillStyle = '#d1d5db';
        ctx.strokeStyle = '#4b5563';
        ctx.lineWidth = 1.5;

        ctx.beginPath();
        ctx.moveTo(tipX - 4, -14);
        ctx.lineTo(tipX + 6, -10);
        ctx.lineTo(tipX + 6, 10);
        ctx.lineTo(tipX - 4, 14);
        ctx.lineTo(tipX, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }

    /**
     * VẼ ĐƯỜNG RAY & ĐOÀN TÀU DƯỚI BÓNG (Theo đúng mục 4, 6, 8 của đặc tả)
     */
    drawUnder(ctx, renderer) {
        if (!this.railActive || this.railPts.length < 2) return;

        ctx.save();
        ctx.globalAlpha = Math.max(0, this.fadeAlpha);

        // 1. VẼ TÀ VẸT TRƯỚC (drawSleepers)
        this.drawSleepers(ctx);

        // 2. VẼ 2 THANH RAY ĐÈ LÊN (drawRails)
        this.drawRails(ctx);

        // 3. VẼ ĐOÀN TÀU (drawTrain)
        if (this.railPhase === 'train' || this.railPhase === 'end') {
            this.drawTrain(ctx);
        }

        ctx.restore();
    }

    /**
     * Vẽ các tà vẹt gỗ vuông vắn Minecraft cách đều SLEEPER_STEP (13px)
     */
    drawSleepers(ctx) {
        const total = (this.totalLen > 0) ? this.totalLen : this.computeTempTotalLen();
        if (total < 10) return;

        ctx.fillStyle = '#6b4a2b';
        ctx.strokeStyle = '#4a3320';
        ctx.lineWidth = 1;

        for (let s = 6; s <= total; s += SLEEPER_STEP) {
            const pt = (this.totalLen > 0) ? this.pointAtDist(s) : this.tempPointAtDist(s);
            if (!pt) continue;

            const nAngle = pt.angle + Math.PI / 2;
            ctx.save();
            ctx.translate(pt.x, pt.y);
            ctx.rotate(nAngle);

            // Tà vẹt gỗ ngang qua 2 ray
            ctx.fillRect(-SLEEPER_LEN / 2, -SLEEPER_W / 2, SLEEPER_LEN, SLEEPER_W);
            ctx.strokeRect(-SLEEPER_LEN / 2, -SLEEPER_W / 2, SLEEPER_LEN, SLEEPER_W);

            // Hai đinh tán ray nhỏ xíu (Minecraft track pins)
            ctx.fillStyle = '#374151';
            ctx.fillRect(-RAIL_HALF - 1, -1, 2, 2);
            ctx.fillRect(RAIL_HALF - 1, -1, 2, 2);
            ctx.fillStyle = '#6b4a2b';

            ctx.restore();
        }
    }

    /**
     * Vẽ 2 thanh ray kim loại song song (#c2ccd6) kèm highlight sáng bóng
     */
    drawRails(ctx) {
        const pts = this.railPts;
        const n = pts.length;
        if (n < 2) return;

        const leftRail = [];
        const rightRail = [];

        for (let i = 0; i < n; i++) {
            let dx, dy;
            if (i === 0) {
                dx = pts[1].x - pts[0].x;
                dy = pts[1].y - pts[0].y;
            } else if (i === n - 1) {
                dx = pts[n - 1].x - pts[n - 2].x;
                dy = pts[n - 1].y - pts[n - 2].y;
            } else {
                dx = pts[i + 1].x - pts[i - 1].x;
                dy = pts[i + 1].y - pts[i - 1].y;
            }

            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len;
            const ny = dx / len;

            leftRail.push({ x: pts[i].x + nx * RAIL_HALF, y: pts[i].y + ny * RAIL_HALF });
            rightRail.push({ x: pts[i].x - nx * RAIL_HALF, y: pts[i].y - ny * RAIL_HALF });
        }

        // Vẽ 2 ray kim loại
        ctx.strokeStyle = '#c2ccd6';
        ctx.lineWidth = RAIL_W;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Ray trái
        ctx.beginPath();
        ctx.moveTo(leftRail[0].x, leftRail[0].y);
        for (let i = 1; i < n; i++) ctx.lineTo(leftRail[i].x, leftRail[i].y);
        ctx.stroke();

        // Ray phải
        ctx.beginPath();
        ctx.moveTo(rightRail[0].x, rightRail[0].y);
        for (let i = 1; i < n; i++) ctx.lineTo(rightRail[i].x, rightRail[i].y);
        ctx.stroke();

        // Lằn highlight mảnh phía trên tạo độ bóng kim loại (#eef3f7)
        ctx.strokeStyle = '#eef3f7';
        ctx.lineWidth = 1;

        ctx.beginPath();
        ctx.moveTo(leftRail[0].x, leftRail[0].y);
        for (let i = 1; i < n; i++) ctx.lineTo(leftRail[i].x, leftRail[i].y);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(rightRail[0].x, rightRail[0].y);
        for (let i = 1; i < n; i++) ctx.lineTo(rightRail[i].x, rightRail[i].y);
        ctx.stroke();
    }

    /**
     * Vẽ đoàn tàu 6 toa (Đầu máy + Toa chở hàng kiểu Minecart)
     */
    drawTrain(ctx) {
        if (!this.cumLen || this.cumLen.length < 2) return;

        // Vẽ các khớp nối giữa các toa trước
        ctx.strokeStyle = '#2d3139';
        ctx.lineWidth = 3;
        for (let k = 0; k < NUM_CARS - 1; k++) {
            const d1 = this.train.headDist - k * CAR_GAP;
            const d2 = this.train.headDist - (k + 1) * CAR_GAP;
            if (d1 < 0 || d2 > this.totalLen) continue;

            const p1 = this.pointAtDist(d1);
            const p2 = this.pointAtDist(d2);
            if (p1 && p2) {
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();
            }
        }

        // Vẽ từng toa (toa đuôi vẽ trước, đầu máy vẽ sau)
        for (let k = NUM_CARS - 1; k >= 0; k--) {
            const carDist = this.train.headDist - k * CAR_GAP;
            if (carDist < 0 || carDist > this.totalLen) continue;

            const pt = this.pointAtDist(carDist);
            if (!pt) continue;

            ctx.save();
            ctx.translate(pt.x, pt.y);
            ctx.rotate(pt.angle);

            // ĐẦU MÁY (k === 0): Khối vuông bo góc #3a3f4b, viền tối
            if (k === 0) {
                // Thân đầu máy
                ctx.fillStyle = '#3a3f4b';
                ctx.strokeStyle = '#1e222a';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(-CAR_SIZE / 2, -CAR_SIZE / 2, CAR_SIZE, CAR_SIZE, 3);
                ctx.fill();
                ctx.stroke();

                // Ống khói nhỏ trên nóc
                ctx.fillStyle = '#1e222a';
                ctx.fillRect(-CAR_SIZE * 0.25, -CAR_SIZE * 0.35, CAR_SIZE * 0.5, CAR_SIZE * 0.7);

                // Đèn pha vàng glow ở mặt trước (theo hướng đi)
                const lampX = CAR_SIZE / 2 - 2;
                ctx.fillStyle = '#fde047';
                ctx.beginPath();
                ctx.arc(lampX, 0, 3.5, 0, Math.PI * 2);
                ctx.fill();

                // Quầng sáng đèn pha chiếu về phía trước
                ctx.fillStyle = 'rgba(253, 224, 71, 0.2)';
                ctx.beginPath();
                ctx.moveTo(lampX, 0);
                ctx.lineTo(lampX + 35, -16);
                ctx.lineTo(lampX + 35, 16);
                ctx.closePath();
                ctx.fill();
            }
            // TOA THƯỜNG (k > 0): Khối vuông Minecart #4a5060, 4 ri-vê góc, cửa sổ sáng mờ #cfe3ff
            else {
                ctx.fillStyle = '#4a5060';
                ctx.strokeStyle = '#272b34';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(-CAR_SIZE / 2, -CAR_SIZE / 2, CAR_SIZE, CAR_SIZE, 2.5);
                ctx.fill();
                ctx.stroke();

                // 4 chấm ri-vê kim loại ở 4 góc
                ctx.fillStyle = '#1e222a';
                const off = CAR_SIZE / 2 - 3;
                ctx.fillRect(-off, -off, 2, 2);
                ctx.fillRect(off - 2, -off, 2, 2);
                ctx.fillRect(-off, off - 2, 2, 2);
                ctx.fillRect(off - 2, off - 2, 2, 2);

                // Ô cửa sổ / nắp khoang mờ màu lam ngọc (#cfe3ff)
                ctx.fillStyle = 'rgba(207, 227, 255, 0.75)';
                ctx.fillRect(-CAR_SIZE * 0.25, -CAR_SIZE * 0.25, CAR_SIZE * 0.5, CAR_SIZE * 0.5);
            }

            ctx.restore();
        }

        // Vẽ khói xe lửa bay lên
        if (this.smokeParticles.length > 0) {
            ctx.fillStyle = 'rgba(209, 213, 219, 0.65)';
            for (const sp of this.smokeParticles) {
                ctx.globalAlpha = Math.max(0, sp.life * 0.6 * this.fadeAlpha);
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = this.fadeAlpha;
        }
    }

    /**
     * VẼ HIỆU ỨNG TRÊN MẶT BÓNG (Damage Popups & Bụi tia lửa)
     */
    drawEffects(ctx, renderer) {
        // Vẽ chữ số sát thương bay lên trực quan (-3 khi chạm ray, -8 khi tàu cán)
        if (this.damagePopups.length > 0) {
            ctx.save();
            ctx.font = 'bold 13px "Courier New", monospace';
            ctx.textAlign = 'center';
            let writePop = 0;
            for (let i = 0; i < this.damagePopups.length; i++) {
                const pop = this.damagePopups[i];
                pop.y -= 0.8;
                pop.life -= 0.035;

                if (pop.life > 0) {
                    ctx.globalAlpha = Math.max(0, pop.life);
                    ctx.fillStyle = pop.color || '#ef4444';
                    ctx.fillText(pop.text, pop.x, pop.y);
                    this.damagePopups[writePop++] = pop;
                }
            }
            this.damagePopups.length = writePop;
            ctx.restore();
        }
    }

    // Helper tính độ dài tạm thời khi đang ở PHA_DRAW
    computeTempTotalLen() {
        let len = 0;
        for (let i = 0; i < this.railPts.length - 1; i++) {
            len += Math.hypot(this.railPts[i + 1].x - this.railPts[i].x, this.railPts[i + 1].y - this.railPts[i].y);
        }
        return len;
    }

    tempPointAtDist(targetDist) {
        let acc = 0;
        for (let i = 0; i < this.railPts.length - 1; i++) {
            const p1 = this.railPts[i];
            const p2 = this.railPts[i + 1];
            const d = Math.hypot(p2.x - p1.x, p2.y - p1.y);
            if (d < 0.001) continue;
            if (acc + d >= targetDist) {
                const t = (targetDist - acc) / d;
                return {
                    x: p1.x + (p2.x - p1.x) * t,
                    y: p1.y + (p2.y - p1.y) * t,
                    angle: Math.atan2(p2.y - p1.y, p2.x - p1.x)
                };
            }
            acc += d;
        }
        return null;
    }
}
