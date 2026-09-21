/**
 * WORKBENCH STRESS & COMBAT ACTIONS (TAB 2, TAB 3, TAB 5, TOOLBAR)
 */
window.initWorkbenchStress = function(game) {
  const {
    setSelectedUnit,
    getSelectedOrFirstUnit,
    getFirstUnit,
    ensureUnits,
    ensureBoss,
    updateSelectedPlayerUI
  } = window.wbState;

        // =============================================================
        // TAB 2: ATTACKS & SHOCKWAVES
        // =============================================================
        document.getElementById("fireBasicBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getFirstUnit("LEFT");
          const target = getFirstUnit("RIGHT");
          if (u && target) {
            u.level = 1;
            const b = u.manualFire(target);
            if (Array.isArray(b)) game.bullets.push(...b);
            else if (b) game.bullets.push(b);
          }
        };

        document.getElementById("fireTwinBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getFirstUnit("LEFT");
          const target = getFirstUnit("RIGHT");
          if (u && target) {
            u.level = 3;
            const b = u.manualFire(target);
            if (Array.isArray(b)) game.bullets.push(...b);
            else if (b) game.bullets.push(b);
          }
        };

        document.getElementById("fireTripletBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getFirstUnit("LEFT");
          const target = getFirstUnit("RIGHT");
          if (u && target) {
            u.level = 5;
            const b = u.manualFire(target);
            if (Array.isArray(b)) game.bullets.push(...b);
            else if (b) game.bullets.push(b);
          }
        };

        document.getElementById("fireDestroyerBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getFirstUnit("LEFT");
          const target = getFirstUnit("RIGHT");
          if (u && target) {
            u.level = 7;
            const b = u.manualFire(target);
            if (Array.isArray(b)) game.bullets.push(...b);
            else if (b) game.bullets.push(b);
          }
        };

        document.getElementById("likeBurstLamBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getFirstUnit("LEFT");
          if (u) game.triggerUnitLikesBatch(u, 10);
        };

        document.getElementById("likeBurstDoBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getFirstUnit("RIGHT");
          if (u) game.triggerUnitLikesBatch(u, 10);
        };

        document.getElementById("likeMegaBurstBtn").onclick = () => {
          ensureUnits(2, 2);
          const u = getFirstUnit("LEFT");
          if (u) game.triggerUnitLikesBatch(u, 30);
        };

        document.getElementById("shockwaveLamBtn").onclick = () => {
          ensureUnits(1, 1);
          game.triggerTeamComment("LEFT");
        };

        document.getElementById("shockwaveDoBtn").onclick = () => {
          ensureUnits(1, 1);
          game.triggerTeamComment("RIGHT");
        };

        document.getElementById("megaShakeBtn").onclick = () => {
          window.fxManager.triggerShake(16, 600);
          window.soundEngine.playShockwave();
        };

        // =============================================================
        // TAB 3: GIFT DONATIONS (TIER 1 - 4 & TIER D)
        // =============================================================
        const lZapLam = document.getElementById("launchZapLamBtn");
        if (lZapLam) {
          lZapLam.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit("LEFT");
            if (u) game.triggerStaticZapFromUnit(u);
          };
        }

        const lZapDo = document.getElementById("launchZapDoBtn");
        if (lZapDo) {
          lZapDo.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit("RIGHT");
            if (u) game.triggerStaticZapFromUnit(u);
          };
        }

        document.getElementById("launchBraceletLamBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit("LEFT");
          if (u) game.triggerCrescentWaveFromUnit(u, "Team Bracelet");
        };

        document.getElementById("launchBraceletDoBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit("RIGHT");
          if (u) game.triggerCrescentWaveFromUnit(u, "Team Bracelet");
        };

        const lSwarmLam = document.getElementById("launchSwarmLamBtn");
        if (lSwarmLam) {
          lSwarmLam.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit("LEFT");
            if (u) game.triggerSwarmFromUnit(u, "Finger Heart");
          };
        }
        const lSwarmDo = document.getElementById("launchSwarmDoBtn");
        if (lSwarmDo) {
          lSwarmDo.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit("RIGHT");
            if (u) game.triggerSwarmFromUnit(u, "Finger Heart");
          };
        }

        const lClonesLam = document.getElementById("launchClonesLamBtn");
        if (lClonesLam) {
          lClonesLam.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit("LEFT");
            if (u) game.triggerCloneArmyFromUnit(u, "Divine Fingers");
          };
        }
        const lClonesDo = document.getElementById("launchClonesDoBtn");
        if (lClonesDo) {
          lClonesDo.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit("RIGHT");
            if (u) game.triggerCloneArmyFromUnit(u, "Divine Fingers");
          };
        }

        const lSlamLam = document.getElementById("launchSunglassesLamBtn");
        if (lSlamLam) {
          lSlamLam.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit("LEFT");
            if (u) game.triggerGroundSlamFromUnit(u, "Sunglasses");
          };
        }
        const lSlamDo = document.getElementById("launchSunglassesDoBtn");
        if (lSlamDo) {
          lSlamDo.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit("RIGHT");
            if (u) game.triggerGroundSlamFromUnit(u, "Sunglasses");
          };
        }

        const lCorgiLam = document.getElementById("launchCorgiLamBtn");
        if (lCorgiLam) {
          lCorgiLam.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit("LEFT");
            if (u) game.triggerFlameBreathFromUnit(u, "Corgi", "fire");
          };
        }
        const lCorgiDo = document.getElementById("launchCorgiDoBtn");
        if (lCorgiDo) {
          lCorgiDo.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit("RIGHT");
            if (u) game.triggerFlameBreathFromUnit(u, "Corgi", "fire");
          };
        }
        const lCorgiIce = document.getElementById("launchCorgiIceLamBtn");
        if (lCorgiIce) {
          lCorgiIce.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit("LEFT");
            if (u) game.triggerFlameBreathFromUnit(u, "Corgi", "ice");
          };
        }
        const lCorgiPoison = document.getElementById("launchCorgiPoisonLamBtn");
        if (lCorgiPoison) {
          lCorgiPoison.onclick = () => {
            ensureUnits(1, 1);
            const u = getSelectedOrFirstUnit("LEFT");
            if (u) game.triggerFlameBreathFromUnit(u, "Corgi", "poison");
          };
        }

        document.getElementById("launchRoseRocketLamBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit("LEFT");
          if (u) game.triggerGiftFromUnit(u, 1, "Rose");
        };

        document.getElementById("launchRoseRocketDoBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit("RIGHT");
          if (u) game.triggerGiftFromUnit(u, 1, "Rose");
        };

        document.getElementById("launchLaserLamBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit("LEFT");
          if (u) game.triggerGiftFromUnit(u, 2, "Laser Donut");
        };

        document.getElementById("launchLaserDoBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit("RIGHT");
          if (u) game.triggerGiftFromUnit(u, 2, "Laser Donut");
        };

        document.getElementById("launchClusterBombsLamBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit("LEFT");
          if (u) game.triggerGiftFromUnit(u, 3, "Money Gun");
        };

        document.getElementById("launchClusterBombsDoBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit("RIGHT");
          if (u) game.triggerGiftFromUnit(u, 3, "Money Gun");
        };

        document.getElementById("launchMegaNukeLamBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit("LEFT");
          if (u) game.triggerGiftFromUnit(u, 4, "TikTok Universe");
        };

        document.getElementById("launchMegaNukeDoBtn").onclick = () => {
          ensureUnits(1, 1);
          const u = getSelectedOrFirstUnit("RIGHT");
          if (u) game.triggerGiftFromUnit(u, 4, "TikTok Universe");
        };


        // =============================================================
        // TAB 5: DIEP.IO SHAPES
        // =============================================================
        document.getElementById("spawnSquareBtn").onclick = () => {
          game.spawnShapeOfType("square");
        };

        document.getElementById("spawnTriangleBtn").onclick = () => {
          game.spawnShapeOfType("triangle");
        };

        document.getElementById("spawnPentagonBtn").onclick = () => {
          game.spawnShapeOfType("pentagon");
        };

        document.getElementById("spawnAlphaPentagonBtn").onclick = () => {
          game.shapes.push(new PolygonShape(game.shapeIdCounter++, "alpha", game.width * 0.5, game.height * 0.5));
          game.pushNotification("Alpha Pentagon Boss spawned in the center!", "#a855f7");
        };

        document.getElementById("destroyAlphaBtn").onclick = () => {
          let alpha = game.shapes.find(s => s.isAlpha && s.isAlive);
          if (!alpha) {
            alpha = new PolygonShape(game.shapeIdCounter++, "alpha", game.width * 0.5, game.height * 0.5);
            game.shapes.push(alpha);
          }
          ensureUnits(1, 1);
          const killer = getFirstUnit("LEFT") || { team: "LEFT", name: "Alpha Slayer", isAlive: true, gainXp: () => {}, heal: () => {}, applyShield: () => {} };
          alpha.hp = 0;
          alpha.isAlive = false;
          alpha.onDestroyed(killer);
        };

        // =============================================================
        // QUICK TOOLBAR ACTIONS
        // =============================================================
        const autoCombatBtn = document.getElementById("autoCombatBtn");
        if (autoCombatBtn) {
          autoCombatBtn.onclick = () => {
            game.toggleBotSimulation();
            autoCombatBtn.innerText = game.botSimulationActive ? "Stop Auto Combat" : "Enable Auto Combat";
            if (game.botSimulationActive) {
              autoCombatBtn.style.background = "#10b981";
              autoCombatBtn.style.color = "#ffffff";
            } else {
              autoCombatBtn.style.background = "";
              autoCombatBtn.style.color = "";
            }
          };
        }

        const clearAllBtn = document.getElementById("clearAllBtn");
        if (clearAllBtn) {
          clearAllBtn.onclick = () => {
            game.resetGame();
            game.pushNotification("Cleared all units, shapes and projectiles!", "#e11d48");
          };
        }

};
