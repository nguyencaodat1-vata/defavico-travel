# Defavico Travel

Website và trang quản trị của Defavico Travel trong một ứng dụng Next.js. Trang khách ở `/`, trang quản trị ở `/admin`.

## Có gì trong website

- **Trang khách:** tour, dịch vụ, cẩm nang, giới thiệu, đối tác, liên hệ và form gửi yêu cầu tư vấn.
- **Quản trị:** sửa tour, dịch vụ, bài viết, đối tác, ảnh và chữ trên các trang. Lưu xong là trang khách đổi theo.
- **Yêu cầu tư vấn:** mỗi yêu cầu vào hộp thư quản trị, có trạng thái và người phụ trách.
- **Phân quyền:** quản trị viên, biên tập nội dung, tư vấn viên.

## Chạy thử trên máy

Cần [Bun](https://bun.sh) và [Docker](https://www.docker.com).

1. Cài thư viện và tạo file cấu hình:

   ```bash
   bun install
   cp .env.example .env
   ```

2. Mở `.env` và điền ba dòng. Tạo `BETTER_AUTH_SECRET` bằng lệnh `openssl rand -base64 32`. Mật khẩu nên có ít nhất 12 ký tự.

   ```
   BETTER_AUTH_SECRET=
   SEED_ADMIN_EMAIL=
   SEED_ADMIN_PASSWORD=
   ```

3. Tạo cơ sở dữ liệu (chỉ làm một lần, những lần sau dùng `bun run db:up`):

   ```bash
   docker run -d --name defavico-postgres -p 127.0.0.1:5442:5432 -e POSTGRES_USER=defavico -e POSTGRES_PASSWORD=defavico -e POSTGRES_DB=defavico -v defavico-pgdata:/var/lib/postgresql postgres:18
   ```

4. Tạo bảng, nạp nội dung của website cũ, rồi chạy:

   ```bash
   bun run db:migrate
   bun run db:seed
   bun run dev
   ```

Mở http://localhost:3100 và http://localhost:3100/admin, đăng nhập bằng email và mật khẩu đã điền ở bước 2.

Khi chạy trên máy, email được ghi vào `.data/mail` và ảnh tải lên nằm trong `.data/uploads`, chưa cần tài khoản dịch vụ nào.

## Đưa lên mạng

Cấu hình đã chuẩn bị cho Vercel, gồm lịch gửi lại email lỗi mỗi 15 phút (`vercel.json`). Cần thêm Postgres, Resend (gửi email), Upstash Redis (giới hạn số lần gửi) và Cloudflare R2 (lưu ảnh). Mọi biến cần điền nằm trong `.env.example`.

Tạo tài khoản quản trị đầu tiên trên môi trường thật:

```bash
STAFF_PASSWORD='...' bun run staff:create --email ten@congty.com --name "Họ tên" --role admin
```

## Kiểm tra trước khi gửi mã

```bash
bun run lint && bun run typecheck && bun test && bun run build
```

Quy ước viết mã nằm trong `AGENTS.md`.
