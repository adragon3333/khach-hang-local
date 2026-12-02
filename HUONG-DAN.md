# Khách Hàng Local — bản 0.1

Công cụ chạy trên Windows cho 3 hồ sơ Facebook, phục vụ cho thuê trọ và dịch vụ AI được phép cung cấp. Không có luồng tiếp thị pháo hoa.

## Mở công cụ

1. Máy cần Node.js 20 trở lên và Chrome hoặc Edge. Không cần cài thư viện npm.
2. Nhấp đúp **Mo-Cong-Cu.cmd** trong thư mục này. Bảng điều khiển mở tại **http://127.0.0.1:8765**.
3. Nếu cửa sổ không mở, chạy `node server.mjs` trong thư mục công cụ để xem lỗi. Đổi cổng bằng biến môi trường PORT nếu cần.

## Quy trình làm việc

1. **Tài khoản:** bấm “Mở / đăng nhập” lần lượt cho 3 hồ sơ. Đăng nhập Facebook trực tiếp tại cửa sổ Chrome mới. Các hồ sơ này độc lập với Chrome đang dùng của bạn. Công cụ không tự xác minh trạng thái đăng nhập; bạn có thể ghi chú bằng “Sửa nhãn”.
2. **Tìm nhóm:** nhập từ khóa và khu vực thực tế. “Mở Google” hoặc “Mở tìm nhóm Facebook” dùng đúng hồ sơ bạn chọn. Lưu nhóm bằng liên kết hoặc tiện ích bên dưới. Kiểm tra nội quy trên Facebook rồi cập nhật trạng thái nhóm thành “Đã tham gia” sau khi đã được duyệt.
3. **Tìm tự động qua API:** tùy chọn, cần khóa Brave Search API của bạn tại https://api-dashboard.search.brave.com/. Trong Cài đặt, nhập khóa rồi tìm kiếm. Chỉ lấy nhóm được lập chỉ mục web; không có quyền đọc nhóm kín, không xác minh số thành viên hay độ hoạt động. Brave có thể tính phí theo gói; bản này không tích hợp API Google.
4. **Khách tiềm năng:** lưu nội dung và liên kết bài có nhu cầu, kèm từ khóa cách nhau bằng dấu phẩy. Điểm là số lần khớp từ khóa và tín hiệu nhu cầu, không dùng mô hình AI. Ví dụ nội dung có “cần thuê” có thể là nhu cầu, nhưng bạn cần đọc bài gốc để phân biệt với bài quảng cáo.
5. **Kho nội dung:** sửa mẫu cho đúng phòng/gói dịch vụ bạn cung cấp. Mẫu dùng biến `{{khu_vuc}}`, `{{gia}}`… Thông tin chưa điền không được đưa vào chiến dịch. Không gửi thông tin không đúng hoặc cam kết quyền sử dụng AI khi chưa có quyền cung cấp.
6. **Chiến dịch:** chọn tài khoản, mẫu, điền biến, chọn nhóm hoặc nhu cầu và đặt giờ. Mẫu bài đăng dùng nhóm đã đánh dấu tham gia; mẫu bình luận dùng nhu cầu đã lưu cùng dịch vụ. Công cụ chuẩn bị hàng đợi và tránh trùng nội dung ở cùng đích.
7. **Thực hiện:** tại hàng đợi, “Xem nội dung” rồi “Sao chép nội dung”, “Mở Facebook”, dán và thực hiện trên Facebook. Khi xong, “Ghi nhận kết quả” với liên kết bài/bình luận. Trạng thái này là bạn xác nhận, không phải Facebook xác minh.
8. **Dừng:** “Dừng hàng đợi” tạm dừng tất cả chiến dịch trong công cụ. Không đóng hay thao tác thay bạn trên các cửa sổ Facebook đã mở.

## Cài tiện ích đọc trang bạn chọn

1. Trong **từng hồ sơ Facebook** cần dùng tiện ích, mở `chrome://extensions` (Edge: `edge://extensions`).
2. Bật **Developer mode / Chế độ dành cho nhà phát triển**. Chọn **Load unpacked / Tải tiện ích đã giải nén** và trỏ tới thư mục **extension** đi kèm.
3. Mở bảng điều khiển local trong một tab. Vào Cài đặt, sao chép mã ghép nối. Mã đổi mỗi lần server khởi động lại.
4. Mở tab Facebook có nhóm hoặc bài cần đọc. Bấm tiện ích, nhập địa chỉ server và mã ghép, chọn dịch vụ, loại dữ liệu và từ khóa.
5. Bấm **Đọc và xem trước**. Kiểm tra từng mục và đánh dấu những mục bạn muốn lưu. Sau đó bấm **Lưu mục đã chọn vào công cụ**.
6. Tiện ích chỉ đọc phần hiển thị trên màn hình khi bạn bấm nút. Không tự cuộn, không đọc toàn bộ nhóm, không tự mở bài mới. Facebook thay đổi giao diện hoặc giấu liên kết có thể khiến tiện ích không nhận diện được; lúc đó nhập thủ công nội dung và permalink.

Tiện ích không gửi bài hoặc bình luận. Mã ghép lưu trong bộ nhớ phiên của tiện ích, không đồng bộ lên tài khoản Chrome. Việc cài tiện ích và đăng nhập do bạn thực hiện; bản giao không tự cài vào hồ sơ trình duyệt của bạn.

## Dữ liệu, sao lưu và tắt server

- Dữ liệu lưu trong **data/database.json**, hồ sơ Facebook trong **data/profiles/**. File ghi qua file tạm rồi thay thế; chỉ chạy một tiến trình trên cùng thư mục dữ liệu.
- Không đưa thư mục data/profiles cho người khác: nó chứa phiên trình duyệt. Không tải nó lên Git hoặc dịch vụ đám mây công khai.
- Xuất bản sao JSON từ Cài đặt. Bản sao có thể chứa nội dung và thông tin khách bạn đã lưu, nhưng không có cookie, mật khẩu, mã ghép hoặc API key.
- Khôi phục: dừng server, giữ lại bản database.json hiện tại, rồi thay **data/database.json** bằng file JSON đã xuất. Mở công cụ lại. Chỉ khôi phục bản sao bạn tin cậy. Hồ sơ Facebook không nằm trong bản sao JSON.
- Để dừng server, nhấp đúp **Tat-Cong-Cu.cmd**. Các cửa sổ Facebook không bị đóng. Nếu mở bằng `node server.mjs` trong terminal thì cũng có thể nhấn Ctrl+C.
- Khóa Brave chỉ lưu trong RAM. Muốn nạp khi khởi động, đặt biến môi trường BRAVE_API_KEY trong phiên terminal của bạn. Không thêm khóa vào mã nguồn hoặc gửi khóa trong chat.
- Mặc định server chỉ nghe 127.0.0.1. Không mở cổng ra mạng LAN/Internet. Không có đăng nhập cho người dùng từ xa.
- Có thể đổi thư mục dữ liệu bằng KH_DATA_DIR, trình duyệt bằng KH_BROWSER và cổng bằng PORT.

## Giới hạn hiện tại

Đây là bản hỗ trợ công việc chạy local, **chưa phải bot Facebook tự động hoàn toàn**. Không tự join, không tự submit, không theo dõi bài mới liên tục và không chạy nền khi tắt máy. Chưa có tích hợp mô hình AI để viết nội dung. Không có tài khoản Facebook hay dữ liệu khách thật được nạp sẵn.

Groups API và quyền publish_to_groups đã bị Meta gỡ ngày 22/04/2024: https://developers.facebook.com/documentation/development/graph-api/changelog/version19.0 . Không thể suy ra có API chính thức để đăng vào nhóm từ việc một tiện ích bên thứ ba cung cấp tính năng tương tự. Đặt khoảng cách thao tác không bảo đảm tránh hạn chế tài khoản.

## Kiểm tra mã nguồn

Chạy `npm test` hoặc `node --test tests/app.test.mjs` trong thư mục công cụ. Kiểm thử dùng dữ liệu tạm, không đăng nhập hoặc gửi nội dung Facebook thật. Các kiểm thử bao gồm xác thực local, chuẩn hóa liên kết, chặn nguồn ngoài, điền biến, chống trùng, trạng thái người dùng xác nhận và lưu dữ liệu qua khởi động lại. Giao diện Facebook và API tìm kiếm cần kiểm tra riêng bằng tài khoản/khóa thực tế của bạn.
