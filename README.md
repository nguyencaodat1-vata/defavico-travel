# Defavico Travel

[**Mở website Defavico Travel trên GitHub Pages**](https://nguyencaodat1-vata.github.io/defavico-travel/) · [Xem các tour](https://nguyencaodat1-vata.github.io/defavico-travel/tours/) · [Trang quản trị](https://nguyencaodat1-vata.github.io/defavico-travel/admin/)

Khách có thể xem lịch trình và mở email tư vấn được điền sẵn theo tour hoặc dịch vụ. [Trang quản trị demo](https://nguyencaodat1-vata.github.io/defavico-travel/admin/) dùng email và mật khẩu được cấp. Quản trị viên có thể xuất bản danh mục công khai và thực hành với hồ sơ tư vấn mẫu. [Trang quản trị vận hành](https://defavico-travel.nguyencaodat1.chatgpt.site/admin) sử dụng tài khoản có quyền truy cập hệ thống Defavico.

## Cập nhật danh mục trên GitHub Pages

Trong trang quản trị, mở tour, dịch vụ, bài viết hoặc đối tác cần sửa rồi lưu và xuất bản. Trang khách đọc danh mục đã xuất bản từ hệ thống quản trị mỗi lần mở, khi quay lại thẻ trình duyệt và mỗi 20 giây khi đang xem. Bản nháp và hồ sơ tư vấn chỉ có trong quản trị.

Khi sửa giao diện hoặc mã nguồn, chạy `node scripts/build-pages.mjs` và đưa nội dung thư mục `pages-output/` vào thư mục gốc của nhánh `gh-pages`. Đường dẫn chia sẻ cho tour mới có dạng `/defavico-travel/tours/?id=slug-cua-tour`.
