/**
 * UNIT RENDERER SYSTEM
 * Toàn bộ logic vẽ Mecha, nòng pháo tiến hóa theo Class, phụ kiện cơ khí theo 7 mốc Level,
 * Cột Thiên Quang 300px, Ma Pháp Trận, Vương Miện Vua Của Phe (Team King Crown),
 * Thanh Máu, Thanh Nộ và Avatar người xem TikTok.
 */

const UnitRenderer = {
  // Dựng sẵn bảng tên và nhãn Class 1 lần vào Offscreen Canvas để tăng tốc GPU
  renderCachedNameplate() {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 36;
    const cctx = canvas.getContext("2d");
    if (!cctx) return null;

    const centerX = 80;
    const hasClassTag = !this.isTitanBoss && this.classType !== "basic";

    if (this.isTitanBoss) {
      cctx.font = "bold 11px 'Inter', sans-serif";
      cctx.fillStyle = this.isEnraged ? "#e11d48" : "#d97706";
      cctx.textAlign = "center";
      cctx.fillText(this.isEnraged ? "ENRAGED TITAN BOSS" : "TITAN BOSS", centerX, 12);
    } else if (hasClassTag) {
      const classColors = {
        tanker: "#0284c7",
        sniper: "#059669",
        support: "#7c3aed",
        destroyer: "#e11d48",
        twin: "#d97706",
        striker: "#f59e0b",
        gatling_gunner: "#f97316",
        blade_skirmisher: "#06b6d4"
      };
      cctx.font = "bold 9.5px 'Inter', sans-serif";
      cctx.fillStyle = classColors[this.tier3Branch || this.classType] || "#0284c7";
      cctx.textAlign = "center";
      cctx.fillText(`[${this.getClassName()}]`, centerX, 12);
    }

    cctx.font = "600 12px 'Inter', sans-serif";
    cctx.fillStyle = "#0f172a";
    cctx.textAlign = "center";
    cctx.fillText(this.name, centerX, 26);

    return canvas;
  },

  // Dựng sẵn huy hiệu cấp độ 1 lần theo từng level
  renderCachedBadge(tierData, badgeSize) {
    if (typeof document === "undefined") return null;
    const dim = Math.ceil(badgeSize * 2 + 4);
    const canvas = document.createElement("canvas");
    canvas.width = dim;
    canvas.height = dim;
    const bctx = canvas.getContext("2d");
    if (!bctx) return null;

    const cx = dim / 2;
    const cy = dim / 2;

    bctx.beginPath();
    bctx.arc(cx, cy, badgeSize, 0, Math.PI * 2);
    bctx.fillStyle = tierData.badgeBg;
    bctx.fill();
    bctx.strokeStyle = tierData.badgeBorder;
    bctx.lineWidth = 1.5;
    bctx.stroke();

    bctx.font = `bold ${Math.max(9, Math.round(badgeSize * 1.1))}px 'Inter', sans-serif`;
    bctx.fillStyle = "#ffffff";
    bctx.textAlign = "center";
    bctx.textBaseline = "middle";
    bctx.fillText(this.level, cx, cy);

    return canvas;
  },

  // Vẽ phụ kiện cơ khí nâng cấp theo 7 mốc Level (Modular Attachments)
  drawLevelCosmetics(ctx, curR) {
    if (this.isTitanBoss) return; // Titan Boss có ngoại trang độc quyền riêng

    const tierData = this.getLevelTierData(this.level);
    const ang = this.turretAngle;

    // 1. MỐC 30+ (WARRIOR, COMMANDER, ELITE, LEGENDARY, MYTHIC, TRANSCENDENT):
    // Ống xả phản lực đôi phía sau đuôi (Dual Thrusters)
    if (tierData.thrusters) {
      const rearAngle = ang + Math.PI;
      const thrusterDist = curR * 0.95;
      const offsetDist = 8.5;

      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(rearAngle);

      for (let s = -1; s <= 1; s += 2) {
        const oy = offsetDist * s;
        // Vỏ ống xả titan
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1.2;
        ctx.fillRect(thrusterDist - 2, oy - 3.5, 6, 7);
        ctx.strokeRect(thrusterDist - 2, oy - 3.5, 6, 7);

        // Ngọn lửa plasma xanh neon
        const flameLen = 6 + Math.sin(this.pulseAngle * 5 + s) * 3;
        ctx.fillStyle = "rgba(56, 189, 248, 0.85)";
        ctx.beginPath();
        ctx.moveTo(thrusterDist + 4, oy - 2.5);
        ctx.lineTo(thrusterDist + 4 + flameLen, oy);
        ctx.lineTo(thrusterDist + 4, oy + 2.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Vòng viền bạc kép bao quanh buồng lái
      ctx.beginPath();
      ctx.arc(this.x, this.y, curR + 1.5, 0, Math.PI * 2);
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // 2. MỐC 15+ (VANGUARD): Ốp giáp hông vát cạnh ôm sát thân
    if (tierData.sideArmor) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(ang);

      for (let s = -1; s <= 1; s += 2) {
        ctx.save();
        ctx.rotate((Math.PI / 2) * s);

        // Ốp giáp hợp kim titan vát cạnh
        ctx.fillStyle = "#334155";
        ctx.strokeStyle = tierData.badgeBorder || "#cbd5e1";
        ctx.lineWidth = 1.4;

        ctx.beginPath();
        ctx.moveTo(curR - 2, -7);
        ctx.lineTo(curR + 5, -5);
        ctx.lineTo(curR + 5, 5);
        ctx.lineTo(curR - 2, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Đinh tán / Nẹp cơ khí
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(curR + 2, -2, 2, 4);
        ctx.restore();
      }

      // Rãnh giảm giật (Muzzle Brake) ở đầu nòng pháo
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(curR + 10, -5, 1.8, 10);
      ctx.fillRect(curR + 14, -5, 1.8, 10);
      ctx.restore();
    }

    // 3. MỐC 60+ (ELITE): 4 Giáp vai vát góc
    if (tierData.pauldron) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.pulseAngle * 0.2);
      for (let i = 0; i < 4; i++) {
        const pAng = (i * Math.PI) / 2 + Math.PI / 4;
        const px = Math.cos(pAng) * (curR + 4);
        const py = Math.sin(pAng) * (curR + 4);

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(pAng);

        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = tierData.badgeBorder;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-3, -3);
        ctx.lineTo(3, 0);
        ctx.lineTo(-3, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      }
      ctx.restore();
    }

    // 4. MỐC 75+ (LEGENDARY): Lõi năng lượng phát sáng nhịp thở
    if (tierData.coreGlow) {
      const pulseR = curR + 6 + Math.sin(this.pulseAngle * 3) * 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, pulseR, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(6, 182, 212, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "rgba(6, 182, 212, 0.12)";
      ctx.beginPath();
      ctx.arc(this.x, this.y, curR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. MỐC 45+ (COMMANDER, ELITE, LEGENDARY, MYTHIC, TRANSCENDENT): Drones & Tech Ring
    if (tierData.drones > 0) {
      const droneOrbitR = curR + 15;
      const baseOrbitAngle = this.pulseAngle * 1.6;
      const droneCount = tierData.drones;

      // Radar Tech Ring đứt đoạn xoay chậm
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, curR + 10, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(226, 232, 240, 0.45)";
      ctx.lineWidth = 1.0;
      ctx.setLineDash([3, 5]);
      ctx.stroke();
      ctx.restore();

      // MỐC 90+ & 100: Sợi Laser liên kết các Drones tạo kết giới Matrix
      if (tierData.laserMatrix && droneCount >= 3) {
        ctx.save();
        ctx.beginPath();
        for (let d = 0; d < droneCount; d++) {
          const dAng = baseOrbitAngle + (d * (Math.PI * 2)) / droneCount;
          const dx = this.x + Math.cos(dAng) * droneOrbitR;
          const dy = this.y + Math.sin(dAng) * droneOrbitR;
          if (d === 0) ctx.moveTo(dx, dy);
          else ctx.lineTo(dx, dy);
        }
        ctx.closePath();
        ctx.strokeStyle = (tierData.tier === 8) ? "rgba(251, 191, 36, 0.55)" : "rgba(244, 63, 94, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }

      // Vẽ từng Drone Bit hình thoi
      for (let d = 0; d < droneCount; d++) {
        const dAng = baseOrbitAngle + (d * (Math.PI * 2)) / droneCount;
        const dx = this.x + Math.cos(dAng) * droneOrbitR;
        const dy = this.y + Math.sin(dAng) * droneOrbitR;

        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(dAng + Math.PI / 4);

        // Vỏ Drone kim loại
        ctx.fillStyle = "#0f172a";
        ctx.strokeStyle = tierData.badgeBorder || "#ffffff";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -4.5);
        ctx.lineTo(3.5, 0);
        ctx.lineTo(0, 4.5);
        ctx.lineTo(-3.5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lõi đèn LED ở tâm Drone
        ctx.fillStyle = (tierData.tier === 8) ? "#fbbf24" : "#06b6d4";
        ctx.beginPath();
        ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    // 6. MỐC 100 MAX (TRANSCENDENT): Hào quang Astral vàng kim mỏng nhẹ ôm sát thân (không lan rộng)
    if (tierData.astralShimmer) {
      const astralR = curR + 4.5 + Math.sin(this.pulseAngle * 3) * 1.2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, astralR, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = "rgba(251, 191, 36, 0.12)";
      ctx.beginPath();
      ctx.arc(this.x, this.y, astralR + 2, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  draw(ctx) {
    if (!this.isAlive) return;

    ctx.save();

    const elev = (this.elevationZ || 0) + (this.jumpElevation || 0);
    const elevScale = Math.max(0.35, 1 - elev / 90);

    // Bóng đổ gầm xe Mecha trên nền sàn sáng
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + this.radius * 0.75 + elev * 0.15, this.radius * 1.1 * elevScale, this.radius * 0.45 * elevScale, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(15, 23, 42, ${0.12 * elevScale})`;
    ctx.fill();

    // HÀO QUANG ĐẾ HOÀNG GIA & CỘT THIÊN QUANG (ROYAL GROUND AURA & CELESTIAL BEACON OF LIGHT)
    if (this.isTeamKing) {
      ctx.save();
      // 1. CỘT QUANG TRỤ THẲNG ĐỨNG VƯƠN LÊN CAO (Vertical Celestial Light Beacon)
      // Giúp khán giả và người chơi nhìn thấy Vua ngay lập tức từ bất kỳ đâu trên bản đồ dù đông đến 200+ quân
      const beaconW = 34 + Math.sin(this.pulseAngle * 3.5) * 4;
      const beaconH = 195;
      const beaconX = this.x - beaconW / 2;
      const beaconY = this.y - beaconH;
      const beaconGrad = ctx.createLinearGradient(0, beaconY, 0, this.y);
      beaconGrad.addColorStop(0, "rgba(251, 191, 36, 0)");
      beaconGrad.addColorStop(0.35, "rgba(251, 191, 36, 0.12)");
      beaconGrad.addColorStop(0.75, "rgba(251, 191, 36, 0.32)");
      beaconGrad.addColorStop(1, "rgba(255, 255, 255, 0.75)");
      ctx.fillStyle = beaconGrad;
      ctx.fillRect(beaconX, beaconY, beaconW, beaconH);

      // Tia sáng trắng lõi trung tâm
      const coreGrad = ctx.createLinearGradient(0, beaconY, 0, this.y);
      coreGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
      coreGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.35)");
      coreGrad.addColorStop(1, "rgba(255, 255, 255, 0.95)");
      ctx.fillStyle = coreGrad;
      ctx.fillRect(this.x - 4, beaconY + 15, 8, beaconH - 15);

      // 2. VÙNG SÁNG HOÀNG KIM TỎA DƯỚI GẦM (Pulsing Radiant Ground Halo)
      const auraPulse = (Math.sin(this.pulseAngle * 3) + 1) * 0.5;
      const floorAuraR = (this.radius + 14) * (1.1 + auraPulse * 0.15);
      const floorGrad = ctx.createRadialGradient(this.x, this.y, this.radius * 0.6, this.x, this.y, floorAuraR * 1.55);
      floorGrad.addColorStop(0, "rgba(251, 191, 36, 0.48)");
      floorGrad.addColorStop(0.6, "rgba(245, 158, 11, 0.22)");
      floorGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = floorGrad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, floorAuraR * 1.55, 0, Math.PI * 2);
      ctx.fill();

      // 3. VÒNG KẾT GIỚI RUNE 8 CÁNH XOAY QUANH CHÂN
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.pulseAngle * 1.2);
      ctx.strokeStyle = "rgba(251, 191, 36, 0.75)";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const r1 = this.radius + 10;
        const r2 = this.radius + 16 + (i % 2 === 0 ? 3 : 0);
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
        ctx.strokeStyle = i % 2 === 0 ? "#fbbf24" : "rgba(255, 255, 255, 0.9)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }

    // Nâng bổng lên không trung và xoay tròn khi bị hất tung
    if (elev !== 0 || this.spinOffset) {
      ctx.translate(this.x, this.y);
      ctx.translate(0, -elev);
      if (this.spinOffset) ctx.rotate(this.spinOffset);
      ctx.translate(-this.x, -this.y);
    }

    // HIỆU ỨNG THI TRIỂN SKILL (PHÂN BIỆT TRIỆU HỒI SÚNG NHỎ GỌN VÀ ĐẠI CHIÊU CHÉM KIẾM)
    if (this.castAuraTimer > 0) {
      const progress = Math.max(0, this.castAuraTimer / this.castAuraMax); // 1 -> 0
      const ringAlpha = Math.min(1, progress * 1.5);
      const runeColor = this.castAuraColor || this.color;
      const isRose = (this.castType === "rose");

      ctx.save();
      ctx.translate(this.x, this.y);

      if (isRose) {
        // HIỆU ỨNG TRIỆU HỒI SÚNG ĐƠN GIẢN & NHỎ GỌN (TACTICAL GUN SUMMONING AURA)
        const beamW = (this.radius + 8) * 2;
        const beamH = 110;
        const beamGrad = ctx.createLinearGradient(0, -beamH, 0, 0);
        beamGrad.addColorStop(0, "rgba(251, 113, 133, 0)");
        beamGrad.addColorStop(0.6, "rgba(251, 113, 133, 0.25)");
        beamGrad.addColorStop(1, "rgba(255, 255, 255, 0.8)");
        ctx.fillStyle = beamGrad;
        ctx.globalAlpha = ringAlpha * 0.65;
        ctx.fillRect(-beamW / 2, -beamH, beamW, beamH);

        const rippleR = this.radius + 6 + (1 - progress) * 22;
        ctx.beginPath();
        ctx.arc(0, 0, rippleR, 0, Math.PI * 2);
        ctx.strokeStyle = runeColor;
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = ringAlpha * 0.7;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 12, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.globalAlpha = ringAlpha * 0.8;
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (this.castType === "finger_heart" || this.castType === "heart") {
        // HIỆU ỨNG TRIỆU HỒI BẦY BAY FINGER HEART
        const rippleR = this.radius + 8 + (1 - progress) * 26;
        ctx.beginPath();
        ctx.arc(0, 0, rippleR, 0, Math.PI * 2);
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 2.0;
        ctx.globalAlpha = ringAlpha * 0.75;
        ctx.stroke();

        const heartScale = (this.radius * 0.55) * (1 + (1 - progress) * 0.35);
        ctx.save();
        ctx.translate(0, -this.radius - 22);
        ctx.scale(heartScale / 12, heartScale / 12);
        ctx.beginPath();
        ctx.moveTo(0, 3);
        ctx.bezierCurveTo(-6, -6, -14, 2, 0, 14);
        ctx.bezierCurveTo(14, 2, 6, -6, 0, 3);
        ctx.fillStyle = "#f43f5e";
        ctx.globalAlpha = ringAlpha * 0.85;
        ctx.fill();
        ctx.restore();
      } else if (this.castType === "divine_fingers") {
        // HIỆU ỨNG TRIỆU HỒI DIVINE FINGERS
        const rippleR = this.radius + 10 + (1 - progress) * 32;
        ctx.beginPath();
        ctx.arc(0, 0, rippleR, 0, Math.PI * 2);
        ctx.strokeStyle = "#a855f7";
        ctx.lineWidth = 2.4;
        ctx.globalAlpha = ringAlpha * 0.8;
        ctx.stroke();

        ctx.save();
        ctx.rotate(this.pulseAngle * 1.5);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const x = Math.cos(a) * (this.radius + 14);
          const y = Math.sin(a) * (this.radius + 14);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = "#c084fc";
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = ringAlpha * 0.7;
        ctx.stroke();
        ctx.restore();
      } else {
        // HIỆU ỨNG ĐẠI CHIÊU: CỘT THIÊN QUANG 300px VÀ CỰ MA PHÁP TRẬN 320px
        const beamW = 280 + Math.sin(this.pulseAngle * 4) * 20;
        const beamH = 1600;

        const ambientGrad = ctx.createLinearGradient(0, -beamH, 0, 0);
        ambientGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
        ambientGrad.addColorStop(0.3, `${runeColor}15`);
        ambientGrad.addColorStop(0.7, `${runeColor}45`);
        ambientGrad.addColorStop(1, `${runeColor}70`);
        ctx.fillStyle = ambientGrad;
        ctx.globalAlpha = ringAlpha * 0.6;
        ctx.fillRect(-beamW * 0.75, -beamH, beamW * 1.5, beamH);

        const beamGrad = ctx.createLinearGradient(0, -beamH, 0, 0);
        beamGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
        beamGrad.addColorStop(0.5, `${runeColor}55`);
        beamGrad.addColorStop(0.85, `${runeColor}95`);
        beamGrad.addColorStop(1, "rgba(255, 255, 255, 0.95)");
        ctx.fillStyle = beamGrad;
        ctx.globalAlpha = ringAlpha * 0.85;
        ctx.fillRect(-beamW / 2, -beamH, beamW, beamH);

        const coreW = beamW * 0.28;
        const coreGrad = ctx.createLinearGradient(0, -beamH, 0, 0);
        coreGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
        coreGrad.addColorStop(0.7, "rgba(255, 255, 255, 0.5)");
        coreGrad.addColorStop(1, "rgba(255, 255, 255, 0.95)");
        ctx.fillStyle = coreGrad;
        ctx.globalAlpha = ringAlpha * 0.92;
        ctx.fillRect(-coreW / 2, -beamH, coreW, beamH);

        // Đợt sóng 1: Tỏa rộng tới 420px
        const rippleRadius1 = this.radius + 20 + (1 - progress) * 400;
        const rippleAlpha1 = ringAlpha * Math.pow(progress, 0.75);
        ctx.beginPath();
        ctx.arc(0, 0, rippleRadius1, 0, Math.PI * 2);
        ctx.strokeStyle = runeColor;
        ctx.lineWidth = 3.5;
        ctx.globalAlpha = rippleAlpha1 * 0.8;
        ctx.stroke();

        // Đợt sóng 2: Tỏa rộng tới 260px trễ nhịp
        const rippleRadius2 = this.radius + 10 + (1 - Math.min(1, progress * 1.3)) * 260;
        ctx.beginPath();
        ctx.arc(0, 0, rippleRadius2, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.0;
        ctx.globalAlpha = rippleAlpha1 * 0.6;
        ctx.stroke();

        // Cự Ma Pháp Trận 320px Đa Tầng
        const outerR = this.radius + 195 + (1 - progress) * 45;
        const midR = outerR * 0.65;
        const innerR = this.radius + 24;

        ctx.beginPath();
        ctx.arc(0, 0, outerR, 0, Math.PI * 2);
        ctx.strokeStyle = runeColor;
        ctx.lineWidth = 2.8;
        ctx.setLineDash([12, 8]);
        ctx.globalAlpha = ringAlpha * 0.85;
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.save();
        ctx.rotate(this.castAuraRuneAngle);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          const px = Math.cos(a) * outerR;
          const py = Math.sin(a) * outerR;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(a + this.castAuraRuneAngle);
          ctx.fillStyle = i % 2 === 0 ? runeColor : "#ffffff";
          ctx.globalAlpha = ringAlpha * 0.95;
          ctx.beginPath();
          ctx.moveTo(0, -6.5);
          ctx.lineTo(5, 0);
          ctx.lineTo(0, 6.5);
          ctx.lineTo(-5, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();

        // Tầng giữa: Bát giác kép
        ctx.save();
        ctx.rotate(-this.castAuraRuneAngle * 1.4);
        ctx.beginPath();
        ctx.arc(0, 0, midR, 0, Math.PI * 2);
        ctx.strokeStyle = `${runeColor}aa`;
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = ringAlpha * 0.75;
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const hx = Math.cos(a) * midR;
          const hy = Math.sin(a) * midR;
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.0;
        ctx.globalAlpha = ringAlpha * 0.85;
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + Math.PI / 4;
          const hx = Math.cos(a) * (midR * 0.95);
          const hy = Math.sin(a) * (midR * 0.95);
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.strokeStyle = runeColor;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();

        // Tầng trong
        ctx.beginPath();
        ctx.arc(0, 0, innerR, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3.0;
        ctx.globalAlpha = ringAlpha * 0.95;
        ctx.stroke();
      }

      // 4. HUY HIỆU VINH DANH DONOR HIỆN ĐẠI (MODERN VIP DONOR CREST & VECTOR CROWN)
      const floatY = isRose ? (-this.radius - 34 - (1 - progress) * 22) : (-this.radius - 48 - (1 - progress) * 45);
      const donorAlpha = Math.min(1, progress * 2.2);

      ctx.save();
      ctx.translate(0, floatY);
      ctx.globalAlpha = donorAlpha;

      // Vương Miện Vector Hiện Đại Tối Giản
      ctx.save();
      ctx.translate(0, -32);
      ctx.shadowColor = "rgba(251, 191, 36, 0.8)";
      ctx.shadowBlur = 12;

      const crownGrad = ctx.createLinearGradient(-16, -14, 16, 8);
      crownGrad.addColorStop(0, "#f59e0b");
      crownGrad.addColorStop(0.5, "#fef08a");
      crownGrad.addColorStop(1, "#f59e0b");
      ctx.fillStyle = crownGrad;

      ctx.beginPath();
      ctx.moveTo(-16, 6);
      ctx.lineTo(-18, -6);
      ctx.lineTo(-7, 0);
      ctx.lineTo(0, -14);
      ctx.lineTo(7, 0);
      ctx.lineTo(18, -6);
      ctx.lineTo(16, 6);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -5, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      ctx.beginPath();
      ctx.rect(-13, 7, 26, 3);
      ctx.fillStyle = "#fbbf24";
      ctx.fill();
      ctx.restore();

      // Avatar donor
      const hasAvatar = (this.castDonorAvatar && this.castDonorAvatar.complete && this.castDonorAvatar.naturalWidth > 0);
      if (hasAvatar) {
        const avR = 14;
        ctx.save();
        ctx.rotate(this.castAuraRuneAngle * 1.5);
        ctx.beginPath();
        ctx.arc(0, 0, avR + 3, 0, Math.PI * 2);
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 2.0;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, avR, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(this.castDonorAvatar, -avR, -avR, avR * 2, avR * 2);
        ctx.restore();
      }

      // Tên Donor & Badge VIP
      const donorName = this.castDonorName || this.name;
      const badgeY = hasAvatar ? 22 : 0;

      ctx.font = "bold 11px system-ui, -apple-system, sans-serif";
      const nameWidth = ctx.measureText(donorName).width;
      const pillW = Math.max(76, nameWidth + 28);
      const pillH = 19;

      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-pillW / 2, badgeY - pillH / 2, pillW, pillH, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fbbf24";
      ctx.font = "800 8.5px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("VIP", -pillW / 2 + 19, badgeY + 3);

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 10.5px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(donorName, -pillW / 2 + 23, badgeY + 3.5);

      ctx.restore();
      ctx.restore();
    }

    // Khiên năng lượng lục giác (Hex Shield)
    if (this.shield > 0) {
      ctx.save();
      const hexRadius = this.radius + 9;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + this.pulseAngle;
        const hx = this.x + Math.cos(a) * hexRadius;
        const hy = this.y + Math.sin(a) * hexRadius;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 2.5;
      ctx.fillStyle = "rgba(2, 132, 199, 0.12)";
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // NÒNG PHÁO TIẾN HÓA THEO CLASS HOẶC LEVEL:
    ctx.save();
    const kick = this.recoilKick || 0;
    ctx.translate(this.x - Math.cos(this.turretAngle) * kick, this.y - Math.sin(this.turretAngle) * kick);
    ctx.rotate(this.turretAngle);
    ctx.fillStyle = "#475569";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1.5;

    if (this.classType === "destroyer") {
      ctx.fillStyle = "#e11d48";
      ctx.strokeStyle = "#9f1239";
      ctx.lineWidth = 2;
      ctx.fillRect(0, -9, this.radius + 18, 18);
      ctx.strokeRect(0, -9, this.radius + 18, 18);
    } else if (this.classType === "sniper") {
      ctx.fillStyle = "#059669";
      ctx.strokeStyle = "#065f46";
      ctx.fillRect(0, -3.5, this.radius + 24, 7);
      ctx.strokeRect(0, -3.5, this.radius + 24, 7);
    } else if (this.classType === "support") {
      ctx.fillStyle = "#7c3aed";
      ctx.strokeStyle = "#5b21b6";
      ctx.fillRect(0, -5.5, this.radius + 14, 11);
      ctx.strokeRect(0, -5.5, this.radius + 14, 11);
      ctx.fillStyle = "#10b981";
      ctx.fillRect(this.radius + 6, -3, 6, 6);
    } else if (this.classType === "tanker") {
      ctx.fillStyle = "#0284c7";
      ctx.strokeStyle = "#075985";
      ctx.lineWidth = 2;
      ctx.fillRect(0, -7.5, this.radius + 13, 15);
      ctx.strokeRect(0, -7.5, this.radius + 13, 15);
    } else if (this.tier3Branch === "gatling_gunner") {
      const heat = Math.min(5, this.gatlingHeatStacks || 0);
      const heatColors = ["#64748b", "#38bdf8", "#fbbf24", "#f97316", "#ef4444", "#ffffff"];
      const ventColor = heatColors[heat];

      ctx.fillStyle = "#334155";
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1.5;
      ctx.fillRect(0, -6, this.radius + 16, 12);
      ctx.strokeRect(0, -6, this.radius + 16, 12);

      [-4, 0, 4].forEach(offsetY => {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(4, offsetY - 1.5, this.radius + 12, 3);
      });

      ctx.fillStyle = ventColor;
      ctx.fillRect(this.radius + 8, -4, 4, 8);
      ctx.strokeStyle = ventColor;
      ctx.strokeRect(this.radius + 8, -4, 4, 8);
    } else if (this.tier3Branch === "blade_skirmisher") {
      [-7, 7].forEach(offsetY => {
        ctx.save();
        ctx.translate(0, offsetY);
        ctx.fillStyle = "#0e7490";
        ctx.strokeStyle = "#06b6d4";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -2.5);
        ctx.lineTo(this.radius + 14, -1);
        ctx.lineTo(this.radius + 18, 0);
        ctx.lineTo(this.radius + 14, 1);
        ctx.lineTo(0, 2.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#67e8f9";
        ctx.fillRect(2, -1, this.radius + 8, 2);
        ctx.restore();
      });
    } else if (this.classType === "striker" || this.classType === "twin" || this.level >= 3) {
      [-6, 6].forEach(offsetY => {
        ctx.fillRect(0, offsetY - 3, this.radius + 11, 6);
        ctx.strokeRect(0, offsetY - 3, this.radius + 11, 6);
      });
    } else if (this.level >= 10) {
      [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach(ang => {
        ctx.save();
        ctx.rotate(ang);
        ctx.fillRect(0, -4, this.radius + 13, 8);
        ctx.strokeRect(0, -4, this.radius + 13, 8);
        ctx.restore();
      });
    } else if (this.level >= 7) {
      ctx.fillRect(0, -7, this.radius + 16, 14);
      ctx.strokeRect(0, -7, this.radius + 16, 14);
    } else if (this.level >= 5) {
      [-0.18, 0, 0.18].forEach(ang => {
        ctx.save();
        ctx.rotate(ang);
        ctx.fillRect(0, -3.5, this.radius + 12, 7);
        ctx.strokeRect(0, -3.5, this.radius + 12, 7);
        ctx.restore();
      });
    } else {
      ctx.fillRect(0, -4, this.radius + 10, 8);
      ctx.strokeRect(0, -4, this.radius + 10, 8);
    }
    ctx.restore();

    // Hào quang chữa lành đặc biệt của class SUPPORT
    if (this.classType === "support") {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 16 + Math.sin(this.pulseAngle * 1.5) * 3, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(16, 185, 129, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.restore();
    }

    const curR = this.radius * this.castScale;

    // Vẽ phụ kiện cơ khí nâng cấp theo 7 mốc Level
    this.drawLevelCosmetics(ctx, curR);

    // Thân xe Mecha / Khung giáp tròn
    if (this.isTeamKing) {
      // VIỀN VÀNG HOÀNG KIM KÉP (IMPERIAL DOUBLE GOLDEN RIM)
      // Vòng ngoài mạ vàng sáng bóng
      ctx.beginPath();
      ctx.arc(this.x, this.y, curR + 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 5.0 * this.castScale;
      ctx.stroke();

      // Vòng trong ánh kim loại theo màu phe tăng độ nhận diện
      ctx.beginPath();
      ctx.arc(this.x, this.y, curR + 1.2, 0, Math.PI * 2);
      ctx.strokeStyle = this.team === "LEFT" ? "#0284c7" : "#e11d48";
      ctx.lineWidth = 2.4 * this.castScale;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(this.x, this.y, curR + 3, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = this.classType === "tanker" ? "#0284c7" : this.color;
      ctx.lineWidth = (this.classType === "tanker" ? 4.5 : 3) * this.castScale;
      ctx.stroke();
    }

    // Vẽ ảnh Avatar tròn từ bộ đệm
    if (this.avatar) {
      ctx.drawImage(
        this.avatar,
        this.x - curR,
        this.y - curR,
        curR * 2,
        curR * 2
      );
    }

    // Huy hiệu cấp độ tròn ở góc dưới theo bậc quân hàm (Level 1 - 100)
    const tierData = this.getLevelTierData(this.level);
    const badgeSize = Math.max(9, Math.round(curR * 0.38));
    const badgeX = this.x + curR * 0.7;
    const badgeY = this.y + curR * 0.7;

    const badgeKey = `${this.level}_${badgeSize}`;
    if (!this._cachedBadge || this._cachedBadgeKey !== badgeKey) {
      this._cachedBadge = this.renderCachedBadge(tierData, badgeSize);
      this._cachedBadgeKey = badgeKey;
    }

    if (this._cachedBadge) {
      const halfDim = this._cachedBadge.width / 2;
      ctx.drawImage(this._cachedBadge, badgeX - halfDim, badgeY - halfDim);
    } else {
      ctx.beginPath();
      ctx.arc(badgeX, badgeY, badgeSize, 0, Math.PI * 2);
      ctx.fillStyle = tierData.badgeBg;
      ctx.fill();
      ctx.strokeStyle = tierData.badgeBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = `bold ${Math.max(9, Math.round(badgeSize * 1.1))}px 'Inter', sans-serif`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.level, badgeX, badgeY);
    }

    // Hào quang năng lượng Mecha bao quanh Titan Boss
    if (this.isTitanBoss) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 12 + Math.sin(this.pulseAngle * 2) * 3, 0, Math.PI * 2);
      ctx.strokeStyle = this.isEnraged ? "#e11d48" : "#f59e0b";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // CHỈ BÁO GỢI Ý CHỌN NHÁNH CLASS TIER 2
    if (this.canEvolve && this.classType === "basic" && !this.isTitanBoss) {
      const floatOffset = Math.sin(this.pulseAngle * 3) * 2;
      const promptY = this.y - this.radius - 38 + floatOffset;
      const promptText = "💬 Chat 1: Tank | 2: Sniper | 3: Support | 4: Cannon | 5: Striker";
      ctx.save();
      ctx.font = "bold 9.5px 'Inter', sans-serif";
      const textW = ctx.measureText(promptText).width;
      const pillW = textW + 14;
      const pillH = 17;

      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.beginPath();
      ctx.roundRect(this.x - pillW / 2, promptY - pillH / 2, pillW, pillH, 999);
      ctx.fill();
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 1.0;
      ctx.stroke();

      ctx.fillStyle = "#fbbf24";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(promptText, this.x, promptY);
      ctx.restore();
    }

    // CHỈ BÁO GỢI Ý TIẾN HÓA TIER 3 (STRIKER -> GATLING / BLADE)
    if (this.canEvolveToTier3 && this.classType === "striker" && !this.tier3Branch && !this.isTitanBoss) {
      const floatOffset = Math.sin(this.pulseAngle * 3.5) * 2.5;
      const promptY = this.y - this.radius - 38 + floatOffset;
      const promptText = "💬 Chat 'gatling' or 'blade' to Evolve";
      ctx.save();
      ctx.font = "bold 9.5px 'Inter', sans-serif";
      const textW = ctx.measureText(promptText).width;
      const pillW = textW + 14;
      const pillH = 17;

      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.beginPath();
      ctx.roundRect(this.x - pillW / 2, promptY - pillH / 2, pillW, pillH, 999);
      ctx.fill();
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = "#fef08a";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(promptText, this.x, promptY);
      ctx.restore();
    }

    // Tên người chơi và nhãn Class phía trên
    const nameY = this.y - this.radius - 14;
    const hasClassTag = !this.isTitanBoss && this.classType !== "basic";
    const crestY = nameY - (this.isTeamKing ? 26 : (hasClassTag ? 22 : 14));

    // CƠ CHẾ VƯƠNG MIỆN VUA CỦA PHE (GRAND MAJESTIC TEAM KING CROWN)
    if (this.isTeamKing) {
      ctx.save();
      const floatBob = Math.sin(this.pulseAngle * 3.2) * 3.5;
      const crownY = crestY - 18 + floatBob;
      ctx.translate(this.x, crownY);

      // Hào quang vàng kim bao bọc dưới chân vương miện
      const haloPulse = (Math.sin(this.pulseAngle * 4) + 1) * 0.5;
      ctx.beginPath();
      ctx.ellipse(0, 6, 24 + haloPulse * 5, 6 + haloPulse * 2, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(251, 191, 36, 0.42)";
      ctx.fill();

      // Cánh thiên thần hoàng kim nhỏ 2 bên đế vương miện (Flanking Imperial Wings)
      ctx.save();
      ctx.fillStyle = "#f59e0b";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.0;
      // Cánh trái
      ctx.beginPath();
      ctx.moveTo(-16, 5);
      ctx.quadraticCurveTo(-26, 0, -28, -6);
      ctx.quadraticCurveTo(-24, 6, -16, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Cánh phải
      ctx.beginPath();
      ctx.moveTo(16, 5);
      ctx.quadraticCurveTo(26, 0, 28, -6);
      ctx.quadraticCurveTo(24, 6, 16, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Đổ bóng phát sáng hoàng kim cho vương miện
      ctx.shadowColor = "rgba(251, 191, 36, 0.95)";
      ctx.shadowBlur = 14;

      // Gradient vàng kim 3D hoàng gia sang trọng
      const goldGrad = ctx.createLinearGradient(-18, -18, 18, 8);
      goldGrad.addColorStop(0, "#fffbeb");
      goldGrad.addColorStop(0.2, "#fef08a");
      goldGrad.addColorStop(0.45, "#f59e0b");
      goldGrad.addColorStop(0.8, "#fbbf24");
      goldGrad.addColorStop(1, "#92400e");

      // Khung Vương Miện 5 Chóp Hoàng Gia Uy Quyền (Chiều ngang 40px, cao 24px)
      ctx.beginPath();
      ctx.moveTo(-18, 6);
      ctx.lineTo(-20, -7);       // Chóp ngoài cùng bên trái
      ctx.lineTo(-12, -1);       // Rãnh 1
      ctx.lineTo(-7, -11);       // Chóp trung gian bên trái
      ctx.lineTo(-2, 1);         // Rãnh tâm trái
      ctx.lineTo(0, -18);        // CHÓP TÂM CAO NHẤT (Apex Peak)
      ctx.lineTo(2, 1);          // Rãnh tâm phải
      ctx.lineTo(7, -11);        // Chóp trung gian bên phải
      ctx.lineTo(12, -1);        // Rãnh 2
      ctx.lineTo(20, -7);        // Chóp ngoài cùng bên phải
      ctx.lineTo(18, 6);         // Đế góc phải
      ctx.closePath();

      ctx.fillStyle = goldGrad;
      ctx.fill();

      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2.0;
      ctx.lineJoin = "round";
      ctx.stroke();

      // Đai vàng nạm ngọc đế vương miện
      ctx.beginPath();
      ctx.roundRect(-16, 2.5, 32, 4.5, 2.0);
      ctx.fillStyle = "#78350f";
      ctx.fill();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 1.0;
      ctx.stroke();

      // Ngọc bích ở giữa đai đế
      const jewelColor = this.team === "LEFT" ? "#38bdf8" : "#fb7185";
      ctx.beginPath();
      ctx.arc(0, 4.7, 2.0, 0, Math.PI * 2);
      ctx.fillStyle = jewelColor;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // 2 Hạt ngọc phụ 2 bên đai đế
      [-8, 8].forEach(ox => {
        ctx.beginPath();
        ctx.arc(ox, 4.7, 1.4, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
      });

      // VIÊN KIM CƯƠNG TINH TÚ TRÊN ĐỈNH CHÓP TÂM (0, -18)
      ctx.beginPath();
      ctx.arc(0, -18, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 1.0;
      ctx.stroke();

      // 2 Viên ngọc quý tại 2 chóp trung gian (-7, -11) & (7, -11)
      [-7, 7].forEach(px => {
        ctx.beginPath();
        ctx.arc(px, -11, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = jewelColor;
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      });

      // 2 Viên ngọc vàng tại 2 chóp ngoài cùng (-20, -7) & (20, -7)
      [-20, 20].forEach(px => {
        ctx.beginPath();
        ctx.arc(px, -7, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = "#fef08a";
        ctx.fill();
        ctx.strokeStyle = "#92400e";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      });

      // CÁC TIA SÁNG LẤP LÁNH XOAY QUANH VƯƠNG MIỆN (ORBITING SPARKLE STARS)
      const shimmerAngle = this.pulseAngle * 2.8;
      for (let s = 0; s < 3; s++) {
        const sAng = shimmerAngle + (s * Math.PI * 2) / 3;
        const sx = Math.cos(sAng) * 16;
        const sy = -10 + Math.sin(sAng) * 7;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(this.pulseAngle * 4);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.moveTo(0, -3.2);
        ctx.lineTo(0.9, -0.9);
        ctx.lineTo(3.2, 0);
        ctx.lineTo(0.9, 0.9);
        ctx.lineTo(0, 3.2);
        ctx.lineTo(-0.9, 0.9);
        ctx.lineTo(-3.2, 0);
        ctx.lineTo(-0.9, -0.9);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    } else if (tierData.apexCrest) {
      ctx.save();
      ctx.translate(this.x, crestY);
      ctx.fillStyle = "#fbbf24";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const outerX = Math.cos(a) * 5.5;
        const outerY = Math.sin(a) * 5.5;
        if (i === 0) ctx.moveTo(outerX, outerY);
        else ctx.lineTo(outerX, outerY);
        const innerA = a + Math.PI / 5;
        const innerX = Math.cos(innerA) * 2.5;
        const innerY = Math.sin(innerA) * 2.5;
        ctx.lineTo(innerX, innerY);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (tierData.cyberCrown) {
      ctx.save();
      ctx.translate(this.x, crestY);

      const crownGrad = ctx.createLinearGradient(-8, -6, 8, 4);
      crownGrad.addColorStop(0, "#f43f5e");
      crownGrad.addColorStop(0.5, "#fbbf24");
      crownGrad.addColorStop(1, "#f43f5e");
      ctx.fillStyle = crownGrad;

      ctx.beginPath();
      ctx.moveTo(-7, 2.5);
      ctx.lineTo(-8, -3.5);
      ctx.lineTo(-3, 0);
      ctx.lineTo(0, -7);
      ctx.lineTo(3, 0);
      ctx.lineTo(8, -3.5);
      ctx.lineTo(7, 2.5);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, -2.5, 1.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    if (this.isTeamKing) {
      // BẢNG DANH HIỆU & TÊN VUA HOÀNG GIA (ROYAL VIP CROWN BANNER)
      ctx.save();
      const kingTitle = this.team === "LEFT" ? "👑 BLUE KING" : "👑 RED KING";
      ctx.font = "bold 9.5px 'Inter', sans-serif";
      const titleW = ctx.measureText(kingTitle).width;
      const titlePillW = titleW + 16;
      const titlePillH = 16;
      const titleY = nameY - 14;

      // Pill vinh danh VUA
      ctx.fillStyle = this.team === "LEFT" ? "rgba(2, 132, 199, 0.92)" : "rgba(225, 29, 72, 0.92)";
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(this.x - titlePillW / 2, titleY - titlePillH / 2, titlePillW, titlePillH, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(kingTitle, this.x, titleY);

      // Tên King với bảng nền kính mờ viền vàng và chữ đậm nét nổi bật
      ctx.font = "bold 12.5px 'Inter', sans-serif";
      const nameW = ctx.measureText(this.name).width;
      const namePillW = nameW + 16;
      const namePillH = 18;

      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(this.x - namePillW / 2, nameY - namePillH / 2, namePillW, namePillH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fde047";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.name, this.x, nameY);
      ctx.restore();
    } else {
      const cacheKey = `${this.name}_${this.classType}_${this.tier3Branch || ""}_${this.isTitanBoss}_${this.isEnraged}`;
      if (!this._cachedNameplate || this._cachedNameplateKey !== cacheKey) {
        this._cachedNameplate = this.renderCachedNameplate();
        this._cachedNameplateKey = cacheKey;
      }

      if (this._cachedNameplate) {
        ctx.drawImage(this._cachedNameplate, this.x - 80, nameY - 26);
      } else {
        if (this.isTitanBoss) {
          ctx.font = "bold 11px 'Inter', sans-serif";
          ctx.fillStyle = this.isEnraged ? "#e11d48" : "#d97706";
          ctx.textAlign = "center";
          ctx.fillText(this.isEnraged ? "ENRAGED TITAN BOSS" : "TITAN BOSS", this.x, nameY - 12);
        } else if (hasClassTag) {
          const classColors = {
            tanker: "#0284c7",
            sniper: "#059669",
            support: "#7c3aed",
            destroyer: "#e11d48",
            twin: "#d97706",
            striker: "#f59e0b",
            gatling_gunner: "#f97316",
            blade_skirmisher: "#06b6d4"
          };
          ctx.font = "bold 9.5px 'Inter', sans-serif";
          ctx.fillStyle = classColors[this.tier3Branch || this.classType] || "#0284c7";
          ctx.textAlign = "center";
          ctx.fillText(`[${this.getClassName()}]`, this.x, nameY - 12);
        }

        ctx.font = "600 12px 'Inter', sans-serif";
        ctx.fillStyle = "#0f172a";
        ctx.textAlign = "center";
        ctx.fillText(this.name, this.x, nameY);
      }
    }

    // Thanh máu (Health Bar)
    const barWidth = Math.max(46, this.radius * 2.2);
    const barHeight = 5;
    const barX = this.x - barWidth / 2;
    const barY = this.y - this.radius - 4;

    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(barX, barY, barWidth, barHeight);

    const hpRatio = Math.max(0, this.hp / this.maxHp);
    const hpWidth = barWidth * hpRatio;
    ctx.fillStyle = hpRatio > 0.4 ? this.color : "#e11d48";
    ctx.fillRect(barX, barY, hpWidth, barHeight);

    if (this.shield > 0) {
      const shieldRatio = Math.min(1, this.shield / this.maxHp);
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(barX, barY, barWidth * shieldRatio, barHeight * 0.5);
    }

    // THANH NỘ / ULTIMATE RAGE BAR
    if (this.rageUnlocked && !this.isTitanBoss) {
      const rageBarW = 32;
      const rageBarH = 3.5;
      const rageX = this.x - rageBarW / 2;
      const rageY = barY + barHeight + 2;

      ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
      ctx.fillRect(rageX, rageY, rageBarW, rageBarH);

      const rageRatio = Math.max(0, Math.min(1, this.rageMeter / this.rageMax));
      const rageFillW = rageBarW * rageRatio;

      if (this.ultimateReady) {
        const pulse = (Math.sin(this.pulseAngle * 6) + 1) / 2;
        ctx.fillStyle = pulse > 0.5 ? "#fbbf24" : "#f97316";
        ctx.fillRect(rageX, rageY, rageBarW, rageBarH);

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1;
        ctx.strokeRect(rageX - 0.5, rageY - 0.5, rageBarW + 1, rageBarH + 1);
      } else {
        const rageGrad = ctx.createLinearGradient(rageX, 0, rageX + rageFillW, 0);
        rageGrad.addColorStop(0, "#f97316");
        rageGrad.addColorStop(1, "#fbbf24");
        ctx.fillStyle = rageGrad;
        ctx.fillRect(rageX, rageY, rageFillW, rageBarH);
      }
    }

    // Hiệu ứng nháy trắng khi bị trúng kiếm khí
    if (this.flashWhiteTimer > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.88, this.flashWhiteTimer / 90)})`;
      ctx.fill();
      ctx.restore();
    }

    // Render hệ thống trạng thái buff/debuff
    this.drawStatuses(ctx);

    ctx.restore();
  }
};

if (typeof window !== "undefined") window.UnitRenderer = UnitRenderer;
if (typeof global !== "undefined") global.UnitRenderer = UnitRenderer;
if (typeof module !== "undefined" && module.exports) module.exports = UnitRenderer;
if (typeof window !== "undefined" && window.Unit) Object.assign(window.Unit.prototype, UnitRenderer);
if (typeof global !== "undefined" && global.Unit) Object.assign(global.Unit.prototype, UnitRenderer);
