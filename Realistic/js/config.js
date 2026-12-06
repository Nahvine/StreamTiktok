/**
 * Cấu hình hệ thống Cối Cát Donate (Realistic)
 */

export const CONFIG = Object.freeze({
  // Mạng & Server
  WS_PORT: 8891,
  HTTP_PORT: 8890,

  // Định nghĩa 6 ống cát màu
  TUBES: [
    { index: 0, key: 'red', name: 'Đỏ', hex: '#ef4444', colorInt: 0xef4444, angleDeg: 0 },
    { index: 1, key: 'blue', name: 'Xanh dương', hex: '#3b82f6', colorInt: 0x3b82f6, angleDeg: 60 },
    { index: 2, key: 'amber', name: 'Vàng Amber', hex: '#f59e0b', colorInt: 0xf59e0b, angleDeg: 120 },
    { index: 3, key: 'emerald', name: 'Xanh Ngọc', hex: '#10b981', colorInt: 0x10b981, angleDeg: 180 },
    { index: 4, key: 'purple', name: 'Tím', hex: '#8b5cf6', colorInt: 0x8b5cf6, angleDeg: 240 },
    { index: 5, key: 'orange', name: 'Cam', hex: '#f97316', colorInt: 0xf97316, angleDeg: 300 }
  ],

  // Cấu hình hình học cối & mặt phẳng
  BOWL: {
    RADIUS: 2.2,
    HEIGHT: 1.0,
    BASE_SPEED: 0.6,       // Tốc độ góc nhàn rỗi (rad/s)
    MAX_SPEED: 5.0,        // Tốc độ góc tối đa khi donate dồn dập
    DECAY_RATE: 0.985      // Hệ số giảm chấn đưa tốc độ về lại baseSpeed
  },

  // Cấu hình vị trí 6 ống
  TUBE_GEOM: {
    DISTANCE_FROM_CENTER: 5.2, // Khoảng cách từ tâm cối tới miệng ống
    HEIGHT_Y: 4.2,             // Độ cao của ống so với sàn
    LENGTH: 2.8,               // Chiều dài ống
    RADIUS: 0.28,              // Bán kính ống
    TILT_ANGLE_RAD: 0.55       // Góc nghiêng chĩa xuống cối (~31 độ)
  },

  FLOOR: {
    RADIUS: 7.5
  },

  // Góc Camera cố định (chốt từ đầu, dùng xuyên suốt các giai đoạn)
  CAMERA: {
    FOV: 42,
    POSITION: { x: 0, y: 7.8, z: 10.5 },
    TARGET: { x: 0, y: 0.6, z: 0 }
  }
});
