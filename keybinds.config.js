/**
 * TIKTOK LIVE KEYBINDS & GAME CONFIGURATION
 * -----------------------------------------
 * File cấu hình này dùng để ánh xạ các phím bấm từ phần mềm trung gian TikTok Live
 * (ví dụ: TikFinity, AutoHotkey, TikTok Live Connector, v.v.) thành các hành động trong game.
 * 
 * Người dùng có thể trực tiếp sửa các phím bên dưới theo ý muốn.
 * Chữ hoa hay chữ thường đều được hệ thống tự động chuẩn hoá.
 */

const TikTokGameConfig = {
  // Cấu hình phím tắt cho Phe 1 (Bên Trái - Phe Xanh Lam / Azure Vanguard)
  team1: {
    name: "Phe Lam",
    color: "#00d2ff",
    secondaryColor: "#0072ff",
    accentColor: "#4facfe",
    keybinds: {
      spawn: "1",        // Người xem vào trận / Thả tim đầu tiên gia nhập Phe 1
      like: "q",         // Thả tim: Bắn đạn thường về phía kẻ địch
      comment: "w",      // Bình luận: Sóng xung kích (Shockwave AoE)
      share: "e",        // Chia sẻ: Khiên năng lượng & Hồi phục toàn đội
      giftTier1: "r",    // Quà cấp 1 (Hoa hồng / Tim ngón tay): Mưa tên lửa mini
      giftTier2: "t",    // Quà cấp 2 (Bánh donut / Mũ / Kính): Laser vệ tinh
      giftTier3: "y",    // Quà cấp 3 (Súng bắn tiền / Vương miện): Bom chùm diện rộng
      giftTier4: "u"     // Quà cấp 4 (Vũ trụ TikTok / Sư tử / Rồng): Siêu Nuke hủy diệt
    }
  },

  // Cấu hình phím tắt cho Phe 2 (Bên Phải - Phe Đỏ Hồng / Crimson Syndicate)
  team2: {
    name: "Phe Đỏ",
    color: "#ff2a6d",
    secondaryColor: "#9b00e8",
    accentColor: "#ff758c",
    keybinds: {
      spawn: "2",        // Người xem vào trận / Thả tim đầu tiên gia nhập Phe 2
      like: "a",         // Thả tim: Bắn đạn thường về phía kẻ địch
      comment: "s",      // Bình luận: Sóng xung kích (Shockwave AoE)
      share: "d",        // Chia sẻ: Khiên năng lượng & Hồi phục toàn đội
      giftTier1: "f",    // Quà cấp 1 (Hoa hồng / Tim ngón tay): Mưa tên lửa mini
      giftTier2: "g",    // Quà cấp 2 (Bánh donut / Mũ / Kính): Laser vệ tinh
      giftTier3: "h",    // Quà cấp 3 (Súng bắn tiền / Vương miện): Bom chùm diện rộng
      giftTier4: "j"     // Quà cấp 4 (Vũ trụ TikTok / Sư tử / Rồng): Siêu Nuke hủy diệt
    }
  },

  // Cấu hình phím điều khiển hệ thống
  system: {
    smartSpawn: " ",     // Phím Space: Tự động xếp người xem vào phe ít người hơn để cân bằng
    toggleBots: "b",     // Phím B: Bật/tắt chế độ Bot tự động combat (Preview)
    toggleHud: "k",      // Phím K: Ẩn/hiện bảng phím tắt trợ giúp trên màn hình
    openSettings: "c",   // Phím C: Mở bảng cài đặt thông số trực tiếp trên web
    toggleMute: "m",     // Phím M: Bật/tắt âm thanh
    pause: "p",          // Phím P: Tạm dừng / Tiếp tục
    reset: "x"           // Phím X: Reset lại toàn bộ trận đấu
  },

  // Chỉ số cân bằng trò chơi (Game Balance)
  balance: {
    // Máu của tướng rất trâu để trận đấu kéo dài trên livestream
    unitBaseHp: 6500,
    unitBaseAttack: 130,
    unitBaseSpeed: 1.15,
    unitBaseRadius: 26,
    attackRange: 280,
    attackInterval: 850, // ms giữa 2 lần tự bắn thường nếu có mục tiêu gần

    // Cơ chế thăng cấp khi hạ gục mục tiêu
    killBonus: {
      hpPercent: 0.25,     // Hồi và tăng 25% máu tối đa
      attackPercent: 0.20, // Tăng 20% sát thương
      sizePercent: 0.12,   // To hơn 12% kích thước
      maxLevel: 10
    },

    // Kỹ năng bình luận (Shockwave)
    commentSkill: {
      damage: 400,
      radius: 170,
      knockback: 18,
      name: "Sóng Âm Chấn Động"
    },

    // Kỹ năng chia sẻ (Aegis Shield & Heal)
    shareSkill: {
      shieldAmount: 1800,
      healAmount: 1200,
      radius: 200,
      duration: 5000,
      name: "Khiên Hào Quang"
    },

    // 4 Cấp độ quà tặng Donate
    gifts: {
      tier1: {
        name: "Mưa Tên Lửa (Hoa Hồng)",
        missileCount: 4,
        damagePerMissile: 350,
        splashRadius: 75,
        speed: 7
      },
      tier2: {
        name: "Laser Vệ Tinh (Donut/Mũ)",
        beamWidth: 50,
        damage: 1800,
        duration: 900
      },
      tier3: {
        name: "Bom Chùm Năng Lượng (Súng Tiền)",
        bombCount: 5,
        damagePerBomb: 900,
        blastRadius: 140
      },
      tier4: {
        name: "Siêu Nuke Titan (Vũ Trụ TikTok)",
        damage: 4500,
        blastRadius: 360,
        screenShake: 25
      }
    },

    // Cài đặt chế độ mô phỏng Bot (Preview Mode)
    botSimulation: {
      spawnIntervalMs: 1400, // Chu kỳ bot mới tham gia
      actionIntervalMs: 250, // Chu kỳ bot xả phím like/comment/gift
      maxBotsPerTeam: 24,
      giftProbability: 0.08   // Tỷ lệ bot xả quà donate
    }
  }
};

// Export cho cả môi trường Browser Window và Module
if (typeof window !== "undefined") {
  window.TikTokGameConfig = TikTokGameConfig;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = TikTokGameConfig;
}
