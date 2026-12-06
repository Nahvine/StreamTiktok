import { BaseWeapon } from './BaseWeapon.js';
import { soundManager } from '../audio/SoundManager.js';

/**
 * Vũ khí: Cần Câu Thun Co Giãn (Style 6: Dây Thun Co Giãn)
 * Tái hiện màn giằng co 4 nhịp điện ảnh: Móc dính -> Dây tích lực -> Giật xoáy cao trào -> Bung móc tự tuột.
 */
export class FishingRodWeapon extends BaseWeapon {
    constructor() {
        super({
            id: 'fishing_rod',
            name: 'Cần Câu Thun Co Giãn',
            style: 6,
            styleName: 'Style 6: Dây Thun Co Giãn',
            styleTagClass: 'style-rod',
            previewClass: 'rod-preview',
            imgClass: 'rod-img',
            iconType: 'img',
            iconSrc: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIiB3aWR0aD0iMTIwIiBoZWlnaHQ9IjEyMCI+PGRlZnM+PHJhZGlhbEdyYWRpZW50IGlkPSJiZ0dsb3ciIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzAyODRjNyIgc3RvcC1vcGFjaXR5PSIwLjM1Ii8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdG9wLWNvbG9yPSIjMDI4NGM3IiBzdG9wLW9wYWNpdHk9IjAiLz48L3JhZGlhbEdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0icm9kR3JhZCIgeDE9IjAlIiB5MT0iMTAwJSIgeDI9IjEwMCUiIHkyPSIwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzc4MzUwZiIvPjxzdG9wIG9mZnNldD0iNDAlIiBzdG9wLWNvbG9yPSIjYjQ1MzA5Ii8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdG9wLWNvbG9yPSIjZmRlNjhhIi8+PC9saW5lYXJHcmFkaWVudD48bGluZWFyR3JhZGllbnQgaWQ9ImxpbmVHcmFkIiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdG9wLWNvbG9yPSIjZmZmZmZmIi8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdG9wLWNvbG9yPSIjMzhiZGY4Ii8+PC9saW5lYXJHcmFkaWVudD48ZmlsdGVyIGlkPSJnbG93Ij48ZmVHYXVzc2lhbkJsdXIgc3RkRGV2aWF0aW9uPSIyLjUiIHJlc3VsdD0iY29sb3JlZEJsdXIiLz48ZmVNZXJnZT48ZmVNZXJnZU5vZGUgaW49ImNvbG9yZWRCbHVyIi8+PGZlTWVyZ2VOb2RlIGluPSJTb3VyY2VHcmFwaGljIi8+PC9mZU1lcmdlPjwvZmlsdGVyPjwvZGVmcz48Y2lyY2xlIGN4PSI2MCIgY3k9IjYwIiByPSI1NSIgZmlsbD0idXJsKCNiZ0dsb3cpIi8+PGxpbmUgeDE9IjIyIiB5MT0iOTgiIHgyPSIzNiIgeTI9Ijg0IiBzdHJva2U9IiMzZTI3MjMiIHN0cm9rZS13aWR0aD0iNiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PGNpcmNsZSBjeD0iMzIiIGN5PSI4OCIgcj0iNSIgZmlsbD0iI2Q5NzcwNiIgc3Ryb2tlPSIjNzgzNTBmIiBzdHJva2Utd2lkdGg9IjEuNSIvPjxwYXRoIGQ9Ik0gMzIgODggUSA1MCA2MCA5MiAyOCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJ1cmwoI3JvZEdyYWQpIiBzdHJva2Utd2lkdGg9IjQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgZmlsdGVyPSJ1cmwoI2dsb3cpIi8+PGxpbmUgeDE9IjQzIiB5MT0iNzMiIHgyPSI0NyIgeTI9Ijc1IiBzdHJva2U9IiM3ODM1MGYiIHN0cm9rZS13aWR0aD0iMiIvPjxsaW5lIHgxPSI1OCIgeTE9IjU3IiB4Mj0iNjIiIHkyPSI1OSIgc3Ryb2tlPSIjNzgzNTBmIiBzdHJva2Utd2lkdGg9IjIiLz48bGluZSB4MT0iNzQiIHkxPSI0MiIgeDI9Ijc3IiB5Mj0iNDQiIHN0cm9rZT0iIzc4MzUwZiIgc3Ryb2tlLXdpZHRoPSIyIi8+PGNpcmNsZSBjeD0iOTIiIGN5PSIyOCIgcj0iMy41IiBmaWxsPSIjZmZmZmZmIiBmaWx0ZXI9InVybCgjZ2xvdykiLz48Y2lyY2xlIGN4PSI5MiIgY3k9IjI4IiByPSI1LjUiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzM4YmRmOCIgc3Ryb2tlLXdpZHRoPSIxLjUiLz48cGF0aCBkPSJNIDkyIDI4IFEgMTA2IDYyIDgyIDg2IiBmaWxsPSJub25lIiBzdHJva2U9InVybCgjbGluZUdyYWQpIiBzdHJva2Utd2lkdGg9IjEuOCIgZmlsdGVyPSJ1cmwoI2dsb3cpIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoOTYsIDU2KSI+PGNpcmNsZSBjeD0iMCIgY3k9IjAiIHI9IjUiIGZpbGw9IiNmZmZmZmYiIHN0cm9rZT0iIzFlMjkzYiIgc3Ryb2tlLXdpZHRoPSIxIi8+PHBhdGggZD0iTSAtNSAwIEEgNSA1IDAgMCAxIDUgMCBaIiBmaWxsPSIjZWY0NDQ0Ii8+PGxpbmUgeDE9Ii01IiB5MT0iMCIgeDI9IjUiIHkyPSIwIiBzdHJva2U9IiMwZjE3MmEiIHN0cm9rZS13aWR0aD0iMS4yIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDgyLCA4NikiPjxwYXRoIGQ9Ik0gMCAwIEwgMiA1IEEgNC41IDQuNSAwIDAgMSAtNSA3IEwgLTQgNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZjU5ZTBiIiBzdHJva2Utd2lkdGg9IjIuNCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBmaWx0ZXI9InVybCgjZ2xvdykiLz48Y2lyY2xlIGN4PSItNCIgY3k9IjQiIHI9IjEuOCIgZmlsbD0iI2ZmZmZmZiIgZmlsdGVyPSJ1cmwoI2dsb3cpIi8+PC9nPjwvc3ZnPg==',
            cd: 14,
            spinMult: 1.05
        });

        this.waterSplashes = [];
        this.snapFlashes = [];
        this.snapSparks = [];
    }

    getReach(ball) {
        const rodLen = Math.max(86, ball.r * 3.0);
        return ball.r * 0.75 + rodLen + 40;
    }

    getSegment(ball) {
        const rodLen = Math.max(86, ball.r * 3.0);
        const gripOffset = ball.r * 0.75;
        const cos = Math.cos(ball.angle);
        const sin = Math.sin(ball.angle);
        return {
            x1: ball.x + cos * gripOffset,
            y1: ball.y + sin * gripOffset,
            x2: ball.x + cos * (gripOffset + rodLen),
            y2: ball.y + sin * (gripOffset + rodLen)
        };
    }

    canClash() {
        return true;
    }

    checkAttack(attacker, defender, physics, onDamage) {
        const rodLen = Math.max(86, attacker.r * 3.0);
        const gripOffset = attacker.r * 0.75;
        const cos = Math.cos(attacker.angle);
        const sin = Math.sin(attacker.angle);
        const tipX = attacker.x + cos * (gripOffset + rodLen);
        const tipY = attacker.y + sin * (gripOffset + rodLen);

        // ================================================================
        // KHI ĐANG MÓC DÍNH (NHỊP 2 & 3: DÂY TÍCH LỰC -> GIẬT XOÁY CAO TRÀO)
        // ================================================================
        if (attacker.hookedTarget) {
            const target = attacker.hookedTarget;
            if (target.hp <= 0 || (target.life !== undefined && target.life <= 0)) {
                attacker.hookedTarget = null;
                attacker.cordTension = 0;
                return;
            }

            const curRimAngle = (target.ballAngle || 0) + (attacker.hookRelAngle || 0);
            const rimX = target.x + Math.cos(curRimAngle) * (target.r - 2);
            const rimY = target.y + Math.sin(curRimAngle) * (target.r - 2);
            attacker.hookRimPos = { x: rimX, y: rimY };

            const dx = tipX - rimX;
            const dy = tipY - rimY;
            const dist = Math.hypot(dx, dy) || 1;

            const restLength = 48;
            const maxSnapDist = 260;
            const tension = Math.max(0, Math.min(1.0, (dist - restLength) / (maxSnapDist - restLength)));
            attacker.cordTension = tension;

            attacker.hookDur = (attacker.hookDur || 130) - 1;

            // ============================================================
            // NHỊP 4: TỰ TUỘT (BUNG MÓC - TÁCH!)
            // ============================================================
            if (dist > maxSnapDist || attacker.hookDur <= 0) {
                attacker.hookedTarget = null;
                attacker.cordTension = 0;
                attacker.rodSnapTimer = 18;
                attacker.cd = 24;

                target.dizzySpin = (target.spinVel || 0.35) * 2.8;

                const snapDirX = dx / dist;
                const snapDirY = dy / dist;
                target.vx -= snapDirX * 3.5;
                target.vy -= snapDirY * 3.5;

                soundManager.playSound('stick_clash', 0.5);
                const snapDmg = physics.cfg.dmg * 0.6;
                target.hp -= snapDmg;
                if (target.index !== undefined) {
                    target.damageTaken = (target.damageTaken || 0) + snapDmg;
                    target.damagedCd = 0.25;
                    if (target.hp <= 0) target.life = 0;
                }

                this.triggerRodSnap(rimX, rimY);
                if (onDamage) onDamage(30, 200, {
                    type: 'rod_snap',
                    x: rimX,
                    y: rimY,
                    attacker,
                    defender: target
                });
                return;
            }

            // ============================================================
            // NHỊP 2 & 3: DÂY CO GIÃN TÍCH LỰC & GIẬT XOÁY CAO TRÀO
            // ============================================================
            if (dist > restLength) {
                const stretch = dist - restLength;
                const force = stretch * 0.055 + (tension * tension) * 4.2;

                const dirX = dx / dist;
                const dirY = dy / dist;

                target.vx += dirX * force * 0.42;
                target.vy += dirY * force * 0.42;
                attacker.vx -= dirX * force * 0.20;
                attacker.vy -= dirY * force * 0.20;

                const rx = Math.cos(curRimAngle) * target.r;
                const ry = Math.sin(curRimAngle) * target.r;
                const torque = (rx * (dirY * force) - ry * (dirX * force));
                const angAcc = (torque / (target.mass || 500)) * 3.2;

                target.spinVel = (target.spinVel || 0) * 0.92 + angAcc;
                target.ballAngle = (target.ballAngle || 0) + target.spinVel;
                target.angle += target.spinVel;

                if (tension > 0.82 && (attacker.slowMoCd || 0) <= 0) {
                    attacker.slowMoCd = 50;
                    if (onDamage) onDamage(0, 320);
                }
                if (attacker.slowMoCd > 0) attacker.slowMoCd--;
            }

            const pullDmgPerFrame = 1.0 / 60;
            target.hp = Math.max(0, target.hp - pullDmgPerFrame);
            if (target.index !== undefined) {
                target.damageTaken = (target.damageTaken || 0) + pullDmgPerFrame;
                if (target.hp <= 0) target.life = 0;
            }
            return;
        }

        // ================================================================
        // NHỊP 1: MÓC DÍNH (KHI CHƯA MÓC)
        // ================================================================
        if (attacker.rodSnapTimer > 0) attacker.rodSnapTimer--;
        if (attacker.cd > 0) return;

        const hookX = tipX + cos * 36;
        const hookY = tipY + sin * 36;
        const distHook = Math.hypot(hookX - defender.x, hookY - defender.y);

        const seg = this.getSegment(attacker);
        const distSeg = physics.distToSegment(defender.x, defender.y, seg.x1, seg.y1, seg.x2, seg.y2);

        if (distHook <= defender.r + 14 || distSeg <= defender.r + 8) {
            attacker.hookedTarget = defender;
            attacker.hookDur = 140;
            attacker.cd = 28;
            attacker.cordTension = 0.1;

            const contactAngle = Math.atan2(tipY - defender.y, tipX - defender.x);
            attacker.hookRelAngle = contactAngle - (defender.ballAngle || 0);

            defender.hp -= physics.cfg.dmg * 0.4;
            soundManager.playWeaponHit('stick', physics.cfg.sound);

            const hitX = defender.x + Math.cos(contactAngle) * defender.r;
            const hitY = defender.y + Math.sin(contactAngle) * defender.r;
            this.triggerRodHook(hitX, hitY, attacker, defender);

            if (onDamage) onDamage(40, 200, {
                type: 'rod_hook',
                x: hitX,
                y: hitY,
                attacker,
                defender
            });
        }
    }

    triggerRodHook(x, y, attacker, defender) {
        for (let i = 0; i < 9; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = 2 + Math.random() * 4.5;
            this.waterSplashes.push({
                x,
                y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd - 1.2,
                r: 1.8 + Math.random() * 2.2,
                color: Math.random() > 0.4 ? '#38bdf8' : '#e0f2fe',
                alpha: 1.0,
                decay: 0.045
            });
        }
    }

    triggerRodSnap(x, y) {
        this.snapFlashes.push({
            x,
            y,
            r: 4,
            maxR: 38,
            alpha: 1.0
        });

        for (let i = 0; i < 10; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = 3.5 + Math.random() * 6.5;
            this.snapSparks.push({
                x,
                y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                color: Math.random() > 0.3 ? '#38bdf8' : '#ffffff',
                alpha: 1.0,
                decay: 0.055
            });
        }
    }

    draw(ctx, b, renderer) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);

        const rodLen = Math.max(86, b.r * 3.0);
        const gripOffset = b.r * 0.75;
        const spinDir = b.spinDir || 1;

        const isHooked = !!(b.hookedTarget && b.hookRimPos);
        const isSnapping = (b.rodSnapTimer || 0) > 0;
        const tension = Math.max(0, Math.min(1.0, b.cordTension || 0));

        let localRimX = gripOffset + rodLen + 36;
        let localRimY = 0;
        if (isHooked && b.hookRimPos) {
            const rx = b.hookRimPos.x - b.x;
            const ry = b.hookRimPos.y - b.y;
            const cos = Math.cos(-b.angle);
            const sin = Math.sin(-b.angle);
            localRimX = rx * cos - ry * sin;
            localRimY = rx * sin + ry * cos;
        }

        // 1. Thân cần uốn cong
        let rodBendY = 0;
        let rodBendX = 0;
        let tipVibe = 0;

        if (isHooked) {
            const pullDir = Math.sign(localRimY) || spinDir;
            rodBendY = Math.min(34, Math.max(-34, localRimY * (0.24 + tension * 0.12)));
            if (Math.abs(rodBendY) < 12) rodBendY = (16 + tension * 14) * pullDir;
            rodBendX = -6 - tension * 8;
            tipVibe = Math.sin(Date.now() * 0.3) * (1.5 + tension * 3.8);
        } else if (isSnapping) {
            const snapProg = b.rodSnapTimer / 18;
            rodBendY = -22 * spinDir * snapProg * Math.sin(snapProg * Math.PI * 2.5);
            rodBendX = 4 * snapProg;
        } else {
            rodBendY = -3.0 * spinDir;
        }

        // 2. Cán gỗ & ổ cước
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#271c14';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.r * 0.35, 0);
        ctx.lineTo(gripOffset + 6, 0);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(gripOffset * 0.85, 0, Math.max(5, b.r * 0.26), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#d97706';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(gripOffset + 12, 5, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 3. Thân cần tre
        const startX = gripOffset + 4;
        const startY = 0;
        const tipX = gripOffset + rodLen + rodBendX;
        const tipY = rodBendY + tipVibe;
        const midX = gripOffset + rodLen * 0.52 + rodBendX * 0.4;
        const midY = rodBendY * 0.45;

        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(midX, midY, tipX, tipY);
        ctx.stroke();

        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(startX + 2, startY - 1);
        ctx.quadraticCurveTo(midX, midY - 1, tipX - 3, tipY - 0.5);
        ctx.stroke();

        ctx.fillStyle = '#78350f';
        const joints = [0.25, 0.5, 0.72, 0.88];
        for (let j of joints) {
            const jx = startX + (tipX - startX) * j;
            const jy = startY + (tipY - startY) * j + (midY - (startY + (tipY - startY) * j) * 0.5) * 0.8;
            ctx.fillRect(jx - 1.5, jy - 3, 3, 6);
        }

        // 4. Ngọn cần & khuyên titan
        if (isHooked) {
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 6 + tension * 12;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(tipX, tipY, 3.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(tipX, tipY, 4.5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.shadowBlur = 0;
        } else {
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.arc(tipX, tipY, 2.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(tipX, tipY, 3.8, 0, Math.PI * 2);
            ctx.stroke();
        }

        // 5. Dây câu, phao & lưỡi câu
        let hookX = tipX;
        let hookY = tipY;
        let floatX = tipX;
        let floatY = tipY;

        if (isHooked) {
            hookX = localRimX;
            hookY = localRimY;

            const dx = hookX - tipX;
            const dy = hookY - tipY;
            const dist = Math.hypot(dx, dy) || 1;
            const nx = -dy / dist;
            const ny = dx / dist;

            const vibeFreq = 0.28 + tension * 0.24;
            const vibeAmp = Math.sin(Date.now() * vibeFreq) * (1.6 + tension * 5.6);

            const midLineX = (tipX + hookX) * 0.5 + nx * vibeAmp;
            const midLineY = (tipY + hookY) * 0.5 + ny * vibeAmp;

            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 6 + tension * 18;
            ctx.strokeStyle = tension > 0.5 ? '#ffffff' : 'rgba(240, 249, 255, 0.95)';
            ctx.lineWidth = 1.5 + tension * 1.5;
            ctx.beginPath();
            ctx.moveTo(tipX, tipY);
            ctx.quadraticCurveTo(midLineX, midLineY, hookX, hookY);
            ctx.stroke();

            if (tension > 0.6) {
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
                ctx.lineWidth = 1.0;
                ctx.beginPath();
                ctx.moveTo(tipX, tipY);
                ctx.quadraticCurveTo(midLineX - nx * vibeAmp * 0.8, midLineY - ny * vibeAmp * 0.8, hookX, hookY);
                ctx.stroke();
            }

            floatX = (tipX * 0.42 + hookX * 0.58) + nx * (vibeAmp * 0.6);
            floatY = (tipY * 0.42 + hookY * 0.58) + ny * (vibeAmp * 0.6);

            if (tension > 0.65) {
                ctx.fillStyle = '#ffffff';
                ctx.shadowColor = '#fbbf24';
                ctx.shadowBlur = 8;
                for (let k = 0; k < 3; k++) {
                    const sparkAng = (Date.now() * 0.05 + k * 2.1) % (Math.PI * 2);
                    const sparkDist = 4 + Math.sin(Date.now() * 0.1 + k) * 3;
                    ctx.beginPath();
                    ctx.arc(hookX + Math.cos(sparkAng) * sparkDist, hookY + Math.sin(sparkAng) * sparkDist, 1.2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        } else if (isSnapping) {
            const snapProg = b.rodSnapTimer / 18;
            const snapLen = 32 * snapProg;
            hookX = tipX + snapLen;
            hookY = tipY + Math.sin(snapProg * 14) * (10 * snapProg);

            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 8 * snapProg;
            ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(tipX, tipY);
            ctx.lineTo(tipX + snapLen * 0.5, tipY - Math.sin(snapProg * 14) * (8 * snapProg));
            ctx.lineTo(hookX, hookY);
            ctx.stroke();
            ctx.shadowBlur = 0;

            floatX = (tipX + hookX) * 0.5;
            floatY = (tipY + hookY) * 0.5;
        } else {
            b.rodLagAngle = b.rodLagAngle || 0;
            const spinVel = spinDir * 0.28;
            b.rodLagAngle += ((-spinVel) - b.rodLagAngle) * 0.12;

            const lagOffset = b.rodLagAngle * 52;
            hookX = tipX + 30;
            hookY = tipY + lagOffset;

            const sagX = tipX + 14;
            const sagY = tipY + lagOffset * 1.2 + 13;

            ctx.shadowBlur = 0;
            ctx.strokeStyle = 'rgba(203, 213, 225, 0.72)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(tipX, tipY);
            ctx.quadraticCurveTo(sagX, sagY, hookX, hookY);
            ctx.stroke();

            floatX = (tipX * 0.35 + hookX * 0.65);
            floatY = (sagY * 0.7 + hookY * 0.3);
        }

        // 6. Phao tròn đỏ-trắng
        const floatR = 4.2;
        if (isHooked) {
            ctx.shadowBlur = 6 + tension * 8;
            ctx.shadowColor = '#ef4444';
        } else {
            ctx.shadowBlur = 0;
        }

        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(floatX, floatY, floatR, Math.PI, 0);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(floatX, floatY, floatR, 0, Math.PI);
        ctx.fill();

        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(floatX, floatY, floatR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(floatX - floatR, floatY);
        ctx.lineTo(floatX + floatR, floatY);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // 7. Lưỡi câu chữ J
        if (isHooked) {
            ctx.shadowColor = '#fbbf24';
            ctx.shadowBlur = 12 + tension * 10;
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2.2;
        } else {
            ctx.shadowBlur = 0;
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.6;
        }

        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hookX - 2, hookY - 4);
        ctx.lineTo(hookX + 3, hookY);
        ctx.arc(hookX + 3, hookY + 4, 3.8, -Math.PI / 2, Math.PI / 2, false);
        ctx.lineTo(hookX + 1, hookY + 4);
        ctx.stroke();

        if (isHooked) {
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = '#ffffff';
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(hookX + 1, hookY + 4, 2.0, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.shadowBlur = 0;
        ctx.restore();
    }

    drawEffects(ctx, renderer) {
        // 1. Bọt nước bắn tóe
        if (this.waterSplashes.length > 0) {
            ctx.save();
            for (let i = this.waterSplashes.length - 1; i >= 0; i--) {
                const sp = this.waterSplashes[i];
                sp.x += sp.vx;
                sp.y += sp.vy;
                sp.vy += 0.15;
                sp.alpha -= sp.decay;

                if (sp.alpha <= 0) {
                    this.waterSplashes.splice(i, 1);
                    continue;
                }

                ctx.beginPath();
                ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
                ctx.fillStyle = sp.color;
                ctx.shadowColor = '#38bdf8';
                ctx.shadowBlur = 8;
                ctx.globalAlpha = Math.max(0, sp.alpha);
                ctx.fill();
            }
            ctx.restore();
            ctx.globalAlpha = 1;
        }

        // 2. Chớp sáng "tách"
        if (this.snapFlashes.length > 0) {
            ctx.save();
            for (let i = this.snapFlashes.length - 1; i >= 0; i--) {
                const sf = this.snapFlashes[i];
                sf.r += 3.2;
                sf.alpha -= 0.08;

                if (sf.alpha <= 0 || sf.r >= sf.maxR) {
                    this.snapFlashes.splice(i, 1);
                    continue;
                }

                ctx.beginPath();
                ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(56, 189, 248, ${sf.alpha * 0.9})`;
                ctx.lineWidth = 2.4;
                ctx.shadowColor = '#38bdf8';
                ctx.shadowBlur = 12;
                ctx.stroke();
            }
            ctx.restore();
        }

        // 3. Tia lửa phóng khi tuột móc
        if (this.snapSparks.length > 0) {
            ctx.save();
            for (let i = this.snapSparks.length - 1; i >= 0; i--) {
                const sp = this.snapSparks[i];
                sp.x += sp.vx;
                sp.y += sp.vy;
                sp.alpha -= sp.decay;

                if (sp.alpha <= 0) {
                    this.snapSparks.splice(i, 1);
                    continue;
                }

                ctx.beginPath();
                ctx.moveTo(sp.x, sp.y);
                ctx.lineTo(sp.x - sp.vx * 1.5, sp.y - sp.vy * 1.5);
                ctx.strokeStyle = sp.color;
                ctx.lineWidth = 1.8;
                ctx.shadowColor = sp.color;
                ctx.shadowBlur = 8;
                ctx.globalAlpha = Math.max(0, sp.alpha);
                ctx.stroke();
            }
            ctx.restore();
            ctx.globalAlpha = 1;
        }
    }

    handleEvent(type, data, renderer) {
        if (type === 'rod_hook') {
            this.triggerRodHook(data.x, data.y, data.attacker, data.defender);
            return true;
        }
        if (type === 'rod_snap') {
            this.triggerRodSnap(data.x, data.y);
            return true;
        }
        return false;
    }

    reset() {
        this.waterSplashes.length = 0;
        this.snapFlashes.length = 0;
        this.snapSparks.length = 0;
    }
}
