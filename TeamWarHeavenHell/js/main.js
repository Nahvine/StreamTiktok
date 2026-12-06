import { BattleEngine } from './engine/BattleEngine.js';
import { TiktokConnector } from './controllers/TiktokConnector.js';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('battleCanvas');
  const engine = new BattleEngine(canvas);
  engine.init();
  engine.start();

  const connector = new TiktokConnector(engine, { wsPort: 8878 });

  // DOM Elements
  const teamACountEl = document.getElementById('teamACount');
  const teamBCountEl = document.getElementById('teamBCount');
  const scoreAEl = document.getElementById('scoreA');
  const scoreBEl = document.getElementById('scoreB');
  const winsAEl = document.getElementById('winsA');
  const winsBEl = document.getElementById('winsB');
  const commentTicker = document.getElementById('commentTicker');
  const bridgeStatusDot = document.getElementById('bridgeStatusDot');
  const bridgeStatusText = document.getElementById('bridgeStatusText');
  const devPanel = document.getElementById('devPanel');
  const devToggleBtn = document.getElementById('devToggleBtn');
  const soundToggleBtn = document.getElementById('soundToggleBtn');
  const autoSimBtn = document.getElementById('autoSimBtn');

  // Update Score & HUD callback
  engine.onScoreUpdate = (stats) => {
    if (scoreAEl) scoreAEl.textContent = stats.scoreA;
    if (scoreBEl) scoreBEl.textContent = stats.scoreB;
    if (winsAEl) winsAEl.textContent = stats.winsA;
    if (winsBEl) winsBEl.textContent = stats.winsB;
    if (teamACountEl) teamACountEl.textContent = stats.countA;
    if (teamBCountEl) teamBCountEl.textContent = stats.countB;
  };

  // Add Comment to visual ticker
  connector.onCommentReceived = ({ username, comment, team, avatar }) => {
    if (!commentTicker) return;

    const item = document.createElement('div');
    item.className = 'chat-bubble-item';

    const tagClass = team === 'A' ? 'tag-a' : 'tag-b';
    const tagText = team === 'A' ? 'Team A' : 'Team B';

    item.innerHTML = `
      <span class="chat-bubble-tag ${tagClass}">${tagText}</span>
      <span class="chat-bubble-name">${escapeHtml(username)}</span>
      <span style="color:#ffd700;font-weight:700;">${escapeHtml(comment)}</span>
    `;

    commentTicker.appendChild(item);

    // Keep max 4 visible items
    while (commentTicker.children.length > 4) {
      commentTicker.removeChild(commentTicker.firstChild);
    }

    setTimeout(() => {
      if (item.parentNode) item.parentNode.removeChild(item);
    }, 4500);
  };

  // Bridge Status
  connector.onStatusChange = ({ connected, msg }) => {
    if (bridgeStatusDot) {
      bridgeStatusDot.className = `dot ${connected ? 'connected' : ''}`;
    }
    if (bridgeStatusText) {
      bridgeStatusText.textContent = msg || (connected ? 'Bridge Connected' : 'Bridge Offline');
    }
  };

  // Try connecting to live bridge
  connector.connect();

  // Start auto-simulation by default for instant action
  connector.startSimulation();
  if (autoSimBtn) autoSimBtn.textContent = 'Auto Bot: ON';

  // Bottom-Right Skill List Click Triggers
  const skillRows = document.querySelectorAll('.skill-item-row');
  let selectedCastTeam = 'A'; // defaults to casting for Team A

  skillRows.forEach(row => {
    row.addEventListener('click', (e) => {
      engine.sound.ensureContext();
      const skillName = row.getAttribute('data-skill');
      // If holding Alt or Shift, cast for Team B, else Team A
      const castTeam = e.shiftKey || e.altKey ? 'B' : selectedCastTeam;
      engine.skills.triggerSkill(skillName, castTeam);

      // Feedback animation on clicked row
      row.style.transform = 'scale(0.95)';
      setTimeout(() => { row.style.transform = ''; }, 100);
    });
  });

  // Dev Toggle
  if (devToggleBtn && devPanel) {
    devToggleBtn.addEventListener('click', () => {
      devPanel.classList.toggle('hidden');
    });
  }

  // Dev Buttons
  const spawnABtn = document.getElementById('spawnABtn');
  if (spawnABtn) {
    spawnABtn.addEventListener('click', () => {
      engine.sound.ensureContext();
      const randNames = ['SkyLord', 'Angelica', 'Aura_99', 'Solaris', 'HeavenKnight'];
      const name = randNames[Math.floor(Math.random() * randNames.length)];
      engine.spawnUnit('A', name);
    });
  }

  const spawnBBtn = document.getElementById('spawnBBtn');
  if (spawnBBtn) {
    spawnBBtn.addEventListener('click', () => {
      engine.sound.ensureContext();
      const randNames = ['HellFire', 'DoomBringer', 'MagmaX', 'Inferno_88', 'LavaFiend'];
      const name = randNames[Math.floor(Math.random() * randNames.length)];
      engine.spawnUnit('B', name);
    });
  }

  if (autoSimBtn) {
    autoSimBtn.addEventListener('click', () => {
      const active = connector.toggleSimulation();
      autoSimBtn.textContent = `Auto Bot: ${active ? 'ON' : 'OFF'}`;
    });
  }

  if (soundToggleBtn) {
    soundToggleBtn.addEventListener('click', () => {
      const muted = engine.sound.toggleMute();
      soundToggleBtn.textContent = `Sound: ${muted ? 'OFF' : 'ON'}`;
    });
  }

  // Quick skill trigger buttons inside dev panel
  const quickSkillBtns = document.querySelectorAll('.quick-skill-btn');
  quickSkillBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      engine.sound.ensureContext();
      const skill = btn.getAttribute('data-skill');
      const team = btn.getAttribute('data-team') || 'A';
      engine.skills.triggerSkill(skill, team);
    });
  });

  // Ensure AudioContext starts on first interaction
  window.addEventListener('click', () => {
    engine.sound.ensureContext();
  }, { once: true });
});

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
