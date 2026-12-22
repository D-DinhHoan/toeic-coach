# Spec Delta: Khu Ngữ pháp

Status: implemented (duyệt và làm xong 2026-12-22, bản v42).
Spec gốc: [SPEC.md](SPEC.md). Phần nào không nhắc ở đây thì giữ nguyên theo spec gốc.

## Objective
**Câu hỏi cần giải:** làm sao để khi sai một dạng ngữ pháp, bạn có chỗ học lại đúng dạng đó từ gốc rồi luyện tới khi tự dùng được, mỗi lần khoảng 5 phút?

**Kết quả mong muốn:** một mục **Ngữ pháp** riêng, có 16 chủ điểm. Mỗi chủ điểm có khái niệm, ví dụ và 12 câu bài tập đi từ dễ đến khó.

**Bạn đã chốt:** trộn 3 kiểu bài tập; app gợi ý thứ tự nhưng bạn tự chọn được bài bất kỳ; đợt đầu 16 chủ điểm; chia cho nhiều agent làm song song.

## Current Behavior
- App chỉ **hỏi** ngữ pháp, chưa **dạy**: 22 thẻ cấu trúc (mỗi thẻ một câu ví dụ) và 100 câu Part 5 trộn nhiều dạng.
- Thì động từ gần như trống: không có thẻ nào, và chỉ có một câu Part 5 hỏi thẳng về thì hoàn thành.
- Làm sai thì app đưa thêm câu cùng dạng, không có bài nào để đọc lại.

## New Behavior

### A. 16 chủ điểm
Chọn theo lỗi thật trong bài test đầu vào. **Ưu tiên 1** là chỗ bạn đã sai. **Ưu tiên 2** là dạng hay gặp ở Part 5 mà bạn chưa được kiểm tra kỹ.

| Nhóm | Mã | Chủ điểm | Ưu tiên | Lý do chọn |
|---|---|---|---|---|
| Thì | `present` | Hiện tại đơn và hiện tại tiếp diễn | 2 | Nền cho các bài thì sau |
| Thì | `past-vs-perfect` | Quá khứ đơn và hiện tại hoàn thành | 1 | Câu 4: *yesterday* dịch thành "từ hôm qua" |
| Thì | `perfect-by` | Quá khứ hoàn thành, tương lai hoàn thành | 2 | Dạng *By the time…*, gần như chưa có trong app |
| Thì | `future-time` | Tương lai và mệnh đề thời gian (*when, until, as soon as*) | 2 | Sau *when/until* không dùng *will*, bẫy quen của Part 5 |
| Động từ | `passive` | Chủ động và bị động | 1 | Câu 24, 37: *is considering*, *is expected to* |
| Động từ | `causative` | *Have / get something done* | 1 | Câu 34: *had* dịch thành "có" |
| Động từ | `verb-pattern` | *to V*, *V-ing*, *ask someone to do* | 1 | Câu 13, 18: *was asked to*, *in order to* |
| Động từ | `subjunctive` | *Recommend that…*, *It is essential that…* | 1 | Câu 28: dịch thành "sẽ" thay vì "nên" |
| Nối câu | `conditional` | Câu điều kiện loại 1, 2, 3, *unless* | 1 | Câu 32: hiểu ngược loại 3 |
| Nối câu | `inversion` | Đảo ngữ: *Had, Should, Were, Only after* | 1 | Câu 41, 42, 47, 49 |
| Nối câu | `openers` | *Given, Following, Provided that* | 1 | Câu 43, 44, 50 |
| Nối câu | `connectors` | *Because / because of*, *although / despite* | 1 | Câu 29: không biết *despite* |
| Danh từ, từ loại | `relative` | *Who, which, whose* và mệnh đề rút gọn | 1 | Câu 45: *whose* |
| Danh từ, từ loại | `word-form` | Từ loại: danh, động, tính, trạng | 2 | Dạng rất phổ biến ở Part 5, bài test chưa đo |
| Danh từ, từ loại | `agreement` | Hòa hợp chủ vị, *each / every / few / little* | 2 | Bài test chưa đo |
| Danh từ, từ loại | `time-prep` | *By / until / within / since / for* | 1 | Câu 38: *by Thursday* dịch thành "vào thứ 5" |

### B. Trang tổng `#/grammar`
- Thêm mục **Ngữ pháp** vào thanh điều hướng, thành mục thứ 6. Ở 390px không được cắt chữ, nút vẫn cao từ 44px trở lên.
- Trên cùng là **một chủ điểm app gợi ý**, kèm lý do bằng một câu, ví dụ "Bạn đang sai 5/8 câu bị động".
- Bên dưới là 16 chủ điểm theo 4 nhóm. Độ đậm của tên thể hiện tỉ lệ đúng, giống các màn khác. Bài nào cũng mở được ngay.
- **Cách chọn bài gợi ý:**
  1. Chủ điểm ứng với dạng bạn đang sai nhiều nhất ở Reading và Listening, nếu chủ điểm đó chưa nắm.
  2. Nếu không có thì lấy chủ điểm chưa nắm, ưu tiên 1 trước ưu tiên 2, theo thứ tự trong bảng.
- **"Đã nắm"** nghĩa là đã làm đủ 12 câu và lần gần nhất đúng ít nhất 10 câu. Làm lại mà tụt xuống thì trở về "chưa nắm".

### C. Trang bài học `#/grammar/<mã>`
Một trang đọc trong 2–3 phút, theo thứ tự:
1. **Khái niệm:** 2–4 câu tiếng Việt, nói khi nào dùng và vì sao.
2. **Hình minh họa:** 4 bài thì có **trục thời gian** vẽ bằng nét. 12 bài còn lại có **cặp câu đối chiếu**: hai câu gần giống nhau mà khác nghĩa.
3. **Công thức:** bảng ngắn, mỗi dòng một dạng kèm ví dụ.
4. **Dấu hiệu nhận biết** trong đề Part 5.
5. **5 câu ví dụ** công sở, có bản dịch, tô đậm phần cần nhìn, có nút nghe.
6. **Bẫy hay sai:** 2–3 cặp câu sai và câu đúng. Chủ điểm ưu tiên 1 có ít nhất một bẫy lấy từ kiểu lỗi thật của bạn.

Nút chính ở cuối bài: **"Làm 6 câu · 5 phút"**.

### D. Bài tập `#/grammar/<mã>/run`
Mỗi chủ điểm có 12 câu: 4 câu mỗi kiểu. Mỗi lượt 6 câu, 2 câu mỗi kiểu, theo thứ tự dưới đây. Câu chưa làm và câu từng sai ra trước.

| Kiểu | Bạn làm gì | Cách chấm |
|---|---|---|
| **Chọn** | Chọn 1 trong 4 đáp án như Part 5 | Đúng một đáp án |
| **Gõ** | Câu có chỗ trống và động từ gốc trong ngoặc, bạn gõ đúng dạng | So với danh sách đáp án chấp nhận |
| **Sửa** | Câu có 3 phần gạch chân, một phần sai. Bấm vào phần sai rồi gõ lại cho đúng | Đúng cả vị trí và chữ sửa |

- Khi so chữ: bỏ qua hoa thường, dấu câu cuối, khoảng trắng thừa. Chấp nhận dạng viết tắt tương đương (*hasn't / has not*).
- **Không** bỏ qua lỗi một chữ như Ôn lẻ. Ở ngữ pháp, *complete* và *completed* khác nhau đúng một chữ mà là đúng và sai.
- Trả lời xong thì hiện đáp án, bản dịch và giải thích vì sao. Câu "Sửa" chỉ rõ sai vị trí hay sai chữ.
- Cuối lượt có điểm, danh sách câu sai, nút làm tiếp và link về bài học.
- Dừng giữa chừng không mất các câu đã làm.

### E. Nối với phần còn lại của app
- Làm sai Part 5 hoặc Part 6 ở 4 dạng có bài tương ứng (`voice`, `causative`, `conditional`, `disguised-opener`) thì dưới phần giải thích có link **"Học lại: …"**.
- **Học nhanh:** thứ tự cũ giữ nguyên, thẻ đến hạn vẫn đứng đầu. Khi app gợi ý luyện dạng yếu và dạng đó có bài chưa nắm, app gợi ý bài ngữ pháp thay cho lượt làm câu.
- **Tiến độ, lịch, báo cáo `.md`:** có thêm số câu ngữ pháp và tỉ lệ đúng từng chủ điểm.

### F. Lưu trữ
- Dùng nhóm `attempts` sẵn có, đúng các trường cũ: `part: "grammar"`, `itemId: "gr-passive-01"`, `answerText` là chữ bạn gõ hoặc chọn.
- Không thêm nhóm hay trường mới, không đổi Firestore rules. "Đã nắm" được tính ra từ `attempts`, không lưu riêng.

## Project Structure
```
content/lessons/<mã>.json   16 file, mỗi file một chủ điểm
js/grammar.js               danh sách chủ điểm, chọn bài gợi ý, chọn 6 câu, chấm
js/views/grammar.js         trang tổng, trang bài học, màn làm bài
tests/grammar.test.js       kiểm tra nội dung và cách chấm
```
Mỗi chủ điểm một file riêng để nhiều agent soạn cùng lúc mà không đụng nhau. Cả 16 file nằm trong bộ nhớ đệm offline.

```json
{
  "id": "passive",
  "idea_vi": "…",
  "contrast": [{ "en": "…", "vi": "…", "note_vi": "…" }],
  "forms": [{ "label_vi": "Hiện tại", "formula": "am / is / are + V3", "example": "…" }],
  "signals": ["…"],
  "examples": [{ "en": "The report **was sent** yesterday.", "vi": "…" }],
  "traps": [{ "wrong": "…", "right": "…", "why_vi": "…" }],
  "exercises": [
    { "id": "gr-passive-01", "part": "grammar", "kind": "choose", "level": "B1", "prompt": "… ___ …", "choices": ["…"], "answer": 0, "translation_vi": "…", "explain_vi": "…" },
    { "id": "gr-passive-05", "part": "grammar", "kind": "type", "level": "B1", "prompt": "… ___ (send) …", "accept": ["was sent"], "translation_vi": "…", "explain_vi": "…" },
    { "id": "gr-passive-09", "part": "grammar", "kind": "fix", "level": "B2", "prompt": "The report [was] [sending] to all [managers].", "wrong": 1, "accept": ["sent"], "translation_vi": "…", "explain_vi": "…" }
  ]
}
```
4 bài thì dùng `timeline` thay cho `contrast`: danh sách các điểm và đoạn trên trục, mỗi mục có nhãn và vị trí.

```json
"timeline": [
  { "label_vi": "Hiện tại hoàn thành", "en": "She **has worked** here since 2020.",
    "marks": [ { "kind": "point", "from": -8, "label_vi": "2020" },
               { "kind": "span", "from": -8, "to": 0, "label_vi": "làm tới giờ" } ] }
]
```
Trục chạy từ -10 (quá khứ) tới 10 (tương lai), **0 là bây giờ** và app tự vẽ mốc đó. `kind`: `point` là một điểm, `span` là một đoạn liền, `repeat` là các chấm lặp lại trong đoạn `from`–`to`. Có 2–3 dòng, mỗi dòng 1–3 mốc, nhãn ngắn (tối đa 16 ký tự), hai mốc cùng loại cách nhau ít nhất 5 đơn vị để chữ không chồng.

## Chia việc song song
Các agent chạy ngay trong chat này, bạn không phải mở thêm cửa sổ. Chat chính giao việc, ghép lại và chịu trách nhiệm bản cuối.

| Bước | Ai làm | Việc | Chạy |
|---|---|---|---|
| 1 | Chat chính | Khung dữ liệu, hàm kiểm tra, một bài mẫu hoàn chỉnh (`passive`) | Một mình |
| 2 | Agent 1 | 4 bài nhóm Thì | Song song |
| 2 | Agent 2 | 3 bài còn lại của nhóm Động từ | Song song |
| 2 | Agent 3 | 4 bài nhóm Nối câu | Song song |
| 2 | Agent 4 | 4 bài nhóm Danh từ, từ loại | Song song |
| 2 | Chat chính | Giao diện (skill impeccable), dùng bài mẫu để thử | Song song |
| 3 | 2 agent soát | Làm thử toàn bộ bài tập **khi chưa thấy đáp án**, báo câu có hai đáp án đúng hoặc giải thích sai | Song song |
| 4 | Chat chính | Sửa lỗi, ghép, test, thử Chrome, đưa lên mạng | Một mình |

- Mỗi agent chỉ ghi file của mình trong `content/lessons/`, không sửa code, không commit.
- Chạy nhiều agent thì xong sớm hơn nhưng tốn hạn mức sử dụng nhiều hơn làm một mình.

## Testing Strategy
`node --test`, theo cách của các test hiện có. `tests/grammar.test.js` kiểm tra nội dung của 16 file, chọn bài gợi ý, chọn 6 câu và cách chấm 3 kiểu.

## Success Criteria
- Đủ 16 chủ điểm, mỗi chủ điểm có đủ 6 phần bài học và đúng 12 câu (4/4/4), tổng 192 câu.
- Test bắt được: thiếu phần, trùng mã, câu trùng với Part 5 hoặc đề thi, câu "Sửa" có phần sai trùng với đáp án sửa, đáp án A–D lệch hẳn về một chữ.
- Chấm đúng các trường hợp: *was sent / Was sent.* đúng, *hasn't / has not* đúng, *complete* thay cho *completed* sai, câu "Sửa" đúng vị trí nhưng sai chữ thì tính sai.
- Hai agent soát làm hết 192 câu. Câu nào bị báo lỗi thì được sửa hoặc thay trước khi đưa lên.
- Chrome 390px và 1440px: đọc bài, làm trọn một lượt đủ 3 kiểu, không tràn ngang, console sạch. Phím tắt dùng được trên laptop.
- Mất mạng vẫn mở được cả 16 bài.
- **Không được thay đổi:** thẻ, kết quả Part 5 và đề thi đã lưu, thứ tự "thẻ đến hạn trước", toàn bộ test hiện có.

## Boundaries
Giữ nguyên spec gốc, thêm:
- **Always:** câu ví dụ và bài tập tự soạn, bối cảnh công sở, từ vựng quanh mức B1 để bạn vấp ở ngữ pháp chứ không vấp ở từ.
- **Ask first:** thêm trường hoặc nhóm Firestore, thêm chủ điểm ngoài bảng A.
- **Never:** chép câu từ sách ngữ pháp, Prep hoặc ETS.

## Điều đang giả định
- **Vấp ngữ pháp do chưa được học lại từ gốc.** Kiểm tra: sau 3–4 tuần, tỉ lệ đúng Part 5 ở các dạng đã nắm có tăng không.
- **12 câu một chủ điểm là đủ cho đợt đầu.** Nếu bạn bắt đầu nhớ đáp án thì soạn thêm.
- **Từ vựng vẫn là chỗ yếu nhất** (5/10, ngữ pháp 6.5/10). Vì vậy khu này không chen lên trước thẻ đến hạn.

## Out of Scope (Deferred)
- So sánh, mạo từ, đại từ: bạn làm tốt ở bài test hoặc ít điểm hơn. Thêm khi số liệu cho thấy cần.
- Khóa bài theo lộ trình: bạn chọn tự do.
- Gắn từng câu Part 5 cũ thuộc dạng "Ngữ pháp câu" với một bài học: phải gắn tay từng câu, làm sau khi biết link "Học lại" có được dùng không.
- AI local chấm câu tự đặt: model 4B giải thích ngữ pháp còn sai.
- Lịch ôn riêng cho bài ngữ pháp: 22 thẻ cấu trúc đã có lịch ôn.
- Đủ đề 200 câu (T26): việc riêng, không nằm trong spec này.

## Open Questions
Không có. Nếu bạn muốn bỏ hoặc đổi chủ điểm nào trong bảng A thì nói trước khi duyệt.
