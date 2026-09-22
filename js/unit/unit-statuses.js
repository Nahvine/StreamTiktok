/**
 * UNIT STATUSES SYSTEM
 * Quản lý các hiệu ứng trạng thái buff/debuff (thiêu đốt, chóng mặt, đóng băng, v.v.)
 */

const UnitStatuses = {
  // ==========================================================================
  // HỆ THỐNG TRẠNG THÁI BUFF / DEBUFF (STATUS EFFECTS)
  // ==========================================================================
  addStatus(status) {
    if (!status || !status.name) return;
    if (!this.statuses) this.statuses = new Map();
    const existing = this.statuses.get(status.name);
    if (existing) {
      existing.refresh(status.duration, status.options);
    } else {
      this.statuses.set(status.name, status);
      status.onApply();
    }
  },

  hasStatus(name) {
    return this.statuses ? this.statuses.has(name) : false;
  },

  getStatus(name) {
    return this.statuses ? this.statuses.get(name) : null;
  },

  removeStatus(name) {
    if (!this.statuses) return;
    const st = this.statuses.get(name);
    if (st) {
      st.onExpire();
      this.statuses.delete(name);
    }
  },

  clearStatuses() {
    if (!this.statuses) return;
    for (const st of this.statuses.values()) {
      st.onExpire();
    }
    this.statuses.clear();
  },

  updateStatuses(dt) {
    if (!this.statuses || this.statuses.size === 0) return;
    for (const [name, st] of this.statuses.entries()) {
      st.update(dt);
      if (st.isExpired) {
        this.statuses.delete(name);
      }
    }
  },

  drawStatuses(ctx) {
    if (!this.statuses || this.statuses.size === 0) return;
    for (const st of this.statuses.values()) {
      st.draw(ctx);
    }
  }
};

if (typeof window !== "undefined") window.UnitStatuses = UnitStatuses;
if (typeof global !== "undefined") global.UnitStatuses = UnitStatuses;
if (typeof module !== "undefined" && module.exports) module.exports = UnitStatuses;
if (typeof window !== "undefined" && window.Unit) Object.assign(window.Unit.prototype, UnitStatuses);
if (typeof global !== "undefined" && global.Unit) Object.assign(global.Unit.prototype, UnitStatuses);
