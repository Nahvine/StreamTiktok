/**
 * WORKBENCH STATE & TARGET UNIT HELPERS
 */
window.wbState = {
  selectedUnit: null,
  setSelectedUnit: null,
  getSelectedOrFirstUnit: null,
  getFirstUnit: null,
  ensureUnits: null,
  ensureBoss: null,
  updateSelectedPlayerUI: null
};

window.initWorkbenchState = function(game) {
        let selectedUnit = null;

        function updateSelectedPlayerUI() {
          const card = document.getElementById("selectedPlayerCard");
          const avatarWrap = document.getElementById("spAvatarWrap");
          const teamPill = document.getElementById("spTeamPill");
          const nameText = document.getElementById("spNameText");
          const classPill = document.getElementById("spClassPill");
          const hpText = document.getElementById("spHpText");
          const hpBar = document.getElementById("spHpBar");
          const levelText = document.getElementById("spLevelText");
          const killsText = document.getElementById("spKillsText");
          const shieldText = document.getElementById("spShieldText");
          const unitSelect = document.getElementById("spUnitSelect");

          // Streamer Dock elements
          const dockCard = document.getElementById("dockPlayerChip");
          const dockName = document.getElementById("dockPlayerName");
          const dockAvatar = document.getElementById("dockAvatar");
          const dockTeamDot = document.getElementById("dockTeamDot");
          const dockClassBadge = document.getElementById("dockClassBadge");
          const dockHpBar = document.getElementById("dockHpBar");
          const dockHpVal = document.getElementById("dockHpVal");
          const dockPlayerSelect = document.getElementById("dockPlayerSelect");

          // Update dropdown options
          const aliveUnits = game.units.filter(u => u.isAlive);
          let optionsHtml = `<option value="">-- Choose Target Player --</option>`;
          aliveUnits.forEach(u => {
            const teamLabel = u.team === "LEFT" ? "🔵 Blue" : "🔴 Red";
            const classLabel = u.getClassName() ? `[${u.getClassName()}]` : "[Basic]";
            const isSel = (selectedUnit && selectedUnit.id === u.id) ? "selected" : "";
            optionsHtml += `<option value="${u.id}" ${isSel}>${teamLabel} ${u.name} (LV.${u.level} ${classLabel})</option>`;
          });

          if (unitSelect) unitSelect.innerHTML = optionsHtml;
          if (dockPlayerSelect) dockPlayerSelect.innerHTML = optionsHtml;

          if (!selectedUnit || !selectedUnit.isAlive) {
            if (card) {
              card.classList.remove("has-unit", "red-team");
            }
            if (avatarWrap) avatarWrap.innerHTML = "👤";
            if (teamPill) {
              teamPill.innerText = "NO UNIT";
              teamPill.className = "player-team-pill";
            }
            if (nameText) nameText.innerText = "Click any unit on battlefield to select";
            if (classPill) classPill.innerText = "--";
            if (hpText) hpText.innerText = "-- / --";
            if (hpBar) hpBar.style.width = "0%";
            if (levelText) levelText.innerText = "--";
            if (killsText) killsText.innerText = "--";
            const assistsText = document.getElementById("spAssistsText");
            if (assistsText) assistsText.innerText = "--";
            if (shieldText) shieldText.innerText = "";

            // Reset Dock Chip
            if (dockCard) dockCard.classList.remove("has-unit", "red-team");
            if (dockName) dockName.innerText = "Select Player";
            if (dockAvatar) dockAvatar.innerHTML = "👤";
            if (dockTeamDot) dockTeamDot.className = "dock-team-dot";
            if (dockClassBadge) dockClassBadge.innerText = "--";
            if (dockHpBar) dockHpBar.style.width = "0%";
            if (dockHpVal) dockHpVal.innerText = "--/--";
            return;
          }

          const u = selectedUnit;
          if (card) {
            card.classList.add("has-unit");
            if (u.team === "RIGHT") card.classList.add("red-team");
            else card.classList.remove("red-team");
          }

          if (avatarWrap) {
            if (u.avatar && u.avatar.complete && u.avatar.naturalWidth > 0) {
              avatarWrap.innerHTML = `<img src="${u.avatar.src}" style="width: 100%; height: 100%; object-fit: cover;" />`;
            } else {
              avatarWrap.innerHTML = `<span style="font-weight: 900; color: ${u.color}; font-size: 15px;">${u.name.substring(0, 2).toUpperCase()}</span>`;
            }
            avatarWrap.style.borderColor = u.color;
          }

          if (teamPill) {
            teamPill.innerText = u.team === "LEFT" ? "BLUE TEAM" : "RED TEAM";
            teamPill.className = `player-team-pill ${u.team === "RIGHT" ? "red" : ""}`;
          }

          if (nameText) nameText.innerText = u.name;
          if (classPill) {
            classPill.innerText = u.getClassName() || "BASIC";
            classPill.style.background = u.isTitanBoss ? "#dc2626" : (u.classType !== "basic" ? "#7c3aed" : "#f59e0b");
          }

          const pct = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100));
          const hpBg = pct < 30 ? "#e11d48" : (pct < 60 ? "#f59e0b" : "linear-gradient(90deg, #10b981, #059669)");

          if (hpText) hpText.innerText = `${Math.round(u.hp)} / ${u.maxHp}`;
          if (hpBar) {
            hpBar.style.width = `${pct}%`;
            hpBar.style.background = hpBg;
          }

          if (levelText) levelText.innerText = u.level;
          if (killsText) killsText.innerText = u.kills || 0;
          const assistsText = document.getElementById("spAssistsText");
          if (assistsText) assistsText.innerText = u.assists || 0;
          if (shieldText) {
            shieldText.innerText = u.shield > 0 ? `🛡️ Shield: +${Math.round(u.shield)}` : "";
          }

          // Update Dock Chip
          if (dockCard) {
            dockCard.classList.add("has-unit");
            if (u.team === "RIGHT") dockCard.classList.add("red-team");
            else dockCard.classList.remove("red-team");
          }
          if (dockName) dockName.innerText = u.name;
          if (dockAvatar) {
            if (u.avatar && u.avatar.complete && u.avatar.naturalWidth > 0) {
              dockAvatar.innerHTML = `<img src="${u.avatar.src}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;" />`;
            } else {
              dockAvatar.innerHTML = `<span style="font-weight: 900; color: ${u.color}; font-size: 13px;">${u.name.substring(0, 2).toUpperCase()}</span>`;
            }
            dockAvatar.style.borderColor = u.color;
          }
          if (dockTeamDot) {
            dockTeamDot.className = `dock-team-dot ${u.team === "RIGHT" ? "red" : ""}`;
          }
          if (dockClassBadge) {
            dockClassBadge.innerText = u.getClassName() || "BASIC";
            dockClassBadge.style.background = u.isTitanBoss ? "#dc2626" : (u.classType !== "basic" ? "#7c3aed" : "#f59e0b");
          }
          if (dockHpVal) dockHpVal.innerText = `${Math.round(u.hp)}/${u.maxHp}`;
          if (dockHpBar) {
            dockHpBar.style.width = `${pct}%`;
            dockHpBar.style.background = hpBg;
          }

          // Cập nhật thông số 7-Tier Level Cosmetics Preview
          const spTierBadge = document.getElementById("spTierBadge");
          const spTierTitle = document.getElementById("spTierTitle");
          const spTierDesc = document.getElementById("spTierDesc");
          const spTierSize = document.getElementById("spTierSize");
          const spTierDrones = document.getElementById("spTierDrones");
          const spTierLaser = document.getElementById("spTierLaser");
          const spLevelSlider = document.getElementById("spLevelSlider");
          const spLevelSliderVal = document.getElementById("spLevelSliderVal");

          if (u.getLevelTierData) {
            const td = u.getLevelTierData(u.level);
            if (spTierBadge) {
              spTierBadge.innerText = `${td.code} (LV.${u.level})`;
              spTierBadge.style.background = td.badgeBg;
              spTierBadge.style.color = "#ffffff";
            }
            if (spTierTitle) spTierTitle.innerText = `${td.name} [${td.code}]`;
            if (spTierDesc) {
              const tierDescs = {
                1: "Thân tròn chuẩn, 1 nòng pháo",
                2: "+ Ốp giáp hông vát cạnh & nòng súng giảm giật",
                3: "+ Ống xả phản lực đôi & viền bạc kép",
                4: "+ 1 Vệ tinh Drone Bit xoay & Radar Tech Ring",
                5: "+ 2 Vệ tinh Drone Bits & 4 giáp vai vát góc",
                6: "+ 3 Vệ tinh Drone Bits & Lõi năng lượng nhịp thở",
                7: "+ Kết giới Laser 3 Drones & Vương miện Cyber góc cạnh",
                8: "+ 4 Drone ma trận & Hào quang Astral vàng kim"
              };
              spTierDesc.innerText = tierDescs[td.tier] || "";
            }
            if (spTierSize) spTierSize.innerText = `${Math.round(u.radius)}px (Chuẩn)`;
            if (spTierDrones) spTierDrones.innerText = `${td.drones} Drones`;
            if (spTierLaser) spTierLaser.innerText = td.laserMatrix ? "KẾT GIỚI HOẠT ĐỘNG" : "Không";
            if (spLevelSlider && document.activeElement !== spLevelSlider) {
              spLevelSlider.value = u.level;
            }
            if (spLevelSliderVal) spLevelSliderVal.innerText = `Lv.${u.level}`;
          }
        }

        function setSelectedUnit(unit) {
          selectedUnit = unit;
          updateSelectedPlayerUI();
        }

        function getSelectedOrFirstUnit(team = null) {
          if (selectedUnit && selectedUnit.isAlive && (!team || selectedUnit.team === team)) {
            return selectedUnit;
          }
          const u = getFirstUnit(team);
          if (!selectedUnit || !selectedUnit.isAlive) {
            selectedUnit = u;
            updateSelectedPlayerUI();
          }
          return u;
        }

        function ensureUnits(leftCount = 1, rightCount = 1) {
          const currentLeft = game.units.filter(u => u.team === "LEFT" && u.isAlive).length;
          const currentRight = game.units.filter(u => u.team === "RIGHT" && u.isAlive).length;

          for (let i = currentLeft; i < leftCount; i++) {
            game.spawnUnit("LEFT", window.avatarManager.getRandomName());
          }
          for (let i = currentRight; i < rightCount; i++) {
            game.spawnUnit("RIGHT", window.avatarManager.getRandomName());
          }
          if (!selectedUnit || !selectedUnit.isAlive) {
            const first = game.units.find(u => u.isAlive);
            if (first) setSelectedUnit(first);
          }
        }

        function getFirstUnit(team = null) {
          let u = team ? game.units.find(u => u.team === team && u.isAlive) : game.units.find(u => u.isAlive);
          if (!u) {
            ensureUnits(team === "RIGHT" ? 0 : 1, team === "LEFT" ? 0 : 1);
            u = team ? game.units.find(u => u.team === team && u.isAlive) : game.units.find(u => u.isAlive);
          }
          return u;
        }

        function ensureBoss(team = "LEFT") {
          if (game.activeTitanBoss && game.activeTitanBoss.isAlive) {
            return game.activeTitanBoss;
          }
          ensureUnits(team === "LEFT" ? 1 : 2, team === "RIGHT" ? 1 : 2);
          const candidate = getFirstUnit(team);
          if (candidate) {
            candidate.mutateToTitanBoss();
            if (!game.activeTitanBoss) {
              game.onUnitMutatedToBoss(candidate);
            }
          }
          return game.activeTitanBoss || candidate;
        }

  window.wbState.selectedUnit = selectedUnit;
  window.wbState.setSelectedUnit = (u) => {
    selectedUnit = u;
    window.wbState.selectedUnit = u;
    setSelectedUnit(u);
  };
  window.wbState.getSelectedOrFirstUnit = getSelectedOrFirstUnit;
  window.wbState.getFirstUnit = getFirstUnit;
  window.wbState.ensureUnits = ensureUnits;
  window.wbState.ensureBoss = ensureBoss;
  window.wbState.updateSelectedPlayerUI = updateSelectedPlayerUI;
};
