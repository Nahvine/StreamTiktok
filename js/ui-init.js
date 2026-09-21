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

  if (saveSettingsBtn) {
    saveSettingsBtn.onclick = () => {
      window.tiktokGame.toggleSettingsModal();
    };
  }
});
