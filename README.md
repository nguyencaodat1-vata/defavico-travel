# Defavico Travel

[**Mở website Defavico Travel trên GitHub Pages**](https://nguyencaodat1-vata.github.io/defavico-travel/) · [Xem các tour](https://nguyencaodat1-vata.github.io/defavico-travel/tours/) · [Trang quản trị](https://nguyencaodat1-vata.github.io/defavico-travel/admin/)

Khách có thể xem lịch trình và mở email tư vấn được điền sẵn theo tour hoặc dịch vụ. Biểu mẫu trực tuyến và trang quản trị chạy trên [hệ thống Defavico](https://defavico-travel.nguyencaodat1.chatgpt.site) và yêu cầu tài khoản được cấp quyền.

## Cập nhật danh mục trên GitHub Pages

Bản công khai lấy nội dung đã đánh dấu xuất bản trong `src/seed.json` và ảnh trong `dist/client/assets`. Sau khi cập nhật mã nguồn, chạy `node scripts/build-pages.mjs` và đưa nội dung thư mục `pages-output/` vào thư mục gốc của nhánh `gh-pages`. GitHub Pages sẽ triển khai phiên bản mới của nhánh đó.
