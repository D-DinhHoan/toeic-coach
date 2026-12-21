# Spec Delta: Ôn lẻ (luyện từ trộn 3 kiểu)

Status: implemented

## Objective
Ôn thẻ theo lịch (Leitner, `js/srs.js`) chỉ luyện **chữ → nghĩa** bằng lật thẻ. Bạn quên theo 3 kiểu: nhìn từ không ra nghĩa, **nghe không nhận ra**, **không tự nghĩ ra từ**. Bạn muốn luyện thêm lúc rảnh vài phút trên điện thoại. Sai thì thẻ phải quay lại sớm. Gõ chữ tiếng Anh trên điện thoại thì không ngại.

Kết quả mong muốn: một màn **Ôn lẻ**. Mỗi lượt khoảng 8 thẻ đã học, mất 2–3 phút, mỗi thẻ ngẫu nhiên một trong 3 kiểu bài.

Spec gốc: [SPEC.md](SPEC.md), phần Ôn thẻ (T5–T7).

## Current Behavior
 màn Ôn thẻ chỉ có thẻ đến hạn và từ mới. Hết thẻ thì hiện "Hết thẻ", không còn gì để luyện.

## New Behavior
- Màn "Hết thẻ" và màn "Xong" của Ôn thẻ có thêm nút chính **"Ôn lẻ · 2 phút"**, dẫn tới `#/review/drill`.
- **Nhóm thẻ dùng để luyện:** chỉ các thẻ **từ vựng đã học**, tức đã có trong `cards`. Thẻ cấu trúc ngữ pháp không đưa vào.
- **Cách chọn 8 thẻ mỗi lượt:**
  - Xếp thẻ yếu trước: hộp thấp hơn trước, quên nhiều lần (`lapses`) hơn trước.
  - Lấy 16 thẻ đầu, trộn ngẫu nhiên, rồi chọn 8.
  - Thẻ đã ra trong phiên này thì không lặp lại ở lượt "thêm 8 thẻ" tiếp theo. Chỉ khi hết thẻ khác mới cho lặp.
- **3 kiểu bài**, mỗi thẻ chọn ngẫu nhiên một kiểu dùng được:
  1. **Nghe → chọn nghĩa:** app đọc từ rồi đọc câu ví dụ, chữ bị ẩn. Bạn chọn 1 trong 4 nghĩa. Từ nhiều nghĩa có đáp án bẫy là nghĩa đời thường. Chọn xong mới hiện chữ và câu.
  2. **Nghĩa → gõ từ:** hiện nghĩa công sở và câu ví dụ tiếng Việt, gợi ý chữ cái đầu và số chữ (ví dụ `i _ _ _ _ _ _`). Bạn gõ từ tiếng Anh.
  3. **Câu khuyết từ, có nghe:** câu ví dụ tiếng Anh bị đục đúng chữ đó (`____`), kèm bản dịch và nút nghe cả câu. Bạn gõ chữ còn thiếu, đúng dạng trong câu (ví dụ *met*).
- **Chuyển kiểu khi không dùng được:**
  - Máy không có giọng đọc thì kiểu 1 chuyển sang kiểu 2.
  - Không tìm thấy chữ trong câu ví dụ (ví dụ *meet* → *met*) thì kiểu 3 chuyển sang kiểu 2.
- **Chấm phần gõ:**
  - Không phân biệt hoa thường, bỏ qua dấu câu.
  - Từ dài 5 chữ trở lên mà sai đúng 1 chữ thì vẫn tính **đúng**, nhưng hiện chỗ sai chính tả.
  - Kiểu 3 gõ đúng từ nhưng sai dạng (gõ *meet* thay vì *met*) thì tính đúng, kèm ghi chú dạng đúng trong câu.
- **Ảnh hưởng lịch ôn:**
  - **Sai** thì thẻ đến hạn **ngày mai** và tụt **1 hộp**. Không về hộp 0, vì bài ôn lẻ khó hơn lật thẻ.
  - **Đúng** thì **không đổi gì**. Ôn dồn trong ngày không được đẩy hộp lên.
  - Dữ liệu thẻ giữ đúng các trường cũ, không đổi cấu trúc Firestore.
- **Màn tổng kết:** điểm dạng `6/8` bằng chữ to, danh sách từ sai kèm ghi chú "ôn lại ngày mai", nút "Ôn lẻ thêm 8 thẻ" và link "Về Học nhanh".
- **Trường hợp chưa học từ nào:** hiện "Học vài từ ở Ôn thẻ trước nha".

## Success Criteria
- `tests/drill.test.js` kiểm tra:
  - chọn thẻ yếu trước và không lặp lại trong phiên;
  - tìm được chữ để đục lỗ cho ≥ 200/223 từ trong `vocab.json`;
  - chấm gõ: đúng, sai 1 chữ, sai dạng, sai hẳn;
  - sai thì đến hạn ngày mai và tụt 1 hộp, đúng thì thẻ giữ nguyên.
- Trên Chrome 390px và 1440px: làm hết một lượt 8 thẻ, có đủ 3 kiểu, không tràn ngang, console sạch.
- Điện thoại offline: kiểu 1 và 3 phát được bằng giọng đã chỉnh, dùng giọng chọn ở trang Listening.

## Out of Scope
- Thẻ cấu trúc ngữ pháp: kiểu "gõ từ" không hợp với cấu trúc câu.
- Ghép cặp nhanh, lật thẻ tự do: chỉ luyện chữ → nghĩa, việc lật thẻ đã làm.
- Đổi lượt ôn hằng ngày sang gõ chữ: đụng vào màn đang chạy ổn, để sau.
- Lối vào từ màn Học nhanh hay thanh điều hướng: thẻ đến hạn luôn ưu tiên trước, Ôn lẻ chỉ là bước tiếp sau khi hết thẻ.
- AI chấm: phần gõ chỉ cần so chữ, không cần AI.

## Boundaries
 giữ nguyên spec gốc. Không đổi cấu trúc Firestore, không thêm dependency.
