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
  // Team 1 Configuration (Left - Azure Vanguard / Blue Team)
  team1: {
    name: "Blue Team",
    color: "#00d2ff",
    secondaryColor: "#0072ff",
    accentColor: "#4facfe",
    keybinds: {
      spawn: "1",        // Viewer joins / First like joins Team 1
      like: "q",         // Like: Normal fire (100 Likes = Donut Orbital Laser)
      comment: "w",      // Comment: Shockwave AoE (Chat 1-5 to choose class)
      share: "e",        // Share: Money Gun Barrage & Team Shield
      giftTier1: "r",          // Gift Tier 1 (Rose): Deployable Sentry Turret (Tier C)
      giftFingerHeart: "v",    // Gift Perfume (20 xu) / Finger Heart: Flying Swarm (Tier C)
      giftDivineFingers: "3",  // Gift Hand Heart (100 xu) / Divine Fingers: Clone Minion Army (Tier B)
      giftSunglasses: "5",     // Gift Sunglasses (199 xu): Sóng xung kích đập đất (Tier B)
      giftCorgi: "7",          // Gift Corgi (299 xu): Phun lửa + vũng cháy (Tier B)
      giftBracelet: "z",       // Gift Bracelet: Crescent Blade Wave (Tier S)
      giftTier2: "t",          // Gift Tier 2 (Donut / Cap): Orbital Laser
      giftTier3: "y",          // Gift Tier 3 (Money Gun): Cluster bomb barrage
      giftTier4: "u"           // Gift Tier 4 (Rocket / Pháo hoa): Dàn tên lửa tầm nhiệt hoa hồng
    }
  },

  // Team 2 Configuration (Right - Crimson Syndicate / Red Team)
  team2: {
    name: "Red Team",
    color: "#ff2a6d",
    secondaryColor: "#9b00e8",
    accentColor: "#ff758c",
    keybinds: {
      spawn: "2",              // Viewer joins / First like joins Team 2
      like: "p",               // Like: Normal fire (100 Likes = Donut Orbital Laser)
      comment: "s",            // Comment: Shockwave AoE (Chat 1-5 to choose class)
      share: "o",              // Share: Money Gun Barrage & Team Shield
      giftTier1: "f",          // Gift Tier 1 (Rose): Deployable Sentry Turret (Tier C)
      giftFingerHeart: "n",    // Gift Perfume (20 xu) / Finger Heart: Flying Swarm (Tier C)
      giftDivineFingers: "4",  // Gift Hand Heart (100 xu) / Divine Fingers: Clone Minion Army (Tier B)
      giftSunglasses: "6",     // Gift Sunglasses (199 xu): Sóng xung kích đập đất (Tier B)
      giftCorgi: "8",          // Gift Corgi (299 xu): Phun lửa + vũng cháy (Tier B)
      giftBracelet: "l",       // Gift Bracelet: Crescent Blade Wave (Tier S)
      giftTier2: "g",          // Gift Tier 2 (Donut / Cap): Orbital Laser
      giftTier3: "h",          // Gift Tier 3 (Money Gun): Cluster bomb barrage
      giftTier4: "j"           // Gift Tier 4 (Rocket / Pháo hoa): Dàn tên lửa tầm nhiệt hoa hồng
    }
  },

  // System Controls Keybinds
  system: {
    smartSpawn: " ",        // Space: Auto-balance viewers into team with fewer members
    toggleBots: "b",        // B: Toggle bot simulation preview mode
    toggleHud: "k",         // K: Toggle HUD overlay
    toggleCleanStream: "L", // Shift + L: Toggle Clean Stream Mode (Hide UI controls, keep teams/MVPs/gifts)
    openSettings: "c",      // C: Open settings modal
    toggleMute: "m",        // M: Toggle audio mute
    pause: "Pause",         // Pause/Break or Shift+P: Pause / Resume match
    reset: "x"              // X: Reset entire match
  },

  // Map Scaling (1.6x expanded area for livestreams)
  mapScale: 1.6,
  // UI HUD Scale — điều chỉnh cỡ chữ HUD (score, MVP badge, boss banner...)
  // 1.0 = giữ nguyên, 1.3 = +30%, 1.5 = +50%
  uiScale: 1.0,

  // Game Balance Configuration
  balance: {
    unitBaseHp: 12500, // Tăng mạnh máu cơ bản (12,500 HP) cho chiến đấu bền bỉ lâu dài
    unitBaseAttack: 130,
    unitBaseSpeed: 1.15,
    unitBaseRadius: 26,
    attackRange: 280,
    attackInterval: 850, // ms between auto attacks if enemy in range

    // Kill bonus & level up (Level 1 - 100)
    killBonus: {
      hpPercent: 0.15,     // Restore & increase 15% max HP
      attackPercent: 0.08, // +8% damage per kill
      sizePercent: 0.0,    // 0% size growth: Only Titan Boss is allowed to be giant!
      maxLevel: 100
    },

    // 7 Mốc tiến hóa ngoại trang công nghệ (15 / 30 / 45 / 60 / 75 / 90 / 100)
    levelTiers: [
      { minLevel: 1, maxLevel: 14, name: "Rookie", code: "ROOKIE", color: "#64748b", border: "#94a3b8", desc: "Standard round chassis, 1 cannon" },
      { minLevel: 15, maxLevel: 29, name: "Vanguard", code: "VANGUARD", color: "#d97706", border: "#fbbf24", desc: "+ Side armor plates & recoil-compensating barrel" },
      { minLevel: 30, maxLevel: 44, name: "Warrior", code: "WARRIOR", color: "#475569", border: "#e2e8f0", desc: "+ Dual thrusters & double silver hull rim" },
      { minLevel: 45, maxLevel: 59, name: "Commander", code: "COMMANDER", color: "#b45309", border: "#fde047", desc: "+ 1 Orbiting Drone Bit & radar tech ring" },
      { minLevel: 60, maxLevel: 74, name: "Elite", code: "ELITE", color: "#047857", border: "#34d399", desc: "+ 2 Symmetrical Drone Bits & 4-way pauldrons" },
      { minLevel: 75, maxLevel: 89, name: "Legendary", code: "LEGENDARY", color: "#6d28d9", border: "#c084fc", desc: "+ 3 Triangle Drone Bits & cyan energy core" },
      { minLevel: 90, maxLevel: 99, name: "Mythic", code: "MYTHIC", color: "#be123c", border: "#f43f5e", desc: "+ 3-Drone Laser Matrix & Cyber Crown" },
      { minLevel: 100, maxLevel: 100, name: "Transcendent", code: "TRANSCENDENT", color: "#b45309", border: "#ffffff", desc: "+ 4 Matrix Drones & Golden Astral Aura" }
    ],

    // Cân bằng kinh nghiệm & hỗ trợ (Killer 40%, Assisters 5%-40%, Sink 20%)
    xp: {
      killerRatio: 0.40,           // 40% cho kẻ kết liễu
      sinkRatio: 0.20,             // 20% tiêu tán chống lạm phát
      maxAssistRatio: 0.40,        // Tối đa 40% cho hỗ trợ
      assistWindowMs: 8000,        // Cửa sổ hỗ trợ: 8 giây
      assistMinDamagePercent: 0.05,// Phải gây tối thiểu 5% Max HP nạn nhân
      assistScaling: {
        1: 0.20,                   // 1 người hỗ trợ: 20%
        2: 0.30,                   // 2 người hỗ trợ: 30% (mỗi người 15%)
        3: 0.40                    // >= 3 người hỗ trợ: full 40% chia đều
      }
    },

    // Hệ Thống Class Nghề Nghiệp & Tiến Hóa Cân Bằng (Class Balance & Evolutions)
    classes: {
      striker: {
        name: "Striker",
        code: "STRIKER",
        desc: "Vũ Điệu Song Nòng — Tốc độ cao, xả đạn liên tục",
        hpMultiplier: 0.85,
        atkMultiplier: 0.78,       // 78% mỗi nòng (2 nòng = 156% DPS)
        attackCooldownMs: 442,     // 442ms (~2.26 phát/s)
        speedMultiplier: 1.6,      // Nhanh nhất chiến trường
        damageReduction: 0.0,
        attackRange: 1600,
        evolutionLevel: 15,

        // Tier 3 — Mở khóa cấp 45
        tier3: {
          evolutionLevel: 45,
          gatlingGunner: {
            id: "gatling_gunner",
            name: "Gatling Gunner",
            code: "GATLING",
            desc: "Nòng quay xoáy bão lửa — Càng bắn càng nhanh",
            passive: {
              name: "Nòng Nóng",
              hitsToStack: 5,           // 5 phát trúng liên tiếp
              cdReductionPerStack: 0.05,// -5% CD mỗi tầng
              maxStacks: 5,             // Tối đa 5 tầng = -25% CD
              coolDownDelayMs: 1000     // Reset tầng nếu ngưng bắn 1s
            },
            active: {
              name: "Overdrive",
              chatCmds: ["overdrive", "speed", "turbo", "xadan"],
              durationMs: 3000,         // 3s cuồng bạo
              fireRateMultiplier: 1.8,  // Tốc độ bắn x1.8
              dmgMultiplier: 0.7,       // Đánh đổi: -30% DMG mỗi viên
              cooldownMs: 8000
            }
          },
          bladeSkirmisher: {
            id: "blade_skirmisher",
            name: "Blade Skirmisher",
            code: "BLADE",
            desc: "Song kiếm năng lượng — Lướt né cơ động & chém xuyên giáp",
            passive: {
              name: "Máu Nóng",
              percentHpPerHit: 0.02     // +2% MaxHP đối thủ mỗi đòn đánh
            },
            active: {
              name: "Strafe Dash",
              chatCmds: ["dash", "ne", "né", "lao", "chem", "chém"],
              dashDurationMs: 300,      // 300ms lướt bất tử trước đạn thường
              dashDistancePx: 180,      // Khoảng cách lướt
              bonusDmgAfterDash: 0.25,  // +25% DMG đòn đánh tiếp theo trong 0.8s
              bonusWindowMs: 800,
              cooldownMs: 4000
            }
          }
        },

        // Tier 4 — Lv 75 Ultimate & Rage Meter System
        tier4: {
          evolutionLevel: 75,
          rageThreshold: 100,           // 100 Nộ để đầy thanh Ultimate
          rageFromDamageDealt: 1 / 100, // 1 nộ / 100 DMG gây ra
          rageFromDamageTaken: 1 / 150, // 1 nộ / 150 DMG nhận vào
          rageFromAssist: 2,            // 2 nộ / lần hỗ trợ
          gatlingUltimate: {
            name: "Mưa Đạn Tổng Lực",
            durationMs: 4000,           // 4s xả đạn không cooldown
            critChance: 0.15,           // 15% chí mạng
            critMultiplier: 2.0         // x2 sát thương chí mạng
          },
          bladeUltimate: {
            name: "Xử Trảm",
            maxTargets: 3,              // Lướt chém tối đa 3 kẻ địch gần nhất
            dashRadius: 400,
            percentHpDmg: 0.08,         // 8% Max HP mục tiêu mỗi nhát
            resetActiveOnKill: true     // Hạ gục mục tiêu lập tức hồi Strafe Dash
          }
        }
      }
    },

    // Comment Skill: Shockwave Surge (Tier D - Free Comment)
    commentSkill: {
      damage: 380, // ~5.8% Max HP (Cân bằng chuẩn Tier D)
      radius: 160,
      knockback: 16,
      name: "Shockwave Surge"
    },

    // Share Skill: Aegis Shield & Team Heal (Tier D - Free Share)
    shareSkill: {
      shieldAmount: 1200,
      healAmount: 800,
      radius: 200,
      duration: 4000,
      name: "Aegis Shield"
    },

    // Quà tặng tác chiến (Tactical Gifts Balance)
    gifts: {
      tier1: {
        name: "Deployable Sentry Turret (Rose 1 Xu)",
        tier: "D",
        duration: 30000, // 30s
        fireInterval: 180, // 90ms / phát xen kẽ
        damage: 48, // 48 DMG/viên chuẩn ban đầu
        range: 6000,
        bulletSpeed: 12.0
      },
      teamBracelet: {
        name: "Crescent Blade Wave (Team Bracelet)",
        tier: "C",
        baseDamage: 110, // One-shot dơi 100 HP
        percentDamage: 0.06, // 6% Max HP
        bossPercentCap: 750,
        range: 4500,
        span: 300,
        speed: 16.0,
        hitStopMs: 40
      },
      fingerHeart: {
        name: "Flying Swarm (Perfume 20 Xu / Finger Heart)",
        tier: "C", // Quà Perfume 20 Xu
        creatureCount: 16,
        creatureHp: 100,
        duration: 30000,
        baseDamage: 28,
        percentDamage: 0.008,
        bossPercentCap: 90,
        normalPercentCap: 120,
        attackInterval: 650,
        range: 680,
        speed: 8.0,
        slowPercent: 0.20
      },
      divineFingers: {
        name: "Clone Minion Army (Hand Heart 100 Xu)",
        tier: "B", // Quà Hand Heart 100 Xu
        minionCount: 8,
        minionHp: 380,
        duration: 60000,
        baseDamage: 32,
        percentDamage: 0.004,
        bossPercentCap: 70,
        normalPercentCap: 100,
        ramDamage: 85,
        speed: 3.4,
        staggerMs: 200,
        radius: 13
      },
      sunglasses: {
        name: "Ground Slam (Sunglasses 199 Xu)",
        tier: "B", // Quà Sunglasses 199 Xu
        duration: 4400,
        epicenterRadius: 200,
        epicenterBaseDamage: 450,
        epicenterPercentDamage: 0.07,
        epicenterNormalCap: 450,
        epicenterBossCap: 320,
        waveRange: 750,
        waveBaseDamage: 280,
        wavePercentDamage: 0.035,
        waveNormalCap: 280,
        waveBossCap: 200,
        fissureLength: 350,
        fissureDamage: 140,
        knockbackForce: 26,
        stunDurationMs: 1200,
        screenShake: 12
      },
      corgi: {
        name: "Phun lửa + vũng cháy (Corgi 299 Xu)",
        tier: "B", // Quà Corgi 299 Xu
        cost: 299,
        duration: 3350,
        puddleDuration: 3500,
        coneRange: 880,
        coneAngle: 0.92,
        flameDamageInterval: 280,
        flameBaseDamage: 48,
        flamePercentDamage: 0.005,
        flameNormalCap: 35,
        flameBossCap: 25,
        stunDurationMs: 320,
        puddleBaseDamage: 25,
        puddlePercentDamage: 0.003,
        puddleNormalCap: 22,
        puddleBossCap: 16,
        puddleTickInterval: 450,
        burnDurationMs: 2200,
        element: "fire"
      },
      tier2: {
        name: "Orbital Pulse (Donut / 100 Likes)",
        tier: "D",
        beamWidth: 56,
        damage: 650, // 650 DMG (~10% Max HP tướng, chuẩn Tier D)
        duration: 750
      },
      tier3: {
        name: "Cluster Bomb (Money Gun)",
        tier: "A",
        bombCount: 5,
        damagePerBomb: 900,
        blastRadius: 140
      },
      tier4: {
        name: "Rose Missile Barrage (Rocket / Pháo hoa)",
        tier: "S",
        rocketCount: 4,
        damagePerRocket: 1200,
        bossPercentBonus: 0.04
      }
    },

    // Bot Simulation Settings
    botSimulation: {
      spawnIntervalMs: 1400,
      actionIntervalMs: 250,
      maxBotsPerTeam: 24,
      giftProbability: 0.08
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
