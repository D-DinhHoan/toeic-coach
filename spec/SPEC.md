# Spec: TOEIC Coach — V1

Status: **approved** 2026-12-19 (rev 2). Repo: `github.com/D-DinhHoan/toeic-coach` (public) → `https://d-dinhhoan.github.io/toeic-coach/`.

## Objective

App học TOEIC cá nhân cho **một người dùng** (đọc hiểu B1 vững, chạm B1+).

**Vì sao:** thi TOEIC thật **trước hè 2027** (khoảng tháng 5–6/2027), **mục tiêu 600+**, và có tiếng Anh công sở dùng được.

**Xuất phát điểm** (bài test 50 câu, 2026-12-19): Từ vựng 5/10 · Ngữ pháp 6.5/10 · Ứng biến 5/10. Bốn điểm yếu app phải xoáy vào:
1. Thiếu từ vựng TOEIC công sở.
2. Chọn nghĩa đời thường thay vì nghĩa công sở (meet, board, decline, recall, firm…).
3. Nhầm chủ động / bị động với "be".
4. Cấu trúc ngụy trang đầu câu: Were it not for, Had…, Should…, Provided that, Given, Following, *have sth done*, điều kiện loại 3.

**Ưu tiên:** Reading = Listening (chính) > Writing (tùy chọn, nâng cao). Không có Speaking.

**Nhịp học:** không cố định giờ, "rảnh thì học". Vì vậy app chia mọi thứ thành **bài nhỏ khoảng 5 phút**, mở ra là học ngay, dừng giữa chừng không mất gì.

### User stories

- **Điện thoại, bất cứ đâu, kể cả offline:**
  - Mở app từ màn hình chính và học ngay: ôn thẻ đến hạn, học từ mới, cấu trúc, đọc lướt, nghe một bài ngắn, làm vài câu Part 5.
  - Dịch câu cũng được: bài được lưu lại để chấm sau, và bản dịch chuẩn hiện ngay để tự đối chiếu.
- **Laptop (học chính, khi ngồi lâu):**
  - Toàn bộ những gì có trên điện thoại.
  - AI local chấm bài dịch và Writing, kể cả các bài đã làm trên điện thoại đang chờ chấm.
  - Làm Part 6 / 7 dài, xem dashboard.
- **Tiến độ dùng chung:** học trên thiết bị nào thì thiết bị kia cũng thấy. Khi offline thì lưu tạm, có mạng lại sẽ tự đồng bộ.
- **Xem tiến độ định kỳ:** bấm "Xuất báo cáo" để có file Markdown, đưa cho Claude đọc. Claude soạn thêm nội dung nhắm vào điểm yếu mới.

## Kiến trúc

```
GitHub Pages (https, miễn phí)  ──  web app tĩnh + content JSON
        │ cài lên màn hình chính như một app (PWA), service worker cache toàn bộ → chạy offline
        ▼
[Điện thoại]  [Laptop]  ──  tiến độ lưu ở Firestore, có offline persistence, tự sync khi có mạng
                  │
                  └── chỉ trên laptop: trình duyệt gọi thẳng Ollama http://localhost:11434 (qwen3.5:4b)
```

- **Không có server riêng.** App là các file tĩnh host trên GitHub Pages. Repo GitHub chính là nơi chứa app.
- **Đồng bộ:** dùng Firebase Firestore (gói miễn phí), đăng nhập Google một lần trên mỗi thiết bị.
  - Firestore tự lưu offline và tự đồng bộ lại khi có mạng, nên mình không phải viết code đồng bộ.
  - Security rules: chỉ tài khoản của bạn đọc và ghi được dữ liệu của bạn.
- **AI chấm:** trình duyệt trên laptop gọi Ollama ở `localhost`. Ollama cần biến môi trường `OLLAMA_ORIGINS` cho phép domain GitHub Pages.
  - Trên điện thoại, hoặc khi laptop chưa bật Ollama: bài làm có trạng thái `pending`.
  - Lần sau mở app trên laptop sẽ thấy "N bài chờ chấm"; bấm một nút là chấm hết.
- **Nội dung học:** file JSON trong `content/`, do Claude soạn, version trong git, được service worker cache để dùng offline. AI local **chỉ chấm**, không sinh đề.
- **Âm thanh Listening:** Web Speech API (`speechSynthesis`), chọn giọng và tốc độ. Mặc định ưu tiên giọng Anh-Anh có sẵn trong máy. Riêng đề thi thử dùng tiếng thu sẵn, xem `SPEC-exam.md`.
  - Trên điện thoại, giọng Android hoặc iOS có sẵn trong máy chạy được offline.
- **Lịch ôn thẻ:** Leitner 6 hộp, khoảng cách ôn [1, 2, 4, 7, 15, 30] ngày.
  - Đúng thì lên hộp, sai thì về hộp 1.
  - Mặc định 10 từ mới mỗi ngày, chỉnh được.
  - Nếu tồn hơn 50 thẻ đến hạn thì tạm dừng phát từ mới, để không bị ngợp sau những ngày bận.

### Modules và thứ tự build

| Module | Trách nhiệm | Phụ thuộc |
|---|---|---|
| `shell` | Khung PWA, service worker, nạp và kiểm tra content, điều hướng, mobile-first | — |
| `store` | Đăng nhập Google, Firestore (attempts, cards, settings), chạy offline | shell |
| `srs` | Thẻ từ vựng, cấu trúc; lịch Leitner; màn ôn | store |
| `reading` | Dịch câu (lưu `pending`), Part 5 / 6 / 7 trắc nghiệm | store |
| `listening` | Part 2 / 3 / 4 bằng speechSynthesis, hiện transcript sau khi trả lời | store |
| `grader` | Gọi Ollama ở localhost, ép JSON schema, chấm hàng chờ `pending` | store |
| `writing` | 3 dạng bài, chấm bằng grader (tùy chọn) | grader |
| `progress` | Màn "Học nhanh", dashboard 3 cột, nút xuất báo cáo | tất cả ở trên |

Build order: shell → store → srs → reading, listening → grader → writing → progress.

Mọi bài làm dùng chung một dạng `attempt`, nên thêm Part mới không phải sửa phần cũ.

## Tech Stack

- **Frontend:** HTML, CSS và JavaScript thuần (ES modules), **không build step**, không framework.
- **Đồng bộ:** Firebase JS SDK (Auth + Firestore), import qua CDN dạng ES module. Đây là dependency ngoài duy nhất.
- **AI:** Ollama 0.40.24 (`D:\Ollama`), model `qwen3.5:4b`. Gọi `think: false`, `format` = JSON schema, `keep_alive: "30m"`. Model đặt trong `config.js`, đổi bằng một dòng.
- **Test:** `node --test` có sẵn trong Node 24 (không cần cài thêm). Logic thuần (srs, kiểm tra content, parse kết quả grader, báo cáo) tách ra file không đụng DOM để test được.
- **Chạy thử trên máy:** `python -m http.server 8000` (localhost cũng chạy được service worker).

## Commands

```
Dev:     python -m http.server 8000        → http://localhost:8000
Test:    node --test
Deploy:  git push   (GitHub Pages tự cập nhật từ nhánh main)
Ollama:  setx OLLAMA_ORIGINS "https://d-dinhhoan.github.io,http://localhost:8000"   (chạy 1 lần, rồi khởi động lại Ollama)
```

## Project Structure

```
index.html  manifest.webmanifest  sw.js  config.js  package.json
css/              fonts.css (font tự host, có bộ tiếng Việt)  style.css
assets/           fonts/  icons/
js/
  app.js          điều hướng, khởi động
  store.js        Firebase auth + Firestore
  srs.js          lịch Leitner (thuần, có test)
  content.js      nạp + kiểm tra content (thuần, có test)
  grader.js       gọi Ollama + parse (parse thuần, có test)
  report.js       tạo báo cáo Markdown (thuần, có test)
  views/          quick.js review.js translate.js reading.js listening.js writing.js progress.js
content/
  vocab.json  grammar.json  translate.json  part5.json  part6.json  part7.json  listening.json  writing.json
tests/            srs.test.js content.test.js grader.test.js report.test.js
docs/placement/   bai-test-dau-vao.md  ket-qua-cham-bai.md
docs/setup.md     hướng dẫn tạo Firebase, bật Pages, đặt OLLAMA_ORIGINS
spec/SPEC.md
README.md  .gitignore  firestore.rules
```

## Data Model

**Item content** (chung cho mọi Part):

```json
{ "id": "p5-0001", "part": "part5", "level": "B1", "tags": ["voice"],
  "prompt": "The board ___ moving the headquarters.",
  "choices": ["is considering", "is considered", "considers to", "consideration"],
  "answer": 0,
  "explain_vi": "Hội đồng quản trị **đang** cân nhắc → chủ động tiếp diễn." }
```

**Thẻ từ vựng:**

```json
{ "id": "v-meet", "word": "meet", "pos": "verb", "office_vi": "đáp ứng, kịp",
  "common_vi": "gặp", "example": "We met the deadline.", "example_vi": "Chúng tôi đã kịp hạn.",
  "tags": ["polysemy"] }
```

**Firestore** (`users/{uid}/…`):
- `cards/{cardId}`: `{ box, due }`
- `attempts/{id}`: `{ itemId, part, ts, device, correct, answerText, status: "done" | "pending", ai: { vocab, grammar, context, reference_vi, errors[] } }`
- `settings`: `{ newPerDay, voice, rate }`
- `baseline`: kết quả bài test placement.

**Tags lỗi:** `vocab`, `polysemy`, `voice`, `disguised-opener`, `causative`, `conditional`, `scope`, `structure`.

## Content V1 (Claude soạn, tối thiểu)

| File | Số lượng | Ghi chú |
|---|---|---|
| vocab.json | 200 thẻ | Có đủ ~40 từ sai trong placement; ~40 thẻ `polysemy` |
| grammar.json | 20 cấu trúc | 4 nhóm điểm yếu, mỗi cấu trúc có câu ví dụ |
| translate.json | 80 câu | Từ B1 đến B2+, gắn tags |
| part5.json | 60 câu | |
| part6.json | 8 đoạn | 4 chỗ trống mỗi đoạn |
| part7.json | 12 bài | Đơn và kép; 2–5 câu hỏi mỗi bài |
| listening.json | Part 2: 40 · Part 3: 10 · Part 4: 8 | Transcript + câu hỏi |
| writing.json | 10 câu viết · 4 email · 4 đề ý kiến | |

**Lộ trình nội dung tới 600+:** khoảng 1.500 từ TOEIC trước kỳ thi, tức thêm khoảng 250 từ mỗi đợt cập nhật (mỗi 3–4 tuần), cùng với thêm đề Part 5 / 7 và Listening. Mỗi đợt dựa trên báo cáo tiến độ.

## AI Grader Contract

**Input:**
- Câu gốc (EN), bản dịch của học viên.
- Bản dịch tham chiếu và tags lấy từ content.
- **Danh sách lỗi hay gặp của học viên**, để model chủ động soi.

**Output** (bị ép bằng JSON schema):

```json
{ "vocab": 0-10, "grammar": 0-10, "context": 0-10,
  "reference_vi": "...",
  "errors": [{ "span": "...", "tag": "polysemy", "explain_vi": "..." }],
  "praise_vi": "..." }
```

**Hành vi:**
- Không gọi được Ollama (đang ở điện thoại, hoặc Ollama tắt): attempt giữ trạng thái `pending`, **không bao giờ mất bài**. Bản dịch chuẩn từ content luôn hiện ngay.
- Laptop mở app thì gửi một request warm-up trước, rồi hiện "N bài chờ chấm" kèm nút "Chấm hết".
- Kết quả không đúng schema: thử lại 1 lần; vẫn lỗi thì giữ `pending`.

## Code Style

Theo yêu cầu của người dùng: **code không comment**. Tên biến và hàm tự giải thích, tiếng Anh. Text hiển thị cho người dùng bằng tiếng Việt.

```js
export const INTERVALS = [1, 2, 4, 7, 15, 30];

export function nextReview(box, correct, today) {
  const newBox = correct ? Math.min(box + 1, INTERVALS.length - 1) : 0;
  return { box: newBox, due: addDays(today, INTERVALS[newBox]) };
}
```

- camelCase, ES modules, không thư viện ngoài trừ Firebase.
- Một file view tương ứng một màn hình.
- Logic thuần không đụng DOM, để `node --test` chạy được.

## Testing Strategy

`node --test`:
- `srs.test.js`: lên hộp, về hộp 1, ngày ôn, không vượt hộp cuối, giới hạn từ mới khi tồn > 50 thẻ.
- `content.test.js`: mọi file JSON đúng dạng; `answer` nằm trong phạm vi `choices`; `id` không trùng; đủ số lượng tối thiểu ở bảng Content V1.
- `grader.test.js`: parse kết quả hợp lệ / sai schema; khi fetch lỗi thì trả `pending` (mock fetch).
- `report.test.js`: báo cáo Markdown có đủ các mục ở Success Criteria 9.

**Kiểm tra thủ công** (Chrome DevTools):
- Giao diện 390px.
- Bật chế độ offline: app vẫn mở và vẫn học được.
- Phát âm Listening.
- Một lần chấm thật bằng Ollama.

## Boundaries

- **Always:**
  - Chạy `node --test` trước mỗi commit.
  - Mọi lỗi mạng hoặc lỗi AI không làm mất bài làm.
  - Đổi content thì `content.test.js` phải xanh.
  - Đổi file app thì tăng version cache trong `sw.js`, để điện thoại nhận bản mới.
  - Thiết kế hoặc sửa giao diện thì dùng skill `impeccable`. Giao diện không được nhàm, trên cả điện thoại lẫn laptop; laptop có bố cục riêng, không phải giao diện điện thoại bị kéo giãn.
  - Trình duyệt chính để học là **Chrome** (laptop và điện thoại).
- **Ask first:**
  - Thêm dependency ngoài Firebase.
  - Đổi model AI mặc định.
  - Đổi cấu trúc dữ liệu Firestore khi đã có dữ liệu học thật.
  - Push lên GitHub.
  - Thay đổi Firestore rules.
- **Never:**
  - Xóa hoặc reset tiến độ trên Firestore.
  - Commit khóa bí mật. Firebase web config là public theo thiết kế; bảo mật nằm ở rules.
  - Dùng audio hoặc đề thi có bản quyền của ETS.
  - Cài thêm thứ gì vào ổ C khi có thể dùng ổ D.

## Success Criteria

1. Điện thoại mở link GitHub Pages, "Thêm vào màn hình chính", đăng nhập Google. **Bật chế độ máy bay** rồi mở lại: vẫn ôn thẻ, học từ mới, làm Part 5, đọc, nghe (giọng có sẵn trong máy) được.
2. Ôn 5 thẻ khi offline trên điện thoại; bật mạng lại; mở trên laptop thấy đúng tiến độ đó trong vòng 1 phút.
3. Màn "Học nhanh" mở trong ≤ 2 giây, và chỉ cần 1 chạm là vào bài tiếp theo. Mỗi bài có thể dừng giữa chừng, đã làm câu nào thì câu đó được lưu.
4. Dịch câu trên điện thoại: bản dịch chuẩn hiện ngay, attempt lưu ở trạng thái `pending`. Mở laptop (Ollama đang bật) thấy "N bài chờ chấm"; bấm "Chấm hết" thì mỗi bài có 3 điểm và danh sách lỗi có tag (≤ 30 giây mỗi bài khi model đã nạp).
5. Part 5 / 6 / 7: chấm tự động, hiện giải thích tiếng Việt sau mỗi câu.
6. Listening Part 2 / 3 / 4: phát được bằng giọng máy; chọn được giọng và tốc độ (0.8× / 1× / 1.2×); transcript chỉ hiện sau khi trả lời.
7. Writing: 3 dạng bài nộp được và được AI chấm. Không làm Writing thì không ảnh hưởng tới màn "Học nhanh".
8. Dashboard: đường điểm 3 cột theo tuần (điểm đầu là baseline 5 / 6.5 / 5), tỉ lệ đúng theo Part, top 5 tag lỗi, số từ đã thuộc (hộp ≥ 3) so với mục tiêu 1.500.
9. "Xuất báo cáo" tải về file Markdown gồm: số ngày học, số thẻ theo hộp, tỉ lệ đúng theo Part, 3 cột điểm, top tag lỗi, 10 lỗi gần nhất.
10. Content đạt số lượng ở bảng Content V1, và `node --test` xanh toàn bộ.
11. Giao diện ở bề rộng 390px: không cuộn ngang, nút bấm ≥ 44px.

## Đã thêm sau V1

- **Ôn lẻ** (luyện từ trộn 3 kiểu: nghe → nghĩa, nghĩa → gõ từ, câu khuyết có nghe), vào từ màn "Hết thẻ"/"Xong" của Ôn thẻ. Chi tiết: [SPEC-drill.md](SPEC-drill.md).
- `baseline` lưu ở `users/{uid}/meta/baseline`, ghi một lần khi đăng nhập lần đầu, không bao giờ ghi đè.
- **Tiến độ** (lịch tháng trên Học nhanh, khối Giám sát ở màn Tiến độ, 50 câu kháy). Doc `days/{ngày}` có thêm các trường cộng dồn `reviewed`, `drilled`, `drillMissed` và `cleared`. Chi tiết: [SPEC-tiendo.md](SPEC-tiendo.md).
- **Thi thử** (`#/exam`, `users/{uid}/exams`): phiếu trả lời có tính giờ cho đề bên ngoài, và phòng thi trong app với 8 nửa đề 100 câu tự soạn (`content/exams/e01.json` đến `e08.json`), hoặc đủ đề 200 câu ghép từ hai nửa đề. Chi tiết: [SPEC-exam.md](SPEC-exam.md).
- **Ngữ pháp** (`#/grammar`, mục thứ 6 trên thanh điều hướng): 16 chủ điểm, mỗi chủ điểm một bài học ngắn và 12 câu bài tập (chọn, gõ, sửa) trong `content/lessons/`. Kết quả nằm chung trong `attempts` với `part: "grammar"`. Chi tiết: [SPEC-grammar.md](SPEC-grammar.md).
- **Thông báo 20:00** (GitHub Actions + FCM, token ở `meta/push`). Mỗi lần nhắc có câu kháy (100 câu) và câu gây tò mò (sắp thuộc, lỗi của bạn, từ nhiều nghĩa, mẹo TOEIC). Chi tiết: [SPEC-push.md](SPEC-push.md), [SPEC-hooks.md](SPEC-hooks.md).

## Out of Scope (Deferred)

- Audio đề thi thật hoặc giọng người thật: làm sau khi giọng máy đã ổn.
- Listening Part 1 (tả tranh) trong bài luyện hằng ngày: cần nhiều ảnh, để V2. Đề thi thử đã có 3 ảnh CC0.
- Speaking: người dùng luyện ở chỗ khác.
- AI chấm ngay trên điện thoại: model không chạy được trên điện thoại; bài chờ chấm trên laptop.
- AI local tự sinh đề: model 4B dễ sai; content do Claude soạn theo đợt.
- Nhiều người dùng.
- Thông báo nhắc học (push notification): V2.

## Decisions (đã chốt)

- Dùng Firebase (Auth Google + Firestore), người dùng tự tạo project theo `docs/setup.md`.
- Repo public `D-DinhHoan/toeic-coach`, host bằng GitHub Pages.
- Mục tiêu 600+, lịch học linh hoạt, mỗi bài khoảng 5 phút.
