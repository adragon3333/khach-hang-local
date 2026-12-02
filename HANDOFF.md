# Bàn giao để tiếp tục

## Nhu cầu và quyết định đã có

Chủ sở hữu muốn giảm thao tác tìm nhóm, đăng bài, bình luận và theo dõi khách hàng trên Facebook. Chạy local Windows trước, khoảng 3 tài khoản. Ngành đã nêu gồm cho thuê trọ, tài khoản AI và pháo hoa; bản được triển khai chỉ có cho thuê trọ và dịch vụ AI có quyền cung cấp, không có luồng tiếp thị pháo hoa.

Tham khảo sản phẩm FBAIMKT tại Chrome Web Store; không sao chép mã hay tài sản từ tiện ích đó. Bản này là ứng dụng độc lập, không phải bản sao có đủ mọi tính năng.

## Điểm bắt đầu cho lần tiếp theo

Đọc README → HUONG-DAN → DEVELOPING → ROADMAP. Chạy npm run check và npm test. Dùng KH_DATA_DIR riêng khi phát triển để giữ dữ liệu thật. Chọn việc P0 trước, đặc biệt membership nhóm theo từng tài khoản và kiểm chứng tiện ích với DOM thật.

## Có thể dùng ngay

- Nhãn 3 hồ sơ trình duyệt và mở đúng user-data-dir.
- Lưu nhóm, nhu cầu, nội dung, chiến dịch và tác vụ bằng JSON.
- Chuẩn hóa URL, loại liên kết ngoài Facebook, chống trùng.
- Điền biến nội dung, chọn đích cùng dịch vụ, lịch nhắc và dừng hàng đợi.
- Xuất backup, API ghép tiện ích, dữ liệu bản ghi theo lựa chọn của người dùng.
- Tìm qua Brave API đã được viết theo tài liệu; chưa kiểm chứng bằng khóa thật.

## Không được suy diễn là đã hoàn tất

- Mở Chrome không đồng nghĩa đăng nhập thành công.
- Trạng thái nhóm joined là do người dùng ghi nhận và chưa tách theo tài khoản.
- Tạo chiến dịch không đăng nội dung lên Facebook.
- reported_done là người dùng xác nhận và cung cấp liên kết, không phải xác minh Facebook.
- capturedAt không phải thời gian bài gốc được đăng.
- Điểm nhu cầu là quy tắc, không phải kết quả AI hoặc tỷ lệ chuyển đổi.
- Kết quả web không chứng minh nhóm “hot” hoặc có quyền đọc nhóm kín.
- Chưa có worker tự đăng/join, radar cập nhật liên tục hoặc mô hình soạn nội dung AI.

## Kiểm chứng và vận hành

Xem KIEM-THU cho kiểm tra đã chạy. Không có tài khoản thật, API key hoặc dữ liệu khách thật trong mã nguồn. Dữ liệu phát sinh sau triển khai nằm ở data/, bị Git bỏ qua. Các tác vụ và nhóm thử giao diện trước đây được tạo ở thư mục QA riêng ngoài kho mã nguồn bàn giao.

## Làm việc với Git

Nhánh mặc định main. Phát triển tính năng ở nhánh riêng, chạy kiểm tra rồi review diff trước khi merge. Không force-push lịch sử của chủ sở hữu. Kho dự kiến giữ private; không đổi sang public hoặc thêm license mở nếu chưa có yêu cầu.

Prompt gợi ý khi tiếp tục:

> Đọc tài liệu bàn giao Khách Hàng Local. Kiểm tra trạng thái mã nguồn và kiểm thử. Ưu tiên P0: chuyển trạng thái tham gia nhóm sang từng tài khoản, có migration dữ liệu cũ và kiểm thử chặn tạo chiến dịch khi tài khoản chọn chưa ghi nhận tham gia. Giữ phạm vi hỗ trợ thao tác và phân biệt dữ liệu người dùng xác nhận với kết quả Facebook xác minh.
