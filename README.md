# Defavico Travel

[**Mở website Defavico Travel trên GitHub Pages**](https://nguyencaodat1-vata.github.io/defavico-travel/) · [Xem các tour](https://nguyencaodat1-vata.github.io/defavico-travel/tours/) · [Trang quản trị](https://nguyencaodat1-vata.github.io/defavico-travel/admin/)

## Tiếp nhận yêu cầu tư vấn

Từ một tour hoặc dịch vụ, khách chọn **Tư vấn**, điền họ tên, số khách và ít nhất một cách liên hệ. Khi khách đồng ý cho Defavico lưu thông tin và bấm **Gửi yêu cầu tư vấn**, trang khách chuyển yêu cầu tới hệ thống tiếp nhận. Khách thấy mã yêu cầu sau khi hệ thống lưu thành công. Quản trị viên hoặc nhân viên tư vấn đăng nhập rồi mở **Yêu cầu tư vấn** để xem thông tin và xử lý.

Khách cũng có thể chọn **Liên hệ qua email** để tự gửi thư. Nút **Mở bản nháp email** chỉ soạn nội dung trong ứng dụng email của khách. Yêu cầu gửi qua nút này do nhân viên tiếp nhận tại hộp thư.

Trang đăng nhập dùng email và mật khẩu được cấp. Quản trị viên quản lý tài khoản và nghiệp vụ, biên tập viên quản lý nội dung, nhân viên tư vấn xử lý hồ sơ khách. Tài khoản demo dùng hồ sơ mẫu.

## Cập nhật danh mục trên GitHub Pages

Trong trang quản trị, mở tour, dịch vụ, bài viết hoặc đối tác cần sửa rồi lưu và xuất bản. Trang khách đọc danh mục đã xuất bản từ hệ thống quản trị mỗi lần mở, khi quay lại thẻ trình duyệt và mỗi 20 giây khi đang xem. Bản nháp và hồ sơ tư vấn chỉ có trong quản trị.

Để thay logo, ảnh trình chiếu, chữ trên các trang hoặc liên kết ở chân trang, đăng nhập bằng tài khoản Quản trị hệ thống hoặc Biên tập nội dung. Trong mục **Nội dung website**, chọn khu vực cần sửa. Có thể tải ảnh từ thiết bị, điền mô tả ảnh và xem trước. **Lưu nháp** giữ nội dung đang hiển thị cho khách. Khi sẵn sàng, chọn **Xuất bản**. Thay đổi ở đầu trang và chân trang áp dụng cho các trang khách.

Khi sửa giao diện hoặc mã nguồn, chạy `node scripts/build-pages.mjs` và đưa nội dung thư mục `pages-output/` vào thư mục gốc của nhánh `gh-pages`. Đường dẫn chia sẻ cho tour mới có dạng `/defavico-travel/tours/?id=slug-cua-tour`.
