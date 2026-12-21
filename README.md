# LostLink

**Nền tảng tìm đồ thất lạc dựa trên cộng đồng.**

LostLink kết nối hai nhóm người: người **làm mất** đồ và người **nhặt được** đồ. Thay vì để người dùng tự lục tìm trong hàng nghìn bài đăng, mỗi khi có bài mới được duyệt hệ thống sẽ chạy bộ ghép cặp và chủ động gửi gợi ý ("Đây có phải đồ của bạn?") cho cả hai bên.

Việc ghép cặp dựa trên **vị trí**, **thời gian**, **danh mục**, **thuộc tính** và **mô tả** món đồ, cộng thêm một lớp tin cậy cộng đồng gồm điểm uy tín, xác minh chủ sở hữu và kiểm duyệt.

<p align="center">
  <img src="docs/assets/images/auth-themes.gif" alt="Trang đăng nhập LostLink lần lượt chuyển qua chủ đề sáng, chiều tà và đêm" width="860">
  <br>
  <sub>Khung cảnh trang đăng nhập đổi theo giờ máy người dùng: sáng, chiều tà và đêm.</sub>
</p>

## Tính năng chính

- **Bài đăng MẤT / NHẶT ĐƯỢC** với danh mục linh hoạt, thuộc tính động và hình ảnh.
- **Bộ ghép cặp hai chiều**: dựa trên thống kê, giải thích được (không dùng ML). Lọc cứng theo vị trí, thời gian và thuộc tính loại trừ để thu hẹp ứng viên; các tiêu chí vị trí, thời gian, danh mục, thuộc tính và mô tả được chấm điểm rồi cộng thành bằng chứng theo mô hình Fellegi-Sunter để xếp hạng. Hình ảnh không dùng để chấm điểm mà hiển thị trong gợi ý để người dùng tự đối chiếu. Chi tiết ở [tài liệu thuật toán](docs/design/matching-algorithm.md).
- **Xác minh chủ sở hữu**: phải trả lời đúng câu hỏi xác minh của người nhặt (hoặc được chấp nhận yêu cầu liên hệ) thì mới mở được chat. Email và thông tin liên lạc của hai bên không bao giờ hiển thị công khai.
- **Chat và bàn giao**: gợi ý điểm hẹn công cộng an toàn, và hai bên cùng xác nhận "đã trao trả" để chuyển bài sang trạng thái Đã trao trả.
- **Uy tín và bảng xếp hạng**: điểm tin cậy và huy hiệu nhận được từ các lần bàn giao thành công và đánh giá.
- **Cảnh báo theo khu vực (geofence)**: nhận thông báo khi có bài mới trong khu vực bạn theo dõi.
- **Kiểm duyệt và chống gian lận**: báo cáo vi phạm, hàng đợi duyệt bài, tự hạn chế tài khoản bị nhiều người báo cáo, và email nhắc nhở tự động khi giao dịch bị treo.

## Vòng đời bài đăng

Bài đăng có 6 trạng thái. Mỗi lần chuyển trạng thái được lưu vào lịch sử của bài (ai đổi, lúc nào, lý do) để dựng dòng thời gian.

```mermaid
stateDiagram-v2
    [*] --> Pending: người dùng đăng bài
    Pending --> Searching: moderator duyệt
    Pending --> Rejected: moderator từ chối
    Searching --> Contacted: xác minh chủ sở hữu, mở chat
    Contacted --> Searching: mọi hội thoại đã đóng / moderator kết luận không khớp
    Contacted --> Returned: hai bên xác nhận, hoặc moderator xác nhận thay
    Searching --> Closed: không tìm thấy / hủy
    Contacted --> Closed: đóng bài
    Rejected --> [*]
    Returned --> [*]
    Closed --> [*]
```

| Trạng thái                  | Ý nghĩa                                                                                            |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| **Chờ xét duyệt** (Pending) | Bài mới đăng, đang chờ moderator duyệt. Chưa hiển thị công khai và chưa tham gia ghép cặp.         |
| **Đã từ chối** (Rejected)   | Moderator từ chối bài khi duyệt, nên bài không được đăng.                                          |
| **Đang tìm** (Searching)    | Bài đã công khai và tham gia ghép cặp.                                                             |
| **Đã liên hệ** (Contacted)  | Đã xác minh chủ sở hữu và mở chat. Chỉ quay về Đang tìm khi mọi hội thoại về bài này đều đã đóng.  |
| **Đã trao trả** (Returned)  | Hai bên cùng xác nhận (hoặc moderator xác nhận thay). Điểm uy tín được cộng, bài tự ẩn sau 7 ngày. |
| **Đã đóng** (Closed)        | Không tìm thấy món đồ, hoặc chủ bài hủy bài đăng.                                                  |

## Vai trò

Moderator và Admin cùng kế thừa quyền của User:

| Vai trò       | Phạm vi                                                                                                                           |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **Guest**     | Xem và lọc bài đăng công khai, xem bảng xếp hạng và thống kê chung.                                                               |
| **User**      | Đăng và quản lý bài, xử lý gợi ý ghép cặp, xác minh và chat, nhận đồ, bình luận, đánh giá, đặt cảnh báo khu vực, báo cáo vi phạm. |
| **Moderator** | Duyệt bài, xử lý báo cáo (cảnh cáo, ẩn bài, khóa tài khoản) và xác nhận bàn giao thay người dùng.                                 |
| **Admin**     | Quản lý người dùng và vai trò, điều chỉnh tham số và ngưỡng ghép cặp, quản lý danh mục/thuộc tính, dashboard, nhật ký hệ thống.   |

## Công nghệ

- **Frontend** (`frontend/`): React 19 + Vite, React Router, Tailwind CSS.
- **Backend** (`backend/`): Node.js + Express, MongoDB (Mongoose), xác thực JWT.

## Cấu trúc dự án

```
LostLink/
├─ frontend/   # Web client React + Vite
├─ backend/    # API Express + MongoDB
├─ docs/       # Tài liệu dự án
└─ .github/    # CI workflow, PR template
```

## Bắt đầu

Cần Node.js 24 (npm 11) và MongoDB đang chạy ở `mongodb://localhost:27017`.

```bash
# Backend
cd backend
npm install
copy .env.example .env   # (macOS/Linux: cp)
npm run seed
npm run dev             # http://localhost:5000

# Frontend (mở terminal mới)
cd frontend
npm install
npm run dev             # http://localhost:8080
```

Mở http://localhost:5000/api/health, thấy `status: ok` và `database: connected` là backend đã chạy. Frontend mặc định gọi API ở `http://localhost:5000/api` nên không cần tạo `frontend/.env`.

Chỉ ba biến `MONGO_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET` là bắt buộc và đã có giá trị dùng được trong `.env.example`. Các dịch vụ dưới đây không bắt buộc, thiếu khóa thì chỉ chức năng tương ứng không hoạt động:

| Dịch vụ              | Biến môi trường                                   | Dùng cho                                           |
| -------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Gmail SMTP / Brevo   | `EMAIL_*` hoặc `BREVO_API_KEY`                    | OTP, đặt lại mật khẩu, email nhắc nhở              |
| Cloudinary           | `CLOUDINARY_*`                                    | Tải ảnh bài đăng, ảnh đại diện, ảnh trong tin nhắn |
| VietMap              | `VIETMAP_API_KEY`, `VITE_VIETMAP_STYLE_URL`       | Bản đồ, gợi ý địa chỉ                              |
| Google Identity      | `GOOGLE_CLIENT_ID`, `VITE_GOOGLE_CLIENT_ID`       | Đăng nhập bằng Google                              |
| Cloudflare Turnstile | `TURNSTILE_SECRET_KEY`, `VITE_TURNSTILE_SITE_KEY` | Chống bot ở đăng nhập, đăng ký                     |
| Sentry               | `SENTRY_DSN`, `VITE_SENTRY_DSN`                   | Ghi nhận lỗi                                       |

Khi chưa cấu hình email, backend chỉ ghi log thay vì gửi thư; các tài khoản thử nghiệm bên dưới đã được xác thực sẵn.

### Chạy bằng Docker

Cần cài Docker Desktop. Lệnh dưới chạy cùng lúc MongoDB, backend và frontend (nginx); cổng khác với dev server nên chạy song song được.

```bash
copy backend\.env.example backend\.env   # (macOS/Linux: cp) — bỏ qua nếu đã có
docker compose up -d --build
docker compose exec backend node src/seeds/index.js   # chỉ cần lần đầu
```

- Ứng dụng: http://localhost:8888 (nginx chuyển `/api` sang backend)
- MongoDB: `mongodb://localhost:27018/LostLink` (mở bằng Compass)
- `MONGO_URI` và `CLIENT_URL` trong `backend/.env` được ghi đè khi chạy trong Docker.
- Muốn bật đăng nhập Google thì đặt `VITE_GOOGLE_CLIENT_ID` trong file `.env` ở thư mục gốc trước khi build.
- Dừng bằng `docker compose down` (thêm `-v` để xóa luôn dữ liệu).

## Đóng góp

Đọc [quy ước viết mã](docs/coding-convention.md) và [hướng dẫn đóng góp](.github/CONTRIBUTING.md) trước khi mở Pull Request. Chạy `npm run ci` ở thư mục gốc để kiểm tra giống như CI.

## Bản triển khai

Deploy trên Render từ nhánh `main` (cấu hình trong [`render.yaml`](render.yaml)): https://lostlink.website

- Các tài khoản thử nghiệm bên dưới **chỉ dùng ở local**. Tài khoản trên bản triển khai dùng mật khẩu khác và không công khai, cần thì liên hệ nhóm.

## Tài khoản thử nghiệm (chỉ dùng ở local)

Được tạo bởi `npm run seed` trong database local. Không đăng nhập được trên bản triển khai.

### Tài khoản theo vai trò (mỗi cấp quyền một tài khoản)

| Vai trò       | Email               | Mật khẩu    |
| ------------- | ------------------- | ----------- |
| **Admin**     | `admin@lostlink.vn` | `Admin@123` |
| **Moderator** | `mod@lostlink.vn`   | `Mod@1234`  |
| **User**      | `user@lostlink.vn`  | `User@1234` |

### Thành viên cộng đồng (tác giả các bài đăng mẫu)

Các tài khoản này khớp với tên hiển thị trong feed demo, bảng xếp hạng và trang cá nhân. Tất cả dùng chung mật khẩu **`User@1234`**.

| Tên người dùng (username) | Email                      | Uy tín |
| ------------------------- | -------------------------- | ------ |
| `minhkhoi.td`             | `minhkhoi.td@lostlink.vn`  | 312    |
| `hoangnam.q1`             | `hoangnam.q1@lostlink.vn`  | 248    |
| `baotran.sg`              | `baotran.sg@lostlink.vn`   | 174    |
| `ngockhanh.dn`            | `ngockhanh.dn@lostlink.vn` | 141    |
| `thuylinh.hn`             | `thuylinh.hn@lostlink.vn`  | 96     |
| `ducanh.bk`               | `ducanh.bk@lostlink.vn`    | 60     |
