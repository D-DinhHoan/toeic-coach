# Implementation Plan: TOEIC Coach V1

Source spec: [spec/SPEC.md](../spec/SPEC.md) (approved 2026-12-19)

## Overview

TOEIC Coach là một PWA tĩnh host trên GitHub Pages. Tiến độ lưu ở Firestore và chạy được offline. AI chấm bài bằng Ollama local trên laptop. Nội dung học là các file JSON do Claude soạn.

Build theo **lát dọc**: mỗi task cho ra một thứ dùng được ngay. Ba phần tích hợp rủi ro nhất (PWA offline, Firebase, Ollama gọi từ domain GitHub) được làm **đầu tiên**, để nếu có vấn đề thì phát hiện sớm.

## Architecture Decisions

- **Không có backend.** Firestore lo cả đồng bộ lẫn offline. Laptop và điện thoại chạy cùng một app.
- **Firebase SDK lấy từ CDN `gstatic`.** Service worker cache luôn các file SDK này để app mở được khi offline.
- **Đăng nhập dùng `signInWithPopup`, nếu lỗi thì chuyển sang `signInWithRedirect`.** Cách popup có thể lỗi khi app đã được cài lên màn hình chính.
- **Trình duyệt gọi Ollama thẳng ở `http://localhost:11434`.** Nếu Brave hoặc Chrome chặn trang https gọi xuống localhost, phương án dự phòng là trên laptop mở app ở `http://localhost:8000` để chấm. Đăng nhập Firebase trên localhost dùng được sẵn, và vẫn cùng một Firestore.
- **Logic thuần** (srs, content, grader parse, chọn bài, report) nằm trong file không đụng DOM, để test bằng `node --test`.
- **Mọi bài làm là một `attempt`** dùng chung một dạng. Thêm Part mới không phải sửa phần cũ.
- **Biểu đồ vẽ bằng SVG** trực tiếp trong trang, không dùng thư viện chart.

## Task List

Chi tiết từng task (tiêu chí đạt, cách kiểm tra, file sẽ sửa) nằm ở [tasks/todo.md](todo.md).

### Phase 0: Chứng minh 3 tích hợp rủi ro
- [ ] T1: Khung PWA chạy offline
- [ ] T2: Firebase đăng nhập và đồng bộ, kể cả khi offline *(cần bạn tạo project Firebase)*
- [ ] T3: Chấm bài bằng Ollama từ trình duyệt
- [ ] T4: Deploy lên GitHub Pages, kiểm tra trên điện thoại và trên Brave *(cần bạn tạo repo)*

### Checkpoint A: điện thoại offline → đồng bộ → laptop chấm được (bạn xem trước khi đi tiếp)

### Phase 1: Ôn từ vựng
- [ ] T5: Lịch ôn Leitner và giới hạn từ mới
- [ ] T6: Content từ vựng 200 thẻ + 20 cấu trúc, kèm test kiểm tra content
- [ ] T7: Màn ôn thẻ (giao diện điện thoại trước)

### Checkpoint B: đạt Success Criteria 1–2 với thẻ thật

### Phase 2: Reading
- [ ] T8: Part 5 (60 câu) và màn trắc nghiệm dùng chung
- [ ] T9: Part 6 (8 đoạn) và Part 7 (12 bài)
- [ ] T10: Dịch câu (80 câu), lưu bài chờ chấm
- [ ] T11: Hàng chờ chấm: "N bài chờ chấm" và nút "Chấm hết"

### Checkpoint C: đạt Success Criteria 4–5

### Phase 3: Listening và Writing
- [x] T12: Listening Part 2/3/4 (58 bài), chọn giọng và tốc độ
- [x] T13: Writing (18 đề), AI chấm

### Phase 4: Học nhanh và tiến độ
- [x] T14: Màn "Học nhanh" tự chọn bài tiếp theo
- [x] T14b: Ôn lẻ, luyện từ trộn 3 kiểu (spec/SPEC-drill.md)
- [x] T15: Dashboard và nút xuất báo cáo
- [x] T16: Baseline, README cho GitHub, kiểm tra màn 390px, kiểm tra cuối

### Checkpoint cuối: đạt đủ 11 Success Criteria, bạn dùng thử 2–3 ngày

### Phase 5: Tiến độ và kỷ luật (spec/SPEC-tiendo.md, spec/SPEC-push.md)
- [x] T17: daylog: ghi lại mỗi ngày học gì, dùng `increment` trên `days/{ngày}`
- [x] T18: Lịch tháng trên Học nhanh, bấm vào ngày để xem chi tiết
- [x] T19: Giám sát ở màn Tiến độ, thêm 50 câu kháy
- [ ] T20: Thông báo đẩy 20:00 (GitHub Actions + FCM), cần khóa từ bạn

### Phase 6: Thi thử (spec/SPEC-exam.md)
- [x] T22: Phiếu trả lời: logic, lưu trữ, ngày đạt
- [x] T23: Phiếu trả lời: giao diện, chữa câu sai, báo cáo
- [x] T24: Phòng thi trong app và nửa đề đầu tiên
- [x] T25: 3 nửa đề còn lại, ưu tiên giọng Anh-Anh
- [x] T26: Đủ đề 200 câu
- [x] T29: Đề 5, 6, 7, 8
- [x] T30: Giọng thi tự nhiên và chọn được, Enter qua câu, đồng hồ Listening

### Phase 7: Ngữ pháp (spec/SPEC-grammar.md)
- [x] T27: Khung dữ liệu, giao diện và chỗ nối
- [x] T28: 16 bài học, 192 câu

### Phase 8: Giao diện (spec/SPEC-look.md)
- [x] T31: Tùy chỉnh giao diện cho cả app

## Risks and Mitigations

| Rủi ro | Mức | Cách xử lý |
|---|---|---|
| Chrome hỏi quyền "truy cập mạng cục bộ" khi trang https gọi xuống `localhost` (Ollama) | Trung bình | Người dùng học bằng **Chrome**. Kiểm tra ở T4; bấm Cho phép một lần. Nếu vẫn bị chặn: trên laptop mở app ở `localhost:8000` để chấm, vẫn cùng tiến độ |
| Đăng nhập Google lỗi khi app đã cài lên màn hình chính | Trung bình | Tự chuyển sang `signInWithRedirect` |
| Firestore offline không có sẵn ở lần mở đầu tiên khi chưa có mạng | Thấp | Lần đầu cần có mạng để đăng nhập. Ghi rõ trong `docs/setup.md` |
| Model 4B chấm sai hoặc bỏ sót lỗi | Trung bình | Luôn hiện bản dịch tham chiếu; đưa danh sách lỗi hay gặp vào prompt; Claude xem lại định kỳ qua báo cáo |
| Soạn content số lượng lớn dễ sai đáp án | Trung bình | `content.test.js` kiểm tra cấu trúc. Claude tự rà lại đáp án từng file trước khi commit |
| Máy chưa có `gh` CLI | Thấp | Bạn tạo repo trên web (1 phút), mình push bằng git. Git đã có Credential Manager để đăng nhập |

## Việc bạn cần làm tay

1. **T2:** tạo project Firebase, bật đăng nhập Google và Firestore, rồi dán config vào. Mình sẽ viết hướng dẫn từng bước kèm ảnh mô tả ở `docs/setup.md`.
2. **T4:** tạo repo trống `toeic-coach` (public) trên GitHub. Lần push đầu tiên, Git sẽ mở cửa sổ đăng nhập GitHub.
3. **T4:** chạy lệnh `setx OLLAMA_ORIGINS ...` (mình chạy giúp được) và khởi động lại Ollama.
