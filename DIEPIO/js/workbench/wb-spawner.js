/**
 * WORKBENCH SPAWNER & UNIT ACTIONS (TAB 0, TAB 1, TAB 4)
 */
window.initWorkbenchSpawner = function(game) {
  const {
    setSelectedUnit,
    getSelectedOrFirstUnit,
    getFirstUnit,
    ensureUnits,
    ensureBoss,
    updateSelectedPlayerUI
  } = window.wbState;

        // =============================================================
        // TAB 0: SELECTED PLAYER SIMULATOR ACTION BINDINGS
        // =============================================================
        const spUnitSelect = document.getElementById("spUnitSelect");
        if (spUnitSelect) {
          spUnitSelect.addEventListener("change", (e) => {
            const id = e.target.value;
            const targetUnit = game.units.find(u => u.id == id && u.isAlive);
            if (targetUnit) {
              setSelectedUnit(targetUnit);
              window.soundEngine.playLevelUp();
              window.fxManager.spawnShockwave(targetUnit.x, targetUnit.y, targetUnit.radius * 2.2, targetUnit.color, 7);
            }
          });
        }

        // 1. Likes
        document.getElementById("spSend1LikeBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (!u) return;
          game.triggerUnitLikesBatch(u, 1);
          window.fxManager.spawnShockwave(u.x, u.y, 35, u.color, 5);
          window.fxManager.spawnText(u.x, u.y - u.radius - 20, "❤️ +1 LIKE!", u.color, 14, true);
        };

        document.getElementById("spSend10LikesBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (!u) return;
          game.triggerUnitLikesBatch(u, 10);
          window.fxManager.spawnShockwave(u.x, u.y, 60, u.color, 7);
          window.fxManager.spawnExplosion(u.x, u.y, 16, u.color, [2, 4]);
          window.fxManager.spawnText(u.x, u.y - u.radius - 24, "💖 +10 LIKES SPAM!", "#ec4899", 16, true);
        };

        // 2. Chat & Comments
        const sendPlayerChat = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (!u) return;
          const input = document.getElementById("spChatInput");
          const text = (input ? input.value : "").trim();
          if (!text) return;
          game.handleUserComment(u, text);
          if (input) input.value = "";
        };

        document.getElementById("spSendChatBtn").onclick = sendPlayerChat;
        document.getElementById("spChatInput").onkeydown = (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            sendPlayerChat();
          }
        };

        document.getElementById("spMoveUpBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) u.moveStep("up");
        };
        document.getElementById("spMoveDownBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) u.moveStep("down");
        };
        document.getElementById("spMoveLeftBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) u.moveStep("left");
        };
        document.getElementById("spMoveRightBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) u.moveStep("right");
        };

        // 3. Class Evolution
        document.getElementById("spEvolveTankBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) u.evolveToClass("tanker");
        };
        document.getElementById("spEvolveSniperBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) u.evolveToClass("sniper");
        };
        document.getElementById("spEvolveSupportBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) u.evolveToClass("support");
        };
        document.getElementById("spEvolveDestroyerBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) u.evolveToClass("destroyer");
        };
        document.getElementById("spEvolveTwinBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) u.evolveToClass("twin");
        };
        document.getElementById("spMutateBossBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u && !u.isTitanBoss) u.mutateToTitanBoss();
        };

        // 4. Gifts from Selected Player
        document.getElementById("spGiftBraceletBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) game.triggerCrescentWaveFromUnit(u, "Team Bracelet");
        };
        const spHeartBtn = document.getElementById("spGiftHeartBtn");
        if (spHeartBtn) {
          spHeartBtn.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit();
            if (u) game.triggerSwarmFromUnit(u, "Finger Heart");
          };
        }
        const spDivineBtn = document.getElementById("spGiftDivineFingersBtn");
        if (spDivineBtn) {
          spDivineBtn.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit();
            if (u) game.triggerCloneArmyFromUnit(u, "Divine Fingers");
          };
        }
        const spSunglassesBtn = document.getElementById("spGiftSunglassesBtn");
        if (spSunglassesBtn) {
          spSunglassesBtn.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit();
            if (u) game.triggerGroundSlamFromUnit(u, "Sunglasses");
          };
        }
        const spCorgiBtn = document.getElementById("spGiftCorgiBtn");
        if (spCorgiBtn) {
          spCorgiBtn.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit();
            if (u) game.triggerFlameBreathFromUnit(u, "Corgi");
          };
        }
        document.getElementById("spGiftTier1Btn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) game.triggerGiftFromUnit(u, 1, "Rose");
        };
        document.getElementById("spGiftTier2Btn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) game.triggerGiftFromUnit(u, 2, "Orbital Laser");
        };
        document.getElementById("spGiftTier3Btn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) game.triggerGiftFromUnit(u, 3, "Cluster Bombs");
        };
        document.getElementById("spGiftTier4Btn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) game.triggerGiftFromUnit(u, 4, "Titan Mega Nuke");
        };

        // 5. Combat & Survival
        document.getElementById("spManualShootBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (!u) return;
          const enemies = game.units.filter(e => e.team !== u.team && e.isAlive);
          let target = null;
          let bestDist = Infinity;
          const forwardDir = u.team === "LEFT" ? 1 : -1;
          for (let i = 0; i < enemies.length; i++) {
            const e = enemies[i];
            const dx = e.x - u.x;
            const dy = e.y - u.y;
            if (dx * forwardDir < -40) continue; // Bỏ qua kẻ địch sau lưng
            const d = Math.hypot(dx, dy);
            if (d < bestDist) {
              bestDist = d;
              target = e;
            }
          }
          if (!target) {
            target = { x: u.x + Math.cos(u.turretAngle) * 450, y: u.y + Math.sin(u.turretAngle) * 450, isAlive: true };
          }
          const bullets = u.manualFire(target);
          if (Array.isArray(bullets)) game.bullets.push(...bullets);
          else if (bullets) game.bullets.push(bullets);
        };

        document.getElementById("spTeamShareBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) game.triggerTeamShare(u.team);
        };

        document.getElementById("spHealBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) {
            u.heal(1200);
            window.fxManager.spawnText(u.x, u.y - u.radius - 20, "+1200 HP", "#10b981", 16, true);
          }
        };

        document.getElementById("spDamageBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) {
            u.takeDamage(1200, null);
          }
        };

        document.getElementById("spLevelUpBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) u.onKillEnemy();
        };

        document.getElementById("spShockwaveBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u) {
            window.soundEngine.playShockwave();
            window.fxManager.spawnShockwave(u.x, u.y, 180, u.color, 8);
            window.fxManager.spawnText(u.x, u.y - u.radius - 25, "SHOCKWAVE!", u.color, 15, true);
          }
        };

        // =============================================================
        // 7-TIER LEVEL COSMETICS TEST WORKBENCH (LEVEL 1 - 100)
        // =============================================================
        const spLevelSlider = document.getElementById("spLevelSlider");
        const spLevelSliderVal = document.getElementById("spLevelSliderVal");

        function applyLevelToSelected(targetLevel, playFx = true) {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (u && u.setLevel) {
            u.setLevel(targetLevel, playFx);
            updateSelectedPlayerUI();
          }
        }

        if (spLevelSlider) {
          spLevelSlider.addEventListener("input", (e) => {
            const val = parseInt(e.target.value, 10);
            if (spLevelSliderVal) spLevelSliderVal.innerText = `Lv.${val}`;
            applyLevelToSelected(val, false);
          });
          spLevelSlider.addEventListener("change", (e) => {
            const val = parseInt(e.target.value, 10);
            applyLevelToSelected(val, true);
          });
        }

        // 8 nút chọn nhanh Tier
        const tierButtons = [
          { id: "btnTier1", lvl: 1 },
          { id: "btnTier15", lvl: 15 },
          { id: "btnTier30", lvl: 30 },
          { id: "btnTier45", lvl: 45 },
          { id: "btnTier60", lvl: 60 },
          { id: "btnTier75", lvl: 75 },
          { id: "btnTier90", lvl: 90 },
          { id: "btnTier100", lvl: 100 }
        ];
        tierButtons.forEach(b => {
          const el = document.getElementById(b.id);
          if (el) el.onclick = () => applyLevelToSelected(b.lvl, true);
        });

        // Nút vi chỉnh
        const btnLvlMinus5 = document.getElementById("btnLvlMinus5");
        if (btnLvlMinus5) btnLvlMinus5.onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) applyLevelToSelected(Math.max(1, u.level - 5), true);
        };
        const btnLvlMinus1 = document.getElementById("btnLvlMinus1");
        if (btnLvlMinus1) btnLvlMinus1.onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) applyLevelToSelected(Math.max(1, u.level - 1), true);
        };
        const btnLvlPlus1 = document.getElementById("btnLvlPlus1");
        if (btnLvlPlus1) btnLvlPlus1.onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) applyLevelToSelected(Math.min(100, u.level + 1), true);
        };
        const btnLvlPlus5 = document.getElementById("btnLvlPlus5");
        if (btnLvlPlus5) btnLvlPlus5.onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) applyLevelToSelected(Math.min(100, u.level + 5), true);
        };
        const btnLvlMax = document.getElementById("btnLvlMax");
        if (btnLvlMax) btnLvlMax.onclick = () => {
          applyLevelToSelected(100, true);
        };

        // =============================================================
        // TAB 1: UNITS, ARMOR, MOVEMENT, HEALING
        // =============================================================
        document.getElementById("spawnLeftBtn").onclick = () => {
          game.spawnUnit("LEFT", window.avatarManager.getRandomName());
        };

        document.getElementById("spawnRightBtn").onclick = () => {
          game.spawnUnit("RIGHT", window.avatarManager.getRandomName());
        };

        document.getElementById("spawnBoth4Btn").onclick = () => {
          for (let i = 0; i < 4; i++) {
            game.spawnUnit("LEFT", window.avatarManager.getRandomName());
            game.spawnUnit("RIGHT", window.avatarManager.getRandomName());
          }
        };

        document.getElementById("testShieldLamBtn").onclick = () => {
          ensureUnits(1, 1);
          game.triggerTeamShare("LEFT");
        };

        document.getElementById("testShieldDoBtn").onclick = () => {
          ensureUnits(1, 1);
          game.triggerTeamShare("RIGHT");
        };

        document.getElementById("testHealBtn").onclick = () => {
          ensureUnits(1, 1);
          game.units.forEach(u => {
            if (u.isAlive) {
              u.heal(1200);
              window.fxManager.spawnText(u.x, u.y - u.radius - 20, "+1200 HP", "#10b981", 16, true);
            }
          });
        };

        // 4 Free Fire combat movement directions (0.5s badge float)
        document.getElementById("moveUpBtn").onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) u.moveStep("up");
        };
        document.getElementById("moveDownBtn").onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) u.moveStep("down");
        };
        document.getElementById("moveLeftBtn").onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) u.moveStep("left");
        };
        document.getElementById("moveRightBtn").onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) u.moveStep("right");
        };

        document.getElementById("speechBubbleBtn").onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) window.fxManager.spawnSpeechBubble(u, "Hello TikTok Live room! 🎮");
        };

        document.getElementById("levelUpBtn").onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) u.onKillEnemy();
        };

        document.getElementById("maxLevelBtn").onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) {
            u.level = 10;
            u.maxHp = 10500;
            u.hp = u.maxHp;
            u.attack = 260;
            window.fxManager.spawnText(u.x, u.y - u.radius - 20, "MAX LEVEL 10 (OVERLORD)!", "#d97706", 18, true);
            window.fxManager.spawnShockwave(u.x, u.y, 180, "#f59e0b", 8);
          }
        };

        document.getElementById("damageUnitBtn").onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) u.takeDamage(1200);
        };

        // Class Evolution Workbench
        document.getElementById("triggerPromptBtn").onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) {
            u.level = Math.max(u.level, 3);
            u.canEvolve = true;
            window.fxManager.spawnText(u.x, u.y - u.radius - 24, "CLASS UPGRADE UNLOCKED!", "#fbbf24", 15, true);
          }
        };

        document.getElementById("evolveTankBtn").onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) {
            u.level = Math.max(u.level, 3);
            u.evolveToClass("tanker");
          }
        };

        document.getElementById("evolveSniperBtn").onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) {
            u.level = Math.max(u.level, 3);
            u.evolveToClass("sniper");
          }
        };

        document.getElementById("evolveSupportBtn").onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) {
            u.level = Math.max(u.level, 3);
            u.evolveToClass("support");
          }
        };

        document.getElementById("evolveDestroyerBtn").onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) {
            u.level = Math.max(u.level, 3);
            u.evolveToClass("destroyer");
          }
        };

        document.getElementById("evolveTwinBtn").onclick = () => {
          const u = getSelectedOrFirstUnit();
          if (u) {
            u.level = Math.max(u.level, 15);
            u.evolveToClass("striker");
          }
        };

        const evGatling = document.getElementById("evolveGatlingBtn");
        if (evGatling) {
          evGatling.onclick = () => {
            const u = getSelectedOrFirstUnit();
            if (u) {
              u.level = Math.max(u.level, 45);
              if (u.classType !== "striker") u.evolveToClass("striker");
              u.evolveToBranch("gatling_gunner");
            }
          };
        }

        const evBlade = document.getElementById("evolveBladeBtn");
        if (evBlade) {
          evBlade.onclick = () => {
            const u = getSelectedOrFirstUnit();
            if (u) {
              u.level = Math.max(u.level, 45);
              if (u.classType !== "striker") u.evolveToClass("striker");
              u.evolveToBranch("blade_skirmisher");
            }
          };
        }

        const trigOverdrive = document.getElementById("triggerOverdriveBtn");
        if (trigOverdrive) {
          trigOverdrive.onclick = () => {
            const u = getSelectedOrFirstUnit();
            if (u && window.GatlingGunner) {
              u.overdriveCdTimer = 0;
              window.GatlingGunner.triggerOverdrive(u);
            }
          };
        }

        const trigDash = document.getElementById("triggerDashBtn");
        if (trigDash) {
          trigDash.onclick = () => {
            const u = getSelectedOrFirstUnit();
            if (u && window.BladeSkirmisher) {
              u.dashCdTimer = 0;
              window.BladeSkirmisher.triggerStrafeDash(u);
            }
          };
        }

        const fillRage = document.getElementById("fillRageBtn");
        if (fillRage) {
          fillRage.onclick = () => {
            const u = getSelectedOrFirstUnit();
            if (u) {
              u.level = Math.max(u.level, 75);
              u.rageUnlocked = true;
              u.rageMeter = 100;
              u.ultimateReady = true;
              window.fxManager?.spawnText(u.x, u.y - u.radius - 28, "⚡ 100% RAGE FILLED!", "#fbbf24", 15, true);
            }
          };
        }

        const trigUlt = document.getElementById("triggerUltBtn");
        if (trigUlt) {
          trigUlt.onclick = () => {
            const u = getSelectedOrFirstUnit();
            if (u) {
              u.level = Math.max(u.level, 75);
              u.rageUnlocked = true;
              u.ultimateReady = true;
              if (u.tier3Branch === "blade_skirmisher" && window.BladeSkirmisher) {
                const enemies = u.team === "LEFT" ? game.unitsRight : game.unitsLeft;
                window.BladeSkirmisher.triggerUltimate(u, enemies, game);
              } else if (window.GatlingGunner) {
                window.GatlingGunner.triggerUltimate(u);
              }
            }
          };
        }


        // =============================================================
        // TAB 4: TITAN BOSS BATTLE
        // =============================================================
        document.getElementById("mutateBossLamBtn").onclick = () => {
          ensureUnits(1, 3);
          const u = getFirstUnit("LEFT");
          if (u) u.mutateToTitanBoss();
        };

        document.getElementById("mutateBossDoBtn").onclick = () => {
          ensureUnits(3, 1);
          const u = getFirstUnit("RIGHT");
          if (u) u.mutateToTitanBoss();
        };

        document.getElementById("bossNovaBtn").onclick = () => {
          const boss = ensureBoss("LEFT");
          if (boss && boss.isAlive) {
            boss.bossNovaTimer = 9000; // Trigger Nova on the immediate next frame
            game.pushNotification("Defensive Nova Shockwave Triggered!", "#f59e0b");
          }
        };

        document.getElementById("triggerBossEnrageBtn").onclick = () => {
          const boss = ensureBoss("LEFT");
          if (boss && boss.isAlive) {
            boss.hp = Math.round(boss.maxHp * 0.45);
            game.onBossEnrage(boss);
            game.pushNotification("Boss Enraged! Phase 2 Activated!", "#e11d48");
          }
        };

        document.getElementById("testRoseAntiBossBtn").onclick = () => {
          const boss = ensureBoss("LEFT");
          const hunterTeam = (boss && boss.team === "LEFT") ? "RIGHT" : "LEFT";
          ensureUnits(2, 2);
          const hunter = getFirstUnit(hunterTeam);
          if (hunter) {
            game.triggerGiftFromUnit(hunter, 1, "Rose Anti-Boss");
          }
        };

        document.getElementById("testHunterDamageBtn").onclick = () => {
          const boss = ensureBoss("LEFT");
          if (boss && boss.isAlive) {
            const hunterTeam = boss.team === "LEFT" ? "RIGHT" : "LEFT";
            ensureUnits(2, 2);
            const hunter = getFirstUnit(hunterTeam);
            boss.takeDamage(750, hunter);
            window.fxManager.spawnText(boss.x, boss.y - boss.radius - 24, "HUNTER CRIT! -1125", "#38bdf8", 16, true);
          }
        };

        document.getElementById("defeatBossBtn").onclick = () => {
          const boss = ensureBoss("LEFT");
          if (boss && boss.isAlive) {
            const hunterTeam = boss.team === "LEFT" ? "RIGHT" : "LEFT";
            ensureUnits(2, 2);
            const killer = getFirstUnit(hunterTeam) || { name: "Elite Hunter", team: hunterTeam, isAlive: true, gainXp: () => {}, applyShield: () => {} };
            boss.hp = 0;
            boss.isAlive = false;
            game.onTitanBossDefeated(boss, killer);
          }
        };

};
