/**
 * TiktokConnector.js
 * Handles TikTok Live WebSocket bridge connection, comment parsing ('A'/'B'),
 * gift skill execution, and built-in offline simulation mode.
 */
export class TiktokConnector {
  /**
   * @param {BattleEngine} battleEngine
   * @param {Object} [options]
   */
  constructor(battleEngine, options = {}) {
    this.engine = battleEngine;
    this.wsPort = options.wsPort || 8878;
    this.ws = null;
    this.connected = false;
    this.reconnectTimer = null;

    this.simulating = false;
    this.simTimer = null;

    this.onStatusChange = null; // (statusObj) => void
    this.onCommentReceived = null; // (commentObj) => void
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const host = window.location.hostname || 'localhost';
    const url = `ws://${host}:${this.wsPort}`;

    try {
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        this.connected = true;
        if (this.onStatusChange) {
          this.onStatusChange({ connected: true, msg: 'Connected to Bridge' });
        }
        if (this.reconnectTimer) {
          clearInterval(this.reconnectTimer);
          this.reconnectTimer = null;
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleEvent(data);
        } catch (e) {
          console.error('[TiktokConnector] Parse error:', e);
        }
      };

      this.ws.onclose = () => {
        this.connected = false;
        if (this.onStatusChange) {
          this.onStatusChange({ connected: false, msg: 'Bridge Offline' });
        }
        this.scheduleReconnect();
      };

      this.ws.onerror = () => {
        this.connected = false;
      };
    } catch (e) {
      console.warn('[TiktokConnector] WebSocket connect error:', e);
      this.scheduleReconnect();
    }
  }

  scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 4000);
  }

  handleEvent(data) {
    if (!data) return;

    if (data.type === 'comment' || data.comment) {
      this.processComment({
        username: data.nickname || data.uniqueId || data.username || 'Viewer',
        comment: (data.comment || '').trim(),
        avatar: data.profilePictureUrl || null
      });
    } else if (data.type === 'gift') {
      this.processGift({
        username: data.nickname || data.uniqueId || 'Gifter',
        giftName: data.giftName || 'Gift',
        diamondCount: data.diamondCount || 1,
        team: Math.random() > 0.5 ? 'A' : 'B'
      });
    }
  }

  processComment({ username, comment, avatar }) {
    const text = comment.toLowerCase();
    let team = null;

    if (text.startsWith('a')) {
      team = 'A';
    } else if (text.startsWith('b')) {
      team = 'B';
    }

    if (team) {
      this.engine.spawnUnit(team, username, avatar);

      if (this.onCommentReceived) {
        this.onCommentReceived({
          username,
          comment,
          team,
          avatar
        });
      }
    }
  }

  processGift({ username, giftName, diamondCount, team }) {
    // Map gift to skills
    const g = giftName.toLowerCase();
    let skill = 'MISSILE';

    if (g.includes('rose') || g.includes('heart')) {
      skill = 'MISSILE';
    } else if (g.includes('doughnut') || g.includes('cap')) {
      skill = 'LEISURE';
    } else if (g.includes('coriander') || g.includes('perfume') || g.includes('tiktok')) {
      skill = 'BULLET STORM';
    } else if (g.includes('confetti') || g.includes('sunglasses')) {
      skill = 'THUNDER BRIDGE';
    } else if (g.includes('crown') || g.includes('swan')) {
      skill = 'TORNADO';
    } else if (g.includes('whale') || g.includes('firework')) {
      skill = 'FIRE LOTUS';
    } else if (g.includes('dragon') || g.includes('falcon')) {
      skill = 'MURAD';
    } else if (g.includes('lion') || g.includes('universe')) {
      skill = "DRAGON'S PALM";
    } else if (g.includes('money') || g.includes('castle')) {
      skill = 'ALL COMBO';
    } else if (diamondCount >= 1000) {
      skill = 'ALL +1 WIN';
    }

    this.engine.skills.triggerSkill(skill, team || 'A');

    if (this.onCommentReceived) {
      this.onCommentReceived({
        username,
        comment: `Gift: ${giftName} (Used ${skill})`,
        team: team || 'A',
        avatar: null
      });
    }
  }

  // --- Offline Simulation Mode for Instant Play & Testing ---
  startSimulation() {
    if (this.simulating) return;
    this.simulating = true;

    const mockNames = [
      'marvel_hero', 'nhat_minh', 'itsme_princess', 'quang_phuc',
      'cencen', 'phuc_real', 'sergei', 'luki', 'ameli_sari',
      'dinaa', 'poop_king', 'cookies_fan', 'tuyet_nhi', 'alex_rider'
    ];

    this.simTimer = setInterval(() => {
      if (!this.engine.running) return;

      const randomName = mockNames[Math.floor(Math.random() * mockNames.length)];
      const teamChoice = Math.random() > 0.4 ? 'a' : 'b'; // slight variation

      this.processComment({
        username: randomName,
        comment: teamChoice,
        avatar: null
      });

      // Occasional random skill cast (1 in 15 chance)
      if (Math.random() < 0.08) {
        const skills = [
          'MISSILE', 'LEISURE', 'BULLET STORM', 'THUNDER BRIDGE',
          'TORNADO', 'FIRE LOTUS', 'MURAD', "DRAGON'S PALM"
        ];
        const randSkill = skills[Math.floor(Math.random() * skills.length)];
        const randTeam = Math.random() > 0.5 ? 'A' : 'B';
        this.engine.skills.triggerSkill(randSkill, randTeam);
      }
    }, 850);
  }

  stopSimulation() {
    this.simulating = false;
    if (this.simTimer) {
      clearInterval(this.simTimer);
      this.simTimer = null;
    }
  }

  toggleSimulation() {
    if (this.simulating) {
      this.stopSimulation();
    } else {
      this.startSimulation();
    }
    return this.simulating;
  }
}
