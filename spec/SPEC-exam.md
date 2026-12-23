# Spec Delta: Thi thử có tính giờ và đánh giá

Status: implemented (2026-12-22). Bước 1 (phiếu trả lời) xong ở v39, bước 2 (phòng thi và nửa đề đầu) xong ở v40, bước 3 (Đề 2, 3, 4) xong ở v41. Đề 5–8 xong ở v45. Bước 4 (đủ đề 200 câu) xong ở v43.

Spec gốc: [SPEC.md](SPEC.md). Phần tính ngày đạt nối tiếp [SPEC-tiendo.md](SPEC-tiendo.md).

## Objective
Làm đề dài dưới áp lực giờ thật ngay trong app, rồi biết mình yếu ở đâu và phải luyện bài nào.

- **Người dùng:** một mình bạn, trên laptop là chính.
- **Nhịp:** nửa đề (100 câu, khoảng 60 phút) mỗi tuần, đủ đề (200 câu, khoảng 2 tiếng) mỗi tháng.
- **Đạt khi:** nộp bài xong là thấy ngay kết quả và tối đa 3 phần cần củng cố, bấm một lần là vào bài luyện.

## Current Behavior
- App chỉ có bài ngắn 5–10 câu, không tính giờ, chọn xong là hiện đáp án.
- Listening nghe lại được thoải mái.
- Chưa có chỗ ghi kết quả của đề làm bên ngoài.

## Giả định
1. Đề trong app do Claude tự soạn theo cấu trúc TOEIC. Độ khó chỉ gần giống đề thật.
2. Listening dùng tiếng thu sẵn (từ v46), tạo bằng model Kokoro-82M (Apache 2.0) trên laptop. Không tải được thì dùng giọng của máy.
3. Một bài thi làm trọn trên một máy. Bài đang làm dở không chuyển sang máy khác.
4. Đề Prep hoặc sách thì bạn mở ở cửa sổ bên cạnh hoặc trên giấy. App chỉ giữ phiếu trả lời.

## New Behavior

### A. Đề trong app
**Kho đề.** Mỗi file `content/exams/<id>.json` là một nửa đề 100 câu. Đủ đề là hai nửa đề ghép lại theo từng Part, nên không phải soạn hai loại.

| Part | Nửa đề | Đủ đề | Đề thật |
|---|---|---|---|
| 1. Tả tranh | 3 | 6 | 6 |
| 2. Hỏi đáp | 14 | 28 | 25 |
| 3. Hội thoại | 18 (6 bài) | 36 | 39 |
| 4. Bài nói | 15 (5 bài) | 30 | 30 |
| 5. Điền câu | 15 | 30 | 30 |
| 6. Điền đoạn | 8 (2 đoạn) | 16 | 16 |
| 7. Đọc hiểu | 27 (gồm 2 bộ nhiều văn bản) | 54 | 54 |

- **Part 1 dùng ảnh giấy phép tự do** (CC0 hoặc public domain), không dùng ảnh trong đề ETS, Prep hay sách.
  - Nguồn: Openverse, Wikimedia Commons. Cần 3 ảnh mỗi nửa đề, 12 ảnh cho mỗi đợt 4 đề.
  - Claude mở xem từng ảnh rồi tự viết 4 câu mô tả. Chỉ một câu đúng, ba câu sai theo kiểu bẫy của Part 1: sai hành động, sai đồ vật, sai vị trí.
  - Chọn ảnh rõ một hành động hoặc một cách sắp đặt đồ vật. Không dùng ảnh người nổi tiếng.
  - Ảnh nén còn dưới 150 KB, rộng tối đa 1200px. `content/exams/photos.json` ghi nguồn, giấy phép và link gốc của từng ảnh.
- Câu trong đề thi **không** xuất hiện ở các bài luyện hằng ngày, và ngược lại.
- App chọn nửa đề chưa làm. Đủ đề cần hai nửa đề chưa làm. Nếu không đủ thì nói rõ và cho làm lại đề cũ, kết quả ghi "làm lại".
  - Trong các đề chưa làm, app lấy đề số lớn trước (ban đầu là Đề 7 + Đề 8) để các đề số nhỏ còn mới cho nửa đề hằng tuần. Hết đề mới thì lấy đề đã làm lâu nhất.
  - Trong Part 7, các bộ một văn bản của cả hai đề đứng trước, bộ hai và ba văn bản xếp cuối như đề thật.
- Đợt đầu có **4 nửa đề**: đủ 1 đủ đề và 2 nửa đề, khoảng một tháng. Cả 4 đã soạn xong (bạn chọn soạn luôn, không chờ góp ý Đề 1). Có góp ý độ khó thì chỉnh sau.
- Đợt hai (v45) thêm **Đề 5–8** cùng khuôn, tổng cộng 8 nửa đề: ví dụ 2 đủ đề và 4 nửa đề, khoảng hai tháng.

**Lúc thi.**
- **Trước khi bắt đầu:** màn chờ ghi số câu, thời gian và ô **Giọng đọc**: một giọng nữ, một giọng nam (kiêm người dẫn), chọn giọng thu sẵn hoặc giọng của máy. Đổi giọng là nghe mẫu ngay, app nhớ cho lần sau. Không có tiếng thu sẵn và máy cũng không có giọng tiếng Anh thì chỉ cho làm phần Reading.
- **Listening:** chạy theo audio, tốc độ 1×.
  - Có 4 giọng thu sẵn: Nữ Mỹ, Nữ Anh, Nam Mỹ, Nam Anh. Mỗi giọng một thư mục trong `content/exams/audio/`, mỗi đề một file, thêm `say.bin` cho lời người dẫn. Bài có hai người cùng giới thì vai thứ hai lấy giọng còn lại.
  - Chữ A, B, C, D trước đáp án là 16 đoạn riêng trong `scripts/letters/`, cắt từ câu nói trọn vẹn. Không để model đọc chữ cái một mình vì hay sai âm và cụt.
  - Soạn hoặc sửa đề xong thì chạy lại `scripts/exam-audio.py`. Test báo lỗi nếu còn câu nào thiếu tiếng.
  - Mỗi bài phát **một lần**, không tua, không dừng, tự chuyển bài.
  - **Câu tiếp (Enter):** đã chọn đủ câu của bài thì qua bài sau ngay. Còn câu trống thì phải nghe hết bài. Tới phần đọc câu hỏi của Part 3–4 thì Enter qua câu hỏi kế.
  - **Đồng hồ:** thời gian còn lại của cả phần Listening, giảm theo khi bạn qua câu sớm. Trong lúc chờ trả lời, nút Câu tiếp đếm ngược số giây còn lại.
  - Part 1 hiện ảnh và chữ A–D, 4 câu mô tả chỉ nghe, chờ 5 giây.
  - Part 2 chỉ hiện chữ A, B, C và chờ 5 giây sau mỗi câu.
  - Part 3 và 4 hiện câu hỏi cùng 4 đáp án, đọc từng câu hỏi rồi chờ 8 giây.
- **Reading:** đồng hồ đếm ngược **37 phút 30 giây** (nửa đề) hoặc **75 phút** (đủ đề). Qua lại giữa các câu tự do. Báo khi còn 10 phút và 1 phút. Hết giờ thì tự nộp.
- **Không hiện** đúng sai, giải thích hay bản dịch cho tới khi nộp.
- **Dải số câu** cho thấy câu nào đã chọn, câu nào còn trống, bấm để nhảy tới (Reading). Nộp khi còn câu trống thì hỏi lại một lần.
- **Phím tắt:** `A`–`D` để chọn, `←` `→` để chuyển câu ở Reading, `↑` `↓` để đổi câu trong một bài Part 3–4, `Enter` để qua câu tiếp ở Listening.
- **Giọng đọc lỗi giữa chừng:** app dừng lại, cho nghe tiếp từ bài đó hoặc bỏ Listening để qua Reading.
- Cả 8 đề chưa có câu hỏi kèm biểu đồ như đề thật.
- **Bố cục laptop:** bài đọc bên trái, câu hỏi bên phải, mỗi bên cuộn riêng. Điện thoại xếp dọc và vẫn làm được.

**Không mất bài.**
- Mỗi lần chọn là lưu ngay trên máy. Tải lại trang thì hiện "Làm tiếp" hoặc "Bỏ bài".
- Giờ Reading tính theo mốc kết thúc, nên đóng app đồng hồ vẫn chạy. Quá giờ thì lần mở sau app nộp những gì đã chọn.
- Listening bị ngắt thì tiếp tục từ đầu bài đang nghe dở. Kết quả ghi "có ngắt quãng".
- Đang thi thì qua nửa đêm app **không** tự tải lại trang.

### B. Phiếu trả lời cho đề bên ngoài
1. Đặt tên đề, chọn các Part sẽ làm và số phút. App điền sẵn 45 phút cho Listening, 75 phút cho Reading, 120 phút cho cả đề. Bạn sửa được.
2. Đồng hồ chạy. Phiếu có số câu theo đề thật (1–200). Gõ `A`–`D` là chọn và tự nhảy câu tiếp. Part 2 chỉ có A–C.
3. Nộp xong thì nhập đáp án đúng: dán một chuỗi (`ABDC…` hoặc `101. A 102. C …`) hoặc bấm từng câu. Số đáp án không khớp số câu thì app báo thiếu ở câu nào.
4. Chưa có đáp án thì để sau, bài nằm ở trạng thái "chờ đáp án".

**Chữa câu sai.** Chỉ có đáp án thì app biết bạn sai *câu nào* chứ không biết sai *vì sao*. Vì vậy sau khi chấm, app liệt kê riêng các câu sai để bạn mở lời giải của Prep hoặc sách bên cạnh rồi bấm:
- **Vì sao sai** (một chạm): không biết từ, hiểu sai ngữ pháp, nghe không kịp, đọc không hiểu, hết giờ hoặc đoán, nhầm lẫn.
- **Dạng câu** (một chạm): chỉ hiện các dạng có trong Part đó, bằng tiếng Việt kèm ví dụ ngắn. Có nút "Không rõ".
- **Từ chưa biết** (tùy chọn): gõ vài từ tiếng Anh. Danh sách này vào báo cáo để Claude soạn thành thẻ mới.

Bước này bỏ qua được, dừng giữa chừng rồi làm tiếp sau cũng được. Câu nào chưa chữa thì chỉ tính theo Part.

**Khi cần chữa kỹ:** bạn gửi báo cáo cùng ảnh chụp các câu sai vào chat với Claude. Claude xác định dạng câu, giải thích, rồi tự viết câu mới cùng dạng để đưa vào bài luyện. Ảnh chụp và câu gốc không vào app, không vào repo.

Phiếu **chỉ lưu** số câu, chữ cái A–D, dạng câu, lý do sai và các từ lẻ. Không có chỗ nhập câu hỏi, bài đọc hay audio.

### C. Kết quả và đánh giá
Hiện ngay khi nộp, xem lại được bất cứ lúc nào:
- **Số câu đúng** của Listening, Reading và từng Part, kèm so sánh với lần thi trước cùng loại.
- **Không hiện điểm TOEIC ước lượng.** ETS không công bố bảng quy đổi. Đã tìm ngày 2026-12-22: đề mẫu chính thức của ETS không có bảng này, các bảng trên mạng không rõ nguồn gốc.
- **Tốc độ đọc:** thời gian đã dùng cho Part 5, 6, 7 so với mốc 10, 10, 55 phút (nửa đề thì chia đôi), và số câu bỏ trống. Chỉ có ở đề trong app.
- **Cần củng cố:** tối đa 3 mục, mỗi mục có lý do bằng số và link vào bài luyện.
  - Đề trong app: xét theo dạng câu có từ 3 câu trở lên và đúng dưới 70%, sai nhiều xếp trước.
  - Đề bên ngoài, đã chữa câu sai: xếp theo dạng câu và lý do có từ 2 câu sai trở lên. Lý do chính cũng đổi gợi ý, ví dụ "không biết từ" thì dẫn tới Ôn thẻ.
  - Đề bên ngoài, chưa chữa: chỉ biết theo Part, app nói rõ và mời chữa.
  - Part 1 chưa có bài luyện riêng, nên link dẫn tới xem lại chính các câu Part 1 vừa sai.
- **Xem lại từng câu:** đáp án của bạn, đáp án đúng, giải thích, bản dịch, nghe lại. Chỉ có ở đề trong app.
- **Tải báo cáo cho Claude** (`.md`): toàn bộ số liệu trên cùng các câu sai. Bạn gửi file này vào chat để mình nhận xét kỹ hơn. Báo cáo của đề bên ngoài có số câu, dạng câu, lý do sai và từ chưa biết.

### D. Nối vào app
- Địa chỉ `#/exam`. Lối vào ở Học nhanh và Tiến độ. Thanh điều hướng giữ 5 mục như cũ.
- Tiến độ có danh sách các lần thi: ngày, tên đề, số câu đúng.
- Một lần nộp bài tính là "ít nhất 1 bài" của ngày đó. Vẫn phải hết thẻ thì ngày mới **đạt**. Lịch ghi "Thi thử 68/100". Thông báo 20:00 cũng tính theo cách này.

### E. Dữ liệu (Firestore, cần bạn duyệt)
Thêm **một** nhóm mới, không sửa nhóm nào đang có. Rules hiện tại đã cho phép nên không phải đổi.

`users/{uid}/exams/{id}`:
```js
{
  source: "app",
  title: "Đề 1",
  units: ["e01"],
  numbers: [1, 2, 3],
  answers: "ACB-…",
  key: "ACD…",
  seconds: { part5: 540, part6: 280, part7: 1390 },
  startedAt: 0, submittedAt: 0,
  review: { 101: { tag: "voice", cause: "grammar" } },
  words: ["itinerary"],
  repeat: false, interrupted: false,
  device: "laptop"
}
```
- `source` là `app` hoặc `sheet`. Câu bỏ trống ghi `-`. `key` là `null` khi đang chờ đáp án.
- `review` và `words` chỉ dùng cho đề bên ngoài.
- Điểm và phần yếu tính lại từ `answers` và `key`, không lưu riêng.
- Câu thi **không** ghi vào `attempts`, để thống kê luyện tập không bị trộn.

## Thứ tự làm
Ba phần dùng chung một dạng kết quả, mỗi bước đều dùng được ngay:
1. Phiếu trả lời, kết quả và lưu trữ (B, C, D, E). Xong bước này là làm được đề Prep hoặc sách.
2. Phòng thi trong app và nửa đề đầu tiên (A).
3. 3 nửa đề còn lại.
4. Đủ đề 200 câu, ghép từ hai nửa đề.

## Project Structure
```
content/exams/*.json    nửa đề, chỉ tải khi mở đề
content/exams/img/      ảnh Part 1, nguồn và giấy phép ở photos.json
js/exam.js              ghép đề, chấm, phần yếu, đọc chuỗi đáp án (thuần, có test)
js/views/exam.js        trang Thi thử, phiếu trả lời, kết quả
js/views/examroom.js    màn chờ, phòng thi, xem lại từng câu
tests/exam.test.js  tests/room.test.js
```
Dùng lại `js/speech.js`, `js/report.js`, `js/quick.js` và các hàm kiểm tra trong `js/content.js`.

## Success Criteria
**Test tự động (`node --test`):**
- Mỗi nửa đề có đúng 3/14/18/15/15/8/27 câu, qua hết các hàm kiểm tra nội dung, id và câu chữ không trùng ngân hàng luyện tập hay đề khác.
- Mỗi ảnh Part 1 có file thật, dưới 150 KB, và có nguồn cùng giấy phép CC0 hoặc public domain.
- Đáp án đúng rải đều: mỗi chữ A–D chiếm 15–35% trong số câu 4 lựa chọn.
- Ghép hai nửa đề ra 200 câu, đúng thứ tự Part.
- Chuỗi đáp án: đọc được cả hai dạng dán, báo đúng câu thiếu.
- Phần yếu: đúng ngưỡng (đề trong app: 3 câu và 70%, đề bên ngoài đã chữa: 2 câu sai), không quá 3 mục, link đều mở được.
- Quá giờ khi app đang đóng thì mở lại là nộp đúng những gì đã chọn.
- Ngày có thi thử và hết thẻ là **đạt**. Có thi thử nhưng chưa hết thẻ thì không.

**Kiểm tra trên Chrome:**
- Làm hết một nửa đề ở 1440px. Tải lại trang giữa Listening và giữa Reading đều không mất câu nào.
- Trong lúc thi, màn hình không lộ đáp án hay giải thích.
- 390px và 1440px không cuộn ngang, nút ít nhất 44px, console sạch.
- Ngắt mạng sau khi đã vào đề vẫn làm và nộp được, có mạng thì tự đồng bộ.

**Không được đổi:** bài luyện hằng ngày, lịch ôn thẻ, dữ liệu đã có, tốc độ mở Học nhanh (đề chỉ tải khi mở).

## Boundaries
- **Always:** Đề trong app do Claude tự viết. Giao diện dùng skill impeccable và giữ thế giới DESIGN.md.
- **Ask first:** thêm trường hay nhóm Firestore ngoài mục E. Dùng ảnh có giấy phép khác CC0 hoặc public domain.
- **Never:** chép câu hỏi, bài đọc, ảnh hoặc audio từ Prep, ETS hay sách vào app, repo hoặc báo cáo. Tự động đăng nhập hay lấy dữ liệu từ Prep. Lưu tài khoản Prep.

## Out of Scope (Deferred)
- **Bài luyện Part 1 hằng ngày:** cần nhiều ảnh hơn, làm sau khi thấy Part 1 thật sự yếu.
- **Đánh dấu câu để xem lại:** dải số câu đã cho thấy câu trống, thêm sau nếu thấy thiếu.
- **Học nhanh tự ưu tiên phần yếu từ đề thi:** kết quả đã có link, chờ có vài lần thi rồi tính.
- **AI trên laptop tự nhận dạng câu sai:** đã đo ngày 2026-12-22 với 40 câu Part 5 có nhãn sẵn, `qwen3.5:4b` đoán đúng 23/40 (58%), 31/40 nếu cho đoán hai dạng. Sai nhiều quá để chẩn đoán, nên bạn tự bấm hoặc gửi Claude.
- **Biểu đồ điểm thi theo thời gian:** cần ít nhất 4–5 lần thi mới có ý nghĩa.
- **Làm dở trên laptop, tiếp trên điện thoại.**

## Đã chốt với bạn (2026-12-22)
1. Phiếu trả lời làm trước, phòng thi trong app làm sau.
2. Không có nút tạm dừng.
3. Đồng ý thêm nhóm `exams` trên Firestore theo mục E.
