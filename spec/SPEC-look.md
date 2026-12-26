# Spec Delta: Tùy chỉnh giao diện

Status: implemented (2026-12-26, v49). Spec gốc: [SPEC.md](SPEC.md).

## Objective
App hết trắng xóa: bạn tự chọn màu, nền, ảnh hoặc video, hiệu ứng, như bộ Moonlit đang dùng cho trang Claude. Đạt khi đổi gì thấy ngay, mở lại vẫn còn, và chữ vẫn đọc rõ ở mọi màn.

## Current Behavior
Một giao diện duy nhất: giấy trắng, mực đen, xanh đậm. Mọi màu đi qua biến ở `:root` trong `css/style.css`.

## New Behavior
- **Trang `#/look`**, mở bằng nút trên đầu app. Có: bật tắt, nền tối hoặc sáng, 24 bộ màu theo 4 nhóm (Cơ bản, Mùa đông, Vũ trụ, Rừng tối; ba nhóm sau kèm hiệu ứng hợp cảnh), 2 màu riêng, ảnh hoặc video của bạn (chọn file hoặc kéo thả), 5 hiệu ứng, phủ mờ nền, làm nhòe ảnh, độ đặc của khung, ánh sáng theo chuột (cỡ, tốc độ), chuyển động, về mặc định.
- **Mặc định bật** theme Ánh trăng nền tối. Tắt đi thì app về đúng giao diện giấy trắng cũ.
- **Chữ luôn đọc được:** app tính màu chữ, màu nhấn và độ đặc tối thiểu của khung từ màu và ảnh đã chọn, tương phản từ 4.5:1.
- **Chỉ lưu trên máy đang dùng:** cài đặt ở `localStorage`, ảnh hoặc video ở IndexedDB. Không lên Firestore, không lên mạng. Laptop và điện thoại chỉnh riêng.
- **Phòng thi:** giữ màu, tắt hiệu ứng, vòng sáng và chuyển động để tập trung.
- **Tiết kiệm máy:** dừng vẽ khi ẩn app, theo cài đặt giảm chuyển động của máy.

## Hợp đồng chung
- `js/look.js`: `DEFAULTS, THEME_GROUPS, THEMES, EFFECTS, RANGES, cleanLook, lookVars, loadLook, saveLook(patch), paintLook(look)`. `saveLook` lưu rồi phát sự kiện `look` trên `window`, `detail` là toàn bộ cài đặt.
- `js/wall.js`: `showWall(look, { calm })`, `storeWall(blob)`, `readWall()`, `dropWall()`.
- `js/views/look.js`: `mountLook(root)` trả về hàm dọn.
- `html[data-look="dark|light"]` chỉ có khi bật. Biến do JS đặt: `--base --c1 --c2 --dim --glass --paper --ink --ink-2 --hint --line --divider --surface --muted --blue --blue-deep --on-blue --on-blue-2 --red`.

## Success Criteria
- Test canh tương phản mọi theme, màu cực đoan, nền tối và sáng, có ảnh hoặc không.
- Tắt đi thì mọi màn giống hệt v48.
- Mọi màn ở 390px và 1440px đọc rõ, không tràn ngang, console sạch.
- Chọn ảnh, tải lại trang, ảnh vẫn còn. File hỏng thì báo lỗi, không mất ảnh cũ.

## Boundaries
Giữ nguyên spec gốc. Không đổi Firestore, không thêm dependency, không tải ảnh từ mạng.

## Out of Scope
- Đồng bộ giao diện giữa các máy: ảnh và video quá lớn cho Firestore.
- Kho ảnh nền có sẵn, nhiều ảnh luân phiên.
