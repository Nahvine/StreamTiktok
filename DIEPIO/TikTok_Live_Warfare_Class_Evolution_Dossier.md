# 📑 TIKTOK LIVE WARFARE — CLASS EVOLUTION & COMBAT DESIGN DOSSIER v2

> Tài liệu này kế thừa **100% công thức & số liệu gốc** trong Combat Data Dossier hiện tại (HP base 12,500, ATK base 130, đường cong $\times1.05^L$ / $\times1.04^L$, XP curve, Boss Hunter multiplier...) và mở rộng thành cây tiến hóa 4 tầng như yêu cầu tại Mục 6. Mọi con số ví dụ đều tính trực tiếp từ công thức gốc của bạn — không phát minh hệ thống song song.

---

## 1. Nguyên Tắc Thiết Kế Cốt Lõi

1. **Không có class toàn diện.** Mỗi class phải có ít nhất 1 điểm yếu khai thác được bởi đúng 1 class khác (tam giác khắc chế), để không class nào là "meta tuyệt đối".
2. **Số liệu late-game phải dùng % (tỉ lệ), không dùng số Flat.** Vì $\text{MaxHP}(L) = 12{,}500 \times 1.05^{L-1}$ tăng theo cấp số nhân, một hiệu ứng heal/shield Flat (ví dụ +800 HP) sẽ **vô nghĩa** ở Level 90+ (Max HP ≈ 961,000). Toàn bộ skill kit bên dưới dùng công thức `% Max HP của người gây/nhận hiệu ứng`, giữ được ý nghĩa xuyên suốt 100 cấp — đây là điểm sửa quan trọng nhất so với thiết kế Gift hiện tại (Aegis Shield +1,200 flat sẽ cần được cân nhắc chuyển sang % ở bản cập nhật sau).
3. **Damage Reduction có trần (cap) toàn cục 80%.** Áp dụng chung công thức đã có:
   $$\text{DamageTaken} = \text{RawDamage} \times (1 - \min(\text{DamageReduction}, 0.80))$$
   Điều này ngăn việc cộng dồn nhiều lớp giảm sát thương (Class + Skill + Gift Shield) biến tướng thành bất tử.
4. **Mọi Ultimate tích lũy bằng "Nộ" (Rage), không phải cooldown thời gian cố định** — Nộ tích từ: sát thương gây ra (1 điểm/100 DMG), bị đánh trúng (1 điểm/150 DMG nhận), hoặc hỗ trợ đồng đội (2 điểm/lần). Điều này khiến Ultimate là phần thưởng cho *tham chiến tích cực*, không phải đứng chờ hết giờ — rất hợp với nhịp độ livestream.

---

## 2. Cây Tiến Hóa 4 Tầng

Tầng 1-2 giữ nguyên mốc cấp độ đã có sẵn trong hệ cosmetic (Mục 5.2 tài liệu gốc), để **1 cột mốc level phục vụ cả 2 hệ thống cosmetic lẫn gameplay** — giảm tải logic, dễ code.

| Tầng | Cấp độ | Tên gọi | Nội dung |
|---|---|---|---|
| **Tier 1** | 1–14 | Tân Binh | Base stats thuần, chưa chọn class. |
| **Tier 2** | 15–44 | 4 Nhánh Chính | Chat `1`-`4` chọn: **Vanguard** / **Ranger** / **Tactician** / **Striker**. |
| **Tier 3** | 45–74 | Phân Nhánh Chuyên Sâu | Mỗi nhánh chính tách làm 2 (chat sub-lệnh), nhận Skill Kit Passive + Active. |
| **Tier 4** | 75–100 | Thiên Phú Tối Thượng | Nhận Ultimate (kích hoạt bằng thanh Nộ hoặc Gift định danh riêng). |

**Thay đổi quan trọng so với hệ 5-class hiện tại:** Sniper và Destroyer được **gộp chung vào nhánh Ranger** ở Tier 2 (cùng là "hỏa lực tầm xa"), rồi tách lại thành 2 hướng chuyên biệt ở Tier 3 — thay vì tồn tại song song từ đầu. Lý do: cả hai đang cạnh tranh cùng 1 vai trò "dồn sát thương từ xa", gộp lại giúp người chơi Level 15-44 không phải chọn nhầm hướng quá sớm, rồi tự nhiên rẽ nhánh đúng phong cách ở Level 45 khi đã hiểu game hơn.

```
                    TÂN BINH (1-14)
                          │
        ┌──────────┬──────┴──────┬──────────┐
     VANGUARD    RANGER      TACTICIAN    STRIKER
     (Tanker)  (Sniper+Des)  (Support)     (Twin)
        │           │             │            │
   ┌────┴────┐  ┌───┴───┐    ┌────┴────┐  ┌────┴────┐
 Aegis    Juggernaut Railgun Siege  Guardian  Hex   Gatling  Blade
Fortress            Sniper Cannon    Medic   Weaver Gunner Skirmisher
  (45-74 mỗi nhánh — Skill Kit Passive + Active mở khóa)
        │           │             │            │
   (75-100: Ultimate riêng theo thanh Nộ, tên "Tối Thượng")
```

---

## 3. Chi Tiết 4 Nhánh Chính (Tier 2, Level 15-44)

Bảng multiplier áp lên **base stat tại cấp hiện tại** (giữ nguyên công thức tăng trưởng gốc, chỉ nhân hệ số class lên trên):

| Nhánh | HP × | ATK × | CD Bắn | SPD × | Range | Damage Reduction |
|---|---|---|---|---|---|---|
| 🛡️ Vanguard | ×1.75 | ×0.95 | 900ms | ×1.0 | Cận chiến (350px) | 35% |
| 🎯 Ranger | ×0.85 | ×2.2 | 1,300ms | ×0.9 | 4,000px | 0% |
| 💚 Tactician | ×1.25 | ×0.35 | 780ms | ×1.05 | 1,800px | 10% |
| ⚡ Striker | ×0.85 | ×0.78/viên (2 nòng) | 442ms | ×1.6 | 1,600px | 0% |

*(Ranger giữ nguyên chỉ số Sniper cũ ở Tier 2 làm nền tảng chung — vì Destroyer chỉ thật sự "hiện hình" từ Tier 3 khi người chơi chọn nhánh phụ Siege Cannon.)*

---

## 4. Chi Tiết 8 Phân Nhánh (Tier 3, Level 45-74)

Tại Level 45, theo công thức gốc: $\text{ATK}_{base}(45) \approx 730$, $\text{MaxHP}_{base}(45) \approx 106{,}964$. Các con số ví dụ dưới đây tính trên nền này.

### 4.1 Vanguard → **Aegis Fortress** (phòng thủ) / **Juggernaut** (áp sát)

| | Aegis Fortress | Juggernaut |
|---|---|---|
| **Passive** | *Kết Giới Bất Động*: Đứng yên ≥2s → thêm 20% Damage Reduction + tạo vùng khiên bán kính 200px, đồng minh trong vùng nhận thêm 10% Reduction. | *Cuồng Nộ Va Chạm*: Mỗi lần húc trúng địch hồi 3% Max HP bản thân. |
| **Active** (chat `charge`/`lao`) | *Phản Chấn (Reflect)*: Trong 3s, 25% sát thương nhận vào được phản lại nguồn gây damage gần nhất. | *Iron Charge*: Lao thẳng tốc độ ×2.5 trong 0.6s, gây `RawDamage = ATK × 1.5 + 4% MaxHP_target` + hất văng, có cooldown 6s. |
| **Ultimate** (đầy Nộ) | *Vòng Thành Bất Diệt*: Miễn nhiễm choáng/knockback 5s, khiên toàn đội bán kính 400px = 15% MaxHP của Vanguard. | *Cơn Địa Chấn*: Húc liên hoàn 3 lần trong 2s, mỗi lần gây damage + đẩy lùi, lần cuối gây hiệu ứng Ground Slam (tái dùng logic `ground-slam.js` sẵn có). |
| **Điểm yếu** | Vô hại nếu bị kite ngoài 350px, buộc đứng yên để phát huy passive → dễ bị Ranger bắn tỉa. | Không có gì tự vệ tầm xa, cooldown Charge dài → giữa 2 lần Charge là cửa sổ khai thác cho Striker. |

### 4.2 Ranger → **Railgun Sniper** (bắn tỉa) / **Siege Cannon** (pháo hạng nặng, kế thừa Destroyer)

| | Railgun Sniper | Siege Cannon |
|---|---|---|
| **Passive** | *Tích Điện*: Đứng yên đủ 1.5s → phát bắn kế tiếp +40% ATK, tốc độ đạn +60%, để lại vệt sáng mờ dần (afterimage trail — giữ nguyên hiệu ứng bạn mô tả). | *Đạn Xuyên Giáp*: Đạn xuyên qua tối đa 3 mục tiêu liên tiếp, mỗi mục tiêu sau nhận 80% damage của mục tiêu trước (giảm dần theo chuỗi xuyên). |
| **Active** | *Armor Break*: Phát bắn tiếp theo bỏ qua 50% Damage Reduction của mục tiêu (khắc trực tiếp Aegis Fortress). Cooldown 8s. | *Siege Shell*: Đạn to (R=9px), nảy tối đa 4 lần giữa các mục tiêu trong bán kính 300px, mỗi lần nảy giữ nguyên 100% damage — không suy giảm như đạn xuyên thường. |
| **Ultimate** | *Phát Bắn Định Mệnh*: Sau 3s tích điện toàn phần, 1 phát duy nhất gây `ATK × 4.5`, xuyên vô hạn mục tiêu thẳng hàng. | *Bão Pháo*: 3 quả đạn Siege Shell liên tiếp trong 2s, diện tích nổ +50%, phá khiên với hệ số ×1.5 (kế thừa đúng tinh thần "phá Aegis Shield" đã có). |
| **Điểm yếu** | Reload cực lâu (1,300ms + phạt di chuyển), gần như không có gì tự vệ khi bị áp sát trong 350px. | Di chuyển ×0.6, turn rate chậm → dễ bị Striker bắn vòng ngoài tầm phản công. |

### 4.3 Tactician → **Guardian Medic** (hồi máu) / **Hex Weaver** (kiểm soát/debuff)

Đây là nhánh gắn chặt nhất với tương tác chat, dùng lại đúng cơ chế "Smart Command" đã thảo luận nhưng chuẩn hóa theo % để không lạc hậu ở cấp cao:

| | Guardian Medic | Hex Weaver |
|---|---|---|
| **Passive** | *Hào Quang Hồi Phục*: Đồng minh trong bán kính 300px quanh Tactician hồi 0.4% Max HP của chính họ mỗi giây (không phải % máu Tactician — để hiệu quả luôn tương xứng với người được cứu). | *Dấu Ấn Suy Yếu*: Đạn thường của Hex Weaver gắn "Mark" lên địch trúng đạn, địch bị Mark nhận thêm 8% damage từ toàn đội trong 4s (stack tối đa 3 lần). |
| **Active** (chat `heal`) | Tia hồi máu nhắm vào **đồng minh có % HP thấp nhất trong bán kính gần Tactician** (không phải toàn map, buộc Tactician phải áp sát trận đánh), hồi ngay 6% Max HP mục tiêu. Tự hồi cho bản thân chỉ đạt 35% hiệu quả này. | Chat `slow`/`cham`: tạo vùng chậm bán kính 250px quanh địch gần nhất, giảm 20% tốc độ 3s. Chat `curse`: giảm 15% ATK của 1 địch ngẫu nhiên trong tầm, 4s. |
| **Ultimate** (chat `shield`, đủ Nộ) | *Vòng Thánh Hộ Mệnh*: Khiên toàn đội trong 500px = 8% Max HP Tactician + hồi tức thời 5% Max HP mỗi đồng minh. | *Nguyền Rủa Tập Thể*: Toàn bộ địch trong 400px bị giảm 20% ATK và 15% Tốc độ trong 5s, đồng thời bị "Mark" tự động. |
| **Điểm yếu** | Gun cá nhân damage cực thấp (×0.35 gốc), không có công cụ tự vệ tấn công → cần Vanguard hộ tống. | Debuff diện hẹp, cần đứng gần tiền tuyến để hiệu quả → HP mỏng dễ bị Ranger bắn tỉa trúng trước khi tung được skill. |

### 4.4 Striker → **Gatling Gunner** (xả đạn tốc độ) / **Blade Skirmisher** (đột kích cận chiến)

| | Gatling Gunner | Blade Skirmisher |
|---|---|---|
| **Passive** | *Nòng Nóng*: Mỗi 5 phát bắn liên tiếp trúng đích, CD bắn giảm thêm 5% (tối đa giảm 25%), reset nếu ngừng bắn 1s. | *Máu Nóng*: Damage gây ra = `ATK + 3% Max HP hiện tại của mục tiêu` (dame theo % máu, đúng tinh thần Assault/Skirmisher). |
| **Active** (chat `dash`/`ne`) | *Overdrive*: 3s tốc độ bắn ×1.8, nhưng ATK mỗi viên ×0.7 (đánh đổi burst lấy DPS liên tục). | *Strafe Dash*: Lướt ngang né đạn 0.3s bất tử với đạn thường (không né được AoE/Gift), cooldown 4s. Trúng đòn cận chiến ngay sau Dash: +25% damage. |
| **Ultimate** | *Mưa Đạn Tổng Lực*: 4s bắn liên tục không cooldown, mỗi viên có 15% cơ hội crit ×2. | *Xử Trảm*: Dash liên tiếp 3 lần vào 3 mục tiêu khác nhau trong 400px, mỗi lần gây `8% Max HP mục tiêu`, hồi chiêu Active tức thì nếu hạ gục 1 mục tiêu (giữ đúng ý "hồi chiêu nhanh khi có mạng"). |
| **Điểm yếu** | HP mỏng ngang Tactician (×0.85), không có gì tự vệ khi bị húc bởi Vanguard tầm gần. | Sát thương/lần thấp nếu địch máu trơ (Vanguard) — cơ chế %HP giảm hiệu quả với HP tuyệt đối lớn nhưng tỉ lệ Reduction cao. |

---

## 5. Cơ Chế Xuyên Suốt: Drone Bit Chức Năng Hóa

Hệ cosmetic 7-tier hiện tại (Mục 5.2 tài liệu gốc) đã cho **mọi tướng** — không phân biệt class — Drone Bit thuần cosmetic từ Level 45 trở lên (Chỉ Huy +1 → Level 100 Max +4 Drone ma trận). Đây là tài nguyên hình ảnh có sẵn, đề xuất **biến nó thành cơ chế gameplay nhẹ, khác nhau theo class**, không cần thêm entity mới — chỉ cần gắn hàm callback vào Drone Bit đã tồn tại trong `core/unit.js`:

| Class | Hiệu ứng Drone Bit (mỗi Drone hiện có) |
|---|---|
| Vanguard | Mỗi Drone hấp thụ 2% MaxHP thành "khiên nhỏ" tự hồi sau 8s không trúng đòn. |
| Ranger | Mỗi Drone bắn kèm 1 viên đạn phụ (15% ATK) mỗi khi chủ nhân bắn (không cần input thêm từ viewer). |
| Tactician | Mỗi Drone tự động rải 0.5% Max HP hồi máu cho đồng minh gần nhất mỗi 4s (drone-based passive heal, không cần chat `heal`). |
| Striker | Mỗi Drone giảm 3% cooldown Active (Dash hoặc Overdrive). |

→ Ở Level 100 (4 Drone), hiệu ứng này đủ mạnh để cảm nhận rõ nhưng không phá vỡ cân bằng — đúng tinh thần "cấp cao = tưởng thưởng thị giác + cơ chế nhẹ", không phải bước nhảy sức mạnh đột biến.

---

## 6. Ma Trận Khắc Chế (Counter Triangle)

```
Vanguard  ──khắc──▶  Striker      (HP dày + húc mạnh áp đảo class máu mỏng)
Striker   ──khắc──▶  Ranger       (tốc độ + cơ động áp sát trước khi Ranger kịp lùi)
Ranger    ──khắc──▶  Vanguard     (bắn tỉa/xuyên giáp hạ Vanguard trước khi áp sát được)
Tactician ──hỗ trợ──▶ tất cả      (nhưng tự cứu bản thân chỉ 35% hiệu quả — không thể solo carry)
```

**Synergy nội bộ đội (đề xuất cụ thể, khả thi để code trong `game.js` bằng kiểm tra khoảng cách giữa 2 unit mỗi frame):**
- Tactician đứng trong 250px quanh Vanguard: +20% hiệu quả hồi máu lên chính Vanguard đó (khuyến khích đi cặp).
- Ranger bắn xuyên qua "Kết Giới" của Aegis Fortress (nếu đồng đội): +15% ATK cho phát bắn đó, mô phỏng "bắn qua khiên năng lượng được khuếch đại".
- Striker Dash qua gần Tactician (trong 150px): hồi ngay 10% cooldown Active của Tactician (đáp lễ vai trò dẫn đường/áp sát).

---

## 7. Titan Boss — Tinh Chỉnh Cân Bằng

Giữ nguyên khung đã có (Kill streak ≥15 → R=54px, 11,500 HP, ATK×1.35, Boss Hunter dame ×1.5 luôn/ ×1.2 thêm khi Rage <50% HP → tổng ×1.8 khi Rage). Bổ sung skill kit + debuff cân bằng theo đúng yêu cầu "tay không, thân hình to, buff cho bản thân nhưng có debuff công bằng":

**Skill Kit:**
- **Passive**: *Da Sắt*: Miễn nhiễm choáng/knockback từ Gift Tier D-C (Rose, Donut, Perfume). Vẫn nhận đủ damage.
- **Active** (tự động theo chu kỳ 8s hoặc khi bị đánh trúng dồn dập): *Ground Slam* — tái sử dụng đúng entity `skills/ground-slam.js` đã có sẵn trong code, biến gift thành kỹ năng nội tại của Boss.
- **Ultimate** (đầy Nộ từ số lần đấm trúng): *Nova 360°* — đã có sẵn trong spec gốc.

**Debuff bắt buộc để giữ công bằng:**
1. Không nhận Heal/Shield từ Tactician (buộc tự thân chiến đấu, không thể "bất tử nhờ team").
2. Nhận thêm ×1.3 damage riêng từ Gift Tier A trở lên (Rocket, Money Gun, Team Bracelet) — cộng dồn với Boss Hunter ×1.5/×1.8 sẵn có, để khán giả luôn có động lực dùng Gift cao cấp "săn Boss".
3. Turn rate giảm 40% so với tướng thường — hitbox to (R=54) + xoay chậm là điểm yếu hình học tự nhiên, không cần thêm cơ chế phức tạp.
4. Buff ATK×1.35 suy giảm dần 5%/20 giây nếu Boss đứng yên tại 1 vị trí quá 20s (khuyến khích Boss di chuyển liên tục, tránh "camp góc bản đồ").

---

## 8. Gợi Ý Triển Khai Kỹ Thuật (theo đúng quy trình 4 bước Mục 8 tài liệu gốc)

```
js/
├── core/
│   └── unit.js              # Thêm field `tier3Branch`, `tier4Ultimate`, `rageMeter`
├── classes/                 # (THƯ MỤC MỚI) — tách logic class khỏi unit.js để dễ maintain
│   ├── vanguard/
│   │   ├── aegis-fortress.js
│   │   └── juggernaut.js
│   ├── ranger/
│   │   ├── railgun-sniper.js
│   │   └── siege-cannon.js
│   ├── tactician/
│   │   ├── guardian-medic.js
│   │   └── hex-weaver.js
│   └── striker/
│       ├── gatling-gunner.js
│       └── blade-skirmisher.js
└── skills/
    └── drone-bit-fx.js       # Hook chức năng hóa Drone Bit theo class (Mục 5)
```

**Snippet mẫu cho `keybinds.config.js`** (1 subclass làm ví dụ, phần còn lại theo cùng khuôn):

```js
balance.classes.tier3.aegisFortress = {
  hpMultiplier: 1.75,
  atkMultiplier: 0.95,
  attackCooldownMs: 900,
  damageReductionBase: 0.35,
  passive: {
    name: "kết_giới_bất_động",
    idleThresholdMs: 2000,
    bonusReduction: 0.20,
    shieldRadiusPx: 200,
    allyBonusReduction: 0.10
  },
  active: {
    keybind: "reflect",
    durationMs: 3000,
    reflectPercent: 0.25,
    cooldownMs: 10000
  },
  ultimate: {
    rageThreshold: 100,
    ccImmuneMs: 5000,
    shieldRadiusPx: 400,
    shieldPercentOfCasterMaxHP: 0.15
  }
};
```

---

## 9. Tóm Tắt Quyết Định Thiết Kế Chính (Design Rationale)

| Quyết định | Lý do |
|---|---|
| Gộp Sniper+Destroyer thành Ranger ở Tier 2 | Tránh 2 class cùng vai trò "hỏa lực xa" cạnh tranh ngay từ Level 15, dồn lựa chọn khó vào Level 45 khi người chơi đã hiểu game. |
| Mọi heal/shield/debuff dùng % thay vì Flat | Công thức HP $\times1.05^L$ khiến số Flat vô nghĩa ở cấp cao — đây là rủi ro cân bằng lớn nhất nếu giữ nguyên spec Gift hiện tại khi hệ thống Level tiến tới 100. |
| Ultimate dùng thanh Nộ thay vì cooldown cố định | Phù hợp nhịp độ livestream: thưởng cho tham chiến, không phải chờ đợi thụ động — giữ khán giả hào hứng. |
| Drone Bit cosmetic → có chức năng | Tận dụng tài nguyên hình ảnh đã build sẵn (7-tier cosmetic), không cần entity mới, chi phí dev thấp nhưng cảm giác "cấp cao mạnh hơn" rõ rệt. |
| Damage Reduction cap 80% toàn cục | Ngăn việc cộng dồn Class + Skill + Gift Shield tạo ra tướng bất tử, giữ mọi trận đấu luôn có thể thắng/thua. |

---

*Tài liệu này được thiết kế để tương thích ngược 100% với `TikTok Live Warfare — Tổng Quan Toàn Cảnh Dự Án` và `Combat Data Dossier` hiện có — không phá vỡ công thức XP, damage, hay cấu trúc thư mục đã build.*
