# Hướng dẫn phát triển

## Công nghệ và cấu trúc

Node.js 20+, ESM, không có dependency runtime. Giao diện dùng HTML/CSS/JavaScript thuần. Dữ liệu JSON ghi qua file tạm rồi rename; không dùng cơ sở dữ liệu quan hệ.

```text
server.mjs                 HTTP API, dữ liệu, khóa tiến trình, mở hồ sơ trình duyệt
core.mjs                   Chuẩn hóa URL, chấm điểm, biến nội dung, truy vấn tìm kiếm
public/index.html          Khung ứng dụng
public/app.js              Router hash, màn hình, form, gọi API
public/style.css           Bố cục và responsive
extension/manifest.json    Manifest V3, activeTab, scripting, storage, localhost
extension/popup.js         Đọc DOM theo thao tác người dùng, xem trước, gửi dữ liệu đã chọn
tests/app.test.mjs         Unit test và HTTP integration test
Start.ps1 / Stop.ps1       Mở nền và dừng server trên Windows
.github/workflows/test.yml CI Windows / Ubuntu
```

## Thiết lập và kiểm thử

```powershell
git clone <URL-kho-ma>
cd khach-hang-local
npm run check
npm test
npm start
```

Không cần cài gói. Các bài kiểm tra HTTP dùng cổng 18765 và thư mục tạm của hệ điều hành; không dùng thư mục data thật. Nếu cổng bị chiếm, dừng đúng tiến trình kiểm thử trước hoặc cải tiến bài test để chọn cổng động. Không chạy nhiều suite song song dùng cùng cổng.

Để phát triển mà không chạm dữ liệu dùng thật:

```powershell
$env:KH_DATA_DIR = Join-Path $PWD 'work\dev-data'
$env:PORT = '8766'
npm start
```

Mở http://127.0.0.1:8766. Gỡ biến khi chuyển về bản dùng thật:

```powershell
Remove-Item Env:KH_DATA_DIR -ErrorAction SilentlyContinue
Remove-Item Env:PORT -ErrorAction SilentlyContinue
```

## Luồng dữ liệu

1. Client cùng origin gọi `GET /api/session` để lấy mã phiên sinh mới mỗi lần server chạy.
2. API nghiệp vụ yêu cầu header `X-KH-Token`. Tiện ích nhận mã do người dùng sao chép từ Cài đặt; tiện ích không được tự lấy mã từ endpoint session.
3. API xác thực và chuẩn hóa đầu vào, cập nhật trạng thái trong bộ nhớ, ghi dữ liệu ra database.json.
4. Frontend tải lại state sau mutation. Hàng đợi ở trang Chiến dịch cập nhật mỗi 15 giây khi trang hiển thị; **không có worker tự thực hiện tác vụ**.
5. Khóa Brave nằm trong RAM; chỉ gửi tới endpoint Brave khi người dùng tìm tự động.

Chỉ chạy một server trên cùng KH_DATA_DIR. `server.lock` giữ PID để ngăn hai tiến trình ghi cùng dữ liệu. Nếu khóa bị hỏng hoặc PID cũ được hệ điều hành tái sử dụng, xác minh tiến trình thực tế và sao lưu dữ liệu trước khi xử lý khóa; không tự xóa khóa của tiến trình còn chạy.

## API hiện có

Ngoại trừ `/api/session`, mọi endpoint cần mã phiên. GET không có body; POST nhận JSON, tối đa 2 MB.

| Method | Endpoint | Vai trò |
| --- | --- | --- |
| GET | `/api/session` | Mã phiên cho giao diện local cùng origin |
| GET | `/api/state` | Dữ liệu và khả năng được cấu hình |
| GET | `/api/export` | Bản sao JSON, không chứa phiên trình duyệt / API key |
| POST | `/api/accounts/save`, `/api/accounts/open` | Đổi nhãn / yêu cầu mở hồ sơ trình duyệt |
| POST | `/api/search/open` | Mở Google hoặc tìm nhóm Facebook trong hồ sơ chọn |
| POST | `/api/groups/add`, `/api/groups/update`, `/api/groups/delete` | Quản lý nhóm |
| POST | `/api/leads/add`, `/api/leads/update`, `/api/leads/delete` | Quản lý nhu cầu |
| POST | `/api/templates/save`, `/api/templates/delete` | Kho nội dung |
| POST | `/api/campaigns/create`, `/api/campaigns/toggle` | Chuẩn bị và bật/tạm dừng hàng đợi |
| POST | `/api/tasks/open`, `/api/tasks/update` | Mở đích / ghi trạng thái người dùng xác nhận |
| POST | `/api/capture` | Tiện ích gửi mục đã chọn; lỗi được trả theo từng mục |
| POST | `/api/settings/key`, `/api/research` | Cấu hình khóa tạm / tìm web qua Brave |
| POST | `/api/stop`, `/api/shutdown` | Dừng chiến dịch / tắt server |

Payload tham khảo ngay tại lệnh `api(...)` trong public/app.js và request trong tests/app.test.mjs. Không lấy ví dụ từ dữ liệu khách thật.

## Hợp đồng dữ liệu và trạng thái

`version: 1`, các collection: accounts, groups, leads, templates, campaigns, tasks, events. ID UUID. Các mốc lưu trong dữ liệu là ISO UTC, giao diện hiển thị giờ trên máy.

- Nhóm: candidate / joined / pending / rejected. Trạng thái do người dùng ghi nhận, không được API Facebook xác minh; chưa có membership theo từng tài khoản.
- Khách: new / contacted / qualified / won / lost. `capturedAt` là giờ lưu dữ liệu, không phải giờ đăng bài.
- Chiến dịch: active / paused. `active` chỉ bật hàng đợi hỗ trợ thao tác, không tự đăng bài.
- Tác vụ: pending / skipped / reported_done. `reported_done` cần permalink do người dùng cung cấp; không đổi thành “đã đăng thành công” nếu chưa có nguồn xác minh.
- Tác vụ giữ bản nội dung tại lúc tạo. Sửa hoặc xóa template không sửa nội dung tác vụ cũ.
- Chống trùng cùng đích đã chuẩn hóa + cùng nội dung trên toàn bộ tài khoản, trừ tác vụ skipped. Không tự đổi nguyên tắc này khi thêm tính năng nhiều tài khoản.

Nếu đổi schema, cần migration có backup, kiểm thử nâng cấp và khả năng đọc/khôi phục dữ liệu cũ. Không âm thầm khởi tạo trắng khi database.json không đọc được.

## Thử tiện ích

Cài thủ công bằng Load unpacked trong hồ sơ thử nghiệm. Không cần build. Sau khi sửa mã, bấm Reload trong chrome://extensions, mở lại popup và ghép mã server mới nếu đã khởi động lại.

`activeTab` chỉ cấp quyền khi người dùng bấm tiện ích. Bộ đọc bài dựa trên `[role="article"]` và liên kết permalink trong phần hiển thị. Đây là điểm phụ thuộc DOM Facebook, chưa được kiểm chứng với phiên Facebook thật. Không dùng bộ chọn DOM này làm bằng chứng đã thu toàn bộ bài hoặc bài mới nhất.

## Checklist trước khi commit

Chạy npm run check và npm test, sau đó thử đúng luồng vừa thay đổi. Đọc `git diff --cached --stat` và `git diff --cached`; không stage data, profiles, khóa, log hoặc bản sao lưu khách. Cập nhật CHANGELOG, KIEM-THU và ROADMAP khi phạm vi hoặc kiểm chứng thay đổi. GitHub Actions cần được kiểm tra ở remote; local test đạt không thay thế kết quả CI.

Không có license mã nguồn mở được cấp trong bản bàn giao này. Không thêm license hoặc xuất bản kho công khai thay chủ sở hữu.
