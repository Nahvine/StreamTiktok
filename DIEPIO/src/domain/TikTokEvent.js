/**
 * Domain Events & Value Objects for TikTok Stream
 */

class UserDTO {
  /**
   * @param {Object} params
   * @param {string} params.id
   * @param {string} params.name
   * @param {string|null} [params.avatar]
   */
  constructor({ id, name, avatar = null }) {
    this.id = id;
    this.name = name;
    this.avatar = avatar;
  }

  static fromTikTokUser(user, defaultPrefix = 'user') {
    if (!user) {
      const fallbackId = `${defaultPrefix}_${Math.random().toString(36).substring(2, 8)}`;
      return new UserDTO({
        id: fallbackId,
        name: 'Viewer',
        avatar: null
      });
    }

    const userId = user.userId || user.uniqueId || user.secUid || user.id || user.displayId || `${defaultPrefix}_${Math.random().toString(36).substring(2, 8)}`;
    const userName = user.nickname || user.uniqueId || user.displayId || user.name || 'Viewer';
    const avatar = UserDTO.extractAvatar(user);

    return new UserDTO({
      id: String(userId),
      name: String(userName),
      avatar
    });
  }

  static extractAvatar(user) {
    if (!user) return null;
    return (
      user.profilePictureUrl ||
      user.avatarThumb?.urlList?.[0] ||
      user.avatarMedium?.urlList?.[0] ||
      user.avatarLarge?.urlList?.[0] ||
      user.avatarThumb?.urlListList?.[0] ||
      user.profilePicture?.urlListList?.[0] ||
      null
    );
  }
}

class TikTokEventFactory {
  static createStatusEvent(connected, username, error = null, options = {}) {
    const payload = {
      type: 'status',
      connected: Boolean(connected),
      username: username || 'Not configured'
    };
    if (error) {
      payload.error = String(error);
    }
    if (options.roomId) {
      payload.roomId = options.roomId;
    }
    if (options.streamEnded) {
      payload.streamEnded = true;
    }
    return payload;
  }

  static createChatEvent(userDTO, text) {
    return {
      type: 'comment',
      user: {
        id: userDTO.id,
        name: userDTO.name,
        avatar: userDTO.avatar
      },
      text: String(text || '')
    };
  }

  static createLikeEvent(userDTO, count, total) {
    return {
      type: 'like',
      user: {
        id: userDTO.id,
        name: userDTO.name,
        avatar: userDTO.avatar
      },
      count: Number(count) || 1,
      totalLikes: Number(total) || Number(count) || 1
    };
  }

  static createGiftEvent(userDTO, giftName, diamondCount, repeatCount = 1) {
    return {
      type: 'gift',
      user: {
        id: userDTO.id,
        name: userDTO.name,
        avatar: userDTO.avatar
      },
      giftName: String(giftName || 'Gift'),
      diamondCount: Number(diamondCount) || 1,
      repeatCount: Number(repeatCount) || 1
    };
  }

  static createShareEvent(userDTO) {
    return {
      type: 'share',
      user: {
        id: userDTO.id,
        name: userDTO.name,
        avatar: userDTO.avatar
      }
    };
  }

  static createFollowEvent(userDTO) {
    return {
      type: 'follow',
      user: {
        id: userDTO.id,
        name: userDTO.name,
        avatar: userDTO.avatar
      }
    };
  }
}

module.exports = {
  UserDTO,
  TikTokEventFactory
};
