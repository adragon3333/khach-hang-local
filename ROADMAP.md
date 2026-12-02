# Lộ trình phát triển tiếp

Đây là kế hoạch, không phải danh sách tính năng đã hoạt động. Ưu tiên hoàn thiện bản local với 3 tài khoản trước khi cân nhắc server từ xa.

## P0 — Kiểm chứng và đúng dữ liệu

- [ ] Thử đăng nhập từng hồ sơ bằng 3 tài khoản của chủ sở hữu; ghi nhận tài khoản thực tế được dùng, không suy ra từ việc mở cửa sổ thành công.
- [ ] Thử tiện ích trên trang kết quả nhóm, nhóm và bài công khai đã được phép đọc. Kiểm tra liên kết, tên, văn bản, bài lồng nhau và mục trùng; cập nhật selector theo quan sát thực tế.
- [ ] Chạy Brave Search với khóa thật, kiểm tra không có kết quả, lỗi 401/429, timeout, tên nhóm chứa HTML và nhóm không đúng ngành. Không đưa khóa vào test fixture.
- [ ] Lưu trạng thái tham gia nhóm theo từng tài khoản. Hiện `joined` nằm ở cấp nhóm; chưa chứng minh cả 3 tài khoản đều đã tham gia. Nghiệm thu: chỉ tạo tác vụ khi tài khoản được chọn có membership phù hợp do người dùng ghi nhận.
- [ ] Chống tạo nội dung từ biến chỉ có khoảng trắng, giới hạn số đích trong UI theo giới hạn server và kiểm tra múi giờ khi nhập lịch.

## P1 — Dùng hằng ngày thuận tiện hơn

- [ ] Nhập danh sách nhóm/nhu cầu bằng CSV và nhập backup trong giao diện; có preview, validation, thống kê trùng và backup trước khi thay dữ liệu.
- [ ] Thêm bộ lọc tài khoản, dịch vụ, chiến dịch, thời gian và trạng thái; nhớ bộ lọc khi chuyển màn hình.
- [ ] Thông báo lịch nhắc khi ứng dụng đang mở, có quyền bật/tắt rõ ràng. Không coi thông báo là đã thực hiện tác vụ.
- [ ] Chỉnh chiến dịch, hủy tác vụ, lưu bản nháp, tìm kiếm trong hàng đợi và xuất kết quả theo chiến dịch.
- [ ] Hiển thị lý do điểm phù hợp chi tiết, từ khóa loại trừ và khả năng người dùng sửa phân loại.
- [ ] Cải tiến nhận diện trùng: nhận diện URL rút gọn/chuyển hướng theo nguồn tin cậy, giữ nguyên định danh bài để không gộp sai.

## P2 — Nội dung AI tùy chọn

- [ ] Thêm adapter nhà cung cấp AI với khóa giữ phía server; chỉ gửi nội dung người dùng chọn và hiển thị rõ dữ liệu sẽ gửi.
- [ ] Soạn nháp theo thông tin phòng trọ/gói dịch vụ đã nhập, yêu cầu xem trước trước khi dùng.
- [ ] Phân loại nhu cầu có giải thích; so sánh với bộ quy tắc hiện tại bằng tập mẫu tổng hợp hoặc được phép sử dụng.
- [ ] Không tự sinh giá, điều kiện bảo hành, quyền sử dụng gói AI hoặc cam kết không có trong thông tin nguồn.

## P3 — Nâng nền tảng khi có nhu cầu thực

- [ ] Tách API, kho dữ liệu, bộ lập lịch và adapter trình duyệt thành module; ưu tiên lỗi hoặc thay đổi cần xử lý thực tế.
- [ ] Chuyển sang SQLite với migration và backup khi JSON không đáp ứng dữ liệu hoặc truy vấn thực tế.
- [ ] Gói cài Windows hoặc runtime đi kèm để máy mới không cần tự cài Node; ký và kiểm thử cơ chế cập nhật.
- [ ] Nếu triển khai từ xa: thiết kế auth, TLS, phân quyền và cách bảo vệ dữ liệu trước; không chỉ đổi listen sang 0.0.0.0.

## Luồng tự động hóa Facebook cần nghiên cứu riêng

Tự join nhóm, đăng/bình luận, theo dõi bài mới liên tục và chạy không giám sát vẫn là phần chưa có. Trước khi xây, cần xác định quyền truy cập thực tế, nội quy nhóm, giới hạn nền tảng, cách xác minh kết quả và xử lý lỗi mà không gửi trùng. Không có Groups API chính thức cũ để tái sử dụng. Việc đặt thời gian giãn cách không chứng minh tài khoản sẽ tránh bị hạn chế.

Đối với bản hiện tại, không triển khai luồng tiếp thị pháo hoa. Lộ trình không bao gồm proxy, né checkpoint/CAPTCHA hoặc xoay tài khoản để vượt giới hạn.

## Tiêu chí bàn giao mỗi mốc

Có commit riêng, ghi rõ tính năng hoạt động, kiểm thử đã chạy, phần chưa kiểm chứng và cách quay lại bản trước. Không đánh dấu hoàn tất chỉ vì giao diện có nút hoặc request đã được gửi đi.
