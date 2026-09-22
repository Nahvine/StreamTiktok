/**
 * SKILL AUDIO SYNTHESIZER
 * Âm thanh kỹ năng: Đập đất địa chấn (Sunglasses), Phóng điện tĩnh, Phun lửa (Corgi),
 * Kiếm khí (Crescent Blade Wave / Blade Skirmisher), Bầy bay (Finger Heart) và Tháp pháo Sentry.
 */

const SkillAudio = {
  // Tiếng sóng xung kích đập đất địa chấn (Sunglasses 199 Xu / Ground Slam)
  playGroundSlam() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

    // 1. Cú nện sub-bass rung chuyển cực sâu
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.38);

    gain.gain.setValueAtTime(0.7, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.46);

    // 2. Tiếng nứt vỡ địa chấn (Cracking earth noise burst)
    try {
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.18);
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
      }
      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(450, now);
      filter.frequency.linearRampToValueAtTime(80, now + 0.18);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.45, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);

      whiteNoise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.masterGain);

      whiteNoise.start(now);
      whiteNoise.stop(now + 0.19);
    } catch (err) {}
  },

  // Tiếng phóng tia điện tĩnh Tier D (Crisp electric zap click)
  playStaticZap() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

    // 1. Tia điện cao tần (Chirp 2400Hz -> 450Hz)
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(2400, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.08);

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.09);
    } catch (err) {}

    // 2. Tiếng "tách" nổ điện ngắn gọn (Electric noise click)
    try {
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.04);
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.2));
      }
      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(1800, now);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.28, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.04);

      whiteNoise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.masterGain);

      whiteNoise.start(now);
      whiteNoise.stop(now + 0.05);
    } catch (err) {}
  },

  // Tiếng phun lửa hình nón uy lực (Corgi 299 Xu / Flame Breath)
  playFlameBreath(element = "fire") {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const duration = 0.95;

    // 1. Tiếng gầm combustion trầm ấm (Sub rumble)
    try {
      const rumbleOsc = this.ctx.createOscillator();
      const rumbleGain = this.ctx.createGain();

      rumbleOsc.type = "sine";
      const startFreq = element === "ice" ? 180 : (element === "poison" ? 95 : 85);
      const endFreq = element === "ice" ? 90 : 45;
      rumbleOsc.frequency.setValueAtTime(startFreq, now);
      rumbleOsc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

      rumbleGain.gain.setValueAtTime(0.4, now);
      rumbleGain.gain.linearRampToValueAtTime(0.5, now + 0.2);
      rumbleGain.gain.exponentialRampToValueAtTime(0.01, now + duration);

      rumbleOsc.connect(rumbleGain);
      rumbleGain.connect(this.masterGain);

      rumbleOsc.start(now);
      rumbleOsc.stop(now + duration);
    } catch (e) {}

    // 2. Tiếng rít cuộn lửa phản lực (Roaring fire noise stream)
    try {
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * 0.7;
      }

      const noiseSource = this.ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = element === "ice" ? "highpass" : "bandpass";
      const centerFreq = element === "ice" ? 1400 : (element === "poison" ? 650 : 850);
      filter.frequency.setValueAtTime(centerFreq, now);
      filter.frequency.linearRampToValueAtTime(centerFreq * 1.3, now + 0.5);
      filter.frequency.exponentialRampToValueAtTime(centerFreq * 0.5, now + duration);
      filter.Q.setValueAtTime(2.2, now);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.01, now);
      noiseGain.gain.linearRampToValueAtTime(0.45, now + 0.1);
      noiseGain.gain.setValueAtTime(0.4, now + 0.7);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, now + duration);

      noiseSource.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.masterGain);

      noiseSource.start(now);
      noiseSource.stop(now + duration);
    } catch (e) {}
  },

  // Tiếng bén lửa vũng cháy lập lòe
  playFirePuddle(element = "fire") {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(element === "poison" ? 320 : 540, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.12);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.13);
    } catch (e) {}
  },

  // Tiếng chém phóng Kiếm khí lưỡi liềm (Whoosh / Blade Wave)
  playBladeSlash() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.12);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.linearRampToValueAtTime(400, now + 0.12);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.14);
  },

  // Tiếng kiếm khí chém ngọt lịm trúng mục tiêu (Slashing slice impact)
  playBladeSlashHit() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.08);

    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.09);
  },

  // Âm thanh vỗ cánh bầy dơi rào rào sống động (Flying Swarm Wing Flap)
  playSwarmFlap() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.linearRampToValueAtTime(320, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.14);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.16);
  },

  // Âm thanh bầy bay nuốt chửng mục tiêu (Devour Crunch & Scatter Burst)
  playSwarmDevour() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.22);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.005, now + 0.23);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.24);
  },

  // Rapid autocannon sentry turret firing sound
  playTurretShot() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.07);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.005, now + 0.07);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.075);
  }
};

if (typeof window !== "undefined") window.SkillAudio = SkillAudio;
if (typeof global !== "undefined") global.SkillAudio = SkillAudio;
if (typeof module !== "undefined" && module.exports) module.exports = SkillAudio;
if (typeof window !== "undefined" && window.SoundEngine) Object.assign(window.SoundEngine.prototype, SkillAudio);
if (typeof global !== "undefined" && global.SoundEngine) Object.assign(global.SoundEngine.prototype, SkillAudio);
