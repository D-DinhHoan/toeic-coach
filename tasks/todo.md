# TODO: TOEIC Coach V1

Plan: [tasks/plan.md](plan.md) · Spec: [spec/SPEC.md](../spec/SPEC.md)

Cách kiểm tra chung cho mọi task:
- `node --test` xanh.
- Mở `python -m http.server 8000`, kiểm tra bằng Chrome DevTools: console không lỗi, giao diện ở 390px.

---

## Phase 0: Chứng minh 3 tích hợp rủi ro

### T1: Khung PWA chạy offline ✅ (2026-12-19)
App mở được, có thanh điều hướng giữa các màn (tạm thời để trống), cài được lên màn hình chính, và mở lại được khi offline.
- **Tiêu chí đạt:**
  - [x] DevTools → Application: manifest hợp lệ (3 icon, standalone), service worker activated, cache 21 file.
  - [x] Bật Offline rồi tải lại trang: app vẫn hiện, console không lỗi.
  - [x] `config.js` có `OLLAMA_URL`, `MODEL`, `CACHE_VERSION`.
  - [x] Thêm: giao diện thế giới "bản mẫu chữ" (impeccable), font tự host có tiếng Việt, icon Tc, màn Học nhanh, `?demo` để xem dữ liệu mẫu.
- **Kiểm tra:** thủ công bằng DevTools; `node --test` (mastery 5/5).
- **Phụ thuộc:** —
- **File:** `index.html`, `manifest.webmanifest`, `sw.js`, `css/style.css`, `css/fonts.css`, `js/app.js`, `js/mastery.js`, `js/state.js`, `js/views/*.js`, `config.js`, `assets/`
- **Cỡ:** M

### T2: Firebase đăng nhập và đồng bộ, kể cả khi offline ✅ (2026-12-20; phần offline→sync kiểm ở T4 trên điện thoại)
Đăng nhập Google, ghi và đọc dữ liệu trong `users/{uid}`, bật lưu offline, và đặt rules để chỉ chính bạn truy cập được.
- **Tiêu chí đạt:**
  - [x] Đăng nhập xong thấy tên tài khoản. Đăng nhập lỗi khi app đã cài lên màn hình chính thì tự chuyển cách đăng nhập khác.
  - [ ] Ghi một document khi offline; bật mạng lại thì document có trên Firestore console.
  - [x] `firestore.rules`: chỉ `request.auth.uid == uid` được đọc và ghi.
  - [x] SDK Firebase được service worker cache, nên app vẫn mở được khi offline.
  - [x] Thêm: `run.bat` để tự chạy app trên laptop; app vẫn chạy khi chưa có cấu hình Firebase.
- **Kiểm tra:** thủ công bằng DevTools offline và Firestore console.
- **Phụ thuộc:** T1, cùng với việc bạn tạo project Firebase.
- **File:** `js/store.js`, `config.js`, `sw.js`, `firestore.rules`, `docs/setup.md`
- **Cỡ:** M

### T3: Chấm bài bằng Ollama từ trình duyệt ✅ (2026-12-20)
Hàm `gradeTranslation()` gọi Ollama với JSON schema, kiểm tra kết quả trả về, thử lại 1 lần, và trả `pending` nếu lỗi.
- **Tiêu chí đạt:**
  - [x] `grader.test.js` cover các trường hợp: kết quả hợp lệ, sai schema rồi thử lại, fetch lỗi trả `pending` (mock fetch).
  - [x] Từ trang `localhost:8000`, chấm câu 24 của bài placement ra 3 điểm và danh sách lỗi.
  - [x] Đã đặt `OLLAMA_ORIGINS` và khởi động lại Ollama. (Warm-up 12s, chấm 26s; bắt đúng board/headquarters/chủ động-bị động.)
- **Kiểm tra:** `node --test` và kiểm tra thủ công.
- **Phụ thuộc:** T1
- **File:** `js/grader.js`, `tests/grader.test.js`, `config.js`
- **Cỡ:** S

### T4: Deploy lên GitHub Pages, kiểm tra trên điện thoại ✅ (2026-12-20)
- **Tiêu chí đạt:**
  - [x] `git init`, có `.gitignore` và `README.md` bản tạm; push lên `D-DinhHoan/toeic-coach`; bật Pages. Trang Pages: SW active, cache 26 file, mở được khi offline (DevTools 390px), console sạch.
  - [x] Điện thoại mở link, cài lên màn hình chính, đăng nhập; bật chế độ máy bay rồi mở lại vẫn chạy.
  - [x] Laptop (Chrome), tại `d-dinhhoan.github.io`: gọi được Ollama (CORS ok) (nếu không được thì ghi lại và chuyển sang dự phòng `localhost:8000`); `speechSynthesis.getVoices()` có giọng tiếng Anh.
- **Kiểm tra:** thủ công trên điện thoại thật và Brave.
- **Phụ thuộc:** T1–T3, cùng với việc bạn tạo repo.
- **File:** `.gitignore`, `README.md`, `docs/setup.md`
- **Cỡ:** S

### Checkpoint A
- [x] Điện thoại offline mở được, đăng nhập, laptop chấm được một câu.
- [x] **Bạn đã xem kết quả (2026-12-20).**

---

## Phase 1: Ôn từ vựng

### T5: Lịch ôn Leitner và giới hạn từ mới ✅
- **Tiêu chí đạt:**
  - [ ] `nextReview(box, correct, today)`: đúng thì lên hộp, sai thì về hộp 0, không vượt hộp cuối.
  - [ ] `dueCards(cards, today)` và `newCardsToday(settings, dueCount, introducedToday)`: trả 0 khi đang tồn hơn 50 thẻ đến hạn.
- **Kiểm tra:** `node --test`
- **Phụ thuộc:** —
- **File:** `js/srs.js`, `tests/srs.test.js`
- **Cỡ:** S

### T6: Content từ vựng và cấu trúc, kèm test kiểm tra content ✅ (223 thẻ, 63 nhiều nghĩa, 22 cấu trúc)
- **Tiêu chí đạt:**
  - [ ] `vocab.json` có ≥ 200 thẻ, đủ khoảng 40 từ sai trong bài placement, và ≥ 40 thẻ có tag `polysemy`.
  - [ ] `grammar.json` có ≥ 20 cấu trúc, phủ 4 nhóm điểm yếu.
  - [ ] `content.js` kiểm tra content đúng dạng; `content.test.js` kiểm tra `id` không trùng và đủ số lượng tối thiểu.
- **Kiểm tra:** `node --test`
- **Phụ thuộc:** —
- **File:** `content/vocab.json`, `content/grammar.json`, `js/content.js`, `tests/content.test.js`
- **Cỡ:** M

### T7: Màn ôn thẻ (giao diện điện thoại trước) ✅ (thẻ nhiều nghĩa = trắc nghiệm có bẫy; thẻ khác = lật, tự chấm)
Mặt trước thẻ là từ và câu ví dụ. Lật thẻ thấy nghĩa công sở, nghĩa thường gặp và câu dịch. Có 2 nút "Nhớ" / "Quên". Thẻ từ mới và thẻ đến hạn trộn chung.
- **Tiêu chí đạt:**
  - [ ] Mỗi lần trả lời là ghi vào `cards/{id}` trên Firestore, kể cả khi offline.
  - [ ] Nút bấm ≥ 44px, không cuộn ngang ở 390px.
- **Kiểm tra:** thủ công. Ôn thẻ khi offline, rồi kiểm tra trên thiết bị khác.
- **Phụ thuộc:** T2, T5, T6
- **File:** `js/views/review.js`, `js/store.js`, `js/app.js`, `style.css`
- **Cỡ:** M

### Checkpoint B
- [ ] Đạt Success Criteria 1–2 với thẻ thật.
- [ ] `node --test` xanh.

---

## Phase 2: Reading

### T8: Part 5 và màn trắc nghiệm dùng chung ✅
- **Tiêu chí đạt:**
  - [x] `part5.json` có ≥ 60 câu, gắn tags điểm yếu.
  - [x] Màn `reading.js` dùng chung cho mọi bài trắc nghiệm: chọn đáp án → hiện đúng/sai và giải thích tiếng Việt → lưu attempt.
  - [x] Mỗi bài khoảng 10 câu; dừng giữa chừng thì câu đã làm vẫn được lưu.
- **Kiểm tra:** `node --test` và thủ công.
- **Phụ thuộc:** T7
- **File:** `content/part5.json`, `js/views/reading.js`, `js/store.js`, `tests/content.test.js`
- **Cỡ:** M

### T9: Part 6 và Part 7 ✅
- **Tiêu chí đạt:**
  - [x] `part6.json` có ≥ 8 đoạn, mỗi đoạn 4 chỗ trống.
  - [x] `part7.json` có ≥ 12 bài (có cả bài đơn và bài kép).
  - [x] Màn `reading.js` hiện đoạn văn phía trên câu hỏi; đoạn văn cuộn được trên điện thoại.
- **Kiểm tra:** `node --test` và thủ công.
- **Phụ thuộc:** T8
- **File:** `content/part6.json`, `content/part7.json`, `js/views/reading.js`, `tests/content.test.js`
- **Cỡ:** M

### T10: Dịch câu, lưu bài chờ chấm ✅
- **Tiêu chí đạt:**
  - [x] `translate.json` có ≥ 80 câu, từ B1 đến B2+, gắn tags.
  - [x] Nộp bài thì hiện bản dịch tham chiếu ngay, và lưu attempt với `status: "pending"`.
  - [x] Đang trên laptop và Ollama sẵn sàng thì chấm luôn.
- **Kiểm tra:** `node --test` và thủ công trên điện thoại và laptop.
- **Phụ thuộc:** T3, T7
- **File:** `content/translate.json`, `js/views/translate.js`, `js/store.js`, `tests/content.test.js`
- **Cỡ:** M

### T11: Hàng chờ chấm ✅
- **Tiêu chí đạt:**
  - [x] Mở app trên laptop thì gửi warm-up cho model, rồi hiện banner "N bài chờ chấm".
  - [x] Bấm "Chấm hết" thì chấm lần lượt từng bài và cập nhật trạng thái.
  - [x] Bài chấm lỗi vẫn giữ `pending`, không bị mất.
  - [x] Xem lại được kết quả chấm của từng bài.
- **Kiểm tra:** thủ công theo Success Criteria 4 (tắt rồi bật Ollama).
- **Phụ thuộc:** T10
- **File:** `js/grader.js`, `js/views/translate.js`, `js/app.js`
- **Cỡ:** S

### Checkpoint C
- [ ] Đạt Success Criteria 4–5.
- [ ] `node --test` xanh.

---

## Phase 3: Listening và Writing

### T12: Listening Part 2/3/4 ✅
- **Tiêu chí đạt:**
  - [x] `listening.json` có Part 2: 40, Part 3: 10, Part 4: 8. Mỗi bài có người nói, transcript và câu hỏi.
  - [x] Hội thoại Part 3 dùng 2–3 giọng khác nhau.
  - [x] Chọn giọng và tốc độ (0.8 / 1 / 1.2); lựa chọn được lưu vào `settings`.
  - [x] Transcript chỉ hiện sau khi trả lời.
- **Kiểm tra:** `node --test` và thủ công trên Brave, Chrome và điện thoại offline.
- **Phụ thuộc:** T8
- **File:** `content/listening.json`, `js/views/listening.js`, `tests/content.test.js`, `style.css`
- **Cỡ:** M

### T13: Writing ✅
- **Tiêu chí đạt:**
  - [x] `writing.json` có 10 đề viết câu với từ cho sẵn, 4 đề email, 4 đề viết ý kiến.
  - [x] Có prompt chấm riêng cho Writing (vẫn ra 3 cột điểm và danh sách lỗi), dùng chung hàng chờ `pending`.
  - [x] Writing không xuất hiện trong màn "Học nhanh".
- **Kiểm tra:** `node --test` và thủ công.
- **Phụ thuộc:** T11
- **File:** `content/writing.json`, `js/views/writing.js`, `js/grader.js`, `tests/grader.test.js`
- **Cỡ:** M

---

## Phase 4: Học nhanh và tiến độ

### T14: Màn "Học nhanh" ✅
Hàm thuần `pickNext(state)` quyết định bài tiếp theo theo thứ tự: thẻ đến hạn → từ mới → điểm yếu (tag sai nhiều nhất) → Part ít làm nhất, xen kẽ Reading và Listening.
- **Tiêu chí đạt:**
  - [x] `quick.test.js` kiểm tra thứ tự ưu tiên ở trên.
  - [x] Màn mở trong ≤ 2 giây; 1 chạm là vào bài; mỗi bài khoảng 5 phút.
- **Kiểm tra:** `node --test` và thủ công.
- **Phụ thuộc:** T7, T9, T10, T12
- **File:** `js/quick.js`, `js/views/quick.js`, `tests/quick.test.js`
- **Cỡ:** M

### T14b: Ôn lẻ (luyện từ trộn 3 kiểu) ✅
Spec: `spec/SPEC-drill.md`.
- **Tiêu chí đạt:**
  - [x] `drill.test.js`: chọn thẻ yếu trước, không lặp trong phiên; đục lỗ được ≥ 200/223 từ; chấm gõ (đúng, sai 1 chữ, sai dạng, sai hẳn); sai thì due ngày mai và tụt 1 hộp, đúng thì giữ nguyên.
  - [x] Một lượt 8 thẻ có đủ 3 kiểu (nghe → nghĩa, nghĩa → gõ từ, câu khuyết có nghe), chạy ở 390px và 1440px.
  - [x] Vào được từ màn "Hết thẻ" và "Xong" của Ôn thẻ.
- **Kiểm tra:** `node --test` và thủ công trên Chrome, điện thoại offline.
- **Phụ thuộc:** T7, T12
- **File:** `js/drill.js`, `js/views/drill.js`, `js/views/review.js`, `js/app.js`, `tests/drill.test.js`, `css/style.css`
- **Cỡ:** M

### T15: Dashboard và xuất báo cáo ✅
- **Tiêu chí đạt:**
  - [x] `report.js` tính từ dữ liệu attempts và cards: 3 cột điểm theo tuần, tỉ lệ đúng theo Part, top tag lỗi, số từ đã thuộc (hộp ≥ 3) so với mục tiêu 1.500, và tạo file Markdown báo cáo.
  - [x] Dashboard vẽ đường điểm bằng SVG, có baseline.
  - [x] Nút "Xuất báo cáo" tải về file `.md`.
- **Kiểm tra:** `node --test` và thủ công.
- **Phụ thuộc:** T14
- **File:** `js/report.js`, `js/views/progress.js`, `tests/report.test.js`
- **Cỡ:** M

### T16: Baseline, README, kiểm tra cuối ✅
- **Tiêu chí đạt:**
  - [x] Lần đăng nhập đầu tiên thì ghi `baseline` 5 / 6.5 / 5.
  - [x] `README.md` (tiếng Anh, để làm portfolio GitHub) có mô tả, ảnh chụp màn hình, kiến trúc, cách chạy.
  - [x] Đã kiểm tra màn 390px cho mọi view; đã tăng `CACHE_VERSION`.
- **Kiểm tra:** đi lần lượt 11 Success Criteria.
- **Phụ thuộc:** T15
- **File:** `js/store.js`, `README.md`, `sw.js`, `style.css`
- **Cỡ:** S

### Checkpoint cuối
- [x] Đạt đủ 11 Success Criteria. (Bạn đã thử Listening và Ôn lẻ offline trên điện thoại ngày 2026-12-21.)
- [x] `node --test` xanh.
- [ ] Bạn dùng thử 2–3 ngày trước khi chốt V1.

## Phase 4: Tiến độ (spec/SPEC-tiendo.md, spec/SPEC-push.md)

### T17: daylog: ghi lại mỗi ngày học gì ✅
- **Tiêu chí đạt:**
  - [x] Ôn thẻ, từ mới, Ôn lẻ và "Hết thẻ" được cộng vào `days/{ngày}` bằng `increment` + `merge`. Khi chưa đăng nhập thì lưu ở localStorage, đăng nhập thì gộp lên.
  - [x] `js/daylog.js` có hàm trạng thái ngày (đạt / có học / bỏ / trống / đang mở), tổng hợp chi tiết ngày, nhịp lộ trình. Có test.
- **File:** `js/daylog.js`, `js/store.js`, `js/app.js`, `js/views/review.js`, `js/views/drill.js`, `tests/daylog.test.js`
- **Cỡ:** M

### T18: Lịch tháng trên Học nhanh ✅
- **Tiêu chí đạt:**
  - [x] Lưới tháng 7 cột, độ đậm chữ theo lượng học, ngày đạt gạch chân xanh, ngày bỏ viền nét đứt, có khung hôm nay, nút ‹ › chuyển tháng.
  - [x] Bấm hoặc Enter vào một ngày thì mở chi tiết ngay bên dưới. Chuyển ngày được bằng phím mũi tên, mỗi ô có `aria-label`.
  - [x] Ở 390px không cuộn ngang, ô cao ≥ 44px. Màn Học nhanh dưới 1 giây khi giả lập CPU chậm 6 lần.
- **File:** `js/views/calendar.js`, `js/views/quick.js`, `css/style.css`
- **Cỡ:** M

### T19: Giám sát và câu kháy ✅
- **Tiêu chí đạt:**
  - [x] Đầu màn Tiến độ có khối Giám sát: số ngày đạt / có học / bỏ trong tháng, đợt bỏ gần nhất, nhịp lộ trình, hàng ô 28 ngày.
  - [x] `content/jabs.json` có 50 câu, chia 7 tình huống (thêm `halfDone`). `js/jabs.js` chọn câu theo thứ tự ưu tiên, giữ cùng một câu trong ngày. Có test.
  - [x] Câu kháy hiện ở đầu màn Học nhanh.
- **File:** `js/jabs.js`, `content/jabs.json`, `js/views/progress.js`, `js/views/quick.js`, `tests/daylog.test.js`
- **Cỡ:** M

### Checkpoint: Tiến độ
- [x] `node --test` xanh. Đã kiểm tra trên Chrome ở 390px và 1440px.
- [ ] Thử ghi dữ liệu thật từ 2 máy (chờ bạn).

### T20: Thông báo đẩy 20:00 (spec/SPEC-push.md)
- **Tiêu chí đạt:**
  - [x] Nút "Bật nhắc 20:00" ở khối Giám sát: lưu token FCM vào `meta/push`.
  - [x] `sw.js` hiện thông báo khi nhận push; bấm vào thông báo thì mở màn Học nhanh.
  - [x] `scripts/nudge.mjs` và `.github/workflows/nudge.yml`: dùng chung `nudgeFor` với app (đã có test).
  - [x] Có secret `FIREBASE_SERVICE_ACCOUNT` trên GitHub (2026-12-22).
  - [x] Chạy tay workflow thì điện thoại nhận được thông báo sau khoảng 30 giây (bạn đã thử ngày 2026-12-22).
- **Phụ thuộc:** T17, T19, cùng VAPID key và service account từ bạn.
- **Cỡ:** M

### T21: Câu gây tò mò + 100 câu kháy (spec/SPEC-hooks.md) ✅
- [x] `js/hooks.js` chọn từ 4 nguồn: sắp thuộc, lỗi của bạn, từ nhiều nghĩa, mẹo TOEIC (`content/tips.json`, 22 mẹo). Có test.
- [x] `content/jabs.json` có 100 câu. Thêm chủ đề tương lai đen tối và tiền, công sức bố mẹ.
- [x] Màn Học nhanh: câu tò mò nằm dưới câu kháy. Thông báo: tiêu đề là câu kháy, nội dung là câu tò mò, bấm vào thì mở đúng thẻ hoặc bài.

## Phase 5: Thi thử (spec/SPEC-exam.md)

### T22: Phiếu trả lời: logic, lưu trữ, ngày đạt ✅
- **Tiêu chí đạt:**
  - [x] `js/exam.js`: tạo phiếu, đọc chuỗi đáp án (2 dạng), chấm, phần yếu, báo cáo. Có test.
  - [x] `users/{uid}/exams` được tải, gộp từ máy lên và lưu. Lịch, Tiến độ và thông báo 20:00 tính lần nộp bài là 1 bài.
- **Kiểm tra:** `node --test`
- **File:** `js/exam.js`, `js/daylog.js`, `js/store.js`, `js/app.js`, `js/jabs.js`, `scripts/nudge.mjs`
- **Cỡ:** M

### T23: Phiếu trả lời: giao diện ✅
- **Tiêu chí đạt:**
  - [x] `#/exam`: tạo phiếu, làm có đồng hồ, tải lại trang không mất câu nào, hết giờ tự nộp.
  - [x] Nhập đáp án, xem kết quả, chữa câu sai, tải báo cáo.
  - [x] Lối vào ở Học nhanh và Tiến độ. 390px và 1440px không cuộn ngang, console sạch.
- **Kiểm tra:** Chrome ở 390px, 900px (nửa màn hình cạnh Prep) và 1440px.
- **Phụ thuộc:** T22
- **File:** `js/views/exam.js`, `js/views/quick.js`, `js/views/progress.js`, `js/views/calendar.js`, `css/style.css`
- **Cỡ:** M

### T24: Phòng thi trong app và nửa đề đầu tiên (gồm 3 ảnh Part 1) ✅
- **Tiêu chí đạt:**
  - [x] `content/exams/e01.json` có 3/14/18/15/15/8/27 câu, qua hết hàm kiểm tra nội dung. 3 ảnh CC0, dưới 150 KB, ghi nguồn ở `photos.json`.
  - [x] Listening tự chạy một lượt, Reading có đồng hồ, tải lại giữa hai phần không mất câu nào, hết giờ tự nộp kể cả khi đóng app.
  - [x] Kết quả có phần cần củng cố, thời gian từng Part, xem lại từng câu, báo cáo.
  - [x] Không có giọng đọc thì vẫn làm được Reading. Mất mạng sau khi vào đề vẫn làm và nộp được.
- **Kiểm tra:** `node --test`, Chrome ở 390, 900, 1366×680 và 1440px.
- **File:** `js/exam.js`, `js/content.js`, `js/views/examroom.js`, `js/views/exam.js`, `css/style.css`, `tests/room.test.js`
- **Phụ thuộc:** T23. **Cỡ:** L

### T25: 3 nửa đề còn lại và giọng Anh-Anh ✅
- **Tiêu chí đạt:**
  - [x] `e02.json`, `e03.json`, `e04.json` đủ 3/14/18/15/15/8/27 câu, không trùng câu chữ với nhau hay với ngân hàng luyện tập. 9 ảnh CC0 mới, dưới 150 KB.
  - [x] Trang Thi thử xếp 4 đề thành lưới 2×2, không tràn ngang ở 390px.
  - [x] Có giọng en-GB thì app chọn trước giọng en-US. Vai kia không chiếm mất giọng bạn đã chọn.
- **Kiểm tra:** `node --test`, chạy trọn 3 đề trên Chrome (tua nhanh Listening), đọc thử 3 giọng Windows Anh-Anh.
- **Phụ thuộc:** T24. **Cỡ:** L

### T26: Đủ đề 200 câu ✅
- **Mô tả:** ghép hai nửa đề theo từng Part, Reading 75 phút.
- **Tiêu chí đạt:**
  - [x] Ghép ra 200 câu đúng thứ tự Part, số câu 1–200, không trùng câu, chấm và mốc giờ đúng.
  - [x] App tự lấy hai đề chưa làm. Không đủ thì nói rõ và ghi "làm lại".
  - [x] Tải lại giữa Listening và giữa Reading không mất câu, nộp được khi mất mạng, quá giờ thì tự nộp.
- **Kiểm tra:** `node --test`, chạy trọn 200 câu trên Chrome (tua nhanh Listening) ở 390, 1024, 1366 và 1440px.
- **Phụ thuộc:** T25. **Cỡ:** M

### T29: Đề 5, 6, 7, 8 ✅
- **Mô tả:** thêm 4 nửa đề cùng khuôn, đề tài mới. Trang Thi thử xếp 4 cột trên laptop.
- **Tiêu chí đạt:**
  - [x] `e05.json` đến `e08.json` đủ 3/14/18/15/15/8/27 câu, không trùng câu chữ với nhau, đề cũ hay ngân hàng luyện tập. 12 ảnh CC0 mới, dưới 150 KB.
  - [x] Đủ đề tự lấy Đề 7 + Đề 8 trước.
  - [x] Trang Thi thử với 8 đề không tràn ngang ở 390, 1280, 1366 và 1440px.
- **Kiểm tra:** `node --test`, chạy trọn 4 đề ở 1440px và đủ đề 7 + 8, Đề 5, Đề 6 ở 390px trên Chrome (tua nhanh Listening).
- **Phụ thuộc:** T26. **Cỡ:** L

### T30: Giọng thi tự nhiên và chọn được, Enter qua câu, đồng hồ Listening ✅
- **Tiêu chí đạt:**
  - [x] 4 giọng thu sẵn, mỗi giọng đủ mọi câu nghe của 8 đề và mọi cặp Đủ đề, có test canh. Mất file thì dùng giọng của máy.
  - [x] Chọn giọng nữ và giọng nam ở phòng chờ, nghe mẫu ngay, app nhớ lựa chọn.
  - [x] Chữ A, B, C, D đọc đúng và không cụt ở cả 4 giọng.
  - [x] Whisper nghe lại toàn bộ và đối chiếu với đề, câu nào lệch thì kiểm tra lại.
  - [x] Enter và nút Câu tiếp bỏ khoảng chờ khi đã chọn xong. Chưa chọn thì không lỡ tay bỏ mất bài đang nghe.
  - [x] Đồng hồ còn lại của Listening và số giây chờ của từng câu.
- **Kiểm tra:** `node --test`, Chrome ở 390px và 1440px với tiếng thật.
- **File:** `js/speech.js`, `js/exam.js`, `js/views/examroom.js`, `css/style.css`, `scripts/exam-audio.py`, `scripts/exam-lines.mjs`, `scripts/letters/`
- **Phụ thuộc:** T29. **Cỡ:** M

## Phase 8: Giao diện (spec/SPEC-look.md)

### T31: Tùy chỉnh giao diện cho cả app ✅
- **Tiêu chí đạt:**
  - [x] Trang `#/look`: bật tắt, nền tối hoặc sáng, 24 bộ màu, 2 màu riêng, ảnh hoặc video, 5 hiệu ứng, các thanh chỉnh, về mặc định.
  - [x] Tương phản chữ từ 4.5:1 với mọi bộ màu và ảnh, có test canh.
  - [x] Tắt đi thì giống bản cũ. Phòng thi không có hiệu ứng.
  - [x] Ảnh còn sau khi tải lại, file hỏng không làm mất ảnh cũ.
- **Kiểm tra:** `node --test`, Chrome ở 360, 390, 1024 và 1440px.
- **File:** `js/look.js`, `js/wall.js`, `js/views/look.js`, `css/look.css`, `css/wall.css`, `css/style.css`, `js/app.js`, `index.html`
- **Cỡ:** L

## Phase 7: Ngữ pháp (spec/SPEC-grammar.md)

### T27: Khung dữ liệu, giao diện và chỗ nối ✅
- **Tiêu chí đạt:**
  - [x] `#/grammar`: chủ điểm gợi ý kèm lý do, 16 chủ điểm theo 4 nhóm, mục thứ 6 trên thanh điều hướng.
  - [x] Trang bài học đủ 6 phần, có trục thời gian hoặc cặp câu đối chiếu, nút nghe.
  - [x] Lượt 6 câu (chọn, gõ, sửa), chấm đúng theo spec, lưu từng câu.
  - [x] Link "Học lại" ở Part 5, 6; gợi ý ở Học nhanh; số liệu ở Tiến độ, lịch, báo cáo.
- **Kiểm tra:** `node --test`, Chrome 390px và 1440px, thử mất mạng.
- **File:** `js/grammar.js`, `js/views/grammar.js`, `js/content.js`, `js/report.js`, `css/style.css`, `tests/grammar.test.js`
- **Cỡ:** L

### T28: 16 bài học, 192 câu (4 agent soạn, 2 agent soát) ✅
- **Tiêu chí đạt:**
  - [x] 16 file trong `content/lessons/` qua hàm `checkLesson`, không trùng Part 5 và đề thi.
  - [x] Hai agent làm thử toàn bộ khi chưa thấy đáp án, câu bị báo lỗi đã được sửa hoặc thay.
- **Phụ thuộc:** khung dữ liệu của T27. **Cỡ:** L
