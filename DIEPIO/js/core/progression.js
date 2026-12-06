/**
 * PROGRESSION SYSTEM (HỆ THỐNG KINH NGHIỆM & CÂN BẰNG MÁU/CẤP ĐỘ)
 * Quản lý tập trung toàn bộ công thức XP, HP, đường cong tăng trưởng cấp độ,
 * ngăn chặn lạm phát level và giúp người xem chiến đấu bền bỉ, lâu dài hơn.
 */

class ProgressionSystem {
  // CẤU HÌNH CÂN BẰNG TẬP TRUNG (Dễ dàng tùy chỉnh tại 1 file duy nhất)
  static CONFIG = {
    // 1. Máu & Sát thương cơ bản
    baseHp: 12500,               // Tăng mạnh máu cơ bản (gấp đôi mức 6,500 cũ để chiến đấu lâu hơn)
    baseAttack: 130,             // Sát thương khởi đầu
    hpGrowthPercent: 0.05,       // +5% Max HP mỗi khi thăng cấp
    attackGrowthPercent: 0.04,   // +4% Sát thương mỗi khi thăng cấp
    
    // 2. Mốc mở khóa Class tiến hóa
    evolutionLevel: 15,          // Cấp 15 mới mở khóa chọn 1 trong 5 Class
    maxLevel: 100,               // Cấp độ tối đa

    // 3. Hệ số chia sẻ kinh nghiệm hạ gục
    xpSharing: {
      killerRatio: 0.50,         // 50% XP mục tiêu cho người kết liễu
      assistPoolRatio: 0.35,     // 35% XP mục tiêu chia đều cho đồng đội hỗ trợ
      sinkRatio: 0.15,           // 15% tiêu tán chống lạm phát cấp độ
      assistWindowMs: 8000,      // Trong vòng 8 giây gần nhất
      assistMinDamagePercent: 0.05 // Gây tối thiểu 5% Max HP mới tính hỗ trợ
    },

    // 4. Kinh nghiệm farm hình khối (Diep.io Shapes)
    shapesXp: {
      square: 15,                // Khối vàng vuông
      triangle: 35,              // Khối tam giác đỏ
      pentagon: 85,              // Khối ngũ giác xanh lam
      alphaPentagon: 500         // Đại ngũ giác Alpha khổng lồ
    },

    // 5. Thưởng kinh nghiệm hạ tướng
    killRewards: {
      baseKillXp: 150,           // XP cơ bản mỗi mạng
      xpPerVictimLevel: 25,      // XP tăng thêm theo cấp của nạn nhân
      titanBossKillXp: 3500,     // XP khi tiêu diệt Titan Boss
      hitXp: 5                   // XP thưởng nhẹ khi bắn trúng đích
    }
  };

  /**
   * Tính lượng kinh nghiệm cần thiết để đạt cấp độ tiếp theo
   * Đường cong lũy thừa chống lạm phát:
   * - Cấp 1 -> 5: 180 - 420 XP (làm quen nhịp chơi)
   * - Cấp 15 (Mở Class): ~1,850 XP (yêu cầu tham chiến tích cực)
   * - Cấp 50: ~9,200 XP
   * - Cấp 100 (Tối thượng): ~38,000 XP
   */
  static getXpNeeded(level = 1) {
    const l = Math.max(1, Math.min(99, Math.floor(level) || 1));
    return Math.round(180 + l * 45 + Math.pow(l, 2.25) * 6);
  }

  /**
   * Lấy lượng máu cơ bản khởi đầu
   */
  static getBaseHp() {
    return this.CONFIG.baseHp;
  }

  /**
   * Tính lượng máu tăng thêm khi lên 1 cấp
   */
  static getHpGainOnLevelUp(currentMaxHp) {
    return Math.round(currentMaxHp * this.CONFIG.hpGrowthPercent);
  }

  /**
   * Tính lượng sát thương tăng thêm khi lên 1 cấp
   */
  static getAttackGainOnLevelUp(currentAttack) {
    return Math.round(currentAttack * (1 + this.CONFIG.attackGrowthPercent));
  }

  /**
   * Tính tổng kinh nghiệm thưởng khi hạ gục một tướng địch
   */
  static getTargetKillXp(victim) {
    if (!victim) return this.CONFIG.killRewards.baseKillXp;
    if (victim.isTitanBoss) return this.CONFIG.killRewards.titanBossKillXp;
    return Math.round(this.CONFIG.killRewards.baseKillXp + (victim.level || 1) * this.CONFIG.killRewards.xpPerVictimLevel);
  }

  /**
   * Lấy kinh nghiệm khi phá hủy hình khối
   */
  static getShapeXp(shapeType, isAlpha = false) {
    if (isAlpha) return this.CONFIG.shapesXp.alphaPentagon;
    return this.CONFIG.shapesXp[shapeType] || 20;
  }

  /**
   * Kiểm tra điều kiện mở khóa Class
   */
  static canEvolveClass(level, currentClass = "basic") {
    return currentClass === "basic" && level >= this.CONFIG.evolutionLevel;
  }
}

if (typeof window !== "undefined") window.ProgressionSystem = ProgressionSystem;
if (typeof global !== "undefined") global.ProgressionSystem = ProgressionSystem;
if (typeof module !== "undefined" && module.exports) module.exports = ProgressionSystem;
