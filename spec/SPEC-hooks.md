# Spec Delta: Câu gây tò mò + 100 câu kháy

Status: implemented (v37, 2026-12-22)

Spec gốc: [SPEC-tiendo.md](SPEC-tiendo.md) (phần jabs), [SPEC-push.md](SPEC-push.md).

## Objective
Câu kháy chỉ làm bạn cay, chưa cho lý do để mở app ra ngay. Đợt này mỗi lần nhắc có thêm một **câu gây tò mò** lấy từ dữ liệu học của chính bạn. Bấm vào thì mở đúng chỗ có đáp án. Đồng thời tăng bộ câu kháy lên **100 câu, ở mức thâm nhất**.

## Current Behavior
- Màn Học nhanh và thông báo 20:00 chỉ có một câu kháy.
- Bấm vào thông báo thì mở `#/quick`.

## New Behavior
- **Câu tò mò** (`js/hooks.js`, `pickHook`) chọn từ 4 nguồn, nguồn nào có dữ liệu mới được dùng. Mỗi ngày chọn cố định một nguồn và một mục, nên trong ngày không đổi.
  1. **Sắp thuộc:**
     - Điều kiện: thẻ từ vựng ở hộp 2 và đến hạn hôm nay. Nhớ đúng một lần nữa là lên hộp 3, tức là tính là thuộc.
     - Bấm vào: mở `#/review/<id>`.
  2. **Lỗi của bạn:**
     - Điều kiện: có dạng đang sai nhiều theo `weakestTag` (sai ≥ 3 câu và tỉ lệ sai ≥ 40%).
     - Bấm vào: mở bài luyện đúng dạng `#/<section>/<part>/<tag>`.
  3. **Đố từ nhiều nghĩa:**
     - Điều kiện: từ có `common_vi`. Ưu tiên từ đã học nhưng còn yếu (hộp ≤ 1), sau đó đến từ chưa học.
     - Câu đố có dạng "Trong công sở, '*decline*' không phải '*từ chối*'. Vậy là gì?".
     - Bấm vào: mở `#/review/<id>`. Đáp án nằm ở mặt sau thẻ.
  4. **Mẹo TOEIC giấu nửa sau:**
     - Nguồn: `content/tips.json`, mẹo có thật do Claude viết sẵn, mỗi mẹo gồm câu hỏi `q` và đáp án `a`.
     - Trên màn Học nhanh, bấm vào thì mở ra đáp án ngay tại chỗ.
     - Bấm vào thông báo thì mở `#/quick`.
- **Màn Học nhanh:** dưới câu kháy là câu tò mò, chữ nhỏ hơn, có mũi tên và bấm vào được.
- **Thông báo 20:00:** tiêu đề là câu kháy, nội dung là câu tò mò. Bấm vào thông báo thì mở đúng link của câu tò mò.
- **Câu kháy:**
  - Đúng 100 câu, chia theo 8 tình huống như cũ.
  - Mức thâm cao nhất. Được dùng thêm 2 chủ đề: **tương lai đen tối** (phỏng vấn, CV, bạn bè đi trước) và **tiền, công sức bố mẹ** (lệ phí thi, tiền học).
  - Vẫn **không** chửi tục, không đụng ngoại hình, không chê trí tuệ, không xúc phạm gia đình.
- Không bịa số liệu (kiểu "80% người Việt sai câu này"). Mẹo TOEIC phải đúng.

## Success Criteria
- `tests/daylog.test.js`:
  - `jabs.json` có đúng 100 câu;
  - `tips.json` có ≥ 20 mẹo, mỗi mẹo có `q` và `a`;
  - `pickHook` trả đúng nguồn theo dữ liệu, giữ nguyên trong ngày, link đúng dạng;
  - khi không có thẻ, không có lỗi thì vẫn có mẹo.
- Workflow chạy tay: thông báo có cả 2 câu, bấm vào thì mở đúng thẻ hoặc bài.
- Màn Học nhanh ở 390px và 1440px: không cuộn ngang, câu tò mò bấm được (cao ≥ 44px).

## Boundaries
Như spec gốc. Không dùng AI, không thêm dependency.

## Out of Scope (Deferred)
- Hé lộ bài tiếp theo kiểu "Part 3 hôm nay: ba người cãi nhau…": bạn không chọn.
- So sánh "con nhà người ta" và chê trí nhớ: bạn không chọn.
