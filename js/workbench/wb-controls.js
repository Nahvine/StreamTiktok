/**
 * WORKBENCH CONTROLS, STREAMER DOCK, CANVAS INTERACTION & BOOTSTRAP
 */
window.initWorkbenchControls = function(game) {
  const {
    setSelectedUnit,
    getSelectedOrFirstUnit,
    getFirstUnit,
    ensureUnits,
    ensureBoss,
    updateSelectedPlayerUI
  } = window.wbState;

        // =============================================================
        // STREAMER TEST DOCK CONTROLLER (MINIMAL & INTUITIVE)
        // =============================================================
        const streamerDock = document.getElementById("streamerDock");
        const popoverWraps = streamerDock ? streamerDock.querySelectorAll(".dock-popover-wrap") : [];

        function closeAllDockPopovers() {
          popoverWraps.forEach(wrap => {
            const popover = wrap.querySelector(".dock-popover");
            const btn = wrap.querySelector(".dock-action-btn");
            if (popover) popover.classList.add("hidden");
            if (btn) btn.classList.remove("active");
          });
        }

        function toggleDockPopover(btnId, popoverId) {
          const btn = document.getElementById(btnId);
          const popover = document.getElementById(popoverId);
          if (!btn || !popover) return;

          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const isCurrentlyOpen = !popover.classList.contains("hidden");
            closeAllDockPopovers();
            if (!isCurrentlyOpen) {
              popover.classList.remove("hidden");
              btn.classList.add("active");
              if (popoverId === "dockChatPopover") {
                const inp = document.getElementById("dockChatInput");
                if (inp) setTimeout(() => inp.focus(), 50);
              }
            }
          });
        }

        toggleDockPopover("dockChatToggleBtn", "dockChatPopover");
        toggleDockPopover("dockClassToggleBtn", "dockClassPopover");
        toggleDockPopover("dockGiftToggleBtn", "dockGiftPopover");
        toggleDockPopover("dockCombatToggleBtn", "dockCombatPopover");

        // Close popovers on click outside
        document.addEventListener("click", (e) => {
          if (!e.target.closest(".dock-popover-wrap")) {
            closeAllDockPopovers();
          }
        });

        // Close button on popover header
        document.querySelectorAll(".dock-popover-close-btn").forEach(btn => {
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            closeAllDockPopovers();
          });
        });

        // Dock Player Selection Dropdown
        const dockPlayerSelectEl = document.getElementById("dockPlayerSelect");
        if (dockPlayerSelectEl) {
          dockPlayerSelectEl.addEventListener("change", (e) => {
            const id = e.target.value;
            const targetUnit = game.units.find(u => u.id == id && u.isAlive);
            if (targetUnit) {
              setSelectedUnit(targetUnit);
              window.soundEngine.playLevelUp();
              window.fxManager.spawnShockwave(targetUnit.x, targetUnit.y, targetUnit.radius * 2.2, targetUnit.color, 7);
              window.fxManager.spawnText(targetUnit.x, targetUnit.y - targetUnit.radius - 32, "🎯 SELECTED!", targetUnit.color, 16, true);
            }
          });
        }

        // 1. Likes
        const dockLikeBtn = document.getElementById("dockLikeBtn");
        if (dockLikeBtn) {
          dockLikeBtn.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit();
            if (!u) return;
            game.triggerUnitLikesBatch(u, 1);
            window.fxManager.spawnShockwave(u.x, u.y, 40, u.color, 5);
            window.fxManager.spawnText(u.x, u.y - u.radius - 22, "❤️ +1 LIKE!", "#f43f5e", 15, true);
            game.pushNotification(`❤️ ${u.name} fired cannon (+1 Like)!`, "#f43f5e");
            updateSelectedPlayerUI();
          };
        }

        const dockLikeSpamBtn = document.getElementById("dockLikeSpamBtn");
        if (dockLikeSpamBtn) {
          dockLikeSpamBtn.onclick = (e) => {
            e.stopPropagation();
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit();
            if (!u) return;
            game.triggerUnitLikesBatch(u, 10);
            window.fxManager.spawnShockwave(u.x, u.y, 65, u.color, 7);
            window.fxManager.spawnExplosion(u.x, u.y, 18, u.color, [2, 4]);
            window.fxManager.spawnText(u.x, u.y - u.radius - 26, "💖 +10 LIKES SPAM!", "#ec4899", 16, true);
            game.pushNotification(`🔥 ${u.name} rapid cannon barrage (+10 Likes)!`, "#f43f5e");
            updateSelectedPlayerUI();
          };
        }

        // 2. Chat & Movement
        const dockChatInput = document.getElementById("dockChatInput");
        const dockChatSendBtn = document.getElementById("dockChatSendBtn");

        function sendDockChat(textOverride = null) {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (!u) return;
          const text = textOverride || (dockChatInput ? dockChatInput.value.trim() : "") || "Let's win this match! 🚀";
          game.handleUserComment(u, text);
          if (dockChatInput && !textOverride) dockChatInput.value = "";
          updateSelectedPlayerUI();
        }

        if (dockChatSendBtn) dockChatSendBtn.onclick = () => sendDockChat();
        if (dockChatInput) {
          dockChatInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") sendDockChat();
          });
        }
        document.querySelectorAll(".dock-preset-btn").forEach(btn => {
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const msg = btn.dataset.msg;
            if (msg) sendDockChat(msg);
          });
        });

        function sendDockDir(cmd) {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (!u) return;
          u.moveStep(cmd);
          updateSelectedPlayerUI();
        }

        const moveUp = document.getElementById("dockMoveUpBtn");
        const moveDown = document.getElementById("dockMoveDownBtn");
        const moveLeft = document.getElementById("dockMoveLeftBtn");
        const moveRight = document.getElementById("dockMoveRightBtn");
        if (moveUp) moveUp.onclick = () => sendDockDir("up");
        if (moveDown) moveDown.onclick = () => sendDockDir("down");
        if (moveLeft) moveLeft.onclick = () => sendDockDir("left");
        if (moveRight) moveRight.onclick = () => sendDockDir("right");

        // 3. Class Evolutions
        function evolveDockPlayer(cls) {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (!u) return;
          u.isTitanBoss = false;
          u.canEvolve = true;
          u.level = Math.max(u.level, 3);
          u.evolveToClass(cls);

          // Demo projectile burst immediately toward opposite team so upgrade is 100% visible
          const enemies = game.units.filter(e => e.team !== u.team && e.isAlive);
          const demoTarget = enemies.length > 0 ? enemies[0] : {
            x: u.team === "LEFT" ? game.width * 0.85 : game.width * 0.15,
            y: u.y,
            isAlive: true,
            radius: 15
          };
          const demoBullets = u.manualFire(demoTarget);
          if (Array.isArray(demoBullets)) game.bullets.push(...demoBullets);
          else if (demoBullets) game.bullets.push(demoBullets);

          window.fxManager.spawnText(u.x, u.y - u.radius - 35, `⚡ EVOLVED: ${u.getClassName().toUpperCase()}!`, u.color, 18, true);
          window.fxManager.spawnShockwave(u.x, u.y, 160, u.color, 9);

          updateSelectedPlayerUI();
        }

        const dTank = document.getElementById("dockClassTank");
        const dSniper = document.getElementById("dockClassSniper");
        const dSupport = document.getElementById("dockClassSupport");
        const dDestroyer = document.getElementById("dockClassDestroyer");
        const dTwin = document.getElementById("dockClassTwin");
        const dBoss = document.getElementById("dockClassBoss");

        if (dTank) dTank.onclick = () => evolveDockPlayer("tanker");
        if (dSniper) dSniper.onclick = () => evolveDockPlayer("sniper");
        if (dSupport) dSupport.onclick = () => evolveDockPlayer("support");
        if (dDestroyer) dDestroyer.onclick = () => evolveDockPlayer("destroyer");
        if (dTwin) dTwin.onclick = () => evolveDockPlayer("twin");
        if (dBoss) {
          dBoss.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit();
            if (!u) return;
            u.mutateToTitanBoss();
            game.onUnitMutatedToBoss(u);
            window.soundEngine.playNuke();
            window.fxManager.spawnShockwave(u.x, u.y, 220, "#f59e0b", 10);
            window.fxManager.spawnText(u.x, u.y - u.radius - 40, "👑 TITAN BOSS AWAKENED!", "#f59e0b", 18, true);
            updateSelectedPlayerUI();
          };
        }

        // 4. Gift Donations (Không tự động tắt UI, cho phép click spam liên tục)
        function donateDockGift(tier, giftName) {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit();
          if (!u) return;
          game.triggerGiftFromUnit(u, tier, giftName);
          window.fxManager.spawnText(u.x, u.y - u.radius - 28, `🎁 ${giftName.toUpperCase()}!`, "#f59e0b", 15, true);
          updateSelectedPlayerUI();
        }

        const gBracelet = document.getElementById("dockGiftBracelet");
        const gHeart = document.getElementById("dockGiftHeart");
        const gDivine = document.getElementById("dockGiftDivineFingers");
        const gSunglasses = document.getElementById("dockGiftSunglasses");
        const gCorgi = document.getElementById("dockGiftCorgi");
        const gRose = document.getElementById("dockGiftRose");
        const gZap = document.getElementById("dockGiftZap");
        const gLaser = document.getElementById("dockGiftLaser");
        const gBomb = document.getElementById("dockGiftBomb");
        const gNuke = document.getElementById("dockGiftNuke");

        if (gZap) {
          gZap.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit();
            if (!u) return;
            game.triggerStaticZapFromUnit(u);
            window.fxManager.spawnText(u.x, u.y - u.radius - 28, "⚡ STATIC ZAP!", "#38bdf8", 15, true);
            updateSelectedPlayerUI();
          };
        }
        if (gBracelet) gBracelet.onclick = () => donateDockGift(1, "Team Bracelet");
        if (gHeart) gHeart.onclick = () => donateDockGift(2, "Finger Heart");
        if (gDivine) gDivine.onclick = () => donateDockGift(2, "Divine Fingers");
        if (gSunglasses) gSunglasses.onclick = () => donateDockGift(2, "Sunglasses");
        if (gCorgi) gCorgi.onclick = () => donateDockGift(2, "Corgi");
        if (gRose) gRose.onclick = () => donateDockGift(1, "Rose");
        if (gLaser) gLaser.onclick = () => donateDockGift(2, "Orbital Laser");
        if (gBomb) gBomb.onclick = () => donateDockGift(3, "Cluster Bombs");
        if (gNuke) gNuke.onclick = () => donateDockGift(4, "Titan Mega Nuke");

        // 5. Skills & Survival (Giữ nguyên UI khi bấm)
        const dShoot = document.getElementById("dockShootBtn");
        const dShield = document.getElementById("dockShieldBtn");
        const dHeal = document.getElementById("dockHealBtn");
        const dDamage = document.getElementById("dockDamageBtn");
        const dLevelUp = document.getElementById("dockLevelUpBtn");
        const dShockwave = document.getElementById("dockShockwaveBtn");

        if (dShoot) {
          dShoot.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit();
            if (!u) return;
            const enemies = game.units.filter(e => e.team !== u.team && e.isAlive);
            const target = enemies.length > 0 ? enemies[0] : {
              x: u.team === "LEFT" ? game.width * 0.85 : game.width * 0.15,
              y: u.y,
              radius: 12,
              isAlive: true
            };
            const bullets = u.manualFire(target);
            if (Array.isArray(bullets)) game.bullets.push(...bullets);
            else if (bullets) game.bullets.push(bullets);
          };
        }

        if (dShield) {
          dShield.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit();
            if (!u) return;
            game.triggerTeamShare(u.team);
            window.soundEngine.playShield();
            window.fxManager.spawnShockwave(u.x, u.y, 90, "#0284c7", 8);
            window.fxManager.spawnText(u.x, u.y - u.radius - 24, "🛡️ AEGIS SHIELD!", "#0284c7", 16, true);
            updateSelectedPlayerUI();
          };
        }

        if (dHeal) {
          dHeal.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit();
            if (!u) return;
            u.hp = Math.min(u.maxHp, u.hp + 1200);
            window.soundEngine.playHeal();
            window.fxManager.spawnShockwave(u.x, u.y, 70, "#10b981", 6);
            window.fxManager.spawnText(u.x, u.y - u.radius - 22, "+1200 HP HEAL", "#10b981", 16, true);
            updateSelectedPlayerUI();
          };
        }

        if (dDamage) {
          dDamage.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit();
            if (!u) return;
            u.takeDamage(1200, null);
            window.soundEngine.playHit();
            window.fxManager.spawnDamageNumber(u.x, u.y - u.radius, 1200);
            window.fxManager.spawnShockwave(u.x, u.y, 50, "#e11d48", 5);
            updateSelectedPlayerUI();
          };
        }

        if (dLevelUp) {
          dLevelUp.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit();
            if (!u) return;
            u.level += 1;
            u.maxHp = Math.round(u.maxHp * 1.15);
            u.hp = u.maxHp;
            u.attack = Math.round(u.attack * 1.15);
            window.soundEngine.playLevelUp();
            window.fxManager.spawnShockwave(u.x, u.y, 110, "#fbbf24", 8);
            window.fxManager.spawnText(u.x, u.y - u.radius - 26, `⭐ LEVEL UP! (LV.${u.level})`, "#fbbf24", 16, true);
            updateSelectedPlayerUI();
          };
        }

        if (dShockwave) {
          dShockwave.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit();
            if (!u) return;
            window.soundEngine.playShockwave();
            window.fxManager.spawnShockwave(u.x, u.y, 200, u.color, 9);
            window.fxManager.spawnText(u.x, u.y - u.radius - 28, "🌊 SHOCKWAVE!", u.color, 16, true);
          };
        }

        // Quick Sandbox Utilities
        const dSpawnBlue = document.getElementById("dockSpawnBlueBtn");
        const dSpawnRed = document.getElementById("dockSpawnRedBtn");
        const dAutoCombat = document.getElementById("dockAutoCombatBtn");
        const dToggleDrawer = document.getElementById("dockDrawerToggleBtn");

        if (dSpawnBlue) {
          dSpawnBlue.onclick = () => {
            const u = game.spawnUnit("LEFT", window.avatarManager.getRandomName());
            if (!selectedUnit || !selectedUnit.isAlive) setSelectedUnit(u);
            else updateSelectedPlayerUI();
            game.pushNotification(`🔵 Spawned Blue: ${u.name}`, "#0284c7");
          };
        }

        if (dSpawnRed) {
          dSpawnRed.onclick = () => {
            const u = game.spawnUnit("RIGHT", window.avatarManager.getRandomName());
            if (!selectedUnit || !selectedUnit.isAlive) setSelectedUnit(u);
            else updateSelectedPlayerUI();
            game.pushNotification(`🔴 Spawned Red: ${u.name}`, "#e11d48");
          };
        }

        if (dAutoCombat) {
          dAutoCombat.onclick = () => {
            game.toggleBotSimulation();
            const isActive = game.botSimulationActive;
            dAutoCombat.style.background = isActive ? "#10b981" : "";
            dAutoCombat.style.color = isActive ? "#ffffff" : "";
            dAutoCombat.style.borderColor = isActive ? "#10b981" : "";
            const autoBtn = document.getElementById("autoCombatBtn");
            if (autoBtn) {
              autoBtn.innerText = isActive ? "Stop Auto Combat" : "Enable Auto Combat";
              autoBtn.style.background = isActive ? "#10b981" : "";
              autoBtn.style.color = isActive ? "#ffffff" : "";
            }
            game.pushNotification(isActive ? "🤖 Auto Bot Battle Enabled" : "🤖 Auto Bot Battle Stopped", isActive ? "#10b981" : "#64748b");
          };
        }

        if (dToggleDrawer) {
          dToggleDrawer.onclick = () => {
            testStudioPanel.classList.toggle("collapsed");
            if (window.updateStudioDrawerSync) window.updateStudioDrawerSync();
          };
        }
        if (window.updateStudioDrawerSync) window.updateStudioDrawerSync();

        // Auto-initialize standard testing battlefield so dock is immediately active and controlling a player
        if (game.units.filter(u => u.isAlive).length === 0) {
          ensureUnits(1, 1);
          const firstLeft = game.units.find(u => u.team === "LEFT" && u.isAlive);
          if (firstLeft) setSelectedUnit(firstLeft);
        }

        // Canvas Click: Interactive Unit Selection or Aim & Fire at Cursor Position
        const canvas = document.getElementById("gameCanvas");
        if (canvas) {
          // Hover effect: Pointer when hovering over units
          canvas.addEventListener("mousemove", (e) => {
            const rect = canvas.getBoundingClientRect();
            const scaleX = game.width / rect.width;
            const scaleY = game.height / rect.height;
            const mouseX = (e.clientX - rect.left) * scaleX;
            const mouseY = (e.clientY - rect.top) * scaleY;

            let isHoveringUnit = false;
            for (let i = 0; i < game.units.length; i++) {
              const u = game.units[i];
              if (!u.isAlive) continue;
              const dx = u.x - mouseX;
              const dy = u.y - mouseY;
              const hitR = Math.max(u.radius + 18, 38);
              if (dx * dx + dy * dy <= hitR * hitR) {
                isHoveringUnit = true;
                break;
              }
            }
            canvas.style.cursor = isHoveringUnit ? "pointer" : "crosshair";

            // NẾU CÓ NGƯỜI CHƠI ĐANG ĐƯỢC CHỌN: Nòng súng xoay chính xác theo vị trí con trỏ chuột theo thời gian thực!
            const actor = getSelectedOrFirstUnit();
            if (actor && actor.isAlive) {
              actor.turretAngle = Math.atan2(mouseY - actor.y, mouseX - actor.x);
              actor.manualAimTimer = 1500;
            }
          });

          canvas.addEventListener("click", (e) => {
            if (e.target.closest("#streamerDock") || e.target.closest("#testStudioPanel") || e.target.closest(".top-actions") || e.target.closest(".top-hud") || e.target.closest(".mvp-corner-badge") || e.target.closest(".mvp-center-badge") || e.target.closest(".mvp-hud")) return;
            const rect = canvas.getBoundingClientRect();
            const scaleX = game.width / rect.width;
            const scaleY = game.height / rect.height;
            const mouseX = (e.clientX - rect.left) * scaleX;
            const mouseY = (e.clientY - rect.top) * scaleY;

            // 1. Kiểm tra xem người dùng có click trúng tướng nào trên sân không
            let hitUnit = null;
            for (let i = 0; i < game.units.length; i++) {
              const u = game.units[i];
              if (!u.isAlive) continue;
              const dx = u.x - mouseX;
              const dy = u.y - mouseY;
              const hitR = Math.max(u.radius + 18, 38);
              if (dx * dx + dy * dy <= hitR * hitR) {
                hitUnit = u;
                break;
              }
            }

            if (hitUnit) {
              // Chọn người chơi này làm người điều khiển chính
              setSelectedUnit(hitUnit);
              window.soundEngine.playLevelUp();
              window.fxManager.spawnShockwave(hitUnit.x, hitUnit.y, hitUnit.radius * 2.2, hitUnit.color, 7);
              window.fxManager.spawnText(hitUnit.x, hitUnit.y - hitUnit.radius - 32, "🎯 SELECTED!", hitUnit.color, 16, true);
              game.pushNotification(`🎯 Selected player: ${hitUnit.name} (${hitUnit.team === "LEFT" ? "Blue" : "Red"} Team)`, hitUnit.color);

              // Tự động kích hoạt Tab Người chơi được chọn
              tabBtns.forEach(b => b.classList.remove("active"));
              tabContents.forEach(c => c.classList.remove("active"));
              const pTabBtn = document.querySelector('[data-tab="tabSelectedPlayer"]');
              if (pTabBtn) pTabBtn.classList.add("active");
              const pTabContent = document.getElementById("tabSelectedPlayer");
              if (pTabContent) pTabContent.classList.add("active");
              return;
            }

            // 2. Click vào khoảng trống: Người chơi đang chọn sẽ ngắm và bắn chuẩn xác vào tọa độ click!
            ensureUnits(1, 1);
            const actor = getSelectedOrFirstUnit();
            if (actor && actor.isAlive) {
              actor.turretAngle = Math.atan2(mouseY - actor.y, mouseX - actor.x);
              actor.manualAimTimer = 1000;
              const dummyTarget = { x: mouseX, y: mouseY, radius: 10, isAlive: true };
              const bullets = actor.manualFire(dummyTarget);
              if (Array.isArray(bullets)) game.bullets.push(...bullets);
              else if (bullets) game.bullets.push(bullets);
              window.fxManager.spawnShockwave(mouseX, mouseY, 35, actor.color, 7);
            }
          });
        }

        // Sound Engine & Fullscreen
        const muteBtn = document.getElementById("muteBtn");
        if (muteBtn) {
          muteBtn.onclick = () => {
            const isMuted = window.soundEngine.toggleMute();
            muteBtn.innerText = isMuted ? "🔇" : "🔊";
          };
        }

        const fullscreenBtn = document.getElementById("fullscreenBtn");
        if (fullscreenBtn) {
          fullscreenBtn.onclick = () => {
            if (!document.fullscreenElement) {
              document.documentElement.requestFullscreen().catch(() => {});
            } else {
              document.exitFullscreen().catch(() => {});
            }
          };
        }
};

(function () {
  function startWorkbench() {
    const game = window.tiktokGame || (typeof window.initTikTokGame === "function" ? window.initTikTokGame() : null);
    if (!game) {
      setTimeout(startWorkbench, 40);
      return;
    }
    window.game = game;
    window.initWorkbenchState(game);
    window.initWorkbenchTabs();
    window.initWorkbenchLogger(game);
    window.initWorkbenchSpawner(game);
    window.initWorkbenchStress(game);
    window.initWorkbenchControls(game);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startWorkbench);
  } else {
    startWorkbench();
  }
})();
