/**
 * AUDIO SYNTHESIZER (Web Audio API)
 * Tạo âm thanh thủ tục nhẹ, không cần tải tệp âm thanh ngoài.
 *
 * Core SoundEngine orchestrator. Subsystems are modularized into js/audio/:
 * - js/audio/combat-audio.js : Tiếng bắn pháo, Laser, Tên lửa, Nổ, Trúng đạn, Sóng chấn
 * - js/audio/skill-audio.js  : Đập đất địa chấn, Phóng điện tĩnh, Phun lửa, Kiếm khí, Bầy bay, Trụ Sentry
 * - js/audio/gift-audio.js   : Siêu Nuke Titan, Khiên, Thăng cấp, Hồi máu, Nhận tim, Trồi lên Clone
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
    this.masterGain = null;
    this.initAudioContext();
  }

  initAudioContext() {
    const AudioCtx = (typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext)) ||
                     (typeof global !== "undefined" && (global.AudioContext || global.webkitAudioContext));
    if (AudioCtx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.35, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
  }

  ensureContext() {
    if (!this.ctx) {
      this.initAudioContext();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.35, this.ctx.currentTime);
    }
    return this.isMuted;
  }

  setVolume(volume) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, volume)), this.ctx.currentTime);
    }
  }
}

if (typeof window !== "undefined") window.SoundEngine = SoundEngine;
if (typeof global !== "undefined") global.SoundEngine = SoundEngine;

// ============================================================================
// TỰ ĐỘNG NẠP VÀ KẾT HỢP CÁC PHÂN HỆ AUDIO (UNIVERSAL DUAL-ENVIRONMENT MOUNT)
// ============================================================================
(function autoMountAudioSubmodules() {
  // 1. Môi trường Node.js (CommonJS, REPL, hoặc VM context)
  let fsModule = null;
  let pathModule = null;

  if (typeof require !== "undefined") {
    try {
      pathModule = require("path");
      fsModule = require("fs");
    } catch (e) {}
  }
  if (!fsModule && typeof process !== "undefined" && typeof process.getBuiltinModule === "function") {
    try {
      fsModule = process.getBuiltinModule("fs");
      pathModule = process.getBuiltinModule("path");
    } catch (e) {}
  }

  if (fsModule && pathModule) {
    try {
      const candidates = [
        typeof __dirname !== "undefined" ? pathModule.resolve(__dirname, "audio") : null,
        typeof __dirname !== "undefined" ? pathModule.resolve(__dirname, "js/audio") : null,
        typeof __dirname !== "undefined" ? pathModule.resolve(__dirname, "../js/audio") : null,
        typeof process !== "undefined" && process.cwd ? pathModule.resolve(process.cwd(), "js/audio") : null
      ].filter(Boolean);

      let audioDir = null;
      for (const cand of candidates) {
        if (fsModule.existsSync(pathModule.resolve(cand, "combat-audio.js"))) {
          audioDir = cand;
          break;
        }
      }

      if (audioDir) {
        const subFiles = ["combat-audio.js", "skill-audio.js", "gift-audio.js"];
        for (const file of subFiles) {
          const fullPath = pathModule.resolve(audioDir, file);
          let loaded = false;
          if (typeof require === "function") {
            try {
              const mod = require(fullPath);
              if (mod) {
                Object.assign(SoundEngine.prototype, mod);
                loaded = true;
              }
            } catch (err) {}
          }
          if (!loaded) {
            const code = fsModule.readFileSync(fullPath, "utf8");
            const fn = new Function("window", "global", "module", "exports", "SoundEngine", code);
            const mockModule = { exports: {} };
            fn(typeof window !== "undefined" ? window : global, typeof global !== "undefined" ? global : window, mockModule, mockModule.exports, SoundEngine);
            if (mockModule.exports) Object.assign(SoundEngine.prototype, mockModule.exports);
          }
        }
      }
    } catch (e) {
      console.error("Audio submodule auto-mount error:", e);
    }
  }

  // 2. Môi trường Trình duyệt (Window Globals qua thẻ script)
  if (typeof window !== "undefined") {
    if (window.CombatAudio) Object.assign(SoundEngine.prototype, window.CombatAudio);
    if (window.SkillAudio) Object.assign(SoundEngine.prototype, window.SkillAudio);
    if (window.GiftAudio) Object.assign(SoundEngine.prototype, window.GiftAudio);
  }
})();


// Khởi tạo thực thể soundEngine dùng chung toàn game
const soundEngineInstance = new SoundEngine();
if (typeof window !== "undefined") window.soundEngine = soundEngineInstance;
if (typeof global !== "undefined") global.soundEngine = soundEngineInstance;

if (typeof module !== "undefined" && module.exports) {
  module.exports = { SoundEngine, soundEngine: soundEngineInstance };
}
