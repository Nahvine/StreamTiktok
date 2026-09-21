/**
 * ============================================================================
 * STATUS EFFECT SYSTEM - BASE CLASS
 * Quản lý trạng thái buff / debuff của người chơi và thực thể trong game.
 * ============================================================================
 * Hỗ trợ mở rộng:
 * - Debuff: Thiêu đốt (Burn), Chóng mặt (Stun), Đóng băng (Freeze), Làm chậm (Slow), Độc tố (Poison)
 * - Buff: Hào quang khiên (Shield), Tăng tốc (Speed/Haste), Cuồng nộ (Berserk), Hồi phục (Regen)
 */

class StatusEffect {
  /**
   * @param {string} name - Định danh hiệu ứng (vd: 'burn', 'stun', 'freeze')
   * @param {string} label - Tên hiển thị tiếng Việt (vd: 'Thiêu Đốt')
   * @param {string} type - 'debuff' | 'buff'
   * @param {Unit} target - Thực thể chịu hiệu ứng
   * @param {Unit|null} source - Nguồn gây ra hiệu ứng (người tung chiêu)
   * @param {number} duration - Thời gian tồn tại tính bằng ms
   * @param {object} options - Cấu hình tùy chọn bổ sung
   */
  constructor(name, label, type, target, source = null, duration = 5000, options = {}) {
    this.name = name;
    this.label = label;
    this.type = type; // 'debuff' | 'buff'
    this.target = target;
    this.source = source;
    this.duration = duration;
    this.remaining = duration;
    this.isExpired = false;

    // Chu kỳ tick hiệu ứng (cho DoT / HoT)
    this.tickInterval = options.tickInterval || 1000;
    this.elapsedSinceLastTick = 0;
    this.totalTicks = 0;

    this.options = options;
    this.stacks = options.stacks || 1;
    this.maxStacks = options.maxStacks || 1;

    // Dữ liệu nội tại của hiệu ứng (hạt particle, pha dao động...)
    this.animPhase = Math.random() * Math.PI * 2;
  }

  // Gọi khi hiệu ứng vừa được gán lên mục tiêu
  onApply() {}

  // Cập nhật thời gian và kích hoạt tick theo chu kỳ
  update(dt) {
    if (this.isExpired) return;

    this.remaining -= dt;
    this.elapsedSinceLastTick += dt;
    this.animPhase += 0.05 * (dt / 16.66);

    while (this.elapsedSinceLastTick >= this.tickInterval && !this.isExpired) {
      this.elapsedSinceLastTick -= this.tickInterval;
      this.totalTicks++;
      this.onTick(this.tickInterval);
    }

    if (this.remaining <= 0) {
      this.remaining = 0;
      this.isExpired = true;
      this.onExpire();
    }
  }

  // Kích hoạt mỗi khi hết chu kỳ tickInterval (DoT, hồi máu...)
  onTick(tickDt) {}

  // Gọi khi hiệu ứng kết thúc hoặc bị thanh tẩy
  onExpire() {}

  // Làm mới thời gian hoặc cộng dồn khi bị dính lại hiệu ứng
  refresh(newDuration, newOptions = {}) {
    this.remaining = Math.max(this.remaining, newDuration);
    this.duration = Math.max(this.duration, newDuration);
    if (this.stacks < this.maxStacks) {
      this.stacks++;
    }
    if (newOptions.source) {
      this.source = newOptions.source;
    }
  }

  // Vẽ hiển thị hiệu ứng trên mục tiêu (Gọn, đẹp, 120 FPS mượt mà)
  draw(ctx) {}
}

if (typeof window !== "undefined") {
  window.StatusEffect = StatusEffect;
}
if (typeof global !== "undefined") {
  global.StatusEffect = StatusEffect;
}
