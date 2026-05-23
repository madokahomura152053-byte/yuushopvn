# HƯỚNG DẪN TRIỂN KHAI YUU SHOP LÊN HOSTINGER NODE.JS HOSTING

Chào mừng bạn đã tải về bộ mã nguồn của hệ quy chiếu Yuu Shop! Dưới đây là quy trình 4 bước chuẩn chỉ và cực kỳ trực quan giúp bạn đưa toàn bộ hệ thống này vận hành trơn tru trên Hosting của Hostinger.

---

## BƯỚC 1: TẢI LÊN VÀ GIẢI NÉN
1. Đăng nhập vào hPanel quản trị của **Hostinger**.
2. Tìm tới mục **Node.js Dashboard** và tạo mới một ứng dụng Node.js (Chọn phiên bản Node.js phù hợp như **Node.js 18+** hoặc **Node.js 20**).
3. Mở **File Manager** (Trình quản lý tệp tin) của tên miền đã cấu hình.
4. Tải tệp tin `yuushop-source.zip` này lên thư mục ứng dụng gốc của bạn tại Hostinger.
5. Thực hiện **Extract** (Giải nén) trực tiếp tệp tin zip này.

---

## BƯỚC 2: CẤU HÌNH CƠ SỞ DỮ LIỆU MYSQL
Yuu Shop sử dụng cơ sở dữ liệu MySQL để quản lý Sản phẩm, Đơn hàng, Thành viên, Bài viết và Trang tĩnh mới:
1. Trên Hostinger hPanel, hãy truy cập vào mục **Databases (Cơ sở dữ liệu)** -> **MySQL Databases**.
2. Tạo một cơ sơ dữ liệu mới (ví dụ: `u123456_yuushop`).
3. Tạo người dùng MySQL mới (ví dụ: `u123456_admin`) kèm mật khẩu siêu bảo mật của bạn.
4. Gán toàn bộ quyền (All Privileges) cho tài khoản người dùng này vào cơ sở dữ liệu mới tạo.

---

## BƯỚC 3: THIẾT LẬP THAM SỐ CODE (.env)
1. Thư mục mã nguồn giải nén đã có sẵn tệp mẫu `.env.example`.
2. Tạo một tệp mới tên là `.env` (hoặc đổi tên `.env.example` thành `.env`) ngay tại thư mục gốc của File Manager.
3. Điền các tham số tương ứng với thông số MySQL của bạn vừa khởi tạo ở Bước 2:
   ```env
   # Database Configurations
   DB_HOST=127.0.0.1
   DB_USER=u123456_admin
   DB_PASSWORD=Mật_Khẩu_Của_Bạn
   DB_NAME=u123456_yuushop
   DB_PORT=3306
   
   # JWT & App Security Key
   JWT_SECRET=YuuShopSuperSecretAlpha2026
   ```

*(Lưu ý: Ngay sau khi kết nối thành công, máy chủ Yuu Shop sẽ tự động chạy cơ chế khởi tạo SCHEMA/TABLES và tự nạp dữ liệu mẫu bao gồm sản phẩm, bài viết và các trang tĩnh Giới thiệu, Chính sách bảo mật mà không cần bạn phải import thủ công!)*

---

## BƯỚC 4: CÀI ĐẶT THƯ VIỆN & KHỞI CHẠY KHÔNG GIAN SỐ
1. Quay lại trang **Node.js Dashboard** trên Hostinger.
2. Tại mục quản trị ứng dụng:
   - **Application Entry File** (Tệp đầu vào): Đặt là `server.ts` (tsx sẽ hỗ trợ tự giải quyết). Hoặc nếu bạn muốn biên dịch chạy độc lập, hãy đặt lệnh chạy dev thông qua Node.js.
   - **Run Model**: Hãy click vào **NPM Install** để cài đặt các gói cần thiết `express`, `archiver`, v.v...
3. Click vào **Start Node.js app** hoặc click chọn **Restart**.
4. Chờ 30 giây để máy chủ nạp kết nối và truy cập tên miền của bạn để đón nhận thành quả!

---

Chúc bạn có những trải nghiệm tuyệt vời cùng giải pháp quản trị bán hàng kết hợp CMS WordPress bền bỉ của **Yuu Shop**!
