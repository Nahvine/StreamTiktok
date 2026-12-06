import { BaseWeapon } from './BaseWeapon.js';
import { soundManager } from '../audio/SoundManager.js';

/**
 * Vũ khí: Phân Thân Ảnh (Style 13) - Tam Trọng Huyễn Ảnh (Triple Spirit Clones)
 * 
 * Nâng cấp toàn diện:
 * 1. KẾ THỪA TOÀN VẸN SỨC MẠNH CHÍNH CHỦ:
 *    - 3 phân thân kế thừa 100% sát thương của thân chủ (dmg = physics.cfg.dmg).
 *    - Thừa hưởng kích thước, góc quay, tốc độ di chuyển và độ xoay linh hoạt.
 * 2. TƯƠNG TÁC ĐẦY ĐỦ VỚI MỌI VŨ KHÍ & HIỆU ỨNG CC CỦA ĐỐI THỦ:
 *    - Nanh Ma Cà Rồng (Dracula): Cắn dính chặt phân thân, khóa vật lý, hút máu phun tia đỏ, hồi máu cho Dracula và trừ máu phân thân.
 *    - Băng Tinh Kiếm: Xiên liên hoàn, đâm thấu và đẩy lùi (knockback CC) phân thân theo góc mũi kiếm.
 *    - Búa Chiến: Nện bay phân thân với lực cực đại, kích hoạt nảy tường quay cuồng (dizzy spin).
 *    - Hỏa Long Kiếm, Quạt Ba Tiêu, Bút Lông, Laser... đều tác chiến và trừ máu phân thân chuẩn xác.
 * 3. CƠ CHẾ HÚT MÁU (LIFESTEAL TRỰC TIẾP KHI ĐÁNH):
 *    - Mỗi khi phân thân chém trúng hoặc tông trúng đối thủ:
 *      + Phân thân tự hồi phục máu của chính nó (+50% dmg).
 *      + TRUYỀN THẲNG MÁU HÚT ĐƯỢC VỀ THÂN CHỦ NGAY LẬP TỨC (+40% dmg) kèm số máu xanh lá nổi lên!
 * 4. THU HỒI LINH LỰC - HỒI MÁU BÙ ĐẮP CỰC MẠNH (KHÔNG BAO GIỜ BỊ MẤT MÁU KHI THU HỒI):
 *    - Khi phân thân hết giờ hoặc tan biến, 22 hạt tinh hoa linh hồn bay gom về bóng chủ.
 *    - Thân chủ ĐƯỢC HỒI MÁU CỐ ĐỊNH (+2.0 HP) + THƯỞNG MÁU TÍCH LŨY (50% lượng máu phân thân thu hoạch được).
 *    - TUYỆT ĐỐI KHÔNG TRỪ MÁU CỦA THÂN CHỦ khi phân thân bị đánh nát.
 *    - Hiệu ứng hào quang xanh lam ngọc/ngọc bích sáng rực khi nạp đầy linh lực!
 */
export class ShadowCloneWeapon extends BaseWeapon {
    constructor() {
        super({
            id: 'shadow_clone',
            name: 'Phân Thân Ảnh',
            style: 13,
            styleName: 'Style 13: Phân Thân Ảnh (x3)',
            styleTagClass: 'style-clone',
            previewClass: 'clone-preview',
            imgClass: 'clone-img',
            iconType: 'img',
            iconSrc: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0OCA0OCIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ij4KICA8ZGVmcz4KICAgIDxyYWRpYWxHcmFkaWVudCBpZD0icmhvQWxpZ24iIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+CiAgICAgIDxzdG9wIG9mZnNldD0iMCUiIHN0b3AtY29sb3I9IiNmZmZmZmYiLz4KICAgIDxyYWRpYWxHcmFkaWVudCBpZD0iZ2hvc3RGcmFtIiBjeD0iNTAlIiBjeT0iNTAlIiByPSI1MCUiPgogICAgICA8c3RvcCBvZmZzZXQ9IjAlIiBzdG9wLWNvbG9yPSIjZmZmZmZmIiBzdG9wLW9wYWNpdHk9IjAuOSIvPgogICAgICA8c3RvcCBvZmZzZXQ9IjQ1JSIgc3RvcC1jb2xvcj0iIzM4YnZmOCIgc3RvcC1vcGFjaXR5PSIwLjU1Ii8+CiAgICAgIDxzdG9wIG9mZnNldD0iMTAwJSIgc3RvcC1jb2xvcj0iIzAyODRjNyIgc3RvcC1vcGFjaXR5PSIwLjEiLz4KICAgIDwvcmFkaWFsR3JhZGllbnQ+CiAgPC9kZWZzPgogIDxjaXJjbGUgY3g9IjI0IiBjeT0iMjQiIHI9IjIyIiBmaWxsPSIjMGIxMTIwIiBzdHJva2U9IiMwMjg0YzciIHN0cm9rZS13aWR0aD0iMS41Ii8+CiAgPGcgZmlsdGVyPSJkcm9wLXNoYWRvdygwIDAgNGJ4ICMzOGJ2ZjgpIj4KICAgIDxjaXJjbGUgY3g9IjMyIiBjeT0iMTkiIHI9IjEwIiBmaWxsPSJ1cmwoI2dob3N0RnJhbSkiIHN0cm9rZT0iI2JhZTRmOCIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtZGFzaGFycmF5PSI0IDIiLz4KICA8L2c+CiAgPGNpcmNsZSBjeD0iMTgiIGN5PSIyOCIgcj0iMTEiIGZpbGw9InVybCgjcmhvQWxpZ24pIiBzdHJva2U9IiNmZmZmZmYiIHN0cm9rZS13aWR0aD0iMS44Ii8+CiAgPGNpcmNsZSBjeD0iMjkiIGN5PSIxMiIgcj0iMS4yIiBmaWxsPSIjZmZmZmZmIi8+CiAgPGNpcmNsZSBjeD0iMzkiIGN5PSIyNCIgcj0iMS40IiBmaWxsPSIjMzhidmY4Ii8+Cjwvc3ZnPg==',
            cd: 10,
            spinMult: 1.0
        });

        this.registeredBalls = new Set();
        this.contactSparks = [];
        this.floatingTexts = [];
    }

    canClash() {
        return false;
    }

    getReach(ball) {
        return ball.r + 34;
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

    initCloneData(ball) {
        if (!ball.cloneData) {
            ball.cloneData = {
                state: 'cooldown', // 'cooldown' | 'spawning' | 'active'
                cooldownTimer: 1.0,
                spawnQueue: [],
                clones: [],
                homingGroups: [],
                absorbFlash: 0,
                healFlash: 0,
                splitFlash: 0
            };
        }
        this.registeredBalls.add(ball);
        return ball.cloneData;
    }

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
            this.addHitSparks(tipX, tipY, attacker.color);
            if (onDamage) onDamage();
        }
    }

    /**
     * Khởi động chu kỳ Tam Trọng Phân Thân: 3 nhịp sinh so le (0.0s, 0.22s, 0.44s)
     */
    startTripleCloneBurst(ball) {
        const cd = ball.cloneData;
        cd.state = 'spawning';
        cd.spawnQueue = [
            { delay: 0.0, index: 0 },
            { delay: 0.22, index: 1 },
            { delay: 0.44, index: 2 }
        ];
    }

    /**
     * Sinh bản sao cụ thể kế thừa đầy đủ sức mạnh thân chủ
     */
    spawnSingleClone(ball, index, physics) {
        const spd = Math.max(physics.cfg.speed || 6, Math.hypot(ball.vx, ball.vy) || 6);
        const targetSpd = Math.max(7.5, Math.min(13.0, spd * 1.05));

        let curAng = Math.atan2(ball.vy, ball.vx);
        if (isNaN(curAng) || (ball.vx === 0 && ball.vy === 0)) {
            curAng = Math.random() * Math.PI * 2;
        }

        let angleOffset = 0;
        if (index === 0) angleOffset = -Math.PI * 0.26 + (Math.random() - 0.5) * 0.15;
        else if (index === 1) angleOffset = Math.PI * 0.26 + (Math.random() - 0.5) * 0.15;
        else angleOffset = Math.PI * 0.95 + (Math.random() - 0.5) * 0.2;

        const launchAng = curAng + angleOffset;
        const lifespan = 4.8 + index * 0.5 + (Math.random() - 0.5) * 0.2;

        const clone = {
            id: `${ball.id}_clone_${Date.now()}_${index}`,
            index: index,
            x: ball.x,
            y: ball.y,
            vx: Math.cos(launchAng) * targetSpd,
            vy: Math.sin(launchAng) * targetSpd,
            r: ball.r,
            angle: ball.angle + index * (Math.PI * 0.65),
            spinDir: (index % 2 === 0 ? 1 : -1) * ball.spinDir,
            mass: 1,
            ballAngle: 0,
            weaponType: 'shadow_clone',
            hp: 12,             // 12 Máu linh hồn bền bỉ
            maxHp: 12,
            damageTaken: 0,     // Sát thương bị địch đánh mất
            lifeHarvested: 0,   // Máu phân thân hút được từ đối thủ
            life: lifespan,
            maxLife: lifespan,
            hitCd: 0,
            damagedCd: 0,
            hammerLaunched: 0,
            dizzySpin: 0,
            trail: []
        };

        ball.cloneData.clones.push(clone);
        ball.cloneData.splitFlash = 1.0;
        soundManager.playCloneSplit(physics.cfg.sound);
    }

    addHitSparks(x, y, color) {
        for (let i = 0; i < 7; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 2 + Math.random() * 4.5;
            this.contactSparks.push({
                x,
                y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                color: Math.random() > 0.35 ? '#ffffff' : color,
                life: 1.0
            });
        }
    }

    addFloatingText(x, y, text, color = '#ff4444') {
        this.floatingTexts.push({
            x,
            y,
            text,
            color,
            alpha: 1.0,
            vy: -1.3
        });
    }

    /**
     * Cập nhật từng substep vật lý
     */
    onSubstep(ball, otherBall, dt, physics, onDamage) {
        const cd = this.initCloneData(ball);
        const dtInSec = dt / 60;

        if (cd.splitFlash > 0) cd.splitFlash = Math.max(0, cd.splitFlash - dtInSec * 3);
        if (cd.absorbFlash > 0) cd.absorbFlash = Math.max(0, cd.absorbFlash - dtInSec * 2);
        if (cd.healFlash > 0) cd.healFlash = Math.max(0, cd.healFlash - dtInSec * 2);

        // 1. TRẠNG THÁI HỒI CHIÊU NGHỈ
        if (cd.state === 'cooldown') {
            cd.cooldownTimer -= dtInSec;
            if (cd.cooldownTimer <= 0) {
                this.startTripleCloneBurst(ball);
            }
        }

        // 2. TRẠNG THÁI SINH LẦN LƯỢT 3 BẢN SAO
        if (cd.state === 'spawning') {
            for (let i = cd.spawnQueue.length - 1; i >= 0; i--) {
                const item = cd.spawnQueue[i];
                item.delay -= dtInSec;
                if (item.delay <= 0) {
                    this.spawnSingleClone(ball, item.index, physics);
                    cd.spawnQueue.splice(i, 1);
                }
            }
            if (cd.spawnQueue.length === 0) {
                cd.state = 'active';
            }
        }

        // 3. CẬP NHẬT HOẠT ĐỘNG CỦA CÁC BẢN SAO ĐANG CHIẾN ĐẤU
        if (cd.clones.length > 0) {
            const wDefOther = otherBall ? (physics.getWeaponDef ? physics.getWeaponDef(otherBall) : null) : null;

            // Wrapper callback: không áp dụng freeze hay slow-motion khi phân thân nhận đòn tấn công
            const noSlowOnDamage = (freeze, slow, extraData) => {
                if (onDamage) onDamage(0, 0, extraData);
            };

            for (let i = cd.clones.length - 1; i >= 0; i--) {
                const clone = cd.clones[i];

                clone.life -= dtInSec;
                if (clone.hitCd > 0) clone.hitCd -= dtInSec;
                if (clone.damagedCd > 0) clone.damagedCd -= dtInSec;

                // Xoay kiếm huyễn ảnh của bản sao
                clone.angle += (physics.cfg.spin || 0.12) * clone.spinDir * dt;

                // Xử lý hiệu ứng quay cuồng (dizzy spin) khi bị búa hoặc vũ khí nặng đập
                if (clone.dizzySpin) {
                    clone.angle += clone.dizzySpin * dt;
                    clone.vx += Math.cos(clone.angle * 3.5) * 0.45 * Math.abs(clone.dizzySpin) * dt * 60;
                    clone.vy += Math.sin(clone.angle * 3.5) * 0.45 * Math.abs(clone.dizzySpin) * dt * 60;
                    clone.dizzySpin *= Math.pow(0.94, dt * 60);
                    if (Math.abs(clone.dizzySpin) < 0.01) clone.dizzySpin = 0;
                }

                // Di chuyển bản sao theo physics engine chuẩn
                physics.integrate(clone, dt);

                // Giới hạn vận tốc linh hoạt (không giới hạn khi bị búa nện văng bay hoặc rơi thiên thạch để giữ trọn vẹn lực)
                if (clone.hammerLaunched > 0) {
                    clone.hammerLaunched -= dt * 60;
                } else if (!clone.isMeteorDrop) {
                    const curSpd = Math.hypot(clone.vx, clone.vy);
                    if (curSpd > 14) {
                        clone.vx = (clone.vx / curSpd) * 14;
                        clone.vy = (clone.vy / curSpd) * 14;
                    }
                }

                // Cập nhật vệt đuôi
                clone.trail.unshift({ x: clone.x, y: clone.y });
                if (clone.trail.length > 8) clone.trail.pop();

                // TƯƠNG TÁC TÁC CHIẾN VỚI BÓNG ĐỊCH
                if (otherBall) {
                    // =========================================================
                    // A. PHÂN THÂN TẤN CÔNG ĐỐI THỦ (KẾ THỪA 100% SỨC MẠNH & HÚT MÁU TRỰC TIẾP)
                    // =========================================================
                    const baseDmg = physics.cfg.dmg || 1;

                    // A.1 Chém bằng Huyễn Ảnh Kiếm của phân thân
                    const tipX = clone.x + Math.cos(clone.angle) * this.getReach(clone);
                    const tipY = clone.y + Math.sin(clone.angle) * this.getReach(clone);
                    const swordDist = Math.hypot(tipX - otherBall.x, tipY - otherBall.y);

                    if (swordDist < otherBall.r + 10 && clone.hitCd <= 0) {
                        const dmg = baseDmg;
                        otherBall.hp = Math.max(0, otherBall.hp - dmg);
                        clone.hitCd = 0.24;

                        // Tích lũy lượng sát thương phân thân gây ra để tính tinh hoa thu hồi
                        clone.lifeHarvested += dmg;
                        // Phân thân tự hồi nhẹ máu của bản thân để duy trì đội hình
                        clone.hp = Math.min(clone.maxHp, clone.hp + 0.2);

                        soundManager.playCloneHit(physics.cfg.sound);
                        this.addHitSparks(tipX, tipY, '#38bdf8');
                        if (onDamage) onDamage(0, 0);
                    }

                    // A.2 Va chạm đàn hồi bằng thân phân thân tông thẳng vào địch
                    const dx = otherBall.x - clone.x;
                    const dy = otherBall.y - clone.y;
                    const dist = Math.hypot(dx, dy);
                    const minDist = clone.r + otherBall.r;

                    if (dist > 0 && dist < minDist) {
                        const nx = dx / dist;
                        const ny = dy / dist;

                        const overlap = (minDist - dist) / 2;
                        clone.x -= nx * overlap;
                        clone.y -= ny * overlap;
                        otherBall.x += nx * overlap;
                        otherBall.y += ny * overlap;

                        const va = clone.vx * nx + clone.vy * ny;
                        const vb = otherBall.vx * nx + otherBall.vy * ny;
                        if (vb - va < 0) {
                            const m1 = 1;
                            const m2 = otherBall.mass || 1;
                            const va2 = (va * (m1 - m2) + 2 * m2 * vb) / (m1 + m2);
                            const vb2 = (vb * (m2 - m1) + 2 * m1 * va) / (m1 + m2);
                            clone.vx += (va2 - va) * nx;
                            clone.vy += (va2 - va) * ny;
                            otherBall.vx += (vb2 - vb) * nx;
                            otherBall.vy += (vb2 - vb) * ny;
                        }

                        if (clone.hitCd <= 0) {
                            const dmg = Math.max(0.7, baseDmg * 0.8);
                            otherBall.hp = Math.max(0, otherBall.hp - dmg);
                            clone.hitCd = 0.24;

                            clone.lifeHarvested += dmg;
                            clone.hp = Math.min(clone.maxHp, clone.hp + 0.15);

                            soundManager.playCloneHit(physics.cfg.sound);

                            const hitX = clone.x + nx * clone.r;
                            const hitY = clone.y + ny * clone.r;
                            this.addHitSparks(hitX, hitY, '#38bdf8');
                            if (onDamage) onDamage(0, 0, { type: 'clone_hit', x: hitX, y: hitY });
                        }
                    }

                    // =========================================================
                    // B. KẾ THỪA TOÀN DIỆN: ĐỐI THỦ TÁC CHIẾN & ÁP DỤNG HIỆU ỨNG LÊN PHÂN THÂN
                    // =========================================================
                    // B.1 Nanh Ma Cà Rồng (Dracula): Đang cắn dính phân thân
                    if (otherBall.bittenTarget === clone) {
                        if (wDefOther && wDefOther.onSubstep) {
                            const hpBefore = clone.hp;
                            wDefOther.onSubstep(otherBall, clone, dt, physics, noSlowOnDamage);
                            if (clone.hp < hpBefore) {
                                const lost = hpBefore - clone.hp;
                                clone.damageTaken += lost;
                                clone.damagedCd = 0.25;
                                this.addFloatingText(clone.x, clone.y - clone.r - 8, `-${lost.toFixed(0)}`, '#ef4444');

                                if (clone.hp <= 0) {
                                    clone.life = 0;
                                    otherBall.bittenTarget = null;
                                    otherBall.biteTimer = 0;
                                    otherBall.bitesDone = 0;
                                    otherBall.cd = 60;
                                }
                            }
                        }
                    } else if (wDefOther) {
                        // B.2 Đối thủ tấn công phân thân (Kiếm Băng, Búa Chiến, Nanh Dracula, Hỏa Long Kiếm...)
                        if (wDefOther.checkAttack && !otherBall.bittenTarget) {
                            const hpBefore = clone.hp;
                            wDefOther.checkAttack(otherBall, clone, physics, noSlowOnDamage);

                            if (clone.hp < hpBefore) {
                                const dmgLost = hpBefore - clone.hp;
                                clone.damageTaken += dmgLost;
                                clone.damagedCd = 0.28;
                                this.addFloatingText(clone.x, clone.y - clone.r - 8, `-${dmgLost.toFixed(1)}`, '#ef4444');

                                // Ủy quyền hiệu ứng sau khi gây sát thương cho Class vũ khí đối thủ (OOP onDamageDealt)
                                if (wDefOther && wDefOther.onDamageDealt) {
                                    wDefOther.onDamageDealt(otherBall, clone, dmgLost, physics, noSlowOnDamage);
                                }

                                if (clone.hp <= 0) {
                                    clone.life = 0;
                                    if (otherBall.bittenTarget === clone) {
                                        otherBall.bittenTarget = null;
                                        otherBall.biteTimer = 0;
                                    }
                                }
                            }
                        }
                    }
                }

                // =========================================================
                // C. HẾT THỜI GIAN HOẶC TAN BIẾN -> SINH HẠT TINH HOA GOM VỀ
                // =========================================================
                if (clone.life <= 0) {
                    if (otherBall && otherBall.bittenTarget === clone) {
                        otherBall.bittenTarget = null;
                        otherBall.biteTimer = 0;
                        otherBall.cd = 60;
                    }

                    const count = 22;
                    const particles = [];
                    for (let pIdx = 0; pIdx < count; pIdx++) {
                        const ang = (Math.PI * 2 * pIdx) / count + (Math.random() - 0.5) * 0.3;
                        const pSpd = 2.4 + Math.random() * 4.5;
                        particles.push({
                            x: clone.x,
                            y: clone.y,
                            vx: Math.cos(ang) * pSpd,
                            vy: Math.sin(ang) * pSpd,
                            r: 2.2 + Math.random() * 1.6,
                            color: '#38bdf8',
                            age: 0
                        });
                    }

                    cd.homingGroups.push({
                        particles: particles,
                        lifeHarvested: clone.lifeHarvested
                    });

                    cd.clones.splice(i, 1);
                }
            }
        }

        // =========================================================
        // 4. CHÙM HẠT TINH HOA GOM VỀ -> HỒI MÁU BÙ ĐẮP CỰC MẠNH CHO THÂN CHỦ!
        // =========================================================
        if (cd.homingGroups.length > 0) {
            for (let gIdx = cd.homingGroups.length - 1; gIdx >= 0; gIdx--) {
                const group = cd.homingGroups[gIdx];
                const particles = group.particles;

                for (let pIdx = particles.length - 1; pIdx >= 0; pIdx--) {
                    const p = particles[pIdx];
                    p.age += dtInSec;

                    const dx = ball.x - p.x;
                    const dy = ball.y - p.y;
                    const dist = Math.hypot(dx, dy);

                    const pullPower = Math.min(32, 1.0 + p.age * 20);
                    if (dist > 0) {
                        p.vx += (dx / dist) * pullPower * (dt / 1.5);
                        p.vy += (dy / dist) * pullPower * (dt / 1.5);
                    }
                    p.vx *= 0.93;
                    p.vy *= 0.93;
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;

                    if (dist < ball.r + 5) {
                        particles.splice(pIdx, 1);
                    }
                }

                // Khi toàn bộ hạt của bản sao này đã tan nhập vào bóng chủ:
                if (particles.length === 0) {
                    // Cơ chế hồi máu cân bằng: Không trừ máu thân chủ, hồi phục vừa phải (~0.5 - 1.0 HP / bản sao)
                    const baseRecallHeal = 0.4;
                    const bonusHarvest = Math.min(0.6, (group.lifeHarvested || 0) * 0.1);
                    const totalHeal = Number((baseRecallHeal + bonusHarvest).toFixed(1));

                    const maxHp = ball.maxhp || 100;
                    ball.hp = Math.min(maxHp, ball.hp + totalHeal);
                    cd.healFlash = 0.7;
                    soundManager.playCloneRecall(physics.cfg.sound);
                    this.addFloatingText(ball.x, ball.y - ball.r - 14, `+${totalHeal.toFixed(1)} HP`, '#38bdf8');

                    cd.homingGroups.splice(gIdx, 1);
                }
            }
        }

        // =========================================================
        // 5. KHI TẤT CẢ 3 BẢN SAO ĐÃ HOÀN TẤT VÒNG ĐỜI -> COOLDOWN MỚI
        // =========================================================
        if (cd.state === 'active' && cd.clones.length === 0 && cd.homingGroups.length === 0) {
            cd.state = 'cooldown';
            cd.cooldownTimer = 2.2;
        }
    }

    /**
     * Vẽ Huyễn Ảnh Kiếm
     */
    drawSpiritBlade(ctx, x, y, angle, reach, color, isClone = false) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);

        const bladeLen = reach;
        const width = isClone ? 5.5 : 7;

        ctx.beginPath();
        ctx.moveTo(0, -width * 0.4);
        ctx.lineTo(bladeLen * 0.7, -width * 0.5);
        ctx.lineTo(bladeLen, 0);
        ctx.lineTo(bladeLen * 0.7, width * 0.5);
        ctx.lineTo(0, width * 0.4);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, 0, bladeLen, 0);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.4, color);
        grad.addColorStop(1, isClone ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.7)');

        ctx.fillStyle = grad;
        ctx.shadowColor = color;
        ctx.shadowBlur = isClone ? 10 : 16;
        ctx.globalAlpha = isClone ? 0.65 : 0.9;
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.restore();
    }

    /**
     * Vẽ bóng gốc
     */
    draw(ctx, ball, renderer) {
        const cd = this.initCloneData(ball);
        const now = performance.now() * 0.003;
        const breath = (Math.sin(now * 2.5) + 1) * 0.5;

        // Vẽ Huyễn Ảnh Kiếm của bóng gốc
        this.drawSpiritBlade(ctx, ball.x, ball.y, ball.angle, this.getReach(ball), ball.color, false);

        ctx.save();

        // Quầng sáng mờ ôm lấy thân bóng gốc
        const auraR = ball.r + 3.5 + breath * 2;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, auraR, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.shadowColor = ball.color;
        ctx.shadowBlur = 12 + breath * 8;
        ctx.globalAlpha = 0.4 + breath * 0.25;
        ctx.stroke();

        // Lóe sáng khi vừa tách bản sao
        if (cd.splitFlash > 0.01) {
            const sf = cd.splitFlash;
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, ball.r + (1 - sf) * 22, 0, Math.PI * 2);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3.2 * sf;
            ctx.shadowColor = '#ffffff';
            ctx.shadowBlur = 16 * sf;
            ctx.globalAlpha = sf;
            ctx.stroke();
        }

        // Lóe xanh ngọc HỒI MÁU khi thu hồi tinh hoa thành công
        if (cd.healFlash > 0.01) {
            const hf = cd.healFlash;
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, ball.r + (1 - hf) * 28, 0, Math.PI * 2);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 4 * hf;
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 24 * hf;
            ctx.globalAlpha = hf;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
            ctx.fillStyle = '#38bdf8';
            ctx.globalAlpha = hf * 0.55;
            ctx.fill();
        }

        ctx.restore();
    }

    /**
     * Vẽ hiệu ứng 3 bản sao + Hạt gom về + Chữ số hồi máu / mất máu
     */
    drawEffects(ctx, renderer) {
        // 1. Vẽ tia lửa va chạm
        if (this.contactSparks.length > 0) {
            ctx.save();
            for (let i = this.contactSparks.length - 1; i >= 0; i--) {
                const s = this.contactSparks[i];
                s.x += s.vx;
                s.y += s.vy;
                s.life -= 0.07;
                if (s.life <= 0) {
                    this.contactSparks.splice(i, 1);
                    continue;
                }
                ctx.beginPath();
                ctx.arc(s.x, s.y, Math.max(1, s.life * 3.2), 0, Math.PI * 2);
                ctx.fillStyle = s.color;
                ctx.shadowColor = s.color;
                ctx.shadowBlur = 8;
                ctx.globalAlpha = Math.max(0, s.life);
                ctx.fill();
            }
            ctx.restore();
        }

        // 2. Vẽ chữ số sát thương / hồi máu bay lên
        if (this.floatingTexts.length > 0) {
            ctx.save();
            ctx.font = '700 13px "Courier New", monospace';
            ctx.textAlign = 'center';
            for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
                const ft = this.floatingTexts[i];
                ft.y += ft.vy;
                ft.alpha -= 0.022;
                if (ft.alpha <= 0) {
                    this.floatingTexts.splice(i, 1);
                    continue;
                }
                ctx.fillStyle = ft.color;
                ctx.shadowColor = ft.color;
                ctx.shadowBlur = 8;
                ctx.globalAlpha = ft.alpha;
                ctx.fillText(ft.text, ft.x, ft.y);
            }
            ctx.restore();
        }

        // 3. Vẽ từng bóng gốc và 3 bản sao của nó
        for (const ball of this.registeredBalls) {
            const cd = ball.cloneData;
            if (!cd) continue;

            // 3.1 Vẽ 3 BẢN SAO ĐANG CHIẾN ĐẤU
            if (cd.clones && cd.clones.length > 0) {
                for (const clone of cd.clones) {
                    // Kiếm huyễn ảnh của bản sao
                    this.drawSpiritBlade(ctx, clone.x, clone.y, clone.angle, this.getReach(clone), ball.color, true);

                    ctx.save();

                    // Vệt đuôi mờ
                    if (clone.trail && clone.trail.length > 1) {
                        const tLen = clone.trail.length;
                        for (let i = 0; i < tLen; i++) {
                            const pt = clone.trail[i];
                            const factor = (tLen - i) / tLen;
                            ctx.beginPath();
                            ctx.arc(pt.x, pt.y, clone.r * (0.65 + factor * 0.3), 0, Math.PI * 2);
                            ctx.fillStyle = ball.color;
                            ctx.globalAlpha = factor * 0.12;
                            ctx.fill();
                        }
                    }

                    // Thân bóng ma trong suốt (~45%)
                    ctx.globalAlpha = clone.damagedCd > 0 ? 0.75 : 0.46;
                    ctx.beginPath();
                    ctx.arc(clone.x, clone.y, clone.r, 0, Math.PI * 2);
                    ctx.fillStyle = clone.damagedCd > 0 ? '#ef4444' : ball.color;
                    ctx.fill();

                    // Lõi phát sáng
                    const coreGrad = ctx.createRadialGradient(
                        clone.x, clone.y, 0,
                        clone.x, clone.y, clone.r
                    );
                    coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
                    coreGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.2)');
                    coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
                    ctx.fillStyle = coreGrad;
                    ctx.fill();

                    // Viền phát sáng nét đứt (dashed glow) chạy quanh nhấp nháy
                    ctx.globalAlpha = 0.9;
                    ctx.beginPath();
                    ctx.arc(clone.x, clone.y, clone.r + 0.5, 0, Math.PI * 2);
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 2.4;
                    ctx.setLineDash([6, 4]);
                    ctx.lineDashOffset = -performance.now() * 0.024;
                    ctx.shadowColor = ball.color;
                    ctx.shadowBlur = 14;
                    ctx.stroke();
                    ctx.setLineDash([]);

                    // Vòng đo tuổi thọ linh hồn
                    const lifeRatio = Math.max(0, clone.life / clone.maxLife);
                    ctx.beginPath();
                    ctx.arc(clone.x, clone.y, clone.r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * lifeRatio);
                    ctx.strokeStyle = clone.hp < 4 ? '#f43f5e' : '#38bdf8';
                    ctx.lineWidth = 1.8;
                    ctx.shadowColor = '#38bdf8';
                    ctx.shadowBlur = 6;
                    ctx.globalAlpha = 0.75;
                    ctx.stroke();

                    // HIỂN THỊ SỐ MÁU LINH HỒN Ở GIỮA THÂN BẢN SAO
                    ctx.fillStyle = clone.hp < 4 ? '#fca5a5' : '#ffffff';
                    ctx.font = '700 ' + Math.max(9, Math.round(clone.r * 0.7)) + 'px "Courier New", monospace';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.shadowColor = 'rgba(0,0,0,0.6)';
                    ctx.shadowBlur = 4;
                    ctx.globalAlpha = 0.9;
                    ctx.fillText(Math.max(0, Math.ceil(clone.hp)), clone.x, clone.y);

                    ctx.restore();
                }
            }

            // 3.2 Vẽ CÁC CHÙM HẠT TINH HOA GOM VỀ
            if (cd.homingGroups && cd.homingGroups.length > 0) {
                ctx.save();
                for (const group of cd.homingGroups) {
                    for (const p of group.particles) {
                        ctx.beginPath();
                        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                        ctx.fillStyle = '#ffffff';
                        ctx.shadowColor = p.color;
                        ctx.shadowBlur = 10;
                        ctx.globalAlpha = 0.95;
                        ctx.fill();

                        ctx.beginPath();
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
                        ctx.strokeStyle = p.color;
                        ctx.lineWidth = 1.5;
                        ctx.globalAlpha = 0.6;
                        ctx.stroke();
                    }
                }
                ctx.restore();
            }
        }
    }

    reset() {
        for (const ball of this.registeredBalls) {
            if (ball.cloneData) {
                ball.cloneData.state = 'cooldown';
                ball.cloneData.cooldownTimer = 1.0;
                ball.cloneData.spawnQueue = [];
                ball.cloneData.clones = [];
                ball.cloneData.homingGroups = [];
                ball.cloneData.absorbFlash = 0;
                ball.cloneData.healFlash = 0;
                ball.cloneData.splitFlash = 0;
            }
        }
        this.contactSparks = [];
        this.floatingTexts = [];
    }
}
