/**
 * UI INITIALIZATION & EVENT BINDINGS
 * Xử lý sự kiện click nút bấm, modal cài đặt, kết nối TikTok Live bridge.
 */

document.addEventListener("DOMContentLoaded", () => {
  const toggleBotsBtn = document.getElementById("toggleBotsBtn");
  const smartSpawnBtn = document.getElementById("smartSpawnBtn");
  const toggleHudBtn = document.getElementById("toggleHudBtn");
  const closeHudBtn = document.getElementById("closeHudBtn");
  const resetBtn = document.getElementById("resetBtn");
  const muteBtn = document.getElementById("muteBtn");
  const fullscreenBtn = document.getElementById("fullscreenBtn");
  const settingsBtn = document.getElementById("settingsBtn");
  const closeSettingsBtn = document.getElementById("closeSettingsBtn");
  const saveSettingsBtn = document.getElementById("saveSettingsBtn");
  const connectTiktokBtn = document.getElementById("connectTiktokBtn");
  const tiktokUsernameInput = document.getElementById("tiktokUsernameInput");

  if (toggleBotsBtn) toggleBotsBtn.onclick = () => window.tiktokGame.toggleBotSimulation();
  if (smartSpawnBtn) smartSpawnBtn.onclick = () => window.tiktokGame.smartSpawn();
  if (toggleHudBtn) toggleHudBtn.onclick = () => window.tiktokGame.toggleHud();
  if (closeHudBtn) closeHudBtn.onclick = () => window.tiktokGame.toggleHud();
  if (resetBtn) resetBtn.onclick = () => window.tiktokGame.resetGame();

  function cleanTikTokUsername(raw) {
    if (!raw) return "";
    let str = raw.trim();
    const atMatch = str.match(/@([a-zA-Z0-9_.-]+)/);
    if (atMatch) return atMatch[1];
    str = str.replace(/^https?:\/\//i, '');
    str = str.replace(/^(?:www\.|live\.)?tiktok\.com\//i, '');
    str = str.replace(/^@/, '');
    return str.split('/')[0].split('?')[0].split('#')[0].trim();
  }

  const tiktokConnectStatus = document.getElementById("tiktokConnectStatus");
  const showConnectStatus = (msg, isError = false, isSuccess = false) => {
    if (!tiktokConnectStatus) return;
    tiktokConnectStatus.style.display = "block";
    tiktokConnectStatus.innerText = msg;
    tiktokConnectStatus.style.color = isError ? "#e11d48" : isSuccess ? "#10b981" : "#0284c7";
  };

  if (connectTiktokBtn) {
    connectTiktokBtn.onclick = () => {
      const username = cleanTikTokUsername(tiktokUsernameInput.value);
      if (!username) {
        showConnectStatus("Please enter a valid TikTok username or live link!", true);
        return;
      }

      connectTiktokBtn.disabled = true;
      connectTiktokBtn.innerText = "Connecting...";
      showConnectStatus(`Connecting to TikTok Live of @${username}...`, false, false);
      window.tiktokGame.pushNotification(`Connecting to TikTok Live of @${username}...`, "#0284c7");

      fetch(`http://localhost:8879/api/connect?user=${encodeURIComponent(username)}`)
        .then(async res => {
          const data = await res.json().catch(() => ({}));
          if (!res.ok || data.status === 'error') {
            throw new Error(data.message || `Failed to connect (${res.status})`);
          }
          return data;
        })
        .then(data => {
          connectTiktokBtn.disabled = false;
          connectTiktokBtn.innerText = "Connect";
          showConnectStatus(`Connected successfully to @${data.user || username}! (Room: ${data.roomId || 'Live'})`, false, true);
          window.tiktokGame.pushNotification(`Connected to TikTok Live: @${data.user || username}`, "#10b981");
        })
        .catch(err => {
          connectTiktokBtn.disabled = false;
          connectTiktokBtn.innerText = "Connect";
          const errMsg = err.message || "Failed to connect";
          const isBridgeDown = errMsg.includes("Failed to fetch") || errMsg.includes("NetworkError");
          const finalMsg = isBridgeDown
            ? `bridge.js is not running! Run: node bridge.js @${username}`
            : `Connection error: ${errMsg}`;
          showConnectStatus(finalMsg, true);
          window.tiktokGame.pushNotification(finalMsg, "#e11d48");
        });
    };
  }

  if (muteBtn) {
    muteBtn.onclick = () => {
      const isMuted = window.soundEngine.toggleMute();
      muteBtn.innerText = isMuted ? "🔇" : "🔊";
    };
  }

  if (fullscreenBtn) {
    fullscreenBtn.onclick = () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    };
  }

  if (settingsBtn) settingsBtn.onclick = () => window.tiktokGame.toggleSettingsModal();
  if (closeSettingsBtn) closeSettingsBtn.onclick = () => window.tiktokGame.toggleSettingsModal();

  const hpRange = document.getElementById("hpRange");
  const hpLabel = document.getElementById("hpValueLabel");
  if (hpRange && hpLabel) {
    hpRange.oninput = () => {
      hpLabel.innerText = hpRange.value;
      window.TikTokGameConfig.balance.unitBaseHp = parseInt(hpRange.value);
    };
  }

  const atkRange = document.getElementById("atkRange");
  const atkLabel = document.getElementById("atkValueLabel");
  if (atkRange && atkLabel) {
    atkRange.oninput = () => {
      atkLabel.innerText = atkRange.value;
      window.TikTokGameConfig.balance.unitBaseAttack = parseInt(atkRange.value);
    };
  }

  const botSpeedRange = document.getElementById("botSpeedRange");
  const botSpeedLabel = document.getElementById("botSpeedLabel");
  if (botSpeedRange && botSpeedLabel) {
    botSpeedRange.oninput = () => {
      botSpeedLabel.innerText = `${botSpeedRange.value} ms`;
      window.TikTokGameConfig.balance.botSimulation.actionIntervalMs = parseInt(botSpeedRange.value);
    };
  }

  const volumeRange = document.getElementById("volumeRange");
  const volumeLabel = document.getElementById("volumeValueLabel");
  if (volumeRange && volumeLabel) {
    volumeRange.oninput = () => {
      volumeLabel.innerText = `${volumeRange.value}%`;
      window.soundEngine.setVolume(parseInt(volumeRange.value) / 100);
    };
  }

  const modeEndlessBtn = document.getElementById("modeEndlessBtn");
  const modeTimedBtn = document.getElementById("modeTimedBtn");
  if (modeEndlessBtn && modeTimedBtn) {
    modeEndlessBtn.onclick = () => {
      modeEndlessBtn.classList.add("active");
      modeTimedBtn.classList.remove("active");
      if (window.tiktokGame) window.tiktokGame.setGameMode("endless");
    };
    modeTimedBtn.onclick = () => {
      modeTimedBtn.classList.add("active");
      modeEndlessBtn.classList.remove("active");
      if (window.tiktokGame) window.tiktokGame.setGameMode("timed", 30);
    };
  }

  function syncSettingsValues() {
    const cfg = window.TikTokGameConfig || {};
    if (hpRange && hpLabel && cfg.balance) {
      const v = cfg.balance.unitBaseHp || 6500;
      hpRange.value = v;
      hpLabel.innerText = v;
    }
    if (atkRange && atkLabel && cfg.balance) {
      const v = cfg.balance.unitBaseAttack || 130;
      atkRange.value = v;
      atkLabel.innerText = v;
    }
    if (botSpeedRange && botSpeedLabel && cfg.balance && cfg.balance.botSimulation) {
      const v = cfg.balance.botSimulation.actionIntervalMs || 250;
      botSpeedRange.value = v;
      botSpeedLabel.innerText = `${v} ms`;
    }
    if (mapScaleRange && mapScaleLabel) {
      const currentMapScale = (window.tiktokGame && window.tiktokGame.mapScale) || cfg.mapScale || 1.6;
      mapScaleRange.value = currentMapScale;
      mapScaleLabel.innerText = `${parseFloat(currentMapScale).toFixed(2)}×`;
    }
    if (uiScaleRange && uiScaleLabel) {
      const currentUiScale = (cfg.uiScale !== undefined) ? cfg.uiScale : 1.0;
      uiScaleRange.value = currentUiScale;
      uiScaleLabel.innerText = `${parseFloat(currentUiScale).toFixed(2)}×`;
    }
  }
  window.syncSettingsValues = syncSettingsValues;

  // Map Scale Slider — zoom chiến trường
  const mapScaleRange = document.getElementById("mapScaleRange");
  const mapScaleLabel = document.getElementById("mapScaleLabel");
  if (mapScaleRange && mapScaleLabel) {
    const initMapScale = (window.TikTokGameConfig && window.TikTokGameConfig.mapScale) || 1.6;
    mapScaleRange.value = initMapScale;
    mapScaleLabel.innerText = `${parseFloat(initMapScale).toFixed(2)}×`;

    mapScaleRange.oninput = () => {
      const v = parseFloat(mapScaleRange.value);
      mapScaleLabel.innerText = `${v.toFixed(2)}×`;
      if (window.tiktokGame) {
        window.tiktokGame.setMapScale(v);
      } else if (window.TikTokGameConfig) {
        window.TikTokGameConfig.mapScale = v;
      }
    };
  }

  // UI Scale Slider — zoom cỡ chữ HUD
  const uiScaleRange = document.getElementById("uiScaleRange");
  const uiScaleLabel = document.getElementById("uiScaleLabel");
  if (uiScaleRange && uiScaleLabel) {
    const initUiScale = (window.TikTokGameConfig && window.TikTokGameConfig.uiScale) || 1.0;
    uiScaleRange.value = initUiScale;
    uiScaleLabel.innerText = `${parseFloat(initUiScale).toFixed(2)}×`;

    uiScaleRange.oninput = () => {
      const v = parseFloat(uiScaleRange.value);
      uiScaleLabel.innerText = `${v.toFixed(2)}×`;
      if (window.tiktokGame) {
        window.tiktokGame.setUiScale(v);
      } else {
        if (window.TikTokGameConfig) window.TikTokGameConfig.uiScale = v;
        document.documentElement.style.setProperty('--ui-scale', String(v));
      }
    };
  }

  // Hook toggleSettingsModal để luôn sync giá trị mới nhất khi mở
  const origToggleSettings = window.tiktokGame ? window.tiktokGame.toggleSettingsModal.bind(window.tiktokGame) : null;
  const openSettingsWithSync = () => {
    syncSettingsValues();
    if (window.tiktokGame && window.tiktokGame.toggleSettingsModal) {
      window.tiktokGame.toggleSettingsModal();
    } else {
      const modal = document.getElementById("settingsModal");
      if (modal) modal.classList.toggle("hidden");
    }
  };

  if (settingsBtn) settingsBtn.onclick = openSettingsWithSync;
  if (closeSettingsBtn) closeSettingsBtn.onclick = () => {
    if (window.tiktokGame) window.tiktokGame.toggleSettingsModal();
    else document.getElementById("settingsModal")?.classList.add("hidden");
  };
  if (saveSettingsBtn) saveSettingsBtn.onclick = () => {
    if (window.tiktokGame) window.tiktokGame.toggleSettingsModal();
    else document.getElementById("settingsModal")?.classList.add("hidden");
  };

  // Đồng bộ ngay ban đầu
  syncSettingsValues();
});
