/**
 * ServoSound - Âm thanh servo van đóng mở mô phỏng bằng Tone.js
 */

export class ServoSound {
  constructor() {
    this.isReady = false;
    this.synth = null;
    this.clickSynth = null;
    this.noiseSynth = null;
    this.audioContextStarted = false;
  }

  async init() {
    if (this.isReady) return;
    if (typeof window.Tone === 'undefined') {
      console.warn('[ServoSound] Tone.js chưa được nạp, bỏ qua âm thanh');
      return;
    }

    try {
      const Tone = window.Tone;

      // 1. Synth mô phỏng motor servo điện (tiếng rên motor servo)
      this.synth = new Tone.MonoSynth({
        oscillator: { type: 'sawtooth' },
        envelope: {
          attack: 0.04,
          decay: 0.15,
          sustain: 0.6,
          release: 0.1
        },
        filter: {
          Q: 3,
          type: 'bandpass',
          rolloff: -24
        },
        filterEnvelope: {
          attack: 0.05,
          decay: 0.2,
          sustain: 0.5,
          release: 0.1,
          baseFrequency: 300,
          octaves: 2.5
        }
      }).toDestination();
      this.synth.volume.value = -12;

      // 2. Click synth mô phỏng tiếng relay/chốt van cơ học nhảy
      this.clickSynth = new Tone.MembraneSynth({
        pitchDecay: 0.02,
        octaves: 4,
        oscillator: { type: 'sine' },
        envelope: {
          attack: 0.001,
          decay: 0.05,
          sustain: 0.01,
          release: 0.04
        }
      }).toDestination();
      this.clickSynth.volume.value = -8;

      this.isReady = true;
      console.log('[ServoSound] Tone.js servo synth đã sẵn sàng');
    } catch (e) {
      console.warn('[ServoSound] Không thể khởi tạo Tone.js:', e);
    }
  }

  async ensureAudioContext() {
    if (this.audioContextStarted) return;
    if (typeof window.Tone !== 'undefined' && window.Tone.context.state !== 'running') {
      try {
        await window.Tone.start();
        this.audioContextStarted = true;
        console.log('[ServoSound] AudioContext đã được kích hoạt');
      } catch (err) {
        // Chờ người dùng tương tác thêm
      }
    }
  }

  /**
   * Phát âm thanh servo mở van khi nhận donate
   * @param {number} tubeIndex Chỉ số ống (0..5)
   * @param {number} amount Số lượng cát
   */
  async play(tubeIndex = 0, amount = 50) {
    await this.ensureAudioContext();
    if (!this.isReady) {
      await this.init();
    }
    if (!this.synth) return;

    try {
      const Tone = window.Tone;
      const now = Tone.now();

      // Pitch biến thiên nhẹ theo ống và lượng cát
      const baseFreq = 220 + (tubeIndex * 45) + Math.min(amount * 0.5, 120);

      // Tiếng chốt mở "clack"
      this.clickSynth.triggerAttackRelease('C5', '32n', now);

      // Tiếng motor servo vặn van (whine kéo dài ~0.35s - 0.6s)
      const duration = Math.min(0.65, 0.3 + (amount / 200) * 0.3);
      this.synth.triggerAttackRelease(baseFreq, duration, now + 0.02);

      // Tiếng chốt đóng nhẹ khi kết thúc van
      this.clickSynth.triggerAttackRelease('A4', '32n', now + duration + 0.03);
    } catch (err) {
      console.warn('[ServoSound] Lỗi phát âm thanh:', err);
    }
  }
}
