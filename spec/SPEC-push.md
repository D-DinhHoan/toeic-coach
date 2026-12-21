# Spec Delta: Thông báo đẩy 20:00 (GitHub Actions + FCM)

Status: approved 2026-12-21 (làm sau SPEC-tiendo)

Spec gốc: [SPEC.md](SPEC.md). Làm sau [SPEC-tiendo.md](SPEC-tiendo.md), vì cần `daylog` và `jabs` của spec đó.

## Objective
Đến 20:00 giờ Việt Nam mà hôm nay chưa đạt, điện thoại hiện một thông báo có câu kháy, kể cả khi bạn không mở app.

## Current Behavior
Chưa có thông báo nào. App chỉ nhắc được khi bạn tự mở ra.

## New Behavior
- **Bật thông báo (trong app, khối Giám sát ở màn Tiến độ):**
  - Có nút "Bật nhắc 20:00".
  - Bấm vào thì app xin quyền thông báo, lấy token FCM (`firebase-messaging` 13.5.1, đăng ký trên `sw.js` có sẵn) rồi lưu vào `users/{uid}/meta/push` dạng `{tokens: {<thiết bị>: token}, updatedAt}`.
  - Có nút "Tắt nhắc" để xóa token của máy đang dùng.
  - Chỉ hiện các nút này khi đã đăng nhập và trình duyệt hỗ trợ.
- **`sw.js`:** khi có `push` thì hiện thông báo với tiêu đề "TOEIC Coach" và nội dung là câu kháy. Bấm vào thông báo thì mở app ở `#/quick`.
- **`.github/workflows/nudge.yml`:** chạy lúc `0 13 * * *` UTC (20:00 giờ Việt Nam) và có thể chạy tay (`workflow_dispatch`). Mỗi lần chạy, `scripts/nudge.mjs` làm như sau:
  1. Duyệt từng `users/{uid}` có `meta/push`.
  2. Tính trạng thái hôm nay (giờ `Asia/Ho_Chi_Minh`) bằng chính hàm trong `js/daylog.js`, dùng `days/{hôm nay}`, `attempts` và `cards`.
  3. Nếu chưa **đạt** thì chọn câu kháy bằng `js/jabs.js`, điền số thật vào, rồi gửi FCM tới từng token.
  4. Token báo lỗi `unregistered` thì xóa khỏi `meta/push`.
- **Khóa:**
  - Service account lưu trong GitHub Secret `FIREBASE_SERVICE_ACCOUNT`. Không bao giờ nằm trong repo hay trong log.
  - VAPID public key là khóa công khai, được để trong `config.js`.

## Việc bạn phải làm (Claude không tự làm được)
1. Vào Firebase Console › Project settings › Cloud Messaging › Web Push certificates › **Generate key pair**, rồi gửi public key cho mình.
2. Vào Firebase Console › Service accounts › **Generate new private key** và lưu file **ngoài repo**. Sau đó:
   - tự chạy `gh secret set FIREBASE_SERVICE_ACCOUNT < đường-dẫn-file`, hoặc
   - đưa đường dẫn để mình chạy lệnh đó. Mình chỉ đọc file qua lệnh này, không in nội dung ra.
3. Trên điện thoại: mở app đã cài (PWA), bấm "Bật nhắc 20:00" và cho phép thông báo. Trong Cài đặt Samsung › Ứng dụng › Chrome › Pin, chọn "Không hạn chế" để thông báo không bị chặn.

## Success Criteria
- Chạy workflow bằng tay khi hôm nay chưa đạt: điện thoại nhận thông báo có câu kháy với số đúng, trong vòng 1 phút.
- Chạy khi hôm nay đã đạt: không gửi gì. Log chỉ ghi "đạt, bỏ qua", không in uid, token hay số liệu cá nhân.
- Bấm vào thông báo thì mở app ở màn Học nhanh.
- `node --test` vẫn xanh. Hàm tính trạng thái ngày được dùng chung giữa app và script, không chép lại.
- `git grep` không tìm thấy private key nào trong repo.

## Boundaries
- **Kéo theo từ lựa chọn "GitHub Actions + FCM" của bạn (2026-12-21), cần bạn xác nhận khi duyệt spec này:**
  - Thêm `firebase-admin`, chỉ dùng trong workflow, cài lúc chạy Action. App không có thêm dependency nào.
  - Thêm `meta/push` vào Firestore.
- Không đổi Firestore rules: Admin SDK bỏ qua rules, còn app ghi `meta/push` thì vẫn nằm trong `users/{uid}/**`.
- **Never:** commit service account, in token hay uid ra log của Action.

## Rủi ro cần biết
- GitHub cron có thể trễ 5–30 phút vào giờ cao điểm.
- Với repo public, GitHub **tự tắt workflow chạy theo lịch nếu repo 60 ngày không có commit**. Mỗi tháng mình cập nhật nội dung theo báo cáo nên repo sẽ có commit đều. Nếu nghỉ lâu thì phải vào tab Actions bật lại.
- Samsung có thể chặn thông báo của Chrome nếu tối ưu pin đang bật (xem bước 3 ở trên).

## Out of Scope (Deferred)
- Chọn giờ nhắc khác 20:00: cron cố định, đổi giờ thì sửa một dòng.
- Nhắc nhiều lần trong ngày: một lần, nhắc nhiều sẽ thành phiền và bị bạn tắt.
- Nhắc trên laptop: thông báo trên desktop ít tác dụng, bạn học chính trên điện thoại.
