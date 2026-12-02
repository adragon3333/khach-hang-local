# Kết quả kiểm tra bản 0.1 — 02/12/2026

- Node.js v20.18.0; không cài thêm thư viện.
- 3 nhóm kiểm thử tự động đạt: chuẩn hóa/chặn liên kết sai; chấm điểm/biến nội dung; luồng HTTP local với dữ liệu thật trong thư mục kiểm thử tạm.
- Luồng HTTP kiểm tra: mã phiên sai bị chặn, origin ngoài bị chặn, tiện ích không được tự lấy mã ghép, 3 tài khoản mặc định, nhóm trùng được gộp, nhóm chưa đánh dấu tham gia không tạo bài đăng được, biến thiếu bị chặn, tác vụ trùng bị chặn, kết quả cần permalink và do người dùng xác nhận, reset xóa bằng chứng cũ, lưu qua khởi động lại, xuất không chứa khóa, nhận dữ liệu tiện ích có mục lỗi riêng và tắt server.
- Kiểm tra giao diện bằng trình duyệt: thêm nhóm → cập nhật đã tham gia → tạo chiến dịch với các biến đã điền → có tác vụ chờ → dừng hàng đợi. Không mở Facebook hoặc submit nội dung trong kiểm tra.
- Đã xem bố cục 1366×900 và 390×844; không phát hiện tràn ngang toàn trang ở 390 px. Không có lỗi JavaScript console trong luồng được kiểm tra.
- Kiểm tra cú pháp server, ứng dụng và tiện ích bằng node --check.

Chưa kiểm chứng: đăng nhập 3 tài khoản Facebook thực, nhận diện DOM Facebook thực bằng tiện ích, Brave Search bằng khóa API thực. Không có cam kết nhóm “hot”, bài mới hoặc tài khoản an toàn. Bản này chưa tự động join/đăng bài/bình luận và chưa dùng mô hình AI.

- Đã chạy Start.ps1 với dữ liệu kiểm thử riêng: trang chính trả HTTP 200; Stop.ps1 tắt server thành công.
