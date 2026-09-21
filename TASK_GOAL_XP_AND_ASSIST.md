# Đặc Tả Kỹ Thuật: Hệ Thống Kinh Nghiệm (XP), Kẻ Kết Liễu & Cơ Chế Hỗ Trợ (Assist)

## 1. Mục Tiêu Thiết Kế
Tài liệu này quy định chi tiết logic phân bổ điểm kinh nghiệm (XP) trong game **TikTok Live Warfare**, giải quyết triệt để các bài toán:
1. **Phân bổ công bằng giữa Kẻ Kết Liễu (Killer) và Người Hỗ Trợ (Assisters)**.
2. **Cơ chế Tiêu hao Tự nhiên (XP Sink)** chống lạm phát cấp độ và dồn cấp quá nhanh.
3. **Cơ chế co giãn hỗ trợ thông minh (5% - 40%)**: Ngăn chặn tình trạng 1 người bắn phụ 1 phát nhẹ mà ăn trọn điểm bằng cả Killer.
4. **Đường cong kinh nghiệm Cấp 1 -> 100 mượt mà**:
   - Cấp thấp dễ lên cấp để người xem hào hứng tham gia.
   - Càng lên cao độ khó tăng dần theo hàm mũ hợp lý.
   - Cấp 100 tối thượng là kỳ tích đỉnh phong cực kỳ khó nhưng hoàn toàn có thể đạt được.

---

## 2. Công Thức Đường Cong Kinh Nghiệm (Level Curve)

Lượng kinh nghiệm cần thiết để thăng cấp từ cấp độ $L$ lên $L + 1$:

$$\text{xpNeeded}(L) = 120 + L \times 30 + \left\lfloor L^{2.15} \times 5 \right\rfloor$$

### Bảng Mốc Kinh Nghiệm Điển Hình:
| Cấp độ | Tên Bậc Ngoại Trang | XP Cần Để Lên Cấp Kế | Đánh Giá Độ Khó & Nhịp Độ |
| :--- | :--- | :--- | :--- |
| **1** | Tân Binh (Rookie) | $155\text{ XP}$ | Cực nhanh: Bắn vài khối vuông/tam giác là lên cấp. |
| **15** | Tiên Phong (Vanguard) | $2,260\text{ XP}$ | Nhanh: Vét mỏ ngũ giác hoặc ăn 1 mạng là lên cấp. |
| **30** | Chiến Binh (Warrior) | $8,850\text{ XP}$ | Vừa phải: Đòi hỏi tham gia giao tranh, ăn mạng và hỗ trợ. |
| **45** | Chỉ Huy (Commander) | $19,320\text{ XP}$ | Thử thách: Cần phối hợp đồng đội, hạ nhiều tướng địch. |
| **60** | Tinh Anh (Elite) | $33,500\text{ XP}$ | Khá khó: Cần ăn khối Alpha khổng lồ hoặc tích cực combat. |
| **75** | Huyền Thoại (Legendary) | $51,800\text{ XP}$ | Rất khó: Phải có quà tặng trợ chiến hoặc săn Titan Boss. |
| **90** | Thần Thoại (Mythic) | $82,320\text{ XP}$ | Cực kỳ khó: Đẳng cấp cao thủ trụ lâu trên chiến trường. |
| **99 $\rightarrow$ 100** | Tối Thượng (Transcendent) | $\approx 101,000\text{ XP}$ | **Ngưỡng Đỉnh Phong**: Kỳ tích tối thượng của server livestream! |

---

## 3. Quy Tắc Phân Bổ Kinh Nghiệm Khi Hạ Gục Mục Tiêu

Khi một tướng địch bị tiêu diệt, tổng lượng kinh nghiệm sinh ra từ nạn nhân:
$$\text{TotalXP} = 160 + \text{Level}_{\text{nạn nhân}} \times 40$$
*(Nếu nạn nhân là Titan Boss: $\text{TotalXP} = 4,000\text{ XP}$)*

### 3.1. Kẻ Kết Liễu (Killer)
- Nhận cố định **40%** của $\text{TotalXP}$.
- Tăng chỉ số `kills++`.
- Hiển thị chữ nổi màu vàng kim rực rỡ: `+... XP [KILL]`.

### 3.2. Kinh Nghiệm Tiêu Tán (XP Sink)
- **20%** của $\text{TotalXP}$ tự động tiêu biến vào vũ trụ.
- Vai trò: Ngăn chặn snowball một chiều, giữ nhịp độ trận đấu cân bằng cho người xem mới tham gia.

### 3.3. Người Hỗ Trợ (Assisters)
- **Điều kiện được tính Assist**: Gây sát thương tích lũy tối thiểu **$\ge 5\%$ Máu tối đa** của nạn nhân trong vòng **8 giây** gần nhất trước khi chết.
- **Quỹ hỗ trợ tối đa**: **40%** của $\text{TotalXP}$.
- **Cơ chế co giãn theo số lượng người hỗ trợ**:
  - **0 người hỗ trợ**: Assister nhận **0%** (Toàn bộ 60% còn lại tiêu tán).
  - **1 người hỗ trợ**: Quỹ chỉ mở **20%** (Người đó nhận đúng 20% $\text{TotalXP}$, không cho ăn trọn 40% bằng Killer).
  - **2 người hỗ trợ**: Quỹ mở **30%** (Mỗi người nhận đều **15%** $\text{TotalXP}$).
  - **3 người hỗ trợ trở lên**: Quỹ mở trọn vẹn **40%**, chia đều theo số người:
    $$\text{assistXpPerPerson} = \left\lfloor \frac{\text{TotalXP} \times 0.40}{\text{Số người hỗ trợ}} \right\rfloor$$
- Tăng chỉ số `assists++`.
- Hiển thị chữ nổi màu tím neon dịu mắt: `+... XP [ASSIST]`.

---

## 4. Kinh Nghiệm Từ Khối Tài Nguyên Diep.io & Titan Boss

1. **Khối vuông (Square)**: $25\text{ XP}$ (Dành cho lính mới cấp 1-14).
2. **Khối tam giác (Triangle)**: $55\text{ XP}$.
3. **Khối ngũ giác (Pentagon)**: $150\text{ XP}$.
4. **Khối khổng lồ (Alpha Pentagon)**: $850\text{ XP}$ (Killer nhận 60%, người phá cùng chia 40%).
5. **Titan Boss**:
   - Đòn đánh trúng Boss: Thưởng trực tiếp $15\text{ XP}$ mỗi phát trúng để thợ săn nhanh nâng cấp trang bị.
   - Khi Boss sập: Killer nhận $1,600\text{ XP}$ (40%), quỹ hỗ trợ tối đa $1,600\text{ XP}$ chia cho các tướng tham chiến.
