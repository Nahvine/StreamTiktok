/**
 * GIFT & EVENT AUDIO SYNTHESIZER
 * Âm thanh tặng quà TikTok, Siêu Nuke, Khiên năng lượng, Thăng cấp (Level Up),
 * Bắn vỡ hình khối, Hồi máu, Nhận tim (Like) và Trồi lên xuất hiện Clone.
 */

const GiftAudio = {
  // Tiếng Siêu Nuke Titan (Cực lớn và hoành tráng)
  playMegaNuke() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

    // Siren alarm
    const siren = this.ctx.createOscillator();
    const sirenGain = this.ctx.createGain();
    siren.type = "sawtooth";
    siren.frequency.setValueAtTime(600, now);
    siren.frequency.linearRampToValueAtTime(900, now + 0.2);
    siren.frequency.linearRampToValueAtTime(600, now + 0.4);
    sirenGain.gain.setValueAtTime(0.25, now);
    sirenGain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

    siren.connect(sirenGain);
    sirenGain.connect(this.masterGain);
    siren.start(now);
    siren.stop(now + 0.5);

    // Deep heavy blast
    setTimeout(() => {
      this.playExplosion(3.5);
    }, 200);
  },

  playNuke() {
    this.playMegaNuke();
  },

  // Tiếng khiên hào quang chia sẻ
  playShield() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.linearRampToValueAtTime(950, now + 0.22);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.25);
  },

  // Tiếng bắn vỡ hình khối Diep.io (Pop crisp)
  playShapePop() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(1040, now + 0.08);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  },

  // Tiếng thăng cấp (Level Up)
  playLevelUp() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880]; // A chord fanfare
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const start = now + idx * 0.06;

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.22, start);
      gain.gain.exponentialRampToValueAtTime(0.01, start + 0.2);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(start);
      osc.stop(start + 0.22);
    });
  },

  playHeal() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  },

  playLike() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.linearRampToValueAtTime(554.37, now + 0.08);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  },

  // Âm thanh trồi lên "pop-thud" đầy đặn của lính clone (Punchy Warp Emergence)
  playPop() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Lớp 1: Sub-bass punch tiếp đất (190Hz -> 48Hz)
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(190, now);
    subOsc.frequency.exponentialRampToValueAtTime(48, now + 0.08);

    subGain.gain.setValueAtTime(0.25, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start(now);
    subOsc.stop(now + 0.09);

    // Lớp 2: Suction & resonant bubble pop (360Hz -> 1100Hz -> 420Hz)
    const popOsc = this.ctx.createOscillator();
    const popGain = this.ctx.createGain();
    popOsc.type = "triangle";
    popOsc.frequency.setValueAtTime(360, now);
    popOsc.frequency.exponentialRampToValueAtTime(1100, now + 0.028);
    popOsc.frequency.exponentialRampToValueAtTime(420, now + 0.08);

    popGain.gain.setValueAtTime(0.24, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    popOsc.connect(popGain);
    popGain.connect(this.masterGain);
    popOsc.start(now);
    popOsc.stop(now + 0.09);
  }
};

if (typeof window !== "undefined") window.GiftAudio = GiftAudio;
if (typeof global !== "undefined") global.GiftAudio = GiftAudio;
if (typeof module !== "undefined" && module.exports) module.exports = GiftAudio;
if (typeof window !== "undefined" && window.SoundEngine) Object.assign(window.SoundEngine.prototype, GiftAudio);
if (typeof global !== "undefined" && global.SoundEngine) Object.assign(global.SoundEngine.prototype, GiftAudio);
