/**
 * Quản lý phát âm thanh: Chỉ tồn tại 2 âm thanh chiến đấu duy nhất:
 * 1. Âm thanh nhận sát thương (Damage/Hit)
 * 2. Âm thanh hai vũ khí chém va vào nhau (Clash/Keng)
 */
class SoundManager {
    constructor() {
        this.ctx = null;
        this.audioBuffers = {};
        this.setupUserInteractionUnlock();
        this.loadSoundFiles();
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    /**
     * Tự động mở khóa âm thanh ngay khi người dùng chạm hoặc click bất cứ đâu trên trang
     */
    setupUserInteractionUnlock() {
        if (typeof window === 'undefined') return;
        const unlock = () => {
            this.init();
            if (this.ctx && this.ctx.state === 'running') {
                ['click', 'touchstart', 'keydown', 'mousedown'].forEach(ev => {
                    window.removeEventListener(ev, unlock, true);
                });
            }
        };
        ['click', 'touchstart', 'keydown', 'mousedown'].forEach(ev => {
            window.addEventListener(ev, unlock, { capture: true, passive: true });
        });
    }

    /**
     * Nạp toàn bộ file âm thanh từ thư mục assets/sounds/
     */
    async loadSoundFiles() {
        const soundList = [
            'fire_sword_hit', 'fire_sword_clash',
            'ice_sword_hit', 'ice_sword_clash',
            'leaf_fan_hit', 'leaf_fan_clash',
            'brush_pen_hit', 'brush_pen_clash', 'rune_hit',
            'scroll_tome_hit', 'scroll_tome_clash',
            'stick_hit', 'stick_clash'
        ];

        soundList.forEach(name => {
            fetch(`assets/sounds/${name}.wav?v=3`)
                .then(res => res.arrayBuffer())
                .then(buf => {
                    this.init();
                    if (this.ctx) {
                        return this.ctx.decodeAudioData(buf);
                    }
                })
                .then(audioBuffer => {
                    if (audioBuffer) {
                        this.audioBuffers[name] = audioBuffer;
                    }
                })
                .catch(() => {});
        });
    }

    /**
     * Phát file âm thanh theo tên buffer, tự động fallback âm thanh tạo bằng code Web Audio API
     */
    playSound(name, volume = 0.32, enabled = true) {
        if (!enabled) return;
        this.init();
        if (!this.ctx) return;

        const buffer = this.audioBuffers[name];
        if (buffer) {
            try {
                const src = this.ctx.createBufferSource();
                const gain = this.ctx.createGain();
                src.buffer = buffer;
                gain.gain.setValueAtTime(volume, this.ctx.currentTime);
                src.connect(gain);
                gain.connect(this.ctx.destination);
                src.start();
                return;
            } catch (e) {}
        }

        // Fallback tức thì nếu file .wav đang nạp hoặc chưa kịp tải
        if (name.includes('clash')) {
            this.playSwordClash(enabled);
        } else {
            this.playHitSynth(enabled);
        }
    }

    /**
     * ÂM THANH 1: NHẬN SÁT THƯƠNG / ĐÁNH TRÚNG NGƯỜI (DAMAGE HIT)
     */
    playWeaponHit(weaponType = 'fire_sword', enabled = true) {
        const soundKey = `${weaponType}_hit`;
        this.playSound(soundKey, 0.35, enabled);
    }

    /**
     * ÂM THANH 2: HAI VŨ KHÍ CHÉM VA VÀO NHAU (WEAPON CLASH)
     */
    playWeaponClash(weaponTypeA = 'fire_sword', weaponTypeB = 'fire_sword', enabled = true) {
        const priority = ['fire_sword', 'ice_sword', 'scroll_tome', 'brush_pen', 'leaf_fan', 'stick'];
        const chosen = priority.find(w => w === weaponTypeA || w === weaponTypeB) || weaponTypeA;
        const soundKey = `${chosen}_clash`;
        this.playSound(soundKey, 0.38, enabled);
    }

    /**
     * Bộ tự tạo âm thanh nhận sát thương sắc nét, đanh gọn (Hit Synth Fallback)
     */
    playHitSynth(enabled = true) {
        if (!enabled) return;
        try {
            this.init();
            if (!this.ctx) return;

            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(380, now);
            osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);

            gain.gain.setValueAtTime(0.22, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now);
            osc.stop(now + 0.13);
        } catch (e) {}
    }

    /**
     * Âm thanh bắn đạn ma pháp Arcane (Sweep vút)
     */
    playArcaneShoot(enabled = true) {
        if (!enabled) return;
        try {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, now);
            osc.frequency.exponentialRampToValueAtTime(260, now + 0.16);

            gain.gain.setValueAtTime(0.25, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.16);
        } catch (e) {}
    }

    /**
     * Âm thanh sóng âm bùng nổ (Sonic Boom chấn động)
     */
    playSonicBlast(enabled = true) {
        if (!enabled) return;
        try {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(180, now);
            osc.frequency.exponentialRampToValueAtTime(45, now + 0.28);

            gain.gain.setValueAtTime(0.38, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.28);
        } catch (e) {}
    }

    /**
     * Âm thanh Búa Chiến nện: Tiếng "BÙM" trầm nặng đục kết hợp đuôi "keng" đanh kim loại
     */
    playHammerSmash(enabled = true, smashStrength = 1.0) {
        if (!enabled) return;
        try {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;

            // 1. Tiếng "BÙM" trầm nặng đục (Punch Sub-bass)
            const subOsc = this.ctx.createOscillator();
            const subGain = this.ctx.createGain();
            subOsc.type = 'triangle';
            subOsc.frequency.setValueAtTime(145, now);
            subOsc.frequency.exponentialRampToValueAtTime(32, now + 0.35);

            subGain.gain.setValueAtTime(0.55 * Math.min(1.4, smashStrength), now);
            subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

            subOsc.connect(subGain);
            subGain.connect(this.ctx.destination);
            subOsc.start(now);
            subOsc.stop(now + 0.40);

            // 2. Tiếng nén va chạm vật lý (Thud impact)
            const thudOsc = this.ctx.createOscillator();
            const thudGain = this.ctx.createGain();
            thudOsc.type = 'sine';
            thudOsc.frequency.setValueAtTime(260, now);
            thudOsc.frequency.exponentialRampToValueAtTime(60, now + 0.15);

            thudGain.gain.setValueAtTime(0.40, now);
            thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

            thudOsc.connect(thudGain);
            thudGain.connect(this.ctx.destination);
            thudOsc.start(now);
            thudOsc.stop(now + 0.20);

            // 3. Đuôi "keng" kim loại ngân ngắn đanh thép (Metallic ring)
            const metalOsc = this.ctx.createOscillator();
            const metalGain = this.ctx.createGain();
            metalOsc.type = 'sine';
            metalOsc.frequency.setValueAtTime(820, now + 0.02);
            metalOsc.frequency.exponentialRampToValueAtTime(680, now + 0.26);

            metalGain.gain.setValueAtTime(0.0001, now);
            metalGain.gain.setValueAtTime(0.24 * Math.min(1.3, smashStrength), now + 0.02);
            metalGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

            metalOsc.connect(metalGain);
            metalGain.connect(this.ctx.destination);
            metalOsc.start(now + 0.02);
            metalOsc.stop(now + 0.30);
        } catch (e) {}
    }

    /**
     * Âm thanh đốt cháy xèo xèo của Tia Laser (Sci-fi high-energy sizzle)
     */
    playLaserSizzle(enabled = true) {
        if (!enabled) return;
        const nowMs = performance.now();
        if (this._lastLaserSound && nowMs - this._lastLaserSound < 85) return;
        this._lastLaserSound = nowMs;
        try {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(440 + Math.random() * 90, now);
            osc.frequency.exponentialRampToValueAtTime(160, now + 0.08);

            gain.gain.setValueAtTime(0.07, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.setValueAtTime(750, now);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.09);
        } catch (e) {}
    }

    /**
     * Âm thanh tách phân thân (Phased ethereal split whoosh)
     */
    playCloneSplit(enabled = true) {
        if (!enabled) return;
        try {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(320, now);
            osc.frequency.exponentialRampToValueAtTime(740, now + 0.16);

            gain.gain.setValueAtTime(0.09, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.23);

            const osc2 = this.ctx.createOscillator();
            const gain2 = this.ctx.createGain();
            osc2.type = 'triangle';
            osc2.frequency.setValueAtTime(540, now);
            osc2.frequency.exponentialRampToValueAtTime(960, now + 0.18);
            gain2.gain.setValueAtTime(0.045, now);
            gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
            osc2.connect(gain2);
            gain2.connect(this.ctx.destination);
            osc2.start(now);
            osc2.stop(now + 0.22);
        } catch (e) {}
    }

    /**
     * Âm thanh phân thân va chạm / nảy đánh trúng địch (Ethereal phantom impact)
     */
    playCloneHit(enabled = true) {
        if (!enabled) return;
        try {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(420, now);
            osc.frequency.exponentialRampToValueAtTime(140, now + 0.1);
            gain.gain.setValueAtTime(0.16, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.11);
        } catch (e) {}
    }

    /**
     * Âm thanh các hạt sáng gom về nhập thể ngân vang (Harmonic recall chimes)
     */
    playCloneRecall(enabled = true) {
        if (!enabled) return;
        try {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            [660, 880, 1320].forEach((freq, idx) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.035);
                gain.gain.setValueAtTime(0.06, now + idx * 0.035);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28 + idx * 0.05);
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(now + idx * 0.035);
                osc.stop(now + 0.35 + idx * 0.05);
            });
        } catch (e) {}
    }

    /**
     * Âm thanh Nghịch Trọng Lực: Tiếng quét tần số không gian đảo chiều (Cosmic gravity flip sweep)
     */
    playGravityInvert(enabled = true) {
        if (!enabled) return;
        try {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;

            // 1. Âm quét tần số tăng dần vút lên trần (Reverse gravity upward sweep)
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(180, now);
            osc.frequency.exponentialRampToValueAtTime(760, now + 0.22);
            gain.gain.setValueAtTime(0.18, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.27);

            // 2. Sóng hài ma ảo tạo cảm giác lực phản trường (Harmonic gravity wave)
            const osc2 = this.ctx.createOscillator();
            const gain2 = this.ctx.createGain();
            osc2.type = 'triangle';
            osc2.frequency.setValueAtTime(360, now);
            osc2.frequency.exponentialRampToValueAtTime(1120, now + 0.25);
            gain2.gain.setValueAtTime(0.08, now);
            gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

            osc2.connect(gain2);
            gain2.connect(this.ctx.destination);
            osc2.start(now);
            osc2.stop(now + 0.27);
        } catch (e) {}
    }

    /**
     * Âm thanh Va Đập Trần (Wall Slam): Tiếng đập nứt trần khi bị nghịch trọng lực phóng lên
     */
    playCeilingSlam(enabled = true) {
        if (!enabled) return;
        try {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(320, now);
            osc.frequency.exponentialRampToValueAtTime(85, now + 0.14);

            gain.gain.setValueAtTime(0.22, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.17);
        } catch (e) {}
    }

    /**
     * Âm thanh Cú Rơi Thịch Thiên Thạch (Meteor Drop / Floor Impact): Chấn động nổ sàn
     */
    playGravityMeteorImpact(enabled = true) {
        if (!enabled) return;
        try {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;

            // 1. Tiếng bass trầm rung sàn (Sub-bass rumble)
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(140, now);
            osc.frequency.exponentialRampToValueAtTime(30, now + 0.28);

            gain.gain.setValueAtTime(0.35, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.31);

            // 2. Tiếng nổ bề mặt đanh chắc (Impact slap)
            const osc2 = this.ctx.createOscillator();
            const gain2 = this.ctx.createGain();
            osc2.type = 'triangle';
            osc2.frequency.setValueAtTime(240, now);
            osc2.frequency.exponentialRampToValueAtTime(45, now + 0.15);

            gain2.gain.setValueAtTime(0.25, now);
            gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

            osc2.connect(gain2);
            gain2.connect(this.ctx.destination);
            osc2.start(now);
            osc2.stop(now + 0.17);
        } catch (e) {}
    }

    /**
     * Âm thanh Rơi Thịch: Tiếng "Thịch" dứt khoát khi trọng lực hồi lại và kéo bóng rơi xuống
     */
    playGravityThud(enabled = true) {
        if (!enabled) return;
        try {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(160, now);
            osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);

            gain.gain.setValueAtTime(0.25, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.19);
        } catch (e) {}
    }

    beep(freq, enabled = true) {
        // Gom toàn bộ về âm nhận damage chuẩn
        this.playHitSynth(enabled);
    }

    /**
     * Âm thanh hai thanh kiếm chạm nhau "Keng" thanh thoát, êm tai, không chói gắt
     */
    playSwordClash(enabled = true) {
        if (!enabled) return;
        try {
            this.init();
            if (!this.ctx) return;

            const now = this.ctx.currentTime;

            // Bộ lọc dải thông (Bandpass) để tạo âm vang kim loại sáng nhưng ấm, cắt bỏ tần số quá cao chói tai
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(2400, now);
            filter.Q.setValueAtTime(3.5, now);

            const masterGain = this.ctx.createGain();
            masterGain.gain.setValueAtTime(0.18, now);
            masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

            filter.connect(masterGain);
            masterGain.connect(this.ctx.destination);

            // 3 sóng hài kim loại tự nhiên (Tần số hài mô phỏng lưỡi kiếm va chạm)
            // 980Hz (nốt Si trầm ấm), 1960Hz (nốt cao sáng), 2940Hz (độ ngân "Keng")
            const freqs = [980, 1960, 2940];
            const gains = [0.15, 0.10, 0.06];

            freqs.forEach((f, idx) => {
                const osc = this.ctx.createOscillator();
                const g = this.ctx.createGain();

                osc.type = 'sine';
                // Dao động nhẹ tần số tạo hiệu ứng rung kim loại va đập
                osc.frequency.setValueAtTime(f + (Math.random() - 0.5) * 40, now);
                osc.frequency.exponentialRampToValueAtTime(f * 0.98, now + 0.35);

                g.gain.setValueAtTime(gains[idx], now);
                g.gain.exponentialRampToValueAtTime(0.0001, now + (0.2 + idx * 0.08));

                osc.connect(g);
                g.connect(filter);

                osc.start(now);
                osc.stop(now + 0.4);
            });
        } catch (e) {
            // Audio context fallback
        }
    }

    /**
     * Âm thanh xiên kiếm (Thrust / Pierce Whoosh) sắc nhọn, gãy gọn, đã tai
     */
    playThrust(enabled = true) {
        if (!enabled) return;
        try {
            this.init();
            if (!this.ctx) return;

            const now = this.ctx.currentTime;

            // 1. Tiếng rít xé gió khi đâm xiên (Noise filter swoop)
            const bufferSize = this.ctx.sampleRate * 0.12;
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            const noise = this.ctx.createBufferSource();
            noise.buffer = buffer;

            const noiseFilter = this.ctx.createBiquadFilter();
            noiseFilter.type = 'bandpass';
            noiseFilter.frequency.setValueAtTime(800, now);
            noiseFilter.frequency.exponentialRampToValueAtTime(3200, now + 0.05);
            noiseFilter.frequency.exponentialRampToValueAtTime(600, now + 0.12);
            noiseFilter.Q.setValueAtTime(2.0, now);

            const noiseGain = this.ctx.createGain();
            noiseGain.gain.setValueAtTime(0.12, now);
            noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

            noise.connect(noiseFilter);
            noiseFilter.connect(noiseGain);
            noiseGain.connect(this.ctx.destination);
            noise.start(now);

            // 2. Tiếng lưỡi kiếm băng buốt nhọn (Tone pierce)
            const osc = this.ctx.createOscillator();
            const toneGain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(520, now);
            osc.frequency.exponentialRampToValueAtTime(1400, now + 0.04);
            osc.frequency.exponentialRampToValueAtTime(300, now + 0.12);

            toneGain.gain.setValueAtTime(0.14, now);
            toneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

            osc.connect(toneGain);
            toneGain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.13);
        } catch (e) {
            // Audio context fallback
        }
    }

    /**
     * Âm thanh lá lướt, xào xạc thanh thoát nhẹ nhàng kèm chuông gió
     */
    playLeafBurst(enabled = true) {
        if (!enabled) return;
        try {
            this.init();
            if (!this.ctx) return;

            const now = this.ctx.currentTime;

            // 1. Tiếng xào xạc lá rơi nhẹ (Pink noise burst)
            const bufferSize = Math.floor(this.ctx.sampleRate * 0.18);
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            let b0 = 0, b1 = 0, b2 = 0;
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                data[i] = (b0 + b1 + b2) * 0.4;
            }

            const noise = this.ctx.createBufferSource();
            noise.buffer = buffer;

            const noiseFilter = this.ctx.createBiquadFilter();
            noiseFilter.type = 'bandpass';
            noiseFilter.frequency.setValueAtTime(1600, now);
            noiseFilter.frequency.exponentialRampToValueAtTime(3200, now + 0.18);
            noiseFilter.Q.setValueAtTime(1.8, now);

            const noiseGain = this.ctx.createGain();
            noiseGain.gain.setValueAtTime(0.09, now);
            noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

            noise.connect(noiseFilter);
            noiseFilter.connect(noiseGain);
            noiseGain.connect(this.ctx.destination);
            noise.start(now);

            // 2. Tiếng chimes / chuông nắng lấp lánh (Sparkle chime)
            [1200, 1600, 2400].forEach((freq, idx) => {
                const osc = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.02);
                g.gain.setValueAtTime(0.06, now + idx * 0.02);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.25 + idx * 0.04);
                osc.connect(g);
                g.connect(this.ctx.destination);
                osc.start(now + idx * 0.02);
                osc.stop(now + 0.35);
            });
        } catch (e) {
            // Audio fallback
        }
    }
}

export const soundManager = new SoundManager();
