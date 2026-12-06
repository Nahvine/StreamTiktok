import { WEAPON_REGISTRY } from '../weapons/WeaponRegistry.js';

import { WEAPON_DRAWERS } from './WeaponDrawers.js';

/**
 * Render đối tượng game lên HTML5 Canvas theo kiến trúc OOP module hóa.
 * Renderer chỉ quản lý nền tảng vẽ chung (Grid, Ball, Sparks, HitFlash).
 * Mọi logic tạo hình và hiệu ứng hạt riêng của vũ khí được phân quyền hoàn toàn cho Class vũ khí đó.
 */
export class Renderer {
    constructor(canvas, config) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.cfg = config;
        this.width = canvas.width;
        this.height = canvas.height;
        this.hitFlash = 0;
        this.shakeIntensity = 0;
        this.sparks = [];
        this.MAX_SPARKS = 50;

        // Tương thích ngược: cache hình ảnh dùng chung nếu cần
        this.swordImg = new Image();
        this.swordImg.src = 'assets/weapons/swords/fire_sword_hd.png?v=2';
        this.iceSwordImg = new Image();
        this.iceSwordImg.src = 'assets/weapons/swords/ice_sword_hd.png?v=1';
        this.leafImg = new Image();
        this.leafImg.src = 'assets/weapons/leaves/leaf_oriented.png';
        this.penImg = new Image();
        this.penImg.src = 'assets/weapons/pens/pen_oriented.png?v=2';
        this.scrollClosedImg = new Image();
        this.scrollClosedImg.src = 'assets/weapons/scrolls/scroll_closed.png?v=1';
        this.scrollOpenImg = new Image();
        this.scrollOpenImg.src = 'assets/weapons/scrolls/scroll_open.png?v=1';
    }

    triggerFlash() {
        this.hitFlash = 1;
    }

    triggerShake(amount = 16) {
        this.shakeIntensity = Math.max(this.shakeIntensity, amount);
    }

    triggerClashSparks(x, y) {
        // Tạo chùm tia lửa kim loại rực sáng khi 2 kiếm va chạm
        const count = Math.min(12, this.MAX_SPARKS - this.sparks.length);
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = 2 + Math.random() * 5;
            this.sparks.push({
                x,
                y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                life: 1.0,
                color: Math.random() > 0.4 ? '#fff5cc' : '#ff7700'
            });
        }
    }

    /**
     * Bộ điều phối sự kiện vũ khí chung (OOP Event Dispatcher)
     * Tự động định tuyến sự kiện tới Class vũ khí tương ứng hoặc broadcast
     */
    dispatchWeaponEvent(event) {
        if (!event) return;
        if (event.shake) {
            this.triggerShake(event.shake);
            this.triggerFlash();
        }
        if (!event.type) return;

        // 1. Gửi trực tiếp cho vũ khí cụ thể nếu có định danh
        if (event.weaponType && WEAPON_REGISTRY[event.weaponType]?.handleEvent) {
            if (WEAPON_REGISTRY[event.weaponType].handleEvent(event.type, event, this)) return;
        }

        // 2. Broadcast cho các Class vũ khí đăng ký xử lý sự kiện này (OOP Event Routing)
        for (const key in WEAPON_REGISTRY) {
            const w = WEAPON_REGISTRY[key];
            if (w && typeof w.handleEvent === 'function') {
                if (w.handleEvent(event.type, event, this)) return;
            }
        }

        // 3. Dự phòng tương thích ngược (Legacy Fallback)
        if (event.type === 'leaf_burst') this.triggerLeafBurst(event.x, event.y);
        else if (event.type === 'ink_slash') this.triggerInkSlash(event.x, event.y);
        else if (event.type === 'scroll_strike') this.triggerScrollStrike(event.x, event.y, event.attacker, event.defender);
        else if (event.type === 'rod_hook') this.triggerRodHook(event.x, event.y, event.attacker, event.defender);
        else if (event.type === 'rod_snap') this.triggerRodSnap(event.x, event.y);
    }

    // Các hàm trigger ủy nhiệm cho Class vũ khí tương ứng (OOP Delegation)
    triggerLeafBurst(x, y) {
        if (WEAPON_REGISTRY.leaf_fan && WEAPON_REGISTRY.leaf_fan.triggerLeafBurst) {
            WEAPON_REGISTRY.leaf_fan.triggerLeafBurst(x, y);
        }
    }

    triggerInkSlash(x, y) {
        if (WEAPON_REGISTRY.brush_pen && WEAPON_REGISTRY.brush_pen.triggerInkSlash) {
            WEAPON_REGISTRY.brush_pen.triggerInkSlash(x, y);
        }
    }

    triggerRuneBurst(x, y, color = '#38bdf8', scale = 1.0) {
        if (WEAPON_REGISTRY.brush_pen && WEAPON_REGISTRY.brush_pen.triggerRuneBurst) {
            WEAPON_REGISTRY.brush_pen.triggerRuneBurst(x, y, color, scale);
        }
    }

    triggerScrollStrike(tipX, tipY, attacker, defender) {
        if (WEAPON_REGISTRY.scroll_tome && WEAPON_REGISTRY.scroll_tome.triggerScrollStrike) {
            WEAPON_REGISTRY.scroll_tome.triggerScrollStrike(tipX, tipY, attacker, defender);
        }
    }

    triggerRodHook(hookX, hookY, attacker, defender) {
        if (WEAPON_REGISTRY.fishing_rod && WEAPON_REGISTRY.fishing_rod.triggerRodHook) {
            WEAPON_REGISTRY.fishing_rod.triggerRodHook(hookX, hookY, attacker, defender);
        }
    }

    triggerRodSnap(x, y) {
        if (WEAPON_REGISTRY.fishing_rod && WEAPON_REGISTRY.fishing_rod.triggerRodSnap) {
            WEAPON_REGISTRY.fishing_rod.triggerRodSnap(x, y);
        }
    }

    render(balls) {
        this.balls = balls;
        const { ctx, canvas } = this;
        const W = canvas.width;
        const H = canvas.height;

        // Xoá toàn bộ màn hình trước mỗi frame
        ctx.clearRect(0, 0, W, H);

        // Hiệu ứng rung chấn màn hình (Screen Shake)
        let shook = false;
        if (this.shakeIntensity > 0.05) {
            shook = true;
            const rx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
            const ry = (Math.random() - 0.5) * 2 * this.shakeIntensity;
            ctx.save();
            ctx.translate(rx, ry);
            this.shakeIntensity *= 0.82;
        }

        // 1. Vẽ lưới nền mờ
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.lineWidth = 1;
        for (let i = 1; i < 8; i++) {
            ctx.beginPath();
            ctx.moveTo((W / 8) * i, 0);
            ctx.lineTo((W / 8) * i, H);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(0, (H / 8) * i);
            ctx.lineTo(W, (H / 8) * i);
            ctx.stroke();
        }

        // 2. Hiệu ứng flash khi có sát thương
        if (this.hitFlash > 0.01) {
            ctx.fillStyle = `rgba(255,255,255,${this.hitFlash * 0.6})`;
            ctx.fillRect(0, 0, W, H);
            this.hitFlash *= 0.9;
        }

        // 2.5. Vẽ các hiệu ứng tầng nền / đường ray xe lửa bên dưới bóng (OOP BaseWeapon.drawUnder)
        const drawnUnderWeapons = new Set();
        for (const b of balls) {
            const wType = b.weaponType || this.cfg.weaponType;
            const wDef = WEAPON_REGISTRY[wType];
            if (wDef && wDef.drawUnder && !drawnUnderWeapons.has(wDef)) {
                drawnUnderWeapons.add(wDef);
                wDef.drawUnder(ctx, this);
            }
        }

        // 3. Vẽ từng quả bóng
        for (const b of balls) {
            const wType = b.weaponType || this.cfg.weaponType;
            const wDef = WEAPON_REGISTRY[wType];

            // Vệt đuôi (trail) - Được ủy quyền hoàn toàn cho Class vũ khí vẽ (ví dụ The Flash)
            if (wDef && wDef.drawTrail) {
                wDef.drawTrail(ctx, b, this);
            }

            // Vệt tàn ảnh mờ kéo dài (Motion Blur Trail) khi bị Búa Chiến nện văng
            if (b.hammerSmashTrail && b.hammerSmashTrail.length > 0) {
                ctx.save();
                const hLen = b.hammerSmashTrail.length;
                for (let i = 0; i < hLen; i++) {
                    const pt = b.hammerSmashTrail[i];
                    const a = (i + 1) / hLen;
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, b.r * (0.65 + a * 0.35), 0, Math.PI * 2);
                    ctx.fillStyle = b.color;
                    ctx.globalAlpha = a * 0.35;
                    ctx.shadowColor = '#ffffff';
                    ctx.shadowBlur = 8;
                    ctx.fill();
                }
                ctx.restore();
            }

            // Quầng hào quang phát sáng riêng của vũ khí (OOP BaseWeapon.drawBallAura, ví dụ Dracula)
            if (wDef && wDef.drawBallAura) {
                wDef.drawBallAura(ctx, b, this);
            }

            // Thân quả bóng chính
            ctx.save();
            const vampDrain = b.vampDrainPulse || 0;
            if (vampDrain > 0) {
                ctx.globalAlpha = Math.max(0.45, 1.0 - vampDrain * 0.45);
                ctx.shadowColor = '#64748b';
                ctx.shadowBlur = 12;
            } else {
                ctx.shadowColor = b.color;
                ctx.shadowBlur = 24;
            }

            // Nếu có avatar người chơi: vẽ clip tròn avatar 100% sắc nét, không bị tối màu
            if (b.player && b.player.avatarImg && b.player.avatarImg.complete && b.player.avatarImg.naturalWidth > 0) {
                ctx.save();
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r - 1.5, 0, Math.PI * 2);
                ctx.clip();
                // Vẽ ảnh avatar nguyên bản sắc nét
                ctx.drawImage(b.player.avatarImg, b.x - b.r + 1.5, b.y - b.r + 1.5, (b.r - 1.5) * 2, (b.r - 1.5) * 2);
                ctx.restore();

                // Viền neon phát sáng nổi bật bao quanh avatar
                ctx.save();
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
                ctx.strokeStyle = b.color;
                ctx.lineWidth = 3.5;
                ctx.shadowColor = b.color;
                ctx.shadowBlur = 14;
                ctx.stroke();
                ctx.restore();
            } else {
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
                ctx.fillStyle = b.color;
                ctx.fill();
            }
            ctx.restore();

            if (b.vampGlowPulse > 0) b.vampGlowPulse = Math.max(0, b.vampGlowPulse - 0.04);
            if (b.vampDrainPulse > 0) b.vampDrainPulse = Math.max(0, b.vampDrainPulse - 0.04);


            // 4. Vẽ vũ khí (OOP BaseWeapon.draw) trước khi vẽ máu
            if (this.cfg.weapon) {
                const wType = b.weaponType || this.cfg.weaponType;
                const wDef = WEAPON_REGISTRY[wType] || WEAPON_REGISTRY.stick;

                // Hiệu ứng "Long chuôi / Bung vũ khí khỏi tay cầm" khi bị đập mạnh:
                const origX = b.x;
                const origY = b.y;
                const origAngle = b.angle;
                const dislodge = b.dislodgeDist || 0;
                const wobble = b.dislodgeWobble || 0;
                const tilt = b.dislodgeTilt || 0;

                if (dislodge > 0.3 || Math.abs(wobble) > 0.3) {
                    const cos = Math.cos(b.angle);
                    const sin = Math.sin(b.angle);
                    // Dịch chuyển vũ khí long tụt ra ngoài khỏi bóng và rung lắc
                    b.x += cos * dislodge - sin * wobble;
                    b.y += sin * dislodge + cos * wobble;
                    b.angle += tilt;
                }

                if (wDef && wDef.draw) {
                    wDef.draw(ctx, b, this);
                } else {
                    WEAPON_DRAWERS.stick(ctx, b, this);
                }

                // Phục hồi lại toạ độ bóng gốc
                b.x = origX;
                b.y = origY;
                b.angle = origAngle;

                // Vẽ tia chấn động / vòng rung nứt khớp tay cầm khi bị long vũ khí
                if (dislodge > 2.5) {
                    this.drawDislodgeShock(ctx, b, dislodge);
                }
            }

            // 5. Thanh máu ngang trên đầu bóng (Floating Health Bar - Bỏ vòng tròn gây rối mắt)
            const frac = Math.max(0, Math.min(1, b.hp / b.maxhp));
            const hpVal = Math.max(0, Math.ceil(b.hp));

            let hpBarColor = '#22c55e';
            if (frac < 0.25) hpBarColor = '#ef4444';
            else if (frac < 0.55) hpBarColor = '#eab308';

            const barW = Math.max(46, b.r * 1.4);
            const barH = 6.5;
            const barX = b.x - barW / 2;
            const barY = b.y - b.r - 14;

            ctx.save();
            // Nền đen bóng đổ của thanh máu
            ctx.fillStyle = 'rgba(22, 21, 18, 0.85)';
            ctx.strokeStyle = '#161512';
            ctx.lineWidth = 1.5;
            ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
            ctx.shadowBlur = 4;
            ctx.beginPath();
            if (ctx.roundRect) {
                ctx.roundRect(barX, barY, barW, barH, 3.5);
            } else {
                ctx.rect(barX, barY, barW, barH);
            }
            ctx.fill();
            ctx.stroke();

            // Phần máu hiện tại
            if (frac > 0) {
                const fillW = Math.max(3, barW * frac);
                ctx.fillStyle = hpBarColor;
                ctx.shadowColor = hpBarColor;
                ctx.shadowBlur = 6;
                ctx.beginPath();
                if (ctx.roundRect) {
                    ctx.roundRect(barX + 0.5, barY + 0.5, fillW - 1, barH - 1, 2.5);
                } else {
                    ctx.rect(barX + 0.5, barY + 0.5, fillW - 1, barH - 1);
                }
                ctx.fill();
            }

            // Số máu đậm nét phía trên thanh máu
            ctx.font = '800 10.5px monospace';
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.shadowColor = '#000000';
            ctx.shadowBlur = 3;
            ctx.fillText(`${hpVal}`, b.x, barY - 1);

            // Nếu bóng chưa có avatar: vẽ số máu lớn ở tâm bóng
            if (!b.player) {
                ctx.font = '700 ' + Math.max(12, Math.round(b.r * 0.82)) + 'px "Courier New",monospace';
                ctx.textBaseline = 'middle';
                ctx.fillText(hpVal, b.x, b.y);
            }
            ctx.restore();
        }

        // 5. Vẽ hiệu ứng riêng của từng vũ khí (OOP BaseWeapon.drawEffects)
        const drawnWeapons = new Set();
        for (const b of balls) {
            const wType = b.weaponType || this.cfg.weaponType;
            const wDef = WEAPON_REGISTRY[wType];
            if (wDef && wDef.drawEffects && !drawnWeapons.has(wDef)) {
                drawnWeapons.add(wDef);
                wDef.drawEffects(ctx, this);
            }
        }

        // 6. Vẽ tia lửa đấu kiếm (Clash sparks)
        if (this.sparks.length > 0) {
            ctx.save();
            for (let i = this.sparks.length - 1; i >= 0; i--) {
                const sp = this.sparks[i];
                sp.x += sp.vx;
                sp.y += sp.vy;
                sp.life -= 0.055;
                if (sp.life <= 0) {
                    this.sparks.splice(i, 1);
                    continue;
                }
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, Math.max(1, sp.life * 3.5), 0, Math.PI * 2);
                ctx.fillStyle = sp.color;
                ctx.shadowColor = sp.color;
                ctx.shadowBlur = 8;
                ctx.globalAlpha = Math.max(0, sp.life);
                ctx.fill();
            }
            ctx.restore();
            ctx.globalAlpha = 1;
        }

        // Hoàn tất phục hồi biến đổi rung màn hình nếu có
        if (shook) {
            ctx.restore();
        }
    }

    /**
     * Vẽ hiệu ứng chấn động lung lay ở khớp tay cầm khi vũ khí bị long / bung ra
     */
    drawDislodgeShock(ctx, b, dislodge) {
        ctx.save();
        const cos = Math.cos(b.angle);
        const sin = Math.sin(b.angle);
        const socketX = b.x + cos * (b.r * 0.85);
        const socketY = b.y + sin * (b.r * 0.85);

        // Vòng sóng chấn động tỏa ra ở khớp tay cầm
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = Math.min(1.0, dislodge / 18);
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(socketX, socketY, 3 + dislodge * 0.45, 0, Math.PI * 2);
        ctx.stroke();

        // 2 tia chấn động nhỏ rung rinh giữa bóng và chuôi vũ khí
        const perpX = -sin;
        const perpY = cos;
        const spread = dislodge * 0.55;
        ctx.beginPath();
        ctx.moveTo(socketX - perpX * spread, socketY - perpY * spread);
        ctx.lineTo(socketX + perpX * spread, socketY + perpY * spread);
        ctx.stroke();
        ctx.restore();
    }
}
