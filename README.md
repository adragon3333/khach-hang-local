# Khách Hàng Local

Bảng điều khiển tiếng Việt chạy trên Windows cho 3 hồ sơ Facebook, quản lý nhóm, nhu cầu khách hàng, kho nội dung và hàng đợi chiến dịch. Phạm vi hiện tại: cho thuê trọ và dịch vụ AI có quyền cung cấp.

**Trạng thái: bản 0.1.1, hỗ trợ thao tác. Chưa tự động join nhóm, gửi bài/bình luận hoặc theo dõi bài mới liên tục.** Không có kết nối mô hình AI; chấm điểm nhu cầu dùng quy tắc từ khóa. Tích hợp tìm kiếm web tự động cần Brave Search API key riêng.

## Chạy trên máy local

Yêu cầu: Windows, Node.js 20 trở lên và Chrome hoặc Edge.

1. Clone hoặc tải mã nguồn và giải nén vào một thư mục có quyền ghi.
2. Nhấp đúp **Mo-Cong-Cu.cmd**.
3. Mở **http://127.0.0.1:8765** nếu trình duyệt không tự mở.
4. Nhấp đúp **Tat-Cong-Cu.cmd** khi muốn dừng server.

Không cần `npm install`. Có thể chạy trực tiếp bằng terminal:

```powershell
npm start
```

Để dừng server chạy trực tiếp trong terminal, nhấn Ctrl+C.

## Tài liệu bàn giao

| Tài liệu | Nội dung |
| --- | --- |
| [HUONG-DAN.md](HUONG-DAN.md) | Cách đăng nhập 3 hồ sơ, cài tiện ích, tìm nhóm, lưu nhu cầu, tạo chiến dịch, sao lưu và khôi phục |
| [DEVELOPING.md](DEVELOPING.md) | Cấu trúc mã, luồng dữ liệu, API, môi trường phát triển và kiểm thử |
| [ROADMAP.md](ROADMAP.md) | Những phần còn thiếu, thứ tự phát triển và tiêu chí nghiệm thu |
| [HANDOFF.md](HANDOFF.md) | Ngữ cảnh để người hoặc agent khác tiếp tục từ bản này |
| [KIEM-THU.md](KIEM-THU.md) | Kiểm tra đã chạy và giới hạn chưa kiểm chứng |
| [CHANGELOG.md](CHANGELOG.md) | Lịch sử thay đổi |

## Thử quy trình đầu tiên

Mở một hồ sơ tài khoản và đăng nhập Facebook trực tiếp. Tìm, lưu nhóm phù hợp, đọc nội quy rồi đánh dấu đã tham gia. Chỉnh mẫu nội dung, điền thông tin còn thiếu và tạo hàng đợi. Mở từng đích, sao chép nội dung, thực hiện trên Facebook và lưu permalink kết quả.

Tiện ích đi kèm chỉ đọc phần trang đang hiển thị khi bạn chủ động bấm nút. Bạn xem trước và chọn mục cần lưu. Hướng dẫn cài tại [HUONG-DAN.md](HUONG-DAN.md).

## Kiểm tra trước khi sửa / đẩy mã

```powershell
npm run check
npm test
```

GitHub Actions chạy hai lệnh trên với Windows và Ubuntu, Node.js 20 và 22. Có workflow trong kho không đồng nghĩa CI đã chạy thành công; cần xem kết quả ở tab Actions sau khi push.

## Dữ liệu và cấu hình

Ứng dụng tự tạo `data/` khi chạy. `data/database.json` chứa dữ liệu công việc; `data/profiles/` chứa hồ sơ trình duyệt và phiên Facebook. Git bỏ qua toàn bộ thư mục dữ liệu. Không sao chép dữ liệu thật, bản sao lưu, cookie hoặc khóa vào commit.

| Biến môi trường | Mặc định / ý nghĩa |
| --- | --- |
| `PORT` | `8765` |
| `KH_DATA_DIR` | Thư mục `data` cạnh server.mjs; nên dùng đường dẫn tuyệt đối |
| `KH_BROWSER` | Tự dò Chrome rồi Edge; có thể chỉ định đường dẫn .exe |
| `BRAVE_API_KEY` | Tùy chọn, dùng tìm web; cũng có thể nhập trong Cài đặt và chỉ lưu trong RAM |

Server chỉ nghe trên `127.0.0.1`. Bản hiện tại không có xác thực cho người dùng từ xa; không triển khai lên VPS hoặc công khai cổng này. Không có file `.env` tự động được nạp.

## Giới hạn tích hợp Facebook

Meta đã gỡ Groups API, `publish_to_groups` và các quyền liên quan ngày 22/04/2024: [changelog chính thức](https://developers.facebook.com/documentation/development/graph-api/changelog/version19.0). Bản này không dựa vào API đó và không cam kết thao tác tự động sẽ tránh hạn chế tài khoản.

Chưa kiểm chứng bằng tài khoản Facebook thật hoặc Brave API key thật. Không có dữ liệu khách hoặc thông tin đăng nhập thật được đưa vào mã nguồn bàn giao. Không có luồng tiếp thị pháo hoa.
