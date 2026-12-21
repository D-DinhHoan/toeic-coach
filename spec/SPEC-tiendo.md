# Spec Delta: Tiến độ: lịch tháng, giám sát, câu kháy

Status: implemented (v35, 2026-12-21)

Spec gốc: [SPEC.md](SPEC.md). Đợt này gồm 2 delta spec:

| Module | Việc của module | Phụ thuộc |
|---|---|---|
| `daylog` | Ghi lại mỗi ngày học gì vào `days/{ngày}` | — |
| `calendar` | Lịch tháng trên Học nhanh, bấm vào ngày để xem chi tiết | daylog |
| `watch` | Phần giám sát ở đầu màn Tiến độ: số ngày đạt hoặc bỏ, nhịp so với lộ trình | daylog |
| `jabs` | Bộ câu kháy giọng Bắc, chọn câu theo tình huống | daylog, watch |
| `push` | Thông báo đẩy lúc 20:00, xem [SPEC-push.md](SPEC-push.md) | daylog, jabs |

Thứ tự làm: daylog → calendar, watch → jabs → push.

## Objective
Bạn muốn mở app ra là biết ngay tháng này mình chăm hay lười, và thấy đủ rõ để không muốn bỏ thêm ngày nào. Cụ thể:
- Lịch tháng ở màn chính cho thấy ngày nào đã học và học những gì.
- Màn Tiến độ có phần giám sát.
- Ngày nào lười thì app nói một câu kháy kiểu người miền Bắc, đủ để bạn tự ái mà vào học.

## Current Behavior
- `days/{ngày}` chỉ lưu `{device, openedAt}`, tức là chỉ ghi lần mở app.
- Thẻ chỉ nhớ ngày ôn gần nhất (`lastReview`), nên không biết một ngày cụ thể đã ôn bao nhiêu thẻ.
- Màn Tiến độ chỉ có tổng số ngày học (`studyDays`). Không có lịch, không thấy ngày nào bị bỏ, không có nhịp so với lộ trình.

## New Behavior

### daylog
- Mỗi lần lưu thẻ hoặc bài làm, app **cộng thêm** vào doc `days/{ngày}` các trường:
  - `reviewed`: số lượt ôn thẻ (lật thẻ, chấm Again/Hard/Good/Easy);
  - `drilled`: số thẻ Ôn lẻ, kèm `drillMissed` là số thẻ sai;
  - `cleared: true`: ghi khi lượt ôn hôm đó về "Hết thẻ" hoặc "Xong", không còn thẻ đến hạn.
- Ghi bằng `increment()` với `merge`, nên 2 máy cùng học trong một ngày thì số liệu được cộng dồn, không ghi đè nhau. Các trường cũ (`device`, `openedAt`) giữ nguyên.
- Khi chưa đăng nhập thì lưu vào localStorage key `days`. Lúc đăng nhập, dữ liệu này được gộp lên Firestore giống cách đang gộp `cards` và `attempts`.
- Số từ mới lấy từ `card.introduced`. Số bài luyện theo Part lấy từ `attempts`, tính theo ngày của `ts`, nên không ghi trùng vào `days`.
- **Ngày đã qua:**
  - Lấy từ `attempts`, `card.introduced` và `card.lastReview`.
  - Ngày nào có hoạt động thì ở trạng thái "có học". Không có dữ liệu `cleared` nên không bao giờ tính là "đạt".
- **Trạng thái của một ngày:**
  - **đạt**: có `cleared` VÀ có ít nhất 1 bài luyện (một attempt bất kỳ, hoặc `drilled` > 0);
  - **có học**: có hoạt động nhưng chưa đạt;
  - **bỏ**: không có hoạt động, nằm sau ngày học đầu tiên và trước hôm nay;
  - **trống**: trước ngày học đầu tiên, hoặc là ngày tương lai.
  - Hôm nay chưa xong thì là **đang mở**, không bị tính là bỏ.

### calendar (màn Học nhanh)
- Lịch của tháng đang xem đặt ngay dưới phần "Bài tiếp theo". Lưới 7 cột, tuần bắt đầu từ thứ Hai.
- **Mỗi ô là một con số ngày theo kiểu chữ specimen:**
  - Độ đậm (`wght`) tăng theo lượng học trong ngày, từ 200 đến 900.
  - Ngày **đạt**: chữ đậm, có gạch chân màu xanh `#1E40AF`.
  - Ngày **bỏ**: chữ mảnh, viền nét đứt.
  - **Hôm nay**: có khung.
  - Không dùng màu đỏ, vì đỏ chỉ dành để gạch chỗ sai.
- Có nút ‹ › để chuyển tháng. Chỉ lùi được đến tháng có ngày học đầu tiên và không đi quá tháng hiện tại.
- **Bấm vào một ngày** thì mở ra chi tiết ngay bên dưới lịch (không dùng popup). Chi tiết gồm:
  - số thẻ ôn, số từ mới, Ôn lẻ (đúng/tổng);
  - từng Part: số câu và số câu đúng;
  - bài dịch/viết kèm điểm trung bình;
  - trạng thái ngày.
- Ngày cũ không có số liệu ôn thẻ thì hiện "— (chưa ghi)", không hiện số 0.
- Trên điện thoại: mỗi ô cao ít nhất 44px, không có cuộn ngang ở 390px. Trên laptop: lịch nằm ở cột bên.
- Có bàn phím: phím mũi tên để di chuyển giữa các ngày, Enter để mở chi tiết. Mỗi ô có `aria-label`, ví dụ "Thứ Ba 15/12: đạt, 42 thẻ, 10 câu".

### watch (đầu màn Tiến độ)
- Một khối "Giám sát" đặt trên các biểu đồ, gồm:
  - **Tháng này:** `đạt 12 · có học 4 · bỏ 3` trên tổng số ngày đã trôi qua kể từ ngày học đầu tiên trong tháng.
  - **Bỏ gần nhất:** số ngày liên tiếp gần nhất đã bỏ, kèm ngày (ví dụ "bỏ 2 ngày liền, 17–18/12"). Chỉ hiện nếu có.
  - **Nhịp lộ trình:**
    - Đường mục tiêu: số từ đã học (`cards` loại `v-`) đi theo đường thẳng, từ ngày học đầu tiên đến `EXAM_DATE`, đạt `VOCAB_GOAL`.
    - Hiện "Nhanh/Chậm N từ so với nhịp · cần X từ mới/ngày từ giờ đến 01/06/2027".
    - Dùng *từ đã học* chứ không dùng *từ đã thuộc*, vì từ phải nằm ở hộp ≥ 3 mới tính là thuộc, mất khoảng 2 tuần, nên con số thuộc luôn chậm hơn đường mục tiêu một cách không công bằng.
  - **4 tuần gần nhất:** một hàng 28 ô nhỏ (đạt/có học/bỏ) để thấy xu hướng.
- Khi chưa có ngày học nào thì hiện "Chưa có ngày học nào. Bắt đầu ở Ôn thẻ."

### jabs (câu kháy)
- File `content/jabs.json` do Claude viết sẵn, đúng 50 câu giọng Bắc. Mức độ: **cay nhưng không xúc phạm**, tức là châm vào sự lười và vào con số, không đụng đến gia đình, ngoại hình hay trí tuệ, không chửi tục.
- Câu chia theo tình huống, có chỗ trống để chèn số thật (`{due}`, `{missed}`, `{behind}`, `{need}`):
  - `missed1`: hôm qua bỏ học;
  - `missedMany`: bỏ ≥ 2 ngày liền;
  - `openedIdle`: hôm nay đã mở app mà chưa học gì;
  - `halfDone`: hôm nay có học nhưng chưa đạt, vì còn thẻ hoặc chưa làm bài nào. Câu phải nói đúng phần còn thiếu (`{due}` thẻ, hoặc "chưa làm bài nào") để bạn cay mà làm cho xong;
  - `backlog`: còn ≥ 30 thẻ đến hạn;
  - `behind`: chậm ≥ 20 từ so với nhịp;
  - `done`: hôm nay đã đạt. Câu ghi nhận kiểu khô khan, ví dụ "Thế là được. Mai đừng có giở chứng."
- **Cách chọn câu:**
  - Lấy tình huống nặng nhất theo thứ tự: `missedMany` > `missed1` > `backlog` > `halfDone` > `behind` > `openedIdle`.
  - Câu cụ thể chọn theo ngày, nên trong cùng một ngày không đổi câu mỗi lần mở app.
- **Chỗ hiện:**
  - Một dòng ở đầu màn Học nhanh, nằm trên phần "Bài tiếp theo", khi hôm nay chưa đạt.
  - Đạt rồi thì hiện câu `done` ở dạng nhỏ hơn.
- Không dùng AI. Mỗi lần soạn nội dung theo báo cáo tháng, mình viết thêm câu mới.

## Success Criteria
- **`tests/daylog.test.js`:**
  - phân loại đúng 4 trạng thái ngày, gồm cả hôm nay chưa xong và ngày cũ không có log;
  - gộp đúng số liệu từ log và `attempts`;
  - nhịp lộ trình đúng với vài con số mẫu, gồm trường hợp nhanh hơn, chậm hơn và chưa có ngày học nào;
  - chọn câu kháy đúng thứ tự ưu tiên, giữ cùng một câu trong một ngày, điền đủ các chỗ trống.
- **Ghi dữ liệu thật:**
  - Ôn 3 thẻ trên laptop rồi 2 thẻ trên điện thoại thì doc hôm đó có `reviewed: 5`.
  - `device` và `openedAt` vẫn còn.
- **Hiển thị trên Chrome:**
  - Ở 390px và 1440px: lịch không cuộn ngang, ô cao ≥ 44px, chuyển được bằng bàn phím, console sạch.
  - Bấm vào một ngày cũ (dựng lại từ attempts) thì chi tiết hiện đúng số câu.
- **Màn Học nhanh:**
  - Vẫn nhanh dưới 1 giây khi giả lập CPU chậm 6 lần (hiện đang là 871 ms).
  - Giữ được nhờ tính lịch từ dữ liệu đã có trong bộ nhớ, không đọc thêm từ Firestore.
- **Không được thay đổi:** lịch ôn Leitner, cách chấm điểm, `attempts` và `cards` (không đổi cấu trúc), tất cả test hiện có.

## Boundaries
- Bạn đã duyệt ngày 2026-12-21: thêm trường vào `days/{ngày}`, chỉ thêm, không xóa hay đổi dữ liệu cũ.
- Không đổi Firestore rules (đã cho phép `users/{uid}/**`).
- Không thêm dependency.

## Out of Scope (Deferred)
- Chuỗi ngày (streak) và cam kết tuần: bạn không chọn.
- Câu kháy do AI viết: điện thoại không có Ollama, model 4B viết giọng Bắc kém.
- Đặt mục tiêu ngày theo ý mình: tiêu chí "Hết thẻ + 1 bài" đã chốt.
- Nhịp lộ trình theo điểm số: chưa đủ bài chấm để dự đoán điểm.
- Bảng xếp hạng hay so sánh với người khác: app chỉ có một người dùng.
