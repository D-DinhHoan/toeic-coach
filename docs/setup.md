# Cài đặt Juan's TOEIC Coach

## Chạy app trên máy (laptop)

Bấm đúp **`run.bat`** trong thư mục dự án. Một cửa sổ đen hiện ra và trình duyệt tự mở `http://localhost:8000`.

- Giữ cửa sổ đen mở trong lúc học. Đóng cửa sổ là tắt app.
- Muốn xem với dữ liệu mẫu thì mở `http://localhost:8000/?demo`.
- Sau bước T4, app sẽ có trên GitHub Pages: điện thoại và laptop mở link là dùng được, không cần `run.bat` nữa. `run.bat` khi đó chỉ để thử bản đang sửa.

## Tạo Firebase (làm một lần, khoảng 5 phút)

Firebase lưu tiến độ học của bạn trên mạng, để điện thoại và laptop dùng chung. Gói miễn phí (Spark) là đủ dùng.

### 1. Tạo project
1. Vào https://console.firebase.google.com và đăng nhập Google.
2. Bấm **Create a project** (hoặc **Add project**). Đặt tên `toeic-coach`.
3. Ở bước Google Analytics, **tắt** đi (không cần), rồi bấm **Create project**.

### 2. Bật đăng nhập Google
1. Menu trái: **Build → Authentication → Get started**.
2. Tab **Sign-in method** → chọn **Google** → bật **Enable**.
3. Chọn email hỗ trợ (email của bạn) → **Save**.

### 3. Tạo cơ sở dữ liệu
1. Menu trái: **Build → Firestore Database → Create database**.
2. Location: chọn **asia-southeast1 (Singapore)**, gần Việt Nam nhất. Chọn rồi thì không đổi được.
3. Chọn **Start in production mode** → **Create**.
4. Sang tab **Rules**, xóa hết nội dung cũ, dán nội dung file `firestore.rules` trong dự án vào, rồi bấm **Publish**.

   Rules này nghĩa là: chỉ tài khoản của bạn mới đọc và ghi được dữ liệu của bạn.

### 4. Lấy cấu hình web
1. Menu trái: **Settings → General** (bản console cũ: bánh răng cạnh **Project Overview** → **Project settings**).
2. Kéo xuống cuối trang tới mục **Your apps** → bấm biểu tượng web **`</>`**. Nếu không thấy mục này: vào **Project Overview**, bấm **+ Add app** → chọn **Web** (biểu tượng `</>`).
3. App nickname: `toeic-coach-web`. **Không** tích Firebase Hosting. Bấm **Register app**.
4. Firebase hiện một đoạn code có `const firebaseConfig = { ... }`. Copy phần `{ ... }` đó.
5. Gửi đoạn đó cho Claude, hoặc tự dán vào `config.js`, thay `FIREBASE: null` thành:

   ```js
   FIREBASE: {
     apiKey: "...",
     authDomain: "toeic-coach-xxxx.firebaseapp.com",
     projectId: "toeic-coach-xxxx",
     storageBucket: "...",
     messagingSenderId: "...",
     appId: "..."
   }
   ```

   Đoạn cấu hình này **công khai được**: Firebase thiết kế nó để nằm trong code web. Thứ bảo vệ dữ liệu là Rules ở bước 3.

### 5. Cho phép tên miền (làm ở bước T4)
**Authentication → Settings → Authorized domains**: `localhost` đã có sẵn. Khi app lên GitHub Pages thì thêm `d-dinhhoan.github.io`.

## Lưu ý

- Lần đầu mở app trên mỗi thiết bị cần có mạng để đăng nhập. Sau đó học offline thoải mái; có mạng lại sẽ tự đồng bộ.
- Đăng nhập bằng **cùng một tài khoản Google** trên điện thoại và laptop thì tiến độ mới chung.

## AI chấm bài (Ollama, chỉ trên laptop)

- Ollama cài ở `D:\Ollama`, model `qwen3.5:4b` nằm ở `D:\Ollama\models`.
- App Ollama có cài đặt **Model location** riêng (Settings trong app). Nếu sau này Ollama báo không có model, mở app Ollama → Settings → Model location → chọn lại `D:\Ollama\models`.
- Biến môi trường `OLLAMA_ORIGINS=https://d-dinhhoan.github.io` cho phép app trên GitHub Pages gọi Ollama. `localhost` được phép sẵn.
- Lần chấm đầu sau khi bật máy mất thêm khoảng 10–60 giây để nạp model; các lần sau khoảng 15–30 giây mỗi câu.
