import { Game } from './core/Game.js';
import { WEAPON_REGISTRY } from './weapons/WeaponRegistry.js';
import { soundManager } from './audio/SoundManager.js';

function init() {
    window.gameInstance = new Game('cv');
    window.WEAPON_REGISTRY = WEAPON_REGISTRY;
    window.soundManager = soundManager;
    window.uiController = window.gameInstance.ui;
    window.queueController = window.gameInstance.queueController;
    window.leaderboardController = window.gameInstance.leaderboardController;
}

if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
