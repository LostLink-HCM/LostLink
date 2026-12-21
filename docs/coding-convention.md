# Quy ước viết mã – LostLink

## 1. Công cụ bắt buộc

| Công cụ      | Phạm vi                       | Cấu hình                            | Lệnh                                      | CI                                        |
| ------------ | ----------------------------- | ----------------------------------- | ----------------------------------------- | ----------------------------------------- |
| Prettier     | Toàn repo (JS, JSX, MD)       | `.prettierrc`, `.prettierignore`    | `npm run format` / `npm run format:check` | Job `Format (prettier)`                   |
| EditorConfig | Toàn repo                     | `.editorconfig`                     | Trình soạn thảo tự áp dụng                | –                                         |
| oxlint       | `backend/`, `frontend/`       | `.oxlintrc.json` trong từng thư mục | `npm run lint` trong từng thư mục         | Job `Backend (lint)`, `Frontend (lint …)` |
| jscpd        | `backend/src`, `frontend/src` | `.jscpd.json`                       | `npm run duplication:check`               | Job `Duplication (jscpd)`                 |
| gitleaks     | Lịch sử Git                   | Mặc định                            | –                                         | Job `Secret scan (gitleaks)`              |

Chạy các bước kiểm tra của CI trên máy bằng `npm run ci` (ở thư mục gốc): định dạng, mã trùng lặp,
lint, test backend, unit test frontend, build, E2E và audit. Chỉ có bước quét Docker image và quét
secret là chạy riêng trên GitHub.

**Mục tiêu mã trùng lặp: tối đa 3%** số dòng trong `backend/src` và `frontend/src` (không tính
test). `jscpd` báo lỗi khi vượt ngưỡng nên CI chặn PR; báo cáo HTML được tải lên thành artifact
`jscpd-report`.

**Mục tiêu lint: 0 lỗi, 0 cảnh báo.** Script `lint` chạy `oxlint --deny-warnings`, nên chỉ một cảnh
báo cũng làm lệnh thất bại và CI chặn PR. Các quy tắc riêng của backend (`backend/.oxlintrc.json`):

- `no-unused-vars`: biến hoặc tham số không dùng là lỗi; muốn giữ lại thì đặt tên bắt đầu bằng `_`.
- `eqeqeq`: luôn dùng `===`/`!==`; chỉ cho phép `== null` để kiểm tra cùng lúc `null` và `undefined`.
- `no-var`, `prefer-const`: không dùng `var`; biến không bị gán lại thì khai báo bằng `const`.

Không tắt quy tắc bằng comment `oxlint-disable` mà không ghi lý do.

## 2. Định dạng

Do Prettier và EditorConfig quyết định, nên **không bàn về định dạng khi review**:

- Thụt lề 2 dấu cách, xuống dòng kiểu LF, mã hóa UTF-8, có dòng trống cuối tệp.
- Không dùng dấu chấm phẩy; dùng nháy đơn `'...'`.
- Mỗi dòng dài tối đa 100 ký tự.
- Dấu phẩy cuối theo kiểu ES5 (mảng và object viết trên nhiều dòng).
- Arrow function luôn đặt tham số trong ngoặc: `(x) => x * 2`.

## 3. Đặt tên

### 3.1. Định danh

| Loại                                   | Kiểu               | Ví dụ                                |
| -------------------------------------- | ------------------ | ------------------------------------ |
| Biến, hàm, tham số                     | camelCase          | `listPosts`, `accessToken`           |
| Component React, model, class          | PascalCase         | `PostCard`, `PostLike`, `ApiError`   |
| Hằng số cấp module                     | UPPER_SNAKE_CASE   | `COMMENT_MAX`, `HCM_CITY_ID`         |
| React hook                             | `use` + PascalCase | `usePostFeed`, `useInfiniteScroll`   |
| Giá trị boolean                        | `is/has/can…`      | `isForm`, `hasMore`                  |
| Tham số/biến bắt buộc nhưng không dùng | Tiền tố `_`        | `errorHandler(err, req, res, _next)` |

Định danh (biến, hàm, tên tệp) được viết bằng **tiếng Anh**.

### 3.2. Tên tệp

**Backend** (`backend/src/`):

| Thư mục                  | Quy ước                       | Ví dụ                                 |
| ------------------------ | ----------------------------- | ------------------------------------- |
| `models/`                | PascalCase, danh từ số ít     | `Post.js`, `PostLike.js`              |
| `controllers/`           | `<resource>Controller.js`     | `postController.js`                   |
| `services/`              | `<resource>Service.js`        | `postService.js`, `emailService.js`   |
| `routes/`                | `<resource>Routes.js`         | `postRoutes.js`                       |
| `middleware/`            | camelCase                     | `authMiddleware.js`, `rateLimiter.js` |
| `middleware/validation/` | `<resource>Validation.js`     | `postValidation.js`                   |
| `utils/`                 | camelCase (class: PascalCase) | `asyncHandler.js`, `ApiError.js`      |
| `tests/`                 | kebab-case + `.test.js`       | `create-post.test.js`                 |

**Frontend** (`frontend/src/`):

| Thư mục         | Quy ước                            | Ví dụ                              |
| --------------- | ---------------------------------- | ---------------------------------- |
| `pages/`        | PascalCase + hậu tố `Page.jsx`     | `HomePage.jsx`, `EditPostPage.jsx` |
| `components/`   | PascalCase `.jsx`                  | `PostCard.jsx`, `FeedFilters.jsx`  |
| `hooks/`        | `useXxx.js`                        | `usePostFeed.js`                   |
| `api/`          | camelCase, số nhiều, theo resource | `posts.js`, `notifications.js`     |
| `lib/`, `data/` | camelCase                          | `passwordRules.js`, `homeFeed.js`  |
| `tests/unit/`   | camelCase + `.test.js`             | `passwordRules.test.js`            |
| `tests/e2e/`    | kebab-case + `.spec.js`            | `compose-post.spec.js`             |

Tệp có JSX dùng đuôi `.jsx`; tệp chỉ chứa logic dùng đuôi `.js`.

## 4. Backend

### 4.1. Phân tầng

Một request đi qua các tầng theo thứ tự, và **mỗi tầng chỉ làm đúng việc của mình**:

```
routes → middleware (auth, rate limit, validation) → controller → service → model
```

| Tầng           | Làm                                                           | Không làm                             |
| -------------- | ------------------------------------------------------------- | ------------------------------------- |
| `routes/`      | Khai báo đường dẫn, nối middleware với controller             | Chứa logic                            |
| `middleware/`  | Xác thực, phân quyền, giới hạn tần suất, kiểm tra dữ liệu vào | Chạy truy vấn nghiệp vụ               |
| `controllers/` | Đọc dữ liệu từ `req`, gọi service, gửi response               | `require` model, chứa logic nghiệp vụ |
| `services/`    | Logic nghiệp vụ, truy vấn model, ném `ApiError`               | Đụng tới `req`/`res`                  |
| `models/`      | Schema Mongoose, chỉ mục, ràng buộc dữ liệu                   | Gọi service                           |

### 4.2. Module

- Backend dùng **CommonJS** (`require` / `module.exports`). Không trộn `import`/`export`.
- Thứ tự `require`: thư viện bên ngoài trước, một dòng trống, rồi tới module nội bộ.
- Mỗi tệp export một object gồm các hàm có tên: `module.exports = { listPosts, getPost }`.

### 4.3. Kiểm tra dữ liệu vào

- Dùng `express-validator`. Bộ quy tắc nằm trong `middleware/validation/<resource>Validation.js` và
  tên kết thúc bằng `Rules` (`createPostRules`, `commentBodyRules`).
- Luôn đặt middleware `validate` ngay sau bộ quy tắc; middleware này trả về 422 kèm `details` theo
  từng trường.
- Giới hạn độ dài và giá trị là hằng số có tên (`COMMENT_MAX`), không viết số trực tiếp trong quy tắc.

### 4.4. Xử lý lỗi và định dạng response

- Bọc controller bằng `asyncHandler`; **không** viết `try/catch` chỉ để chuyển lỗi đi tiếp.
- Ném lỗi nghiệp vụ bằng `ApiError` (`ApiError.notFound(...)`, `ApiError.forbidden(msg, code)`…).
  Service không tự gọi `res.status(4xx).json(...)`.
- Mọi lỗi đều đi tới `errorMiddleware`: chỉ lỗi 5xx được ghi log và gửi lên Sentry; ở production,
  response không bao giờ chứa `stack` hay tên trường bị trùng.
- Response thành công: `{ success: true, data }`.
- Response lỗi: `{ success: false, message, code?, details? }`.

## 5. Frontend

- Frontend dùng **ES module** (`import`/`export`).
- Component viết dạng hàm, `export default function ComponentName()`, mỗi tệp một component chính.
- Tuân theo Rules of Hooks (oxlint bắt buộc ở mức `error`). Logic dùng chung cho nhiều trang đưa vào
  một hook trong `hooks/`.
- **Chỉ gọi API qua `src/api/*`**, các hàm này dùng client chung `src/lib/api.js` (gắn token, làm
  mới token, chuẩn hóa lỗi thành `ApiError`). Không gọi `fetch` trực tiếp trong component.
- Hiển thị lỗi của từng trường ngay dưới ô nhập bằng `error.fieldErrors`.
- Thư mục chia theo vai trò người dùng: `user/`, `moderator/`, `admin/`; phần dùng chung đặt trong
  `common/` hoặc `backoffice/`.
- Giao diện dùng Tailwind CSS; ghép class có điều kiện bằng hàm `cx`.

## 6. Cấu hình và secret

- Ở backend, biến môi trường (`.env`) chỉ được đọc trong `src/config/env.js`; các tệp khác lấy giá
  trị từ object `env` mà tệp này export, không đọc trực tiếp `process.env`.
- Frontend chỉ dùng biến có tiền tố `VITE_` qua `import.meta.env`.
- Không bao giờ commit `.env`. Khi thêm biến mới, cập nhật `.env.example` và README.
- Không bao giờ ghi cứng khóa API, mật khẩu hay token trong mã nguồn hoặc test.

## 7. Git và Pull Request

- **Nhánh:** `<type>/<mô-tả-ngắn>`, ví dụ `feat/post-draft`, `fix/login-redirect`, `ci/e2e-cache`.
  Không bao giờ commit thẳng vào `main`.
- **Commit:** theo [Conventional Commits](https://www.conventionalcommits.org/), viết bằng tiếng Anh,
  dạng mệnh lệnh: `<type>(<scope>): <description>`. Các type: `feat`, `fix`, `refactor`, `test`,
  `docs`, `style`, `chore`, `ci`.

  ```
  feat(posts): edit, delete and close own posts
  test(e2e): make home feed scroll test independent of seed size
  ```

- **Pull Request:** điền theo `.github/pull_request_template.md` và cần ít nhất một lượt review
  approve.

## 8. Kiểm thử

- Test backend dùng `node:test`, `node:assert/strict` và Supertest. Unit test frontend dùng Vitest
  trong môi trường Node; test E2E dùng Playwright.

### Các tầng kiểm thử và vị trí

| Tầng          | Thư mục                                     | Phạm vi                                                                                                                          |
| ------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Unit          | `backend/tests/unit`, `frontend/tests/unit` | Kiểm thử riêng một hàm hoặc module nhỏ.                                                                                          |
| API           | `backend/tests/api`                         | Kiểm thử endpoint HTTP, hành vi request/response, xác thực và phân quyền.                                                        |
| Integration   | `backend/tests/integration`                 | Kiểm thử service, model, seed và cơ sở dữ liệu phối hợp với nhau; có thể dùng HTTP để chuẩn bị hoặc quan sát một luồng tích hợp. |
| E2E/UI        | `frontend/tests/e2e`                        | Kiểm thử luồng người dùng qua giao diện trình duyệt.                                                                             |
| Phi chức năng | `backend/tests/non-functional`              | Kiểm thử các thuộc tính riêng như bảo mật dữ liệu vào và giới hạn truy cập.                                                      |

API và Integration là hai tầng riêng: test API kiểm tra hành vi của endpoint qua HTTP; test
Integration kiểm tra sự phối hợp giữa các thành phần backend. Test HTTP được đặt vào tầng Phi chức
năng khi mục tiêu chính là kiểm tra một thuộc tính phi chức năng như bảo mật. Frontend không có bộ
test API hay Integration riêng; các luồng trên trình duyệt thuộc tầng E2E/UI. Thư mục `tests/helpers`
và `tests/setup` chứa tiện ích và cấu hình dùng chung, không chứa test case.

Không lặp cùng một test case ở nhiều tầng. Mỗi kịch bản thuộc về tầng sở hữu hành vi đang được kiểm
tra; test ở các tầng khác phải kiểm tra hành vi khác ở đúng mức của tầng đó.

Chạy từng nhóm test backend trong thư mục `backend/`:

```text
npm run test:unit
npm run test:api
npm run test:integration
npm run test:non-functional
npm test
```

`npm test` chạy toàn bộ test backend. Chạy từng nhóm test frontend trong thư mục `frontend/`:

```text
npm run test:unit
npm run test:e2e
```

- Gom các test liên quan bằng `describe` (`test.describe` trong Playwright). Tên test nêu điều kiện
  và hành vi mong đợi; phần mô tả có thể viết bằng tiếng Việt.
- Thay đổi logic nghiệp vụ phải kèm test cho các trường hợp thành công, dữ liệu không hợp lệ, giá trị
  biên và phân quyền liên quan. Sửa lỗi logic nghiệp vụ phải kèm một regression test mới hoặc được
  cập nhật.
- Các test chạy độc lập và dùng lại fixture/helper có sẵn. Có thể đọc dữ liệu seed dùng chung, nhưng
  test phải cô lập các thay đổi của mình. Test backend `node:test` cần cơ sở dữ liệu thì dùng
  `useTestDb()`; E2E có phần thiết lập cơ sở dữ liệu riêng.
- Mock các phụ thuộc nằm ngoài hành vi đang kiểm thử. Reset các lần gọi mock và phần cài đặt đã thay
  đổi giữa các test; khôi phục fake timer sau khi dùng.
- Test E2E dùng fixture chung trong `tests/helpers/auth.js`. Ưu tiên `getByRole`, `getByLabel` và các
  assertion tự chờ và thử lại thay vì chờ cố định.
- Chạy các test liên quan trước khi mở Pull Request. Không bỏ qua test hay nới lỏng assertion chỉ để
  CI qua.
