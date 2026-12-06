# TikTok Live Interactive Games Collection (`StreamTiktok`)

Tổng hợp các tựa game web tương tác trực tiếp với luồng **TikTok Livestream** theo thời gian thực (comment, thả tim, quà tặng donate) thông qua `tiktok-live-connector` và WebSocket.

---

## Danh sách game trong repo

| Thư mục | Tên game | Mô tả ngắn | Cổng mặc định |
| :--- | :--- | :--- | :--- |
| [`DIEPIO`](./DIEPIO) | **TikTok Live Warfare** | Game đấu trường 2 phe Xanh / Đỏ lấy cảm hứng từ Diep.io; người xem hóa thân thành Tướng Mecha, farm điểm, tiến hóa class và kích hoạt skill theo quà tặng live. | HTTP `8879` / WS `8878` |
| [`2BallSandBox`](./2BallSandBox) | **Bouncing Balls Gravity Arena** | Đấu trường bóng vật lý trọng lực kết hợp vũ khí và hiệu ứng kỹ năng kích hoạt trực tiếp từ sự kiện TikTok Live. | HTTP `8879` / WS `8878` |
| [`Realistic`](./Realistic) | **Cối Cát Donate (Realistic Sandbox)** | Game mô phỏng cát rơi / cối cát tương tác donate theo hàng đợi sự kiện (`DONATE_DISPATCH_INTERVAL_MS: 250`). | HTTP `8890` / WS `8891` |
| [`TeamWarHeavenHell`](./TeamWarHeavenHell) | **Team War: Heaven vs Hell** | Game đối kháng hai phe Thiên Đường vs Địa Ngục tương tác qua livestream. | HTTP `8881` |

---

## Yêu cầu môi trường

- **Node.js** (khuyến nghị v18 trở lên)
- Trình duyệt hiện đại (Chrome / Edge / Safari)

---

## Hướng dẫn chạy nhanh

### 1. DIEPIO (`TikTok Live Warfare`)
```bash
cd DIEPIO
npm install
node bridge.js
# Hoặc trên macOS: ./start_server.command
```
Mở trình duyệt tại `http://localhost:8879`. Xem thêm chi tiết luật chơi trong [`DIEPIO/GAME_OVERVIEW.md`](./DIEPIO/GAME_OVERVIEW.md).

### 2. 2BallSandBox (`Bouncing Balls Gravity Arena`)
```bash
cd 2BallSandBox
npm install
node bridge.js @tiktok_username
```
Mở trình duyệt tại `http://localhost:8879/main.html`.

### 3. Realistic (`Cối Cát Donate`)
```bash
cd Realistic
npm install
node bridge.js @tiktok_username
# Hoặc trên macOS: ./start.command @tiktok_username
```
Mở trình duyệt tại `http://localhost:8890`.

### 4. TeamWarHeavenHell (`Team War: Heaven vs Hell`)
```bash
cd TeamWarHeavenHell
node server.js
# Hoặc trên macOS: ./start_game.command
```
Mở trình duyệt tại `http://localhost:8881`.

---

## Cấu trúc chung

Mỗi game tích hợp TikTok Live sử dụng cầu nối Node.js (`bridge.js` / `BridgeServer.js`) để lắng nghe sự kiện từ phòng live qua `tiktok-live-connector` và đẩy xuống giao diện HTML5 Canvas / WebGL qua WebSocket với độ trễ thấp.
