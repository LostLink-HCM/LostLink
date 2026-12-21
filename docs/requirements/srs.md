# Đặc tả yêu cầu phần mềm (SRS) - LostLink

## 1. Giới thiệu

LostLink là nền tảng web giúp người dân TP.HCM tìm lại và trao trả đồ thất lạc: hệ thống tự động gợi ý ghép cặp tin Mất đồ với tin Nhặt được, xác minh quyền sở hữu trước khi trao trả và bảo vệ thông tin liên hệ của hai bên. Tài liệu này liệt kê các quy tắc nghiệp vụ, yêu cầu chức năng và yêu cầu phi chức năng, làm căn cứ chung cho thiết kế, hiện thực, kiểm thử và review code.

### 1.1. Vai trò

Moderator và Admin cùng kế thừa quyền của User.

| Vai trò       | Mô tả                                     | User story                                              |
| ------------- | ----------------------------------------- | ------------------------------------------------------- |
| **Guest**     | Khách vãng lai, chưa đăng nhập            | US-01 - US-11                                           |
| **User**      | Người dùng đã đăng nhập và xác thực email | US-01 - US-05, US-12 - US-48                            |
| **Moderator** | Người kiểm duyệt nội dung                 | Quyền User, US-49 - US-75                               |
| **Admin**     | Quản trị viên hệ thống                    | Quyền User, US-49 - US-54, US-69, US-70, US-72 - US-107 |

### 1.2. Thuật ngữ

| Thuật ngữ              | Ý nghĩa                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| Tin Mất đồ / Nhặt được | Hai loại bài đăng. Bộ ghép cặp luôn đối chiếu một tin Mất đồ với một tin Nhặt được.         |
| Gợi ý ghép cặp         | Cặp bài đối ứng được hệ thống chấm điểm và gửi cho cả hai bên, kèm mức giống nhau và lý do. |
| Câu hỏi xác minh       | Câu hỏi trắc nghiệm do người nhặt đặt cho tin Nhặt được, chỉ được trả lời một lần.          |
| Yêu cầu liên hệ        | Một tin nhắn giới thiệu gửi tới người đăng bài, cần được đồng ý thì mới mở hội thoại.       |
| Cảnh báo khu vực       | Vùng (tâm và bán kính) người dùng theo dõi để nhận thông báo khi có bài mới.                |
| Điểm uy tín            | Điểm cộng khi trao trả thành công và theo đánh giá, dùng cho bảng vinh danh và huy hiệu.    |

## 2. Quy tắc nghiệp vụ

| Mã    | Quy tắc                                                                                                                                                                                                                                                                                    |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| BR-01 | Bài mới đăng ở trạng thái Chờ xét duyệt và chỉ hiển thị công khai sau khi Moderator duyệt. Khi từ chối, Moderator phải nhập lý do.                                                                                                                                                         |
| BR-02 | Bài đã sửa quay về trạng thái Chờ xét duyệt và tạm ẩn cho tới khi được duyệt lại. Không sửa được trạng thái của bài Đã liên hệ, Đã trao trả hoặc Đã đóng.                                                                                                                                  |
| BR-03 | Vị trí chính xác chỉ dùng nội bộ để ghép cặp và gửi cảnh báo khu vực. Khi công khai, bài ghim một điểm được làm lệch ngẫu nhiên 150-250 m và bỏ số nhà trong địa chỉ; bài dạng đoạn đường hiển thị nguyên đoạn và đầy đủ địa chỉ hai đầu.                                                  |
| BR-04 | Thông tin liên hệ cá nhân không hiển thị công khai. Hai bên chỉ trao đổi qua hội thoại trên hệ thống, mở sau khi xác minh đúng hoặc yêu cầu liên hệ được đồng ý.                                                                                                                           |
| BR-05 | Khi một bài được duyệt, hệ thống ghép cặp bài đó với các bài đối ứng (mất đồ với nhặt được và ngược lại) đang ở trạng thái Đang tìm hoặc Đã liên hệ.                                                                                                                                       |
| BR-06 | Gợi ý có xác suất khớp từ 90% trở lên được thông báo ngay cho hai bên; từ 50% đến dưới 90% chỉ hiển thị trong danh sách gợi ý; dưới 50% bị bỏ qua. Admin chỉnh được hai ngưỡng này.                                                                                                        |
| BR-07 | Mỗi người chỉ được trả lời câu hỏi xác minh của một bài một lần. Trả lời đúng thì hội thoại được mở và bài chuyển Đã liên hệ; trả lời sai thì không thử lại được với bài đó.                                                                                                               |
| BR-08 | Với bài nhặt không có câu hỏi xác minh, người nhận đồ gửi yêu cầu liên hệ kèm một tin nhắn giới thiệu và chỉ nhắn tiếp được sau khi người đăng bài đồng ý.                                                                                                                                 |
| BR-09 | Người nhận đồ đã xác minh mà sau 12 giờ người nhặt chưa trực tuyến thì hệ thống gửi email nhắc người nhặt, nếu người nhặt bật nhận email. Admin chỉnh được mốc thời gian này.                                                                                                              |
| BR-10 | Hội thoại đang mở quá 7 ngày mà chưa bên nào xác nhận Đã trao trả hoặc đóng hội thoại thì hệ thống gửi một email nhắc cho hai bên, nếu họ bật nhận email. Admin chỉnh được mốc thời gian này.                                                                                              |
| BR-11 | Khi cả hai bên cùng xác nhận đã trao trả, bài chuyển Đã trao trả và người trả đồ được cộng 10 điểm uy tín.                                                                                                                                                                                 |
| BR-12 | Bài Đã trao trả tự ẩn khỏi danh sách công khai sau 7 ngày.                                                                                                                                                                                                                                 |
| BR-13 | Đánh giá sau trao trả làm thay đổi điểm uy tín của người được đánh giá: 5 sao +3, 4 sao +1, 3 sao 0, 2 sao -1, 1 sao -3.                                                                                                                                                                   |
| BR-14 | Mỗi người chỉ báo cáo một bài hoặc một người dùng một lần và được ẩn danh với người bị báo cáo. Tài khoản bị từ 3 người khác nhau báo cáo trong 7 ngày thì bị gắn cờ và báo cho Moderator; từ 5 người trở lên thì bị tạm khóa đăng bài và gửi yêu cầu liên hệ cho tới khi Moderator xử lý. |
| BR-15 | Khi xử lý báo cáo vi phạm, người vi phạm bị trừ điểm uy tín: cảnh cáo -1, ẩn bài -2, khóa tài khoản -5.                                                                                                                                                                                    |

Thuật toán ghép cặp (BR-05, BR-06) trình bày chi tiết ở [matching-algorithm.md](../design/matching-algorithm.md).

## 3. Yêu cầu chức năng

Yêu cầu chức năng được viết dạng user story. Mỗi tiêu chí chấp nhận (AC) viết theo dạng Given-When-Then và được đánh số để truy vết tới test case.

### 3.1. Xem và tìm kiếm bài đăng

**US-01.** Là người dùng, tôi muốn xem danh sách các bài mất đồ, nhặt được mới nhất để nắm được những món đồ vừa được đăng trong cộng đồng.

- **AC1.** Given hệ thống có bài Đang tìm, Đã liên hệ và bài đã trao trả không quá 7 ngày, When người dùng mở Trang chủ, Then danh sách chỉ gồm các bài này, bài mới nhất ở đầu.
- **AC2.** Given bài bị ẩn, Chờ duyệt, Bị từ chối hoặc Đã đóng, When người dùng mở Trang chủ, Then bài không xuất hiện trong danh sách.
- **AC3.** Given người dùng đã chặn một người khác, When mở Trang chủ, Then bài của người bị chặn không xuất hiện trong danh sách.
- **AC4.** Given không có bài nào phù hợp, When người dùng mở Trang chủ, Then hệ thống hiển thị “Chưa có bài đăng phù hợp”.

**US-02.** Là người dùng, tôi muốn tìm bài đăng bằng từ khóa và lọc theo loại tin, danh mục, khu vực, thời gian để nhanh chóng thấy bài liên quan đến món đồ của mình.

- **AC1.** Given người dùng đang ở Trang chủ, When nhập từ khóa, Then chỉ hiển thị bài chứa đủ các từ khóa hoặc bài của người đăng có tên khớp từ khóa.
- **AC2.** Given người dùng đang ở Trang chủ, When chọn một khoảng thời gian, Then chỉ hiển thị bài có thời điểm mất hoặc nhặt nằm trong khoảng đó.
- **AC3.** Given đang áp dụng bộ lọc, When nhấn Xóa lọc, Then bộ lọc trở về mặc định: tất cả loại tin, danh mục, khu vực và thời gian.
- **AC4.** Given không có bài nào khớp điều kiện, When người dùng tìm kiếm hoặc lọc, Then hệ thống hiển thị “Không tìm thấy bài đăng phù hợp”.

**US-03.** Là người dùng, tôi muốn xem các bài đăng đang được cộng đồng quan tâm nhiều nhất để chung tay lan tỏa những tin cần giúp đỡ.

- **AC1.** Given có bài công khai đăng trong 7 ngày gần nhất, When người dùng mở Tin hot, Then chỉ các bài này được hiển thị, bài nổi bật hơn đứng trước.
- **AC2.** Given một bài đang có trong Tin hot, When bài được xem hoặc được thích thêm, Then độ nổi bật của bài tăng.
- **AC3.** Given đang áp dụng bộ lọc ở Trang chủ, When người dùng mở Tin hot, Then Tin hot dùng cùng bộ lọc đó.

**US-04.** Là người dùng, tôi muốn xem đầy đủ thông tin của một bài đăng để xác định đó có phải món đồ mình đang tìm hay không.

- **AC1.** Given bài Đang tìm, Đã liên hệ hoặc đã trao trả chưa quá 7 ngày, When người dùng khác mở bài, Then xem được đầy đủ thông tin bài.
- **AC2.** Given bài Đã đóng, Chờ duyệt, Bị từ chối hoặc bị ẩn, When người không phải chủ bài, Moderator hoặc Admin mở bài, Then hệ thống hiển thị “Bài đăng không tồn tại hoặc đã bị ẩn”.
- **AC3.** Given thành viên không phải chủ bài, When mở bài lần đầu trong 24 giờ, Then lượt xem tăng 1; Guest, chủ bài, Moderator và Admin mở bài thì lượt xem không đổi.
- **AC4.** Given bài có vị trí chính xác và danh sách món bên trong, When người dùng xem chi tiết bài, Then hai thông tin này không được hiển thị.

**US-05.** Là người dùng, tôi muốn xem bảng “Người tốt bụng” và các số liệu chung của cộng đồng để biết ai đã giúp trả đồ nhiều nhất và hiệu quả của nền tảng.

- **AC1.** Given trong quý hiện tại đã có lượt trao trả, When người dùng mở Trang chủ, Then bảng vinh danh chỉ gồm người đã trao trả ít nhất một lần trong quý, xếp theo điểm trong quý giảm dần.
- **AC2.** Given hai người có cùng điểm trong quý, When bảng vinh danh hiển thị, Then hai người cùng hạng.
- **AC3.** Given một tài khoản bị khóa, When bảng vinh danh hiển thị, Then tài khoản đó không xuất hiện.
- **AC4.** Given quý hiện tại chưa có lượt trao trả nào, When người dùng mở Trang chủ, Then hệ thống hiển thị “Quý này chưa có lượt trao trả nào”.

### 3.2. Tài khoản và xác thực

**US-06.** Là khách vãng lai, tôi muốn đăng ký tài khoản bằng email để sử dụng các chức năng dành cho thành viên như đăng bài, bình luận và liên hệ trao trả đồ.

- **AC1.** Given khách nhập thông tin hợp lệ và đã đồng ý điều khoản, When nhấn Đăng ký, Then tài khoản được tạo ở trạng thái chưa xác thực và email nhận được mã 6 chữ số.
- **AC2.** Given email đã được đăng ký hoặc tên người dùng đã được sử dụng, When nhấn Đăng ký, Then tài khoản không được tạo và hệ thống báo lỗi tương ứng.
- **AC3.** Given tên người dùng hoặc mật khẩu sai định dạng (tên 3-30 ký tự gồm chữ không dấu, số, dấu chấm, gạch dưới; mật khẩu 8-72 ký tự gồm chữ thường, chữ hoa, chữ số và ký tự đặc biệt), When nhấn Đăng ký, Then hệ thống không cho đăng ký.
- **AC4.** Given khách chưa tích đồng ý điều khoản, When nhấn Đăng ký, Then hệ thống không cho đăng ký.

**US-07.** Là người vừa đăng ký, tôi muốn nhập mã xác thực được gửi qua email để kích hoạt tài khoản và bắt đầu sử dụng LostLink.

- **AC1.** Given mã được gửi chưa quá 10 phút, When nhập đúng mã, Then email được xác thực và người dùng được đăng nhập ngay.
- **AC2.** Given người dùng đã nhập sai 4 lần, When nhập sai lần thứ 5, Then mã bị hủy và người dùng phải yêu cầu mã mới.
- **AC3.** Given mã đã được gửi, When nhấn Gửi lại mã, Then chỉ gửi được sau 45 giây kể từ lần gửi trước và mã cũ không còn dùng được.
- **AC4.** Given mã đã hết hạn, When người dùng nhập mã, Then hệ thống báo “Mã xác thực không đúng hoặc đã hết hạn”.

**US-08.** Là người dùng đã có tài khoản, tôi muốn đăng nhập bằng email và mật khẩu để sử dụng các chức năng dành cho thành viên.

- **AC1.** Given tài khoản đã xác thực và không bị khóa, When nhập đúng email và mật khẩu, Then đăng nhập thành công và quay lại trang đang xem; nếu không có trang trước thì User về Trang chủ, Moderator và Admin về trang quản trị.
- **AC2.** Given email hoặc mật khẩu sai, When nhấn Đăng nhập, Then hệ thống chỉ báo “Email hoặc mật khẩu không đúng”, không cho biết email đã được đăng ký hay chưa.
- **AC3.** Given email chưa được xác thực, When đăng nhập, Then hệ thống chuyển sang màn hình Xác thực email và không tự gửi mã mới.
- **AC4.** Given tài khoản bị khóa, When đăng nhập, Then hệ thống không cho đăng nhập.

**US-09.** Là người dùng, tôi muốn đăng nhập bằng tài khoản Google để không phải tạo mật khẩu riêng.

- **AC1.** Given tài khoản Google đã được liên kết, When chọn đăng nhập bằng Google, Then đăng nhập thành công ngay.
- **AC2.** Given email Google chưa có tài khoản, When đăng nhập bằng Google, Then tài khoản chỉ được tạo sau khi người dùng đồng ý điều khoản và email được coi là đã xác thực.
- **AC3.** Given email Google trùng một tài khoản đăng ký bằng mật khẩu, When đăng nhập bằng Google, Then tài khoản Google được liên kết vào tài khoản đó, không tạo tài khoản mới.

**US-10.** Là người dùng quên mật khẩu, tôi muốn nhận liên kết đặt lại mật khẩu qua email để lấy lại quyền truy cập tài khoản.

- **AC1.** Given email đã được đăng ký, When gửi yêu cầu quên mật khẩu, Then email nhận được liên kết đặt lại mật khẩu có hiệu lực 10 phút.
- **AC2.** Given email chưa được đăng ký, When gửi yêu cầu quên mật khẩu, Then hệ thống vẫn hiển thị cùng thông báo như với email đã đăng ký.
- **AC3.** Given đã có liên kết được gửi trước đó, When yêu cầu liên kết mới, Then chỉ gửi lại được sau 45 giây và liên kết cũ không còn dùng được.
- **AC4.** Given liên kết đã được dùng một lần, When mở lại liên kết, Then liên kết không dùng được nữa.

**US-11.** Là người dùng đã nhận liên kết đặt lại mật khẩu, tôi muốn đặt mật khẩu mới để đăng nhập lại vào tài khoản.

- **AC1.** Given liên kết còn hạn, When nhập mật khẩu mới hợp lệ, Then mật khẩu được đổi và người dùng phải đăng nhập lại.
- **AC2.** Given tài khoản đang đăng nhập trên nhiều thiết bị, When đặt lại mật khẩu thành công, Then mọi phiên đăng nhập cũ bị thu hồi.
- **AC3.** Given liên kết sai, hết hạn hoặc đã dùng, When mở liên kết, Then hệ thống hiển thị “Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn”.
- **AC4.** Given mật khẩu nhập lại không khớp, When nhấn Lưu, Then mật khẩu mới không được lưu.

**US-12.** Là người dùng, tôi muốn đăng xuất khỏi tài khoản để bảo vệ tài khoản khi dùng chung thiết bị.

- **AC1.** Given người dùng đang đăng nhập, When đăng xuất, Then phiên hiện tại bị thu hồi và không dùng lại được.
- **AC2.** Given người dùng đang đăng nhập, When đăng xuất, Then giao diện trở về chế độ Guest; nếu đang ở trang chỉ dành cho thành viên thì chuyển sang màn hình Đăng nhập.
- **AC3.** Given phiên đăng nhập đã hết hạn, When nhấn Đăng xuất, Then trình duyệt vẫn được đăng xuất.

**US-13.** Là người dùng, tôi muốn xem trang cá nhân của mình để theo dõi các bài đã đăng, điểm uy tín và những lời cảm ơn người khác gửi cho tôi.

- **AC1.** Given người dùng có bài ở nhiều trạng thái, When mở Trang cá nhân, Then thấy bài của mình ở mọi trạng thái, bài Bị từ chối kèm lý do.
- **AC2.** Given người dùng chưa có bài nào, When mở Trang cá nhân, Then hệ thống hiển thị “Bạn chưa có bài đăng nào” và nút Đăng bài.
- **AC3.** Given người dùng chưa nhận lời cảm ơn nào, When mở Trang cá nhân, Then hệ thống hiển thị “Chưa có đánh giá nào”.

**US-14.** Là người dùng, tôi muốn sửa phần giới thiệu và ảnh đại diện để hồ sơ đầy đủ, giúp người khác yên tâm khi liên hệ.

- **AC1.** Given phần giới thiệu không quá 500 ký tự, When nhấn Lưu, Then nội dung mới hiển thị trên trang cá nhân.
- **AC2.** Given phần giới thiệu vượt 500 ký tự, When nhấn Lưu, Then nội dung không được lưu và hệ thống báo “Giới thiệu tối đa 500 ký tự”.
- **AC3.** Given người dùng đã sửa nhưng chưa lưu, When nhấn Hủy, Then nội dung trở về bản đã lưu.

**US-15.** Là người dùng, tôi muốn thay ảnh đại diện để người khác dễ nhận ra tôi khi trao đổi và trao trả đồ.

- **AC1.** Given ảnh JPG, PNG hoặc WEBP không quá 5 MB, When nhấn Lưu thay đổi, Then ảnh mới hiển thị ở trang cá nhân, bài đăng, bình luận và tin nhắn.
- **AC2.** Given ảnh sai định dạng hoặc vượt 5 MB, When chọn ảnh, Then hệ thống giữ ảnh cũ và báo “Ảnh phải là JPG, PNG hoặc WEBP và không quá 5 MB”.
- **AC3.** Given việc tải ảnh lên bị lỗi, When nhấn Lưu thay đổi, Then hệ thống giữ ảnh cũ.

**US-16.** Là người dùng, tôi muốn đổi mật khẩu để giữ an toàn cho tài khoản.

- **AC1.** Given mật khẩu hiện tại đúng và mật khẩu mới hợp lệ, When nhấn Đổi mật khẩu, Then mật khẩu được đổi, các thiết bị khác bị đăng xuất, thiết bị hiện tại vẫn đăng nhập.
- **AC2.** Given mật khẩu hiện tại sai, When nhấn Đổi mật khẩu, Then hệ thống báo “Mật khẩu hiện tại không đúng”.
- **AC3.** Given mật khẩu mới trùng mật khẩu hiện tại, When nhấn Đổi mật khẩu, Then hệ thống không cho đổi.
- **AC4.** Given tài khoản chỉ đăng nhập bằng Google, When mở phần cài đặt tài khoản, Then không có nút Đổi mật khẩu.

**US-17.** Là người dùng, tôi muốn đổi email của tài khoản để tiếp tục nhận thông báo và khôi phục mật khẩu khi không còn dùng email cũ.

- **AC1.** Given mật khẩu hiện tại đúng và email mới hợp lệ, chưa ai dùng, When gửi yêu cầu đổi email, Then mã xác thực được gửi tới email mới.
- **AC2.** Given email mới đã được tài khoản khác dùng, When gửi yêu cầu đổi email, Then hệ thống báo “Email này đã được đăng ký”.
- **AC3.** Given email mới chưa được xác thực, When người dùng tiếp tục sử dụng, Then tài khoản vẫn dùng email cũ.
- **AC4.** Given đã đổi email thành công, When đăng nhập lần sau, Then người dùng đăng nhập bằng email mới.

**US-18.** Là người dùng đang đổi email, tôi muốn nhập mã được gửi tới email mới để chứng minh tôi sở hữu email đó.

- **AC1.** Given mã được gửi chưa quá 10 phút, When nhập đúng mã, Then email mới thay thế email cũ.
- **AC2.** Given người dùng đã nhập sai 4 lần, When nhập sai lần thứ 5, Then mã bị hủy và người dùng phải yêu cầu mã mới.
- **AC3.** Given mã đã được gửi, When nhấn Gửi lại mã, Then chỉ gửi được sau 45 giây kể từ lần gửi trước.

**US-19.** Là người dùng, tôi muốn xóa tài khoản khi không còn sử dụng để dữ liệu cá nhân của tôi không còn được lưu trên hệ thống.

- **AC1.** Given người dùng nhập đúng mật khẩu (hoặc email với tài khoản Google), When xác nhận xóa tài khoản, Then tài khoản chuyển sang chờ xóa, bị đăng xuất khỏi mọi thiết bị và bài đăng bị ẩn.
- **AC2.** Given tài khoản đang chờ xóa chưa quá 3 ngày, When đăng nhập lại và chọn Hủy yêu cầu xóa, Then tài khoản và bài đăng trở lại bình thường.
- **AC3.** Given tài khoản đang chờ xóa, When quá 3 ngày mà không hủy yêu cầu, Then tài khoản cùng bài đăng và tin nhắn bị xóa vĩnh viễn.
- **AC4.** Given mật khẩu nhập sai, When xác nhận xóa tài khoản, Then tài khoản không bị xóa và hệ thống báo “Mật khẩu không đúng”.

### 3.3. Kết nối cộng đồng

**US-20.** Là người dùng, tôi muốn xem hồ sơ của người khác để đánh giá mức độ tin cậy trước khi liên hệ hoặc trao trả đồ.

- **AC1.** Given người kia có bài ở nhiều trạng thái, When người dùng mở hồ sơ của họ, Then chỉ thấy bài Đang tìm, Đã liên hệ và các lời cảm ơn được phép hiển thị.
- **AC2.** Given người kia đã chặn mình hoặc đang chờ xóa tài khoản, When mở hồ sơ của họ, Then hệ thống hiển thị “Không tìm thấy người dùng”.
- **AC3.** Given mình đã chặn người kia, When mở hồ sơ của họ, Then không thấy bài của họ và chỉ có nút Bỏ chặn thay cho nút Theo dõi.

**US-21.** Là người dùng, tôi muốn theo dõi một người dùng khác để được thông báo khi họ đăng bài mới.

- **AC1.** Given chưa theo dõi người kia, When nhấn Theo dõi, Then nút đổi thành Đang theo dõi và hệ thống hiển thị “Đã theo dõi người dùng”.
- **AC2.** Given đang theo dõi một người, When bài của người đó được duyệt lần đầu, Then người theo dõi nhận được thông báo.
- **AC3.** Given đang theo dõi một người, When nhấn Đang theo dõi, Then việc theo dõi bị hủy và người dùng không nhận thông báo nữa.
- **AC4.** Given đã chặn người kia, When mở hồ sơ của họ, Then không có nút Theo dõi.

**US-22.** Là người dùng, tôi muốn chặn một người dùng khác, và bỏ chặn khi đổi ý, để không còn thấy tin của họ và không bị họ nhắn tin làm phiền.

- **AC1.** Given hai người đang theo dõi nhau và có hội thoại, When một người chặn người kia, Then tin của người bị chặn không còn hiển thị với người chặn, hai bên tự bỏ theo dõi nhau và hội thoại giữa hai người bị khóa.
- **AC2.** Given đã chặn một người, When bỏ chặn, Then tin của họ hiển thị lại, hội thoại được mở khóa nếu bên kia không chặn lại và việc theo dõi không tự khôi phục.

### 3.4. Quản lý bài đăng cá nhân

**US-23.** Là người dùng, tôi muốn đăng bài mất đồ hoặc nhặt được đồ để hệ thống ghép cặp và giúp món đồ về đúng chủ.

- **AC1.** Given đã nhập đủ thông tin hợp lệ, When nhấn Đăng bài, Then bài được lưu ở trạng thái Chờ xét duyệt và chưa hiển thị công khai.
- **AC2.** Given còn thiếu thông tin ở một bước, When nhấn Đăng bài, Then hệ thống không cho đăng và đưa người dùng về bước đó.
- **AC3.** Given vị trí nằm ngoài TP.HCM, When nhấn Đăng bài, Then hệ thống không cho đăng.
- **AC4.** Given tài khoản đang bị hạn chế, When nhấn Đăng bài, Then hệ thống không cho đăng.

**US-24.** Là người dùng, tôi muốn lưu lại bài đang soạn dở để đăng tiếp sau mà không phải nhập lại từ đầu.

- **AC1.** Given form Đăng bài đã có nội dung, When nhấn Lưu nháp, Then nội dung (trừ ảnh) và bước đang làm dở được lưu, thay thế bản nháp cũ.
- **AC2.** Given đã có bản nháp, When mở lại form Đăng bài, Then bản nháp được nạp đúng bước đang làm dở.
- **AC3.** Given đang có bản nháp, When đăng bài thành công, Then bản nháp bị xóa.
- **AC4.** Given form chưa có nội dung, When nhấn Lưu nháp, Then hệ thống không lưu nháp.

**US-25.** Là người đăng bài, tôi muốn sửa nội dung bài của mình để bổ sung hoặc điều chỉnh thông tin cho chính xác, tăng khả năng tìm lại đồ.

- **AC1.** Given bài của mình đang được phép sửa, When lưu thay đổi hợp lệ, Then bài chuyển về Chờ xét duyệt, tạm ẩn khỏi danh sách công khai và các gợi ý ghép cặp cũ bị đóng.
- **AC2.** Given bài đang Đã liên hệ, Đã trao trả hoặc Đã đóng, When chủ bài chọn sửa, Then hệ thống không cho sửa.
- **AC3.** Given chủ bài đang ở trang sửa bài, When sửa thông tin bài, Then loại tin (mất đồ hoặc nhặt được) không đổi được.
- **AC4.** Given người dùng không phải chủ bài, When truy cập trang sửa bài, Then hệ thống hiển thị “Bạn không có quyền sửa bài này”.

**US-26.** Là người đăng bài, tôi muốn xóa bài của mình để gỡ bài đăng nhầm hoặc không còn cần thiết.

- **AC1.** Given bài thuộc về người dùng, When xác nhận xóa, Then bài bị xóa vĩnh viễn và không còn hiển thị ở đâu.
- **AC2.** Given bài đang có hội thoại chưa trao trả, When chọn xóa bài, Then hệ thống hiển thị cảnh báo; sau khi xóa, hội thoại bị khóa và người đang trao đổi nhận thông báo.
- **AC3.** Given hộp thoại xác nhận xóa đang mở, When nhấn Hủy, Then bài giữ nguyên.

**US-27.** Là người đăng bài, tôi muốn đóng bài khi không còn cần tìm nữa hoặc tự đánh dấu đã trao trả để bài phản ánh đúng tình trạng món đồ.

- **AC1.** Given bài đang hiển thị công khai, When chủ bài chọn Đóng bài, Then bài chuyển sang Đã đóng và chỉ chủ bài, Moderator, Admin xem được.
- **AC2.** Given bài đang hiển thị công khai, When chủ bài chọn Đánh dấu đã trao trả, Then bài chuyển sang Đã trao trả và tự ẩn khỏi danh sách sau 7 ngày.
- **AC3.** Given bài có yêu cầu liên hệ đang chờ, người theo dõi hoặc người đang trao đổi, When bài đổi trạng thái, Then yêu cầu đang chờ hết hiệu lực, người theo dõi và người đang trao đổi nhận thông báo.
- **AC4.** Given trạng thái bài vừa bị thay đổi ở nơi khác, When chủ bài cập nhật trạng thái, Then hệ thống báo “Không thể cập nhật, trạng thái bài đã thay đổi”.

### 3.5. Tương tác với bài đăng

**US-28.** Là người dùng, tôi muốn bình luận dưới bài đăng để chia sẻ thông tin hữu ích, giúp món đồ sớm về với chủ.

- **AC1.** Given nội dung bình luận hợp lệ, When nhấn Gửi, Then bình luận hiển thị ngay dưới bài và số bình luận tăng 1.
- **AC2.** Given bài có người theo dõi, When có bình luận mới, Then người đăng bài và người theo dõi bài nhận thông báo, trừ chính người bình luận.
- **AC3.** Given người dùng vừa bình luận chưa quá 15 giây, When gửi bình luận tiếp theo, Then hệ thống báo “Vui lòng chờ 15 giây trước khi gửi bình luận tiếp theo”.
- **AC4.** Given nội dung trống hoặc quá 500 ký tự, When nhấn Gửi, Then bình luận không được gửi.

**US-29.** Là người dùng, tôi muốn sửa bình luận của mình để điều chỉnh thông tin đã viết sai hoặc chưa rõ.

- **AC1.** Given bình luận là của mình, When lưu nội dung mới hợp lệ, Then bình luận hiển thị nội dung mới kèm nhãn đã sửa.
- **AC2.** Given bình luận là của người khác, When người dùng xem bình luận, Then không có nút Sửa.
- **AC3.** Given đang sửa bình luận, When nhấn Hủy, Then nội dung cũ được giữ nguyên.

**US-30.** Là người dùng, tôi muốn xóa bình luận của mình để gỡ bình luận đăng nhầm hoặc không còn phù hợp.

- **AC1.** Given bình luận là của mình, When xác nhận xóa, Then bình luận biến mất và số bình luận giảm 1.
- **AC2.** Given hộp thoại xác nhận xóa đang mở, When nhấn Không, Then bình luận giữ nguyên.
- **AC3.** Given bình luận là của người khác, When người dùng xem bình luận, Then không có nút Xóa.

**US-31.** Là người dùng, tôi muốn thích bài đăng để thể hiện sự quan tâm và giúp bài được nhiều người thấy hơn.

- **AC1.** Given người dùng chưa thích bài, When nhấn Thích, Then số lượt thích tăng 1; nhấn lại thì giảm 1, mỗi người chỉ được tính một lượt thích cho một bài.
- **AC2.** Given bài của một người dùng, When có lượt thích mới, Then người đăng bài nhận thông báo.
- **AC3.** Given Guest đang xem bài, When nhấn Thích, Then Guest được chuyển sang màn hình Đăng nhập.
- **AC4.** Given người dùng vừa nhấn Thích, When lưu thất bại, Then nút và số lượt thích trở về như trước.

**US-32.** Là người dùng, tôi muốn lưu bài đăng quan tâm để xem lại nhanh sau này.

- **AC1.** Given bài chưa được lưu, When nhấn Lưu bài, Then bài xuất hiện trong danh sách Đã lưu và hệ thống hiển thị “Đã lưu bài”.
- **AC2.** Given bài đã được lưu, When bỏ lưu, Then bài bị gỡ khỏi danh sách Đã lưu.
- **AC3.** Given Guest đang xem bài, When nhấn Lưu bài, Then Guest được chuyển sang màn hình Đăng nhập.

**US-33.** Là người dùng, tôi muốn xem lại các bài đã lưu để theo dõi những món đồ mình quan tâm.

- **AC1.** Given người dùng đã lưu nhiều bài, When mở mục Đã lưu, Then bài lưu gần nhất ở đầu, mỗi bài kèm trạng thái hiện tại.
- **AC2.** Given một bài đã lưu không còn công khai, When mở mục Đã lưu, Then bài hiển thị mờ với ghi chú “Bài không còn khả dụng”.
- **AC3.** Given người dùng chưa lưu bài nào, When mở mục Đã lưu, Then hệ thống hiển thị “Bạn chưa lưu bài nào”.

**US-34.** Là người dùng, tôi muốn theo dõi một bài đăng để được thông báo khi bài có bình luận mới hoặc thay đổi trạng thái.

- **AC1.** Given người dùng đang theo dõi bài, When bài có bình luận mới, bị đóng hoặc được đánh dấu đã trao trả, Then người dùng nhận thông báo.
- **AC2.** Given người dùng đã bỏ theo dõi bài, When bài có các thay đổi trên, Then người dùng không nhận thông báo.
- **AC3.** Given Guest đang xem bài, When nhấn Theo dõi, Then Guest được chuyển sang màn hình Đăng nhập.

**US-35.** Là người dùng, tôi muốn báo cáo bài đăng hoặc người dùng có dấu hiệu vi phạm để LostLink xem xét xử lý và giữ cộng đồng an toàn.

- **AC1.** Given báo cáo có lý do hợp lệ, When nhấn Gửi báo cáo, Then báo cáo vào hàng đợi của Moderator và người bị báo cáo không biết ai báo cáo.
- **AC2.** Given đã báo cáo bài hoặc người dùng này trước đó, When báo cáo lại, Then hệ thống không cho gửi.
- **AC3.** Given một tài khoản đang bị báo cáo, When có từ 3 người khác nhau báo cáo trong 7 ngày, Then các báo cáo về tài khoản đó được ưu tiên cao hơn; từ 5 người thì tài khoản bị hạn chế đăng bài và gửi yêu cầu liên hệ.
- **AC4.** Given người dùng chọn lý do Chuyện khác mà không mô tả, When nhấn Gửi báo cáo, Then hệ thống không cho gửi.

### 3.6. Ghép cặp, xác minh và trao trả

**US-36.** Là người dùng có bài chưa tìm lại được đồ, tôi muốn xem các bài đối ứng hệ thống gợi ý và phản hồi để nhanh chóng tìm lại món đồ hoặc chủ của món đồ.

- **AC1.** Given bài của mình có gợi ý ghép cặp, When mở Manh mối, Then thấy các bài có thể khớp với bài của mình, chia theo mức độ khớp.
- **AC2.** Given đang xem một manh mối, When nhấn Đúng là đồ của tôi, Then hệ thống chuyển sang bước xác minh hoặc gửi yêu cầu liên hệ.
- **AC3.** Given đang xem một manh mối, When nhấn Không phải và xác nhận, Then manh mối bị từ chối và không được gợi ý lại.
- **AC4.** Given bài đối ứng không còn nhận gợi ý, When người dùng phản hồi manh mối, Then hệ thống báo “Manh mối này không còn hiệu lực”.

**US-37.** Là người dùng, tôi muốn báo ngay trên bài đăng rằng đây là đồ của tôi hoặc tôi đang giữ món này để bắt đầu xác minh và liên hệ.

- **AC1.** Given bài Nhặt được có câu hỏi xác minh, When nhấn nút nhận đồ, Then hệ thống chuyển sang màn hình trả lời câu hỏi; nếu bài không có câu hỏi thì chuyển sang gửi yêu cầu liên hệ.
- **AC2.** Given đã có hội thoại về bài này, When nhấn nút nhận đồ, Then hệ thống mở hội thoại đó, không tạo yêu cầu mới.
- **AC3.** Given đã trả lời sai câu hỏi của bài, When nhấn nút nhận đồ, Then người dùng không được xác minh lại.
- **AC4.** Given bài không còn Đang tìm hoặc Đã liên hệ, When người dùng xem bài, Then không có nút nhận đồ.

**US-38.** Là người mất đồ, tôi muốn trả lời câu hỏi của người nhặt để chứng minh món đồ là của mình và mở kênh trò chuyện.

- **AC1.** Given người mất đồ đang ở màn hình xác minh, When chọn đúng đáp án, Then hội thoại với người nhặt được mở và bài chuyển sang Đã liên hệ.
- **AC2.** Given người mất đồ đang ở màn hình xác minh, When chọn sai đáp án, Then xác minh thất bại và không được trả lời lại với bài này.
- **AC3.** Given người mất đồ chưa trả lời, When nhấn Để sau, Then lượt trả lời vẫn còn.
- **AC4.** Given người mất đồ đã xác minh đúng, When người nhặt chưa trực tuyến sau 12 giờ, Then người nhặt nhận thêm thông báo và email nhắc (nếu bật nhận email).

**US-39.** Là người dùng, tôi muốn gửi một tin nhắn giới thiệu cho người đăng bài để xin được trò chuyện về món đồ.

- **AC1.** Given bài cho phép gửi yêu cầu liên hệ, When gửi tin nhắn giới thiệu, Then yêu cầu ở trạng thái chờ đồng ý, người đăng bài nhận thông báo và người gửi chưa nhắn thêm được.
- **AC2.** Given đã gửi yêu cầu cho bài này, When gửi lại, Then hệ thống không cho gửi.
- **AC3.** Given người đăng bài đã chặn người dùng, When gửi yêu cầu, Then hệ thống không cho gửi.
- **AC4.** Given tin nhắn trống hoặc quá 2.000 ký tự, When nhấn Gửi, Then tin nhắn không được gửi.

**US-40.** Là người đăng bài, tôi muốn đọc tin nhắn giới thiệu và quyết định có trò chuyện hay không để chỉ liên hệ với người mình thấy đáng tin.

- **AC1.** Given có yêu cầu liên hệ đang chờ, When người đăng bài đồng ý, Then hội thoại được mở, tin nhắn giới thiệu là tin đầu tiên và bài chuyển sang Đã liên hệ.
- **AC2.** Given có yêu cầu liên hệ đang chờ, When người đăng bài từ chối, Then yêu cầu bị đóng, người gửi nhận thông báo và bài giữ trạng thái cũ.
- **AC3.** Given bài đã đóng hoặc đã trao trả, When người đăng bài xử lý yêu cầu, Then hệ thống báo “Yêu cầu không còn hiệu lực”.

**US-41.** Là người dùng, tôi muốn nhắn tin văn bản và gửi ảnh cho người đang liên hệ để trao đổi chi tiết và hẹn trao trả món đồ.

- **AC1.** Given hội thoại đang mở, When gửi tin nhắn hoặc ảnh hợp lệ, Then tin hiển thị ngay cho cả hai bên.
- **AC2.** Given người nhận chưa đóng hội thoại, When có tin nhắn mới, Then số tin chưa đọc của người nhận tăng.
- **AC3.** Given một bên đã chặn bên kia hoặc hội thoại bị khóa, When gửi tin nhắn, Then hệ thống không cho gửi.
- **AC4.** Given tin nhắn quá 2.000 ký tự hoặc ảnh sai định dạng, quá 5 MB, When nhấn Gửi, Then tin không được gửi.

**US-42.** Là người dùng, tôi muốn chủ động nhắn tin cho LostLink để được hỗ trợ khi gặp khiếu nại, giao dịch bị treo hoặc sự cố trên hệ thống.

- **AC1.** Given người dùng chưa có hội thoại hỗ trợ, When nhấn Liên hệ LostLink, Then một hội thoại hỗ trợ với Moderator được tạo; các lần sau mở lại hội thoại cũ.
- **AC2.** Given đã có hội thoại hỗ trợ, When người dùng gửi tin, Then Moderator nhận thông báo.
- **AC3.** Given chưa có Moderator nào hoạt động, When nhấn Liên hệ LostLink, Then hệ thống báo “Hiện LostLink chưa có người trực hỗ trợ, vui lòng thử lại sau”.

**US-43.** Là người dùng, tôi muốn xác nhận món đồ đã được trao trả để hoàn tất giao dịch và ghi nhận người đã trả đồ.

- **AC1.** Given bài đang Đã liên hệ, When chỉ một bên xác nhận đã trao trả, Then bài giữ Đã liên hệ và bên còn lại nhận thông báo nhắc.
- **AC2.** Given một bên đã xác nhận, When bên còn lại xác nhận, Then bài chuyển sang Đã trao trả và người trả đồ được cộng 10 điểm uy tín.
- **AC3.** Given hội thoại đang bị đóng hoặc bài không còn Đã liên hệ, When nhấn xác nhận đã trao trả, Then hệ thống không cho xác nhận.
- **AC4.** Given hội thoại đang mở và chưa bên nào xác nhận, When quá 7 ngày, Then cả hai bên nhận một email nhắc (nếu bật nhận email).

**US-44.** Là người dùng, tôi muốn đóng hội thoại khi món đồ không khớp để bài tiếp tục được tìm kiếm, và mở lại được khi đổi ý mà không mất tin nhắn.

- **AC1.** Given hội thoại đang mở, When người dùng đóng hội thoại, Then hội thoại chuyển sang mục Đã đóng và người đóng không nhận thông báo tin nhắn mới.
- **AC2.** Given bài chỉ còn một hội thoại đang mở, When hội thoại đó bị đóng, Then bài trở lại Đang tìm.
- **AC3.** Given hội thoại đã đóng và bài đang Đang tìm, When mở lại hội thoại, Then tin nhắn cũ vẫn còn và bài chuyển lại Đã liên hệ.
- **AC4.** Given hội thoại đã trao trả, When người dùng chọn đóng, Then hệ thống không cho đóng.

**US-45.** Là người dùng vừa hoàn tất trao trả, tôi muốn đánh giá và gửi lời cảm ơn để ghi nhận người kia và giúp họ được tin tưởng hơn.

- **AC1.** Given giao dịch đã trao trả, When chọn số sao và gửi đánh giá, Then đánh giá được lưu, điểm uy tín của người kia được cập nhật và người kia nhận thông báo.
- **AC2.** Given người đánh giá chọn cho phép hiển thị, When gửi đánh giá, Then lời cảm ơn xuất hiện ở trang cá nhân của người kia.
- **AC3.** Given đã đánh giá giao dịch này, When đánh giá lại, Then hệ thống không cho đánh giá.
- **AC4.** Given chưa chọn số sao, When nhấn Gửi, Then hệ thống báo “Vui lòng chọn số sao đánh giá”.

### 3.7. Thông báo và cảnh báo khu vực

**US-46.** Là người dùng, tôi muốn chọn kênh và loại thông báo muốn nhận để không bỏ lỡ tin quan trọng mà cũng không bị làm phiền.

- **AC1.** Given người dùng đang ở trang Thiết lập thông báo, When bật hoặc tắt một mục, Then thiết lập được lưu ngay và áp dụng cho các thông báo sau đó.
- **AC2.** Given người dùng đã tắt Nhận email, When có sự kiện cần thông báo, Then người dùng không nhận email thông báo.
- **AC3.** Given trình duyệt chưa cho phép thông báo, When bật Thông báo đẩy, Then công tắc không bật được.
- **AC4.** Given người dùng vừa đổi một công tắc, When lưu thất bại, Then công tắc trở về trạng thái trước.

**US-47.** Là người dùng, tôi muốn xem các thông báo về ghép cặp, bình luận, bài đăng và kết quả báo cáo để kịp thời xử lý.

- **AC1.** Given người dùng có thông báo, When mở trung tâm thông báo, Then thông báo mới nhất ở đầu, nhóm theo ngày, kèm số chưa đọc.
- **AC2.** Given có thông báo chưa đọc, When nhấn vào thông báo đó, Then thông báo được đánh dấu đã đọc và nội dung liên quan được mở.
- **AC3.** Given có thông báo chưa đọc, When nhấn Đánh dấu đã đọc hết, Then số chưa đọc về 0.
- **AC4.** Given nội dung liên quan không còn, When nhấn vào thông báo, Then hệ thống báo “Nội dung không còn khả dụng”.

**US-48.** Là người dùng, tôi muốn đăng ký các khu vực quan tâm để được báo ngay khi có bài đăng mới trong khu vực đó.

- **AC1.** Given đã chọn vị trí và bán kính hợp lệ, When lưu khu vực mới, Then khu vực ở trạng thái bật và người dùng nhận thông báo khi có bài mới được duyệt trong khu vực.
- **AC2.** Given một khu vực đang bật, When tắt khu vực đó, Then người dùng không nhận thông báo của khu vực đó nữa.
- **AC3.** Given chưa chọn vị trí hoặc bán kính ngoài khoảng 500 m - 5 km, When nhấn Lưu, Then khu vực không được lưu.
- **AC4.** Given đã có 10 khu vực, When thêm khu vực mới, Then hệ thống không cho thêm.

### 3.8. Quản lý tất cả bài đăng (Moderator, Admin)

**US-49.** Là Moderator/Admin, tôi muốn xem danh sách các bài đăng để theo dõi thông tin bài đăng trên hệ thống.

- **AC2.** Given hệ thống có bài đăng, When người dùng mở danh sách, Then mỗi bài đăng được hiển thị trên một dòng trong bảng.
- **AC3.** Given hệ thống không có bài đăng, When danh sách được tải, Then hiển thị danh sách rỗng, thông báo “Không tìm thấy bài đăng phù hợp” và nút “Xóa bộ lọc”.
- **AC4.** Given người dùng yêu cầu xem danh sách, When hệ thống không tải được dữ liệu, Then hiển thị thông báo lỗi.

**US-50.** Là Moderator/Admin, tôi muốn xem đầy đủ thông tin chi tiết của một bài đăng để kiểm tra và theo dõi nội dung bài đăng.

- **AC1.** Given tiêu đề bài đăng có đường dẫn hợp lệ, When người dùng chọn tiêu đề, Then trang chi tiết mở trong tab mới.
- **AC2.** Given bài đăng tải thành công, When trang chi tiết được hiển thị, Then hiển thị thông tin chi tiết, ảnh đính kèm, người đăng, bình luận và lịch sử trạng thái.
- **AC3.** Given có bài đăng matching, When danh sách được hiển thị, Then danh sách được sắp xếp theo tỷ lệ khớp giảm dần và có thể mở chi tiết bài đăng trong tab mới.
- **AC4.** Given bài đăng không tồn tại hoặc tải thất bại, When người dùng mở bài, Then hiển thị thông báo.

**US-51.** Là Moderator/Admin, tôi muốn cập nhật trạng thái bài đăng để phản ánh đúng tình trạng xử lý của bài đăng trên hệ thống.

- **AC1.** Given hộp thoại cập nhật trạng thái đang mở, When người dùng chọn trạng thái, Then chỉ các trạng thái được phép chuyển mới có thể được chọn.
- **AC2.** Given người dùng chọn “Đã từ chối”, When chưa nhập lý do, Then hệ thống không cho cập nhật.
- **AC3.** Given cập nhật trạng thái thành công, When hệ thống hoàn tất thao tác, Then lưu trạng thái mới, cập nhật danh sách và hiển thị thông báo thành công.
- **AC4.** Given bài đăng đang được người khác chỉnh sửa, When hộp thoại cập nhật được mở, Then vô hiệu hóa lựa chọn trạng thái và nút “Cập nhật”.

**US-52.** Là Moderator/Admin, tôi muốn ẩn bài đăng kèm theo lý do để bài đăng không còn được hiển thị ở trang của User.

- **AC1.** Given lý do bị bỏ trống hoặc dài hơn 500 ký tự, When người dùng yêu cầu ẩn bài đăng, Then hệ thống không cho ẩn.
- **AC2.** Given bài đăng đang hiển thị công khai, When thao tác ẩn thành công, Then bài không còn hiển thị công khai, có nhãn “Đã ẩn” và nút “Hiện lại bài đăng”.
- **AC3.** Given bài đăng được ẩn thành công, When hệ thống hoàn tất thao tác, Then lưu lý do, ghi nhận thao tác trong nhật ký và gửi thông báo cho người đăng.
- **AC4.** Given bài đăng đang được người khác thao tác, When hộp thoại ẩn bài được mở, Then vô hiệu hóa ô lý do và nút “Ẩn bài đăng”.

**US-53.** Là Moderator/Admin, tôi muốn tìm bài đăng bằng từ khóa và lọc theo trạng thái, danh mục, loại bài đăng, khu vực, thời gian để nhanh chóng tìm thấy bài đăng cần theo dõi hoặc xử lý.

- **AC1.** Given danh sách bài đăng đang hiển thị, When người dùng tìm bằng từ khóa và chọn bộ lọc, Then chỉ hiển thị bài đăng thỏa mãn đồng thời các điều kiện.
- **AC2.** Given người dùng chọn khoảng ngày hợp lệ, When bộ lọc được áp dụng, Then kết quả bao gồm cả ngày bắt đầu và ngày kết thúc.
- **AC3.** Given từ khóa hoặc bộ lọc đang được áp dụng, When người dùng chọn “Đặt lại bộ lọc”, Then xóa từ khóa và các tiêu chí lọc, đồng thời hiển thị lại toàn bộ bài đăng.
- **AC4.** Given không có kết quả hoặc khoảng ngày không hợp lệ, When tìm kiếm và lọc được thực hiện, Then hiển thị danh sách rỗng cùng thông báo tương ứng.

**US-54.** Là Moderator/Admin, tôi muốn tải danh sách bài đăng ra tệp CSV để lưu trữ hoặc xem dữ liệu ngoài màn hình quản lý.

- **AC1.** Given từ khóa hoặc bộ lọc đang được áp dụng, When người dùng chọn “Xuất CSV”, Then tệp chứa toàn bộ bài đăng phù hợp với các điều kiện hiện tại.
- **AC2.** Given xuất CSV thành công, When quá trình xuất hoàn tất, Then tải tệp “LostLink_Danh_sach_bai_dang.csv” và hiển thị thông báo thành công.
- **AC3.** Given quá trình xuất CSV thất bại, When hệ thống xử lý xong yêu cầu, Then hiển thị lỗi và kết thúc trạng thái đang xuất.

### 3.9. Kiểm duyệt bài đăng (Moderator)

**US-55.** Là Moderator, tôi muốn xem các bài đăng đang chờ kiểm duyệt để xem xét nội dung trước khi quyết định xử lý.

- **AC1.** Given Moderator mở mục “Kiểm duyệt bài”, When danh sách được tải, Then chỉ hiển thị bài đăng có trạng thái “Chờ xét duyệt”.
- **AC2.** Given có bài đăng chờ duyệt, When danh sách được hiển thị, Then mỗi dòng có thông tin bài đăng, người đăng, điểm uy tín và các thao tác xử lý.
- **AC4.** Given không có bài đăng chờ duyệt, When danh sách được tải, Then hiển thị “Không có bài đăng nào cần duyệt trong danh sách này.”

**US-56.** Là Moderator, tôi muốn xem chi tiết bài đăng đang chờ kiểm duyệt để kiểm tra nội dung và thông tin trước khi xử lý.

- **AC1.** Given danh sách chờ kiểm duyệt đang mở, When người dùng chọn tiêu đề bài đăng, Then trang chi tiết mở trong tab mới và danh sách ở tab ban đầu vẫn được giữ nguyên.
- **AC2.** Given bài đăng có lịch sử trạng thái, When người dùng mở rộng phần lịch sử, Then xem được các thay đổi và lý do từ chối đã lưu.
- **AC3.** Given bài đăng không tồn tại, When người dùng mở bài, Then hiển thị thông báo.
- **AC4.** Given hệ thống không tải được Manh mối gợi ý, When trang chi tiết được hiển thị, Then báo lỗi tại khu vực gợi ý và vẫn giữ các thông tin đã tải thành công.

**US-57.** Là Moderator, tôi muốn duyệt bài đăng để bài đăng hợp lệ hiển thị cho cộng đồng.

- **AC1.** Given bài đăng đang chờ kiểm duyệt, When Moderator duyệt thành công, Then bài chuyển sang “Đang tìm”, bị loại khỏi hàng đợi và có thông báo thành công.
- **AC2.** Given hộp thoại duyệt đang mở, When người dùng chọn “Hủy”, Then hộp thoại đóng và bài vẫn nằm trong hàng đợi kiểm duyệt.
- **AC3.** Given bài đăng đang được người khác thao tác, When người dùng mở thao tác duyệt, Then hiển thị thông báo và vô hiệu hóa nút “Duyệt”.
- **AC4.** Given hệ thống không lưu được kết quả duyệt, When thao tác kết thúc, Then hiển thị thông báo lỗi.

**US-58.** Là Moderator, tôi muốn từ chối bài đăng vi phạm hoặc không phù hợp để bài đăng không được xuất hiện trên hệ thống.

- **AC1.** Given người dùng chọn “Lý do khác” và chưa nhập nội dung, When gửi yêu cầu từ chối, Then hiển thị lỗi và không gửi yêu cầu.
- **AC2.** Given bài đăng đang chờ kiểm duyệt, When từ chối thành công, Then lưu trạng thái “Đã từ chối” cùng lý do, loại bài khỏi hàng đợi và thông báo lý do cho người đăng.
- **AC3.** Given hộp thoại từ chối đang mở, When người dùng chọn “Hủy”, Then hộp thoại đóng và bài vẫn nằm trong hàng đợi.
- **AC4.** Given bài đăng đang được người khác thao tác, When hộp thoại từ chối được mở, Then vô hiệu hóa phần chọn hoặc nhập lý do và nút “Từ chối”.
- **AC5.** Given hệ thống không lưu được kết quả từ chối, When thao tác kết thúc, Then hiển thị thông báo lỗi.

**US-59.** Là Moderator, tôi muốn tìm kiếm và lọc bài đăng đang chờ kiểm duyệt theo từ khóa, danh mục, loại bài đăng, khu vực và khoảng ngày để nhanh chóng tìm bài cần xem xét.

- **AC1.** Given danh sách chờ kiểm duyệt đang hiển thị, When người dùng tìm bằng từ khóa và chọn bộ lọc, Then chỉ hiển thị bài thỏa mãn đồng thời các điều kiện.
- **AC2.** Given người dùng chọn khoảng ngày hợp lệ, When bộ lọc được áp dụng, Then kết quả bao gồm cả ngày bắt đầu và ngày kết thúc.
- **AC3.** Given từ khóa hoặc bộ lọc đang được áp dụng, When người dùng đặt lại bộ lọc, Then xóa từ khóa và tiêu chí lọc, đồng thời đưa danh sách về trang đầu.
- **AC4.** Given tải kết quả thất bại, When hệ thống xử lý yêu cầu, Then hiển thị lỗi và nút “Thử tải lại”.

**US-60.** Là Moderator, tôi muốn tải danh sách bài đăng chờ kiểm duyệt ra tệp CSV để lưu trữ hoặc xem dữ liệu bên ngoài màn hình quản lý.

- **AC1.** Given từ khóa hoặc bộ lọc đang được áp dụng, When người dùng chọn “Xuất CSV”, Then tệp chứa toàn bộ bài chờ kiểm duyệt phù hợp với điều kiện hiện tại.
- **AC2.** Given xuất CSV thành công, When quá trình xuất hoàn tất, Then tải tệp “LostLink_Bai_dang_cho_duyet.csv” và hiển thị thông báo thành công.
- **AC3.** Given quá trình xuất CSV thất bại, When hệ thống xử lý xong yêu cầu, Then hiển thị thông báo lỗi.

### 3.10. Hàng đợi report (Moderator)

**US-61.** Là Moderator, tôi muốn xem danh sách report đang chờ xử lý để theo dõi các đối tượng và nội dung bị báo cáo.

- **AC1.** Given người dùng mở danh sách report, When hàng đợi được tải lần đầu, Then loại report mặc định là “Tài khoản”.
- **AC2.** Given có nhóm report, When nhóm được hiển thị, Then thời gian và người báo cáo lấy từ report mới nhất, còn mức độ lấy mức cao nhất trong nhóm.
- **AC3.** Given không có kết quả, When danh sách được tải, Then hiển thị thông báo.

**US-62.** Là Moderator, tôi muốn xem chi tiết một report trong hàng đợi để kiểm tra đối tượng bị báo cáo, nội dung vi phạm và thông tin do người dùng cung cấp.

- **AC1.** Given tải chi tiết thành công, When hộp thoại report được hiển thị, Then hiển thị đầy đủ thông tin report và đối tượng, sắp xếp theo thời gian mới nhất trước.
- **AC2.** Given hộp thoại chi tiết đang mở, When người dùng chọn “Đóng”, Then hộp thoại đóng và dữ liệu report không thay đổi.
- **AC3.** Given tải chi tiết thất bại, When hệ thống trả về lỗi, Then giữ hộp thoại, hiển thị thông báo lỗi và nút “Thử lại”.

**US-63.** Là Moderator, tôi muốn gửi cảnh cáo cho tài khoản hoặc bài đăng bị report để ghi nhận hành vi vi phạm và nhắc nhở người dùng.

- **AC1.** Given nội dung cảnh cáo trống hoặc dài hơn 500 ký tự, When người dùng gửi cảnh cáo, Then hệ thống không cho gửi.
- **AC2.** Given cảnh cáo được gửi thành công, When hệ thống cập nhật điểm uy tín, Then tài khoản nhận cảnh cáo bị trừ 1 điểm, nhưng điểm không thấp hơn 0.
- **AC3.** Given cảnh cáo được lưu thành công, When hệ thống gửi thông báo, Then tài khoản bị report và người gửi report đều nhận được thông báo.
- **AC4.** Given đối tượng đang được người khác chỉnh sửa, When thao tác cảnh cáo được mở, Then vô hiệu hóa ô nội dung và nút “Gửi”.

**US-64.** Là Moderator, tôi muốn khóa tạm tài khoản bị report để ngăn tài khoản tiếp tục thực hiện hành vi vi phạm trên hệ thống.

- **AC1.** Given lý do khóa trống hoặc dài hơn 500 ký tự, When người dùng xác nhận khóa tài khoản, Then hệ thống không cho khóa.
- **AC2.** Given khóa tài khoản thành công, When hệ thống cập nhật tài khoản, Then trạng thái chuyển sang “Đã khóa” và điểm uy tín giảm 5 điểm.
- **AC3.** Given kết quả khóa đã được lưu, When hệ thống gửi thông báo, Then tài khoản bị khóa và người gửi report đều nhận được thông báo.
- **AC4.** Given đối tượng đang được người khác chỉnh sửa, When thao tác khóa được mở, Then vô hiệu hóa ô lý do và nút “Xác nhận”.

**US-65.** Là Moderator, tôi muốn ẩn bài đăng bị report để ngăn nội dung vi phạm tiếp tục hiển thị trong cộng đồng.

- **AC1.** Given lý do ẩn trống hoặc dài hơn 500 ký tự, When người dùng xác nhận ẩn bài đăng, Then hệ thống không cho ẩn.
- **AC2.** Given bài đăng đang hiển thị công khai, When thao tác ẩn thành công, Then bài không còn hiển thị công khai và chủ bài bị trừ 2 điểm uy tín.
- **AC3.** Given kết quả ẩn đã được lưu, When hệ thống gửi thông báo, Then chủ bài và người gửi report đều nhận được thông báo.
- **AC4.** Given đối tượng đang được người khác chỉnh sửa, When thao tác ẩn bài được mở, Then vô hiệu hóa ô lý do và nút “Xác nhận”.

**US-66.** Là Moderator, tôi muốn bỏ qua report khi không phát hiện vi phạm để đóng report và loại report khỏi hàng đợi xử lý.

- **AC1.** Given report đang được xử lý, When người dùng bỏ qua report, Then đối tượng bị report không thay đổi.
- **AC2.** Given kết quả bỏ qua đã được lưu, When hệ thống gửi thông báo, Then người gửi report nhận được thông báo.
- **AC3.** Given đối tượng đang được người khác chỉnh sửa, When người dùng mở thao tác bỏ qua, Then hiển thị thông báo và vô hiệu hóa nút “Xác nhận”.

**US-67.** Là Moderator, tôi muốn tìm kiếm report theo từ khóa và lọc theo loại report, mức độ nghiêm trọng, khoảng ngày để nhanh chóng xác định report cần xem xét.

- **AC1.** Given danh sách report đang hiển thị, When người dùng nhập từ khóa và chọn bộ lọc, Then kết quả thỏa mãn đồng thời các điều kiện.
- **AC2.** Given người dùng chọn khoảng ngày hợp lệ, When bộ lọc được áp dụng, Then kết quả bao gồm cả ngày bắt đầu và ngày kết thúc.
- **AC3.** Given từ khóa hoặc bộ lọc đang được áp dụng, When người dùng đặt lại bộ lọc, Then xóa từ khóa, mức độ và khoảng ngày, đồng thời khôi phục loại “Tài khoản” và trạng thái “Chưa xử lý”.

**US-68.** Là Moderator, tôi muốn tải danh sách report ra tệp CSV để lưu trữ hoặc xem dữ liệu bên ngoài màn hình hàng đợi.

- **AC1.** Given từ khóa hoặc bộ lọc đang được áp dụng, When người dùng xuất CSV, Then tệp chứa toàn bộ nhóm report phù hợp, với report mới nhất và mức độ cao nhất trong mỗi nhóm.
- **AC2.** Given xuất CSV thành công, When quá trình xuất hoàn tất, Then tải tệp “LostLink_Hang_doi_report.csv” và hiển thị thông báo thành công.
- **AC3.** Given danh sách hiện tại không có dữ liệu, When người dùng xem hàng đợi, Then nút “Xuất CSV” bị vô hiệu hóa.

### 3.11. Nhắn tin và thông báo quản trị (Moderator, Admin)

**US-69.** Là Moderator/Admin, tôi muốn gửi tin nhắn cho người dùng hoặc thành viên quản trị khác để trao đổi và hỗ trợ xử lý công việc trên hệ thống.

- **AC1.** Given nội dung tin nhắn trống và không có ảnh đính kèm, When người dùng soạn tin, Then nút “Gửi” bị vô hiệu hóa.
- **AC2.** Given người dùng đính kèm ảnh, When hệ thống kiểm tra ảnh, Then chỉ chấp nhận JPG, PNG hoặc WEBP có dung lượng tối đa 5 MB.
- **AC3.** Given gửi tin nhắn thành công, When tin nhắn được lưu, Then nội dung tin nhắn được xóa khỏi vùng soạn.
- **AC4.** Given hội thoại bị khóa hoặc hội thoại hỗ trợ User đang do Moderator khác xử lý, When người dùng gửi tin, Then hệ thống chặn gửi và hiển thị thông báo.

**US-70.** Là Moderator/Admin tôi muốn tìm cuộc hội thoại theo tên người dùng để nhanh chóng mở đúng cuộc hội thoại.

- **AC1.** Given danh sách hội thoại đang hiển thị, When người dùng nhập từ khóa, Then hệ thống bỏ khoảng trắng đầu/cuối và tìm trong tên, email không phân biệt chữ hoa thường.
- **AC2.** Given không có hội thoại phù hợp, When kết quả được hiển thị, Then hiển thị “Không có hội thoại phù hợp” và nút “Xóa bộ lọc”.
- **AC3.** Given từ khóa sau xử lý dài hơn 100 ký tự, When người dùng tìm kiếm, Then hiển thị lỗi và lọc trên dữ liệu đã tải trước đó.

**US-71.** Là Moderator, tôi muốn lọc danh sách hội thoại theo vai trò người trò chuyện và trạng thái chưa đọc để tập trung vào các cuộc trao đổi cần xử lý.

- **AC1.** Given danh sách hội thoại đang hiển thị, When người dùng thay đổi vai trò, lựa chọn “Chưa đọc” hoặc từ khóa, Then chỉ hiển thị hội thoại phù hợp với các điều kiện hiện tại.
- **AC2.** Given không có hội thoại phù hợp, When kết quả được hiển thị, Then hiện “Không có hội thoại phù hợp” và nút “Xóa bộ lọc”.
- **AC3.** Given tải kết quả lọc thất bại, When hệ thống xử lý yêu cầu, Then hiển thị lỗi và tiếp tục lọc trên dữ liệu đã tải trước đó.

**US-72.** Là Moderator/Admin, tôi muốn đánh dấu cuộc hội thoại đã đọc hoặc chưa đọc để quản lý các tin nhắn cần theo dõi.

- **AC1.** Given người dùng mở một hội thoại, When hội thoại tải thành công, Then hội thoại được đánh dấu đã đọc và số lượng tin nhắn chưa đọc được cập nhật.
- **AC2.** Given đánh dấu hội thoại chưa đọc thành công, When hệ thống cập nhật trạng thái, Then bỏ chọn hội thoại, trở về danh sách và cập nhật số lượng chưa đọc.
- **AC3.** Given đánh dấu hội thoại chưa đọc thất bại, When hệ thống trả về lỗi, Then mở lại hội thoại và hiển thị thông báo lỗi.

**US-73.** Là Moderator/Admin, tôi muốn gắn cờ ưu tiên cho cuộc hội thoại để đưa cuộc hội thoại đó lên đầu danh sách và dễ theo dõi.

- **AC1.** Given gắn cờ ưu tiên thành công, When danh sách hội thoại được cập nhật, Then hội thoại đứng trước các hội thoại không ưu tiên và nút đổi thành “Bỏ ưu tiên”.
- **AC2.** Given bỏ ưu tiên thành công, When danh sách hội thoại được cập nhật, Then bỏ cờ, đổi nút thành “Đánh dấu ưu tiên” và sắp xếp lại thứ tự hiển thị.

**US-74.** Là Moderator/Admin, tôi muốn xem danh sách thông báo, đánh dấu trạng thái đã đọc/chưa đọc và ghim thông báo quan trọng để nắm bắt các hoạt động, sự kiện cần xử lý trên hệ thống.

- **AC1.** Given tải danh sách thông báo thành công, When danh sách được hiển thị, Then nhóm thông báo theo ngày và hiển thị tổng số cùng số lượng chưa đọc.
- **AC2.** Given thao tác đánh dấu đã đọc hoặc chưa đọc thành công, When hệ thống cập nhật trạng thái, Then cập nhật số lượng thông báo chưa đọc.
- **AC3.** Given thao tác ghim hoặc bỏ ghim thành công, When danh sách được cập nhật, Then cập nhật trạng thái và đưa thông báo đã ghim lên trước.

**US-75.** Là Moderator/Admin, tôi muốn tìm thông báo theo tiêu đề, nội dung và lọc theo trạng thái, loại thông báo, khoảng ngày để nhanh chóng tìm lại thông tin cần xem.

- **AC1.** Given danh sách thông báo đang hiển thị, When người dùng nhập từ khóa và chọn bộ lọc, Then chỉ hiển thị thông báo khớp từ khóa và thỏa mãn đồng thời các tiêu chí đã chọn.
- **AC2.** Given từ khóa hoặc bộ lọc đang được áp dụng, When người dùng chọn “Đặt lại bộ lọc”, Then xóa từ khóa và khoảng ngày, đồng thời đưa trạng thái và loại thông báo về “Tất cả”.
- **AC3.** Given không có kết quả phù hợp, When danh sách kết quả được hiển thị, Then hiện “Không có thông báo phù hợp”.
- **AC4.** Given từ khóa dài hơn 100 ký tự, khoảng ngày không hợp lệ hoặc tải kết quả thất bại, When hệ thống xử lý yêu cầu, Then hiển thị lỗi và nút “Thử lại”.

### 3.12. Dashboard và quản lý người dùng (Admin)

**US-76.** Là Admin, tôi muốn xem các chỉ số tổng quan để theo dõi hoạt động của hệ thống.

- **AC1.** Given người dùng mở Dashboard, When dữ liệu mặc định được tải, Then hiển thị dữ liệu của 7 ngày gần nhất, tính cả hôm nay, tại tất cả khu vực.
- **AC2.** Given có dữ liệu, When Dashboard được hiển thị, Then hiển thị 5 chỉ số tổng quan kèm so sánh với kỳ trước, tổng tin đăng, biểu đồ, xếp hạng khu vực và xu hướng danh mục.
- **AC3.** Given dữ liệu không đủ để tính toán hoặc so sánh, When Dashboard được hiển thị, Then hiển thị “-” hoặc “Chưa đủ dữ liệu so sánh” tương ứng.
- **AC4.** Given kỳ đang chọn không có dữ liệu, When Dashboard được tải, Then hiển thị “Chưa có dữ liệu trong kỳ này” và nút “Về hôm nay”.
- **AC5.** Given tải Dashboard thất bại, When hệ thống xử lý yêu cầu, Then hiển thị “Không tải được dữ liệu Dashboard”, nội dung lỗi và nút “Thử lại”.

**US-77.** Là Admin, tôi muốn lọc thông tin Dashboard theo thời gian và khu vực để theo dõi số liệu cần xem.

- **AC1.** Given người dùng chọn khoảng ngày và khu vực hợp lệ, When áp dụng bộ lọc, Then Dashboard cập nhật dữ liệu theo các tiêu chí đó.
- **AC2.** Given bộ lọc Dashboard đang được áp dụng, When người dùng chọn “Đặt lại bộ lọc Dashboard”, Then khôi phục khoảng 7 ngày gần nhất tính cả hôm nay và khu vực “Tất cả”.
- **AC3.** Given không có dữ liệu phù hợp, When kết quả được hiển thị, Then hiện “Chưa có dữ liệu trong kỳ này”.
- **AC4.** Given tải dữ liệu thất bại, When hệ thống xử lý yêu cầu, Then hiển thị lỗi và nút “Thử lại”.

**US-78.** Là Admin, tôi muốn xem danh sách tài khoản để theo dõi người dùng và trạng thái tài khoản trên hệ thống.

- **AC1.** Given người dùng mở “Người dùng & quyền”, When danh sách được tải, Then mặc định sắp xếp theo ngày tham gia mới nhất.
- **AC2.** Given có tài khoản, When danh sách được hiển thị, Then mỗi tài khoản có tên, email, vai trò, trạng thái, ngày tham gia và thao tác quản lý tương ứng.
- **AC3.** Given không có tài khoản phù hợp, When kết quả được hiển thị, Then hiện “Không tìm thấy tài khoản phù hợp” và nút “Xóa bộ lọc”.
- **AC4.** Given tải danh sách thất bại, When hệ thống xử lý yêu cầu, Then hiện “Không tải được danh sách người dùng”, nội dung lỗi và nút “Thử lại”.

**US-79.** Là Admin, tôi muốn xem chi tiết hồ sơ người dùng để kiểm tra thông tin tài khoản, vai trò, trạng thái của người dùng.

- **AC1.** Given danh sách tài khoản đang hiển thị, When người dùng chọn tên tài khoản, Then mở hộp thoại “Hồ sơ người dùng”.
- **AC2.** Given hộp thoại hồ sơ đang mở, When người dùng chọn “Đóng”, Then đóng hộp thoại và trở về danh sách người dùng.
- **AC3.** Given tải hồ sơ thất bại, When hệ thống xử lý yêu cầu, Then hiển thị thông báo lỗi và nút “Thử lại” trong hộp thoại.

**US-80.** Là Admin, tôi muốn khóa tài khoản vi phạm để tài khoản không thể tiếp tục đăng nhập và sử dụng hệ thống.

- **AC1.** Given lý do ngắn hơn 5 hoặc dài hơn 500 ký tự, When người dùng xác nhận khóa, Then không khóa tài khoản và hiển thị lỗi.
- **AC2.** Given khóa tài khoản thành công, When hệ thống cập nhật tài khoản, Then trạng thái chuyển sang “Đã khóa”, lý do được lưu và thông báo được gửi.
- **AC3.** Given tài khoản đã bị khóa, When tài khoản thử đăng nhập hoặc tiếp tục phiên hiện có, Then hệ thống từ chối truy cập và thu hồi các phiên đăng nhập hiện tại.
- **AC4.** Given hộp thoại khóa đang mở, When người dùng chọn “Hủy”, Then đóng hộp thoại mà không thay đổi tài khoản.

**US-81.** Là Admin, tôi muốn cấp hoặc thu hồi quyền Moderator của tài khoản để quản lý quyền kiểm duyệt và hỗ trợ vận hành hệ thống.

- **AC1.** Given thao tác cấp hoặc thu hồi quyền thành công, When hệ thống cập nhật tài khoản, Then vai trò đổi thành Moderator hoặc User, lịch sử thay đổi được ghi nhận và thông báo được gửi.
- **AC2.** Given lý do ngắn hơn 5 hoặc dài hơn 500 ký tự, When người dùng cập nhật quyền, Then không thay đổi quyền và hiển thị lỗi.
- **AC3.** Given hộp thoại thay đổi quyền đang mở, When người dùng chọn “Hủy”, Then đóng hộp thoại và giữ nguyên vai trò tài khoản.

**US-82.** Là Admin, tôi muốn tìm kiếm tài khoản theo tên, email, mã tài khoản và lọc theo vai trò, trạng thái để nhanh chóng mở hồ sơ cần xử lý.

- **AC1.** Given danh sách tài khoản đang hiển thị, When người dùng nhập từ khóa, Then tìm theo tên và email, bỏ khoảng trắng đầu/cuối và không phân biệt chữ hoa thường.
- **AC2.** Given danh sách tài khoản đang hiển thị, When người dùng áp dụng bộ lọc và sắp xếp, Then chỉ hiển thị tài khoản thỏa mãn đồng thời các điều kiện và theo đúng thứ tự đã chọn.
- **AC3.** Given từ khóa hoặc bộ lọc đang được áp dụng, When người dùng chọn “Đặt lại bộ lọc”, Then xóa từ khóa, đưa vai trò và trạng thái về “Tất cả”, đồng thời sắp xếp theo “Tham gia gần nhất”.
- **AC4.** Given không có kết quả phù hợp, When danh sách được hiển thị, Then hiện “Không tìm thấy tài khoản phù hợp” và nút “Xóa bộ lọc”.
- **AC5.** Given tải kết quả thất bại, When hệ thống xử lý yêu cầu, Then hiện “Không tải được danh sách người dùng”, nội dung lỗi và nút “Thử lại”.

**US-83.** Là Admin, tôi muốn tải danh sách tài khoản ra tệp CSV để lưu trữ và xem dữ liệu.

- **AC1.** Given từ khóa, bộ lọc hoặc thứ tự sắp xếp đang được áp dụng, When người dùng chọn “Xuất CSV”, Then tải tệp “LostLink_Danh_sach_nguoi_dung.csv” chứa toàn bộ tài khoản phù hợp.
- **AC2.** Given không có tài khoản phù hợp hoặc đang xuất dữ liệu, When người dùng xem thao tác xuất, Then nút “Xuất CSV” bị vô hiệu hóa.
- **AC3.** Given xuất CSV thất bại, When hệ thống xử lý xong yêu cầu, Then hiển thị “Không thể xuất CSV.” kèm nội dung lỗi.

### 3.13. Quản lý danh mục (Admin)

**US-84.** Là Admin, tôi muốn tìm nhanh danh mục theo tên hoặc alias để mở đúng danh mục cần cấu hình.

- **AC1.** Given Admin đang ở trang quản lý danh mục, When gõ một phần tên hoặc alias, Then danh sách chỉ còn các danh mục khớp.
- **AC2.** Given không có danh mục nào khớp, When Admin tìm kiếm, Then hệ thống hiển thị “Không tìm thấy danh mục”.
- **AC3.** Given có kết quả tìm kiếm, When chọn một danh mục, Then chi tiết danh mục đó được mở.
- **AC4.** Given một danh mục đã bị xóa, When Admin tìm kiếm, Then danh mục đó không xuất hiện trong kết quả.

**US-85.** Là Admin, tôi muốn xem đầy đủ cấu hình của một danh mục để kiểm tra thông tin hiển thị, thuộc tính, quan hệ, tham số ghép cặp và câu hỏi xác minh.

- **AC1.** Given Admin đang ở trang quản lý danh mục, When chọn một danh mục, Then tab Thông tin chung được mở với dữ liệu đã lưu của danh mục đó.
- **AC2.** Given đang xem một danh mục, When chuyển tab, Then hệ thống hiển thị đúng thông tin của danh mục tại tab đó.
- **AC3.** Given một giá trị chưa có độ hiếm u, When Admin xem giá trị đó, Then ô độ hiếm hiển thị “-”.
- **AC4.** Given tải cấu hình ghép cặp bị lỗi, When Admin mở tab Cấu hình thuật toán, Then hệ thống hiển thị lỗi và nút “Thử lại”.

**US-86.** Là Admin, tôi muốn thêm danh mục đồ vật mới để người dùng chọn khi đăng bài và hệ thống dùng khi ghép cặp.

- **AC1.** Given tên danh mục hợp lệ, When nhấn Tạo danh mục, Then danh mục mới đứng cuối danh sách và được mở ngay.
- **AC2.** Given Admin không chọn mẫu, When tạo danh mục, Then danh mục dùng bán kính 400 m, k = 1, trung vị 3,5 ngày, D = 0; nếu chọn “Sao chép từ” thì dùng bốn tham số của danh mục được chọn.
- **AC3.** Given tên trùng danh mục khác (không phân biệt hoa thường), When nhấn Tạo danh mục, Then danh mục không được tạo và hệ thống báo “Đã có danh mục cùng tên.”
- **AC4.** Given ảnh sai định dạng hoặc lớn hơn 5 MB, When Admin chọn ảnh, Then ảnh bị bỏ và không được tải lên.

**US-87.** Là Admin, tôi muốn sửa tên, thứ tự hiển thị, ảnh đại diện và alias của danh mục để người dùng nhận diện và tìm danh mục dễ hơn.

- **AC1.** Given thông tin sửa hợp lệ, When nhấn Lưu, Then tên, thứ tự, ảnh và alias mới hiển thị ngay và thời điểm cập nhật được làm mới.
- **AC2.** Given tên trùng danh mục khác hoặc thứ tự ngoài khoảng 1-999, When nhấn Lưu, Then thay đổi không được lưu.
- **AC3.** Given alias bị trùng trong cùng danh mục, When nhấn Lưu, Then thay đổi không được lưu.
- **AC4.** Given Admin đã sửa nhưng chưa lưu, When nhấn Hủy, Then biểu mẫu trở về giá trị đã lưu.

**US-88.** Là Admin, tôi muốn xóa danh mục không còn dùng để danh sách danh mục gọn và đúng thực tế.

- **AC1.** Given danh mục có bài cũ, When Admin xác nhận xóa, Then danh mục không còn xuất hiện ở trang quản lý, form đăng bài và bộ lọc, còn các bài cũ thuộc danh mục vẫn giữ nguyên.
- **AC2.** Given danh mục nằm trong quan hệ của danh mục khác, When danh mục bị xóa, Then danh mục bị gỡ khỏi các nhóm đó và nhóm không còn thành viên bị bỏ.
- **AC3.** Given danh mục còn bài Đang tìm, Chờ duyệt hoặc Đã liên hệ, When danh mục bị xóa, Then chủ các bài đó nhận thông báo.
- **AC4.** Given chỉ còn một danh mục đang hoạt động, When Admin xóa danh mục đó, Then hệ thống không cho xóa.

**US-89.** Là Admin, tôi muốn thêm thuộc tính cho danh mục, chọn vai trò ghép cặp và độ tin cậy, để người đăng bài mô tả món đồ và hệ thống so sánh khi ghép cặp.

- **AC1.** Given thông tin thuộc tính hợp lệ, When nhấn Lưu, Then thuộc tính mới xuất hiện trong bảng và trong form đăng bài của danh mục.
- **AC2.** Given thuộc tính được đánh dấu Bắt buộc khi đăng bài, When người dùng đăng bài thuộc danh mục, Then người dùng phải chọn giá trị của thuộc tính này mới đăng được bài.
- **AC3.** Given thuộc tính có vai trò Loại trừ, When hai bài khác giá trị ở thuộc tính này, Then hai bài không được ghép với nhau.
- **AC4.** Given tên thuộc tính, giá trị hoặc alias bị trùng, When nhấn Lưu, Then thuộc tính không được lưu.

**US-90.** Là Admin, tôi muốn sửa thuộc tính của danh mục để điều chỉnh vai trò ghép cặp, độ tin cậy và các giá trị cho đúng với cách người dùng mô tả món đồ.

- **AC1.** Given thay đổi hợp lệ, When nhấn Lưu, Then dòng thuộc tính trong bảng được cập nhật và các giá trị cũ giữ nguyên độ hiếm u.
- **AC2.** Given một giá trị đang được bài đăng sử dụng, When Admin bỏ giá trị đó và nhấn Lưu, Then thay đổi không được lưu.
- **AC3.** Given độ tin cậy m không thỏa 0 < m ≤ 0,95, When nhấn Lưu, Then thay đổi không được lưu.

**US-91.** Là Admin, tôi muốn xóa thuộc tính không còn dùng để form đăng bài gọn hơn và thuộc tính đó không còn ảnh hưởng tới ghép cặp.

- **AC1.** Given thuộc tính chưa được bài đăng nào sử dụng, When Admin xác nhận xóa, Then thuộc tính cùng giá trị và alias biến mất khỏi bảng và khỏi form đăng bài.
- **AC2.** Given thuộc tính đang được bài đăng sử dụng, When Admin xóa, Then hệ thống không cho xóa.
- **AC3.** Given hộp thoại xác nhận xóa đang mở, When nhấn Hủy, Then thuộc tính giữ nguyên.

**US-92.** Là Admin, tôi muốn xem toàn bộ giá trị của một thuộc tính kèm alias và độ hiếm u để đánh giá thuộc tính đang được dùng thế nào.

- **AC1.** Given danh mục có thuộc tính, When nhấn Xem ở một thuộc tính, Then hộp thoại hiển thị vai trò ghép cặp, độ tin cậy m, bắt buộc khi đăng và toàn bộ giá trị của thuộc tính.
- **AC2.** Given một giá trị chưa có alias hoặc độ hiếm u, When hộp thoại hiển thị, Then ô tương ứng hiển thị “-”.

**US-93.** Là Admin, tôi muốn khai báo checklist “Bên trong có” cho danh mục vật chứa như ví, túi để người đăng tích những món bên trong và hệ thống so sánh khi ghép cặp.

- **AC1.** Given Admin đã bật Danh mục vật chứa và nhập danh sách mục, When nhấn Lưu, Then người đăng bài thuộc danh mục thấy phần chọn “Bên trong có” với đúng các mục đó.
- **AC2.** Given danh mục đang là vật chứa, When Admin tắt Danh mục vật chứa và lưu, Then danh mục không còn phần “Bên trong có”.
- **AC3.** Given công tắc đang bật mà danh sách trống hoặc có mục trùng, When nhấn Lưu, Then cấu hình không được lưu.

**US-94.** Là Admin, tôi muốn khai báo các danh mục liên quan kèm tỷ lệ r để bài mất thuộc danh mục này vẫn được ghép với bài nhặt thuộc danh mục gần nghĩa, ví dụ mất ví nhưng người nhặt ghi là giấy tờ.

- **AC1.** Given Admin đã lưu nhóm quan hệ cho một danh mục, When hệ thống ghép cặp bài mất thuộc danh mục đó, Then bài được ghép thêm với bài nhặt thuộc các danh mục trong nhóm, mức trùng danh mục tính bằng r.
- **AC2.** Given đã khai báo quan hệ Ví -> Giấy tờ, When hệ thống ghép cặp bài mất Giấy tờ, Then bài không tự được ghép với bài nhặt Ví (quan hệ một chiều).
- **AC3.** Given một danh mục nằm ở hai nhóm hoặc r ngoài khoảng 1%-100%, When nhấn Lưu, Then quan hệ không được lưu.
- **AC4.** Given một danh mục đang nằm trong nhóm quan hệ, When danh mục đó bị xóa, Then danh mục tự bị gỡ khỏi nhóm.

**US-95.** Là Admin, tôi muốn chỉnh tham số thời gian và vị trí của danh mục và xem ngay cửa sổ thời gian, bán kính lọc tương ứng để hệ thống ghép cặp phù hợp với đặc điểm của loại đồ vật đó.

- **AC1.** Given Admin đang ở tab Cấu hình thuật toán, When chọn một kiểu suy giảm, Then k tự điền 1,5 với Đồ vật rơi, 1 với Trung tính và 0,7 với Thú cưng đi lạc.
- **AC2.** Given các tham số đang hợp lệ, When thay đổi một tham số, Then thẻ Xem trước được tính lại ngay.
- **AC3.** Given một tham số nằm ngoài khoảng cho phép, When nhấn Lưu, Then cấu hình không được lưu và hệ thống báo lỗi dưới ô đó.
- **AC4.** Given Admin đã lưu tham số mới thành công, When hệ thống ghép cặp các bài thuộc danh mục, Then các lần ghép sau dùng tham số mới.

**US-96.** Là Admin, tôi muốn thêm câu hỏi xác minh gợi ý cho danh mục để người nhặt có sẵn câu hỏi giúp nhận ra đúng chủ món đồ.

- **AC1.** Given câu hỏi hợp lệ, When nhấn Lưu, Then câu hỏi xuất hiện ở cuối danh sách và được gợi ý cho người đăng bài Nhặt được thuộc danh mục.
- **AC2.** Given câu hỏi trống, quá 500 ký tự hoặc trùng câu hỏi khác, When nhấn Lưu, Then câu hỏi không được lưu.
- **AC3.** Given có câu hỏi vừa thêm nhưng chưa lưu, When nhấn Hủy, Then các câu hỏi chưa lưu bị bỏ.

**US-97.** Là Admin, tôi muốn sửa câu hỏi xác minh gợi ý để câu hỏi rõ ràng và chỉ hỏi điều chủ món đồ mới biết.

- **AC1.** Given nội dung mới hợp lệ, When nhấn Lưu, Then câu hỏi được cập nhật và giữ nguyên vị trí trong danh sách.
- **AC2.** Given nội dung mới trống, quá 500 ký tự hoặc trùng câu hỏi khác, When nhấn Lưu, Then thay đổi không được lưu.

**US-98.** Là Admin, tôi muốn xóa câu hỏi xác minh gợi ý không còn phù hợp để người nhặt không chọn nhầm câu hỏi đó.

- **AC1.** Given danh mục có nhiều câu hỏi gợi ý, When Admin xóa một câu hỏi và lưu cấu hình, Then câu hỏi bị xóa khỏi danh mục và các câu còn lại được đánh số lại.
- **AC2.** Given Admin đã bỏ một câu hỏi nhưng chưa lưu, When nhấn Hủy, Then câu hỏi đó được khôi phục.

### 3.14. Cấu hình hệ thống (Admin)

**US-99.** Là Admin, tôi muốn chỉnh sửa các tham số độ tin cậy, ngưỡng gợi ý và tham số nâng cao để điều chỉnh cấu hình ghép cặp.

- **AC1.** Given giá trị trong ô nhập cần được kiểm tra, When người dùng rời khỏi ô, Then chuẩn hóa giá trị số và báo lỗi nếu giá trị không hợp lệ.
- **AC2.** Given lưu cấu hình thành công, When hệ thống hoàn tất cập nhật, Then hiển thị cấu hình mới, thời điểm lưu và thông báo thành công.
- **AC3.** Given người dùng đã thay đổi thông số nhưng chưa lưu, When chọn hủy thay đổi trong tab “Ghép cặp”, Then khôi phục các thông số đã lưu.
- **AC4.** Given không có thay đổi chưa lưu, When các thao tác cấu hình được hiển thị, Then vô hiệu hóa “Lưu cấu hình” và “Hủy thay đổi”.

**US-100.** Là Admin, tôi muốn chỉnh sửa thời hạn xử lý report và các mốc gửi email nhắc nhở.

- **AC1.** Given giá trị không phải số nguyên, số ngày ngoài khoảng 1-365 hoặc số giờ ngoài khoảng 1-72, When người dùng nhập hoặc lưu cấu hình, Then hiển thị lỗi dưới ô tương ứng và không cho lưu.
- **AC2.** Given lưu cấu hình thành công, When hệ thống hoàn tất cập nhật, Then hiển thị cấu hình mới, thời điểm lưu gần nhất và thông báo “Đã lưu cấu hình.”
- **AC3.** Given chưa có thay đổi chưa lưu, When các thao tác cấu hình được hiển thị, Then vô hiệu hóa “Lưu cấu hình” và “Hủy thay đổi”.

**US-101.** Là Admin, tôi muốn thêm mẫu câu trả lời nhanh để sử dụng khi trả lời hội thoại.

- **AC1.** Given nội dung trống, dài hơn 500 ký tự hoặc trùng mẫu trong cùng nhóm, When người dùng thêm mẫu, Then báo lỗi và không thêm mẫu.
- **AC2.** Given lưu cấu hình thành công, When mẫu mới được lưu, Then mẫu có thể được sử dụng khi trả lời hội thoại.
- **AC3.** Given danh sách mẫu đã được chỉnh sửa nhưng chưa lưu, When người dùng hủy thay đổi, Then khôi phục danh sách mẫu đã lưu.
- **AC4.** Given lưu cấu hình thất bại, When hệ thống trả về lỗi, Then báo lỗi và giữ nguyên bản nháp.

**US-102.** Là Admin, tôi muốn xóa mẫu câu trả lời nhanh không còn sử dụng để danh sách không hiển thị các mẫu không phù hợp.

- **AC1.** Given hộp thoại xác nhận xóa đang mở, When người dùng chọn “Xóa”, Then loại mẫu khỏi bản nháp của nhóm đang chọn.
- **AC2.** Given lưu cấu hình thành công, When danh sách trả lời nhanh được hiển thị, Then mẫu đã xóa không còn xuất hiện.
- **AC3.** Given hộp thoại xác nhận xóa đang mở, When người dùng chọn “Hủy”, Then giữ nguyên mẫu.

**US-103.** Là Admin, tôi muốn chỉnh sửa nội dung mẫu câu trả lời nhanh để các câu trả lời dùng trong hội thoại luôn phù hợp.

- **AC1.** Given nội dung trống, dài hơn 500 ký tự hoặc trùng mẫu khác trong cùng nhóm, When người dùng lưu mẫu, Then báo lỗi và giữ chế độ chỉnh sửa.
- **AC2.** Given lưu cấu hình thành công, When nội dung mới được lưu, Then nội dung đó được dùng khi trả lời hội thoại.
- **AC3.** Given người dùng đang chỉnh sửa mẫu, When chọn hủy chỉnh sửa, Then nội dung mẫu cũ được giữ nguyên.

**US-104.** Là Admin, tôi muốn chỉnh sửa số mục trên mỗi trang trong cấu hình hệ thống để quản lý giá trị phân trang.

- **AC1.** Given số mục không phải số nguyên trong khoảng 1-100, When người dùng lưu cấu hình, Then báo lỗi và không cho lưu.
- **AC2.** Given lưu cấu hình thành công, When hệ thống hoàn tất cập nhật, Then hiển thị số mục mới, thời điểm lưu và thông báo thành công.
- **AC3.** Given người dùng đã thay đổi số mục nhưng chưa lưu, When chọn hủy thay đổi, Then khôi phục số mục đã lưu.

### 3.15. Nhật ký thao tác (Admin)

**US-105.** Là Admin, tôi muốn xem nhật ký thao tác để theo dõi hoạt động của Admin và Moderator trên hệ thống.

- **AC1.** Given tải nhật ký thành công, When danh sách được hiển thị, Then hiển thị dạng bảng và sắp xếp bản ghi mới nhất trước.
- **AC2.** Given không có bản ghi phù hợp, When kết quả được hiển thị, Then hiện “Không có bản ghi phù hợp” và nút “Xóa bộ lọc”.
- **AC3.** Given tải nhật ký thất bại, When hệ thống xử lý yêu cầu, Then hiện “Không tải được nhật ký thao tác.”, chi tiết lỗi và nút “Thử lại”.

**US-106.** Là Admin, tôi muốn tìm nhật ký theo người thực hiện và nội dung, đồng thời lọc theo vai trò, hành động, đối tượng và thời gian để tra cứu thao tác cần xem.

- **AC1.** Given danh sách nhật ký đang hiển thị, When người dùng nhập từ khóa, Then trả về bản ghi khớp từ khóa và không phân biệt dấu tiếng Việt.
- **AC2.** Given người dùng chọn các bộ lọc, When áp dụng bộ lọc, Then cập nhật số lượng và danh sách theo mọi điều kiện, tính cả ngày bắt đầu và kết thúc, đồng thời sắp xếp mới nhất trước.
- **AC3.** Given từ khóa hoặc bộ lọc đang được áp dụng, When người dùng đặt lại, Then xóa từ khóa và các bộ lọc, đồng thời hiển thị lại toàn bộ nhật ký.

**US-107.** Là Admin, tôi muốn tải danh sách nhật ký thao tác ra tệp CSV để lưu trữ và tra cứu dữ liệu.

- **AC1.** Given từ khóa hoặc bộ lọc đang được áp dụng, When người dùng xuất CSV, Then tải tệp “LostLink_Nhat_ky_thao_tac.csv” chứa toàn bộ bản ghi phù hợp.
- **AC2.** Given xuất CSV thành công, When quá trình xuất hoàn tất, Then hiển thị “Đã tải CSV nhật ký thao tác.”
- **AC3.** Given không có bản ghi phù hợp hoặc đang xuất, When người dùng xem thao tác xuất, Then nút “Xuất CSV” bị vô hiệu hóa.
- **AC4.** Given xuất CSV thất bại, When hệ thống xử lý xong yêu cầu, Then hiển thị “Không thể xuất CSV.” kèm chi tiết lỗi.

## 4. Yêu cầu phi chức năng

| Mã     | Nhóm               | Yêu cầu                                                                                                                                                                                                          |
| ------ | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-01 | Bảo mật            | Email/thông tin liên hệ không hiển thị công khai; người bị báo cáo không biết ai báo cáo.                                                                                                                        |
| NFR-02 | Bảo mật            | Mật khẩu băm bằng bcrypt; OTP, token đặt lại mật khẩu, đáp án câu hỏi xác minh chỉ lưu dạng băm.                                                                                                                 |
| NFR-03 | Bảo mật            | JWT: access token 15 phút, refresh token 7 ngày, tự làm mới. Khi người dùng đăng xuất chỉ thu hồi phiên hiện tại, đổi hoặc đặt lại mật khẩu sẽ thu hồi mọi phiên.                                                |
| NFR-04 | Bảo mật            | Hệ thống kiểm tra quyền truy cập ở phía máy chủ dựa trên 3 vai trò được phân quyền và quyền sở hữu dữ liệu. Guest chỉ đọc dữ liệu công khai; khi dùng chức năng dành cho thành viên, hệ thống yêu cầu đăng nhập. |
| NFR-05 | Bảo mật            | Giới hạn tần suất: API xác thực 20 yêu cầu/15 phút/IP, API chung 300 yêu cầu/15 phút. OTP sai tối đa 5 lần, câu hỏi xác minh trả lời 1 lần.                                                                      |
| NFR-06 | Độ tin cậy         | Hệ thống sao lưu cơ sở dữ liệu tự động hằng ngày lúc 04:00 (GMT+7) bằng mongodump qua GitHub Actions, lưu giữ 90 ngày. Admin có thể phục hồi dữ liệu khi xảy ra sự cố.                                           |
| NFR-07 | Độ tin cậy         | Lỗi trả về cùng một định dạng; lỗi 5xx không lộ chi tiết nội bộ. Lỗi dịch vụ ngoài (gửi email) không làm hỏng thao tác chính.                                                                                    |
| NFR-08 | Độ tin cậy         | Trạng thái bài đăng và lịch sử thay đổi phải được lưu nhất quán; nếu một phần cập nhật thất bại thì không được lưu dữ liệu dở dang.                                                                              |
| NFR-09 | Hiệu năng          | Tải trang, lọc, tìm kiếm không quá 2 giây, thao tác lưu không quá 3 giây (không tính tải ảnh), gợi ý ghép cặp có trong vòng 1 phút sau khi bài được duyệt nếu tồn tại bài đăng thoả mãn điều kiện tìm.           |
| NFR-10 | Hiệu năng          | Phục vụ tối thiểu 30 người dùng đồng thời vẫn đạt NFR-09, danh sách có phân trang, dùng chỉ mục địa lý.                                                                                                          |
| NFR-11 | Khả năng tương tác | Giao diện tiếng Việt, báo lỗi rõ ràng. Ưu tiên desktop, hỗ trợ responsive trên mobile.                                                                                                                           |
| NFR-12 | Tương thích        | Google Identity (đăng nhập Google), Cloudinary (lưu ảnh: tối đa 9 ảnh mỗi bài, mỗi ảnh không quá 5 MB), SMTP Gmail (gửi email), dịch vụ bản đồ và geocoding.                                                     |
| NFR-13 | Tính linh hoạt     | Bán kính, cửa sổ thời gian, trọng số thuật toán, ngưỡng báo cáo, các mốc nhắc chỉnh được qua màn hình Admin, không sửa code.                                                                                     |
| NFR-14 | Bảo mật            | Log lỗi server; audit log hành động Moderator/Admin (ai, làm gì, khi nào), chỉ đọc. Log không chứa mật khẩu, OTP, token.                                                                                         |
