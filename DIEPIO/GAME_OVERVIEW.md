# TIKTOK LIVE WARFARE — TỔNG QUAN TOÀN CẢNH DỰ ÁN

## 1. Giới Thiệu Dự Án
**TikTok Live Warfare** là tựa game chiến thuật đấu trường trực tiếp (Interactive Live Stream Warfare) lấy cảm hứng từ phong cách gameplay kinh điển của **Diep.io** kết hợp với cơ chế **Tương tác trực tiếp từ luồng Livestream TikTok** theo thời gian thực (Realtime TikTok Events).

Game cho phép hàng nghìn khán giả xem livestream tham gia trực tiếp vào 2 phe chiến tuyến:
- 🔵 **Đội Xanh (Blue Team - Azure Vanguard)**
- 🔴 **Đội Đỏ (Red Team - Crimson Legion)**

Mỗi khán giả khi tham gia sẽ sở hữu một **Tướng Mecha** mang chính Avatar và Tên tài khoản TikTok của họ, cùng chiến đấu, thăng cấp, tiến hóa nghề nghiệp và sử dụng các quà tặng livestream để xoay chuyển cục diện trận đấu.

---

## 2. Kiến Trúc & Công Nghệ Cốt Lõi
- **Frontend / Engine**: HTML5 Canvas 2D Native, Vanilla JavaScript (ES6+), Vanilla CSS (Glassmorphism WinUI 3 / Material 3).
- **Backend / Bridge**: Node.js WebSocket Bridge (`bridge.js`) nhận webhook/sự kiện từ phần mềm livestream (TikFinity, TikTokLiveConnector, AutoHotkey, hoặc phím tắt mô phỏng).
- **Nguyên lý hiệu năng**:
  - **Zero-Allocation Render Loop**: Không cấp phát mảng hoặc đối tượng rác trong frame vẽ, giữ vững 60 FPS mượt mà ngay cả khi có hàng trăm nhân vật và đạn pháo.
  - **Spatial Partitioning Grid**: Tối ưu va chạm đạn pháo và quái vật Diep.io theo lưới không gian.
  - **Procedural Avatar Cache**: Bộ đệm avatar đa tầng kết hợp ảnh thực tế và huy hiệu vector thủ tục.

---

## 3. Luật Chơi & Cơ Chế Tương Tác Trực Tiếp

### 3.1. Tương Tác Qua Thao Tác Livestream
| Hành Động Trên TikTok | Phím Tắt Mô Phỏng | Hiệu Ứng Trong Game |
| :--- | :--- | :--- |
| **Viewer vào xem / Thả Tim lần đầu** | Phím `1` (Xanh) / `2` (Đỏ) | Triệu hồi Tướng Mecha của người xem vào sân đấu. |
| **Thả Tim (Spam Likes)** | Phím `Q` (Xanh) / `P` (Đỏ) | Tướng bắn đạn pháo chiến đấu, nảy hiệu ứng trái tim 3D Glassmorphic trên đầu. **Tích lũy 100 Likes** tự kích hoạt Donut Laser! |
| **Bình luận `up`, `down`, `left`, `right`** | Chat lệnh di chuyển | Tướng bồng bềnh lướt di chuyển theo quán tính Diep.io. |
| **Bình luận `shield` / `khien`** | Chat lệnh khiên | Đếm 100 comment "Shield" toàn đội để kích hoạt Khiên Aegis (+1,200 Shield, +800 Heal). |
| **Bình luận `1` đến `5`** | Chọn nghề nghiệp | Tiến hóa thành 1 trong 5 nhánh Class chuyên biệt (khi đạt Cấp 3). |
| **Chia sẻ Livestream (Share Live)** | Phím `E` (Xanh) / `O` (Đỏ) | Kích hoạt Money Gun — rải thảm 5 quả bom chùm nổ liên hoàn. |

### 3.2. Hệ Thống 5 Nhánh Class Nghề Nghiệp (Evolutions)
Khi tướng đạt Cấp 3 trở lên, người xem có thể bình luận để chọn class:
1. 🛡️ **Tanker (`1` / `tank` / `do don`)**: Tăng 75% máu, giảm 35% sát thương nhận vào, nòng pháo bọc thép kiên cố.
2. 🎯 **Sniper (`2` / `sniper` / `ban tia`)**: Sát thương tăng gấp 2.2 lần, nòng súng thon dài, tầm bắn siêu xa.
3. 💚 **Support (`3` / `sp` / `support`)**: Tạo khiên năng lượng +1,000 HP, vòng hào quang chữa lành xanh lục cho đồng đội.
4. 💥 **Destroyer (`4` / `cannon` / `dai bac`)**: Đại bác công phá cực mạnh gấp 2.75 lần, đạn đại bác khổng lồ.
5. ⚡ **Twin (`5` / `twin` / `xadan`)**: 2 nòng súng song song xả đạn tốc độ gấp đôi.

---

## 4. Hệ Thống Quà Tặng Tác Chiến (Tactical Gifts)
Các món quà của người xem gửi lên luồng live sẽ kích hoạt các kỹ năng chiến trường đặc biệt:

| Quà Tặng | Phân Hạng | Tác Dụng Chiến Lược |
| :--- | :---: | :--- |
| 🌹 **Rose (Hoa Hồng - 1 Xu)** | **Tier D** | **Tháp Pháo Phòng Thủ (Twin Sentry Turret)**: Tháp pháo 2 nòng cố định tự động quay nòng khóa bắn mục tiêu trong 6.5s (48 DMG/viên). |
| 🛰️ **Donut (30 Xu / 100 Likes)** | **Tier D** | **Laser Vệ Tinh Vũ Trụ (Donut Orbital Pulse)**: Cột laser từ không gian quét dọc bản đồ thiêu rụi đội hình địch (650 Flat DMG). |
| 🧴 **Perfume (Nước Hoa - 20 Xu)** | **Tier C** | **Bầy Bay (Flying Swarm)**: Triệu hồi 16 sinh vật bay lượn sóng bu kín cắn rỉa kẻ địch; dọn quái vật Diep.io hiệu quả. *(Hỗ trợ alias: Finger Heart)* |
| 🫶 **Hand Heart (Tim Tay - 100 Xu)** | **Tier B** | **Triệu Hồi Quân Đoàn Tinh Nhuệ (Clone Army)**: Diễn biến 5 giai đoạn xịn xò triệu hồi 8 lính phân thân với 3 binh chủng (Chỉ huy cờ hiệu, Tay giáo, Thiết giáp) lao vào giáp lá cà. *(Hỗ trợ alias: Divine Fingers)* |
| 🕶️ **Sunglasses (Kính Râm - 199 Xu)** | **Tier B** | **Sóng Xung Kích Đập Đất (Ground Slam)**: Nhấc mình nhún nhảy tụ khí rồi nện sầm xuống đất, chớp bụi hình vương miện 14 gai bung 360°, rung chấn giật đất, hất tung ngã ngửa kèm choáng 0.8s. |
| 🐶 **Corgi (299 Xu)** | **Tier B** | **Phun Lửa + Vũng Cháy (Flame Breath)**: Khè luồng lửa hình nón 540px quét rực rỡ gây choáng nhẹ ngắt chiêu, để lại 4-6 vũng cháy âm ỉ tồn tại 3.5s thiêu đốt DoT và làm chậm 15%. |
| 🚀 **Rose Missile Barrage** | **Tier A** | **Mưa Tên Lửa Tầm Nhiệt**: Loạt 4 tên lửa tầm nhiệt bám đuổi phát nổ hủy diệt. |
| 💣 **Money Gun (Share Live)** | **Tier A+** | **Bom Chùm Trải Thảm (Cluster Bomb)**: Rải 5 quả bom nổ dây chuyền diện rộng. |
| 📿 **Team Bracelet (Vòng Tay)** | **Tier S** | **Crescent Blade Wave**: Chém ra nhát kiếm khí khổng lồ sải cánh 300px quét sạch bầy dơi và gây sát thương diện rộng. |
| 👑 **TikTok Universe** | **Tier S+** | **Siêu Nuke Tận Thế (Mega Nuke)**: Quả cầu nhiệt hạch hủy diệt toàn bộ chiến trường. |

> 📖 **Lập trình viên / AI Developer**: Khi mở rộng hoặc thêm skill mới, bắt buộc tham khảo và tuân theo quy chuẩn kiến trúc và hiệu năng tại [SKILLS_GUIDE.md](file:///Users/vanh/Documents/TikTokStream/SKILLS_GUIDE.md).

---

## 5. Hệ Thống Cấp Độ 1-100 & 7 Mốc Ngoại Trang Công Nghệ

### 5.1. Quy Chuẩn Kích Thước Nghiêm Ngặt
- **Tướng thường**: Kích thước cố định chuẩn mực $R = 26\text{px}$ xuyên suốt cấp 1 đến 99 (ở cấp 100 tối thượng chỉ nhích nhẹ lên $28\text{px}$ để tạo độ đầm chắc). **Tuyệt đối không phình to**.
- **Titan Boss**: Giữ kích thước khổng lồ độc quyền $R = 54\text{px}$ (to gấp đôi tướng thường).

### 5.2. Các Mốc Ngoại Trang Modular (15 / 30 / 45 / 60 / 75 / 90 / 100)
- **1 – 14 (Tân Binh)**: Thân tròn chuẩn mực, 1 nòng súng tiêu chuẩn.
- **15 – 29 (Tiên Phong)**: + 2 Miếng **ốp giáp hông** titan vát cạnh góc $30^\circ$ + Nòng giảm giật 2 rãnh.
- **30 – 44 (Chiến Binh)**: + **Ống xả phản lực đôi** (Dual Thrusters) phun tia plasma xanh neon + Vòng viền bạc kép quanh buồng lái.
- **45 – 59 (Chỉ Huy)**: + **1 Vệ tinh Drone Bit** hình thoi xoay quanh thân + Vòng radar kỹ thuật số đứt đoạn (Tech Ring).
- **60 – 74 (Tinh Anh)**: + **2 Vệ tinh Drone Bits** bay đối xứng $180^\circ$ + Bộ **giáp vai 4 hướng** (Angular Pauldrons).
- **75 – 89 (Huyền Thoại)**: + **3 Vệ tinh Drone Bits** bay theo hình tam giác đều + **Lõi năng lượng ngực** phát sáng nhịp thở.
- **90 – 99 (Thần Thoại)**: + 3 Drone được kết nối bằng **3 sợi laser năng lượng cực mỏng** tạo kết giới tam giác + **Vương miện Cyber góc cạnh 3 đỉnh** trên đầu.
- **100 MAX (Tối Thượng)**: + **4 Vệ tinh Drone Bits** tạo ma trận vuông bảo vệ + **Hào quang Astral vàng kim** mỏng nhẹ + **Ngôi sao vàng 5 cánh Tối Thượng** (Apex Crest) trên tên nhân vật.

---

## 6. Kinh Tế Kinh Nghiệm (XP) & Luật Hỗ Trợ (Assist)
- **Đường cong kinh nghiệm**: $\text{xpNeeded}(L) = 120 + L \times 30 + \lfloor L^{2.15} \times 5 \rfloor$. Cấp cao đòi hỏi nỗ lực chiến đấu và sinh tồn thực sự; Cấp 100 là ngưỡng thử thách tột đỉnh.
- **Phân bổ khi hạ gục tướng**:
  - **Kẻ kết liễu (Killer)**: Nhận **40%** XP.
  - **Tiêu hao tự nhiên (Sink)**: **20%** XP tự động tiêu biến để chống lạm phát.
  - **Người hỗ trợ (Assister - gây $\ge 5\%$ máu trong 8s)**:
    - 0 người hỗ trợ: 0%
    - 1 người hỗ trợ: Nhận **20%** XP.
    - 2 người hỗ trợ: Chia đều quỹ **30%** (mỗi người nhận **15%**).
    - $\ge 3$ người hỗ trợ: Chia đều quỹ tối đa **40%**.

---

## 7. Cấu Trúc Thư Mục Dự Án (Kiến Trúc Modular)

Hệ thống mã nguồn được tổ chức module hóa cao cấp theo từng phân hệ chức năng:

```
TikTokStream/
├── index.html                 # Màn hình livestream chính (tối giản, ~300 dòng)
├── test.html                  # Bàn thí nghiệm Workbench Studio (/test, ~700 dòng)
├── keybinds.config.js         # Cấu hình phím bấm, chỉ số cân bằng, gifts, level
├── bridge.js                  # WebSocket bridge kết nối TikTok Live API thật
├── css/
│   ├── style.css              # Giao diện thi đấu chính, HUD, mecha visual
│   └── workbench.css          # Giao diện Test Studio, Streamer Dock, Popovers
├── js/
│   ├── audio.js               # SoundEngine âm thanh Web Audio API
│   ├── avatars.js             # Quản lý avatar người xem & fallback huy hiệu
│   ├── particles.js           # FX hạt, sóng xung kích, nổ, vệt sáng, số nhảy
│   ├── game.js                # Game Engine chính (Loop, Collision, Bots, HUD)
│   ├── ui-init.js             # Event listener, modal cài đặt, TikTok connect
│   ├── core/                  # Thực thể cốt lõi
│   │   ├── bullet.js          # Đạn pháo cơ bản (Bullet)
│   │   ├── unit.js            # Tướng Mecha, 5 Class, 7-Tier Cosmetics (Unit)
│   │   └── polygon.js         # Khối tài nguyên Diep.io & Alpha Pentagon (PolygonShape)
│   ├── gifts/                 # Quà tặng tác chiến công phá
│   │   ├── rocket.js          # Tên lửa tầm nhiệt bám đuổi (Rocket)
│   │   ├── laser-beam.js      # Laser vệ tinh không gian quét dọc (LaserBeam)
│   │   ├── cluster-bomb.js    # Bom chùm rải thảm 5 quả nổ dây chuyền (ClusterBomb)
│   │   └── mega-nuke.js       # Siêu bom hạt nhân nhiệt hạch (MegaNuke)
│   ├── skills/                # Kỹ năng triệu hồi & cơ chế chiến trường đặc biệt
│   │   ├── sentry-turret.js   # Tháp pháo 2 nòng cố định (SentryTurret)
│   │   ├── crescent-wave.js   # Kiếm khí lưỡi liềm sải rộng 300px (CrescentWave)
│   │   ├── flying-swarm.js    # Bầy bay dơi cắn rỉa & dọn quái (FlyingCreature, FlyingSwarm)
│   │   ├── clone-army.js      # Đội quân nhân bản 60s bay cơ động Lissajous quanh địch (CloneMinion, CloneArmy)
│   │   ├── ground-slam.js     # Sóng xung kích đập đất chớp bụi vương miện & hất tung ngã ngửa (GroundSlam)
│   │   └── flame-breath.js    # Phun lửa hình nón & vũng cháy âm ỉ 3.5s (FlameBreath)
│   └── workbench/             # Phân hệ điều khiển phòng thí nghiệm test.html
│       ├── wb-state.js        # Quản lý trạng thái, chọn tướng, self-healing targets
│       ├── wb-tabs.js         # Điều hướng tab studio và ngăn kéo thu phóng
│       ├── wb-logger.js       # Bộ đếm hiệu năng thời gian thực (Units, Projectiles)
│       ├── wb-spawner.js      # Giả lập thao tác viewer, thanh trượt cấp 1-100, Boss
│       ├── wb-stress.js       # Kiểm thử áp lực: xả kiếm khí, bão đạn, quái diep.io
│       └── wb-controls.js     # Thanh Streamer Dock, ngắm bắn bằng chuột, âm thanh
└── scratch/                   # Bộ script kiểm thử tự động (Automated Verification)
```

---

## 8. Hướng Dẫn Thêm Kỹ Năng & Quà Tặng Mới (Developer Guide)

Quy trình chuẩn hóa 4 bước để thêm một Skill / Gift mới mà không ảnh hưởng code hiện có:

### Bước 1: Tạo File Kỹ Năng / Quà Mới
- Nếu là **quà công phá** (projectile/bomb/laser): Tạo file trong `js/gifts/<tên-qua>.js`.
- Nếu là **kỹ năng triệu hồi/hiệu ứng kéo dài**: Tạo file trong `js/skills/<tên-skill>.js`.
- Khai báo class chuẩn, xuất ra cả Browser (`window.TenClass = TenClass`) lẫn Node.js (`if (typeof global !== "undefined") global.TenClass = TenClass`).

### Bước 2: Khai Báo Chỉ Số Cân Bằng Trong `keybinds.config.js`
- Thêm cấu hình trong `balance.gifts.<tênGift>` (thời gian tồn tại, sát thương, bán kính, số lượng...).
- Gán phím tắt mô phỏng cho Team 1 (`team1.keybinds`) và Team 2 (`team2.keybinds`).

### Bước 3: Tích Hợp Kích Hoạt Vào `js/game.js`
- Khởi tạo mảng lưu trữ thực thể (nếu cần mảng riêng) và gọi `update`/`draw` trong vòng lặp chính.
- Thêm hàm `trigger...` trong `TikTokWarfareGame` để gọi từ sự kiện TikTok hoặc phím tắt.

### Bước 4: Nhúng Script Vào `index.html` & `test.html`
- Thêm thẻ `<script src="js/skills/<tên-skill>.js?v=..."></script>` (hoặc `js/gifts/`) vào danh sách script trước `js/game.js`.
- Thêm nút test tương ứng vào tab kiểm thử trong `test.html` và gắn handler trong `js/workbench/wb-spawner.js` hoặc `wb-stress.js`.

---

## 9. Phân Hệ Phòng Thí Nghiệm & Test Studio (`/test` - `test.html`)

Môi trường kiểm thử và cân bằng game được hợp nhất toàn diện tại trang riêng **`/test`** (`test.html`) giúp trang chủ stream (`index.html`) đạt hiệu năng tối đa (Zero Overhead) khi phát trực tiếp:

```
┌───────────────────────────────────────────────────────────┐
│ 🎮 Test & Play Studio                   [🔄] [✕ F2]       │
├───────────────────────────────────────────────────────────┤
│ [🎮 Chơi Tướng] [➕ Tạo] [💬 Chat] [🎁 Skills] [⏱️ Auto Tym]│
├───────────────────────────────────────────────────────────┤
│ • Chơi Tướng: Click canvas chọn tướng, D-pad / WASD,      │
│   bắn pháo, nâng cấp Class (Tank, Sniper, SP, Pháo, Twin),│
│   vòng nhắm mục tiêu (Target Reticle) laser xoay 360°.    │
│ • Tạo Tướng: Tạo phe Lam / phe Đỏ / Titan Boss, gán tên.  │
│ • Bình Luận: Giả lập chat, lệnh di chuyển, speech bubbles.│
│ • Thả Skills: Kích hoạt cả 9 quà tặng TikTok từ tướng.    │
│ • Auto Tym Hẹn Giờ: Đặt X tym trong Y giây (VD: 100 tym / │
│   10s = 10.0 tym/s), thanh tiến trình live, Start/Stop.   │
└───────────────────────────────────────────────────────────┘
```

- **Phong cách thiết kế**: WinUI 3 / Material 3 Acrylic Glassmorphism (`backdrop-filter: blur(24px)`), đổ bóng đa tầng, bo góc mềm mại.
- **Tương thích Clean Stream**: Tự động ẩn hoàn toàn khi bật **Shift + L** để streamer live TikTok với màn hình sạch tuyệt đối.


