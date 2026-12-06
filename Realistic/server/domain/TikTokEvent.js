/**
 * Domain Events & Value Objects for Sand Mortar Stream
 */

const TUBE_DEFINITIONS = Object.freeze([
  { index: 0, key: 'red', name: 'Đỏ', hex: '#ef4444' },
  { index: 1, key: 'blue', name: 'Xanh dương', hex: '#3b82f6' },
  { index: 2, key: 'amber', name: 'Vàng Amber', hex: '#f59e0b' },
  { index: 3, key: 'emerald', name: 'Xanh Ngọc', hex: '#10b981' },
  { index: 4, key: 'purple', name: 'Tím', hex: '#8b5cf6' },
  { index: 5, key: 'orange', name: 'Cam', hex: '#f97316' }
]);

class UserDTO {
  constructor({ id, name, avatar = null }) {
    this.id = id;
    this.name = name;
    this.avatar = avatar;
  }

  static fromTikTokUser(user, defaultPrefix = 'viewer') {
    if (!user) {
      const fallbackId = `${defaultPrefix}_${Math.random().toString(36).substring(2, 8)}`;
      return new UserDTO({
        id: fallbackId,
        name: 'Người xem',
        avatar: null
      });
    }

    const userId = user.userId || user.uniqueId || user.secUid || user.id || user.displayId || `${defaultPrefix}_${Math.random().toString(36).substring(2, 8)}`;
    const userName = user.nickname || user.uniqueId || user.displayId || user.name || 'Người xem';
    const avatar = (
      user.profilePictureUrl ||
      user.avatarThumb?.urlList?.[0] ||
      user.avatarMedium?.urlList?.[0] ||
      user.avatarLarge?.urlList?.[0] ||
      null
    );

    return new UserDTO({
      id: String(userId),
      name: String(userName),
      avatar
    });
  }
}

class TikTokEventFactory {
  static createStatusEvent(connected, username, error = null, options = {}) {
    const payload = {
      type: 'status',
      connected: Boolean(connected),
      username: username || 'Chưa cấu hình'
    };
    if (error) payload.error = String(error);
    if (options.roomId) payload.roomId = options.roomId;
    return payload;
  }

  /**
   * Tạo sự kiện donate chuẩn hóa để xả vào cối cát
   */
  static createDonateEvent({ userDTO, tubeIndex, color, colorName, amount, giftName, diamonds = 1 }) {
    const tube = TUBE_DEFINITIONS[tubeIndex % TUBE_DEFINITIONS.length] || TUBE_DEFINITIONS[0];
    return {
      type: 'donate',
      timestamp: Date.now(),
      user: {
        id: userDTO.id,
        name: userDTO.name,
        avatar: userDTO.avatar
      },
      tubeIndex: tube.index,
      color: color || tube.hex,
      colorKey: tube.key,
      colorName: colorName || tube.name,
      amount: Math.max(10, Math.min(amount || 50, 1000)), // Số lượng hạt cát
      giftName: giftName || 'Quà tặng',
      diamonds: Number(diamonds) || 1
    };
  }

  /**
   * Map từ quà TikTok sang thông tin ống và lượng cát
   */
  static mapGiftToDonate(userDTO, giftData) {
    const giftName = giftData.giftDetails?.giftName || giftData.gift?.name || giftData.giftName || 'Rose';
    const diamonds = Number(giftData.diamondCount) || Number(giftData.diamonds) || 1;
    const repeatCount = Number(giftData.repeatCount) || 1;
    const totalDiamonds = diamonds * repeatCount;

    // Chọn ống dựa trên diamond value hoặc hash tên quà
    let tubeIndex = 0;
    if (totalDiamonds >= 500) {
      tubeIndex = 5; // Cam
    } else if (totalDiamonds >= 100) {
      tubeIndex = 4; // Tím
    } else if (totalDiamonds >= 30) {
      tubeIndex = 3; // Lục
    } else if (totalDiamonds >= 10) {
      tubeIndex = 2; // Vàng
    } else if (totalDiamonds >= 2) {
      tubeIndex = 1; // Xanh dương
    } else {
      tubeIndex = 0; // Đỏ
    }

    // Lượng cát tăng theo giá trị quà (tối thiểu 30 hạt, tối đa 800 hạt/đợt)
    const sandAmount = Math.min(800, 30 + Math.floor(Math.sqrt(totalDiamonds) * 20));

    return TikTokEventFactory.createDonateEvent({
      userDTO,
      tubeIndex,
      amount: sandAmount,
      giftName: `${giftName}${repeatCount > 1 ? ` x${repeatCount}` : ''}`,
      diamonds: totalDiamonds
    });
  }
}

module.exports = {
  TUBE_DEFINITIONS,
  UserDTO,
  TikTokEventFactory
};
