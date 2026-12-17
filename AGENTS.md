# Defavico Travel: quy ước dự án

Một ứng dụng Next.js 16.4 (App Router, Cache Components) gồm trang khách và khu quản trị `/admin`.
Công ty duy nhất, không multi-tenant. Đọc `node_modules/next/dist/docs/` trước khi viết mã Next.js:
phiên bản này khác với những gì bạn nhớ.

## Cấu trúc
- `app/(site)/…` trang khách, root layout riêng (`theme-site`). `app/admin/…` khu quản trị, root layout riêng (`theme-admin`). Trang chỉ ghép nối, mỏng.
- `modules/<domain>/{schemas,queries,actions,components,lib}` chứa mã nghiệp vụ.
- `components/ui/*` do shadcn (Base UI, `render` thay cho `asChild`) sinh ra: không sửa tay. `components/site/*` dùng chung cho trang khách, `components/admin/*` cho quản trị.
- `lib/db/schemas/*.schema.ts` là nguồn sự thật của dữ liệu. Migration tạo bằng `bun run db:generate`, không viết tay.
- `.legacy/` (không có trong git) là website cũ, chỉ để đối chiếu thiết kế và hành vi; mã cũ nằm trong lịch sử git trước bản này. Không import từ đó.

## Quy tắc
- Bun cho mọi lệnh. TypeScript strict, không `any`, không `@ts-ignore`.
- Giao diện, thông báo lỗi và chú thích bằng tiếng Việt; tên biến, hàm, file bằng tiếng Anh. Ngày hiển thị dd/MM/yyyy, múi giờ `Europe/Paris`.
- Câu chữ ngắn, cụ thể, không dùng dấu gạch ngang dài (—), không emoji. Không bịa dữ kiện kinh doanh (giá, điều khoản, đánh giá, số liệu, chứng nhận): thiếu thì bỏ phần đó.
- Server Component mặc định. `"use client"` chỉ ở phần tương tác nhỏ nhất.
- Trang khách đọc qua query có `"use cache"` + `cacheLife("days")` + `cacheTag(CACHE_TAGS.x)` (`modules/*/queries/public.ts`). Quản trị đọc trực tiếp, không cache, trong `<Suspense>` có skeleton.
- Ghi dữ liệu: Server Action trong `modules/<domain>/actions`, theo đúng thứ tự: `authorize(permission)` → Zod `safeParse` → transaction (ghi + `writeAudit`) → `updateTag(...)`. Trả `ActionResult` (`lib/action-result.ts`), không ném lỗi dự kiến.
- Mọi trang `/admin` (trừ đăng nhập, quên và đặt mật khẩu) gọi `requirePage(permission)` trong phần nằm dưới `<Suspense>`. Ẩn nút không phải là kiểm quyền.
- Chống ghi đè: form sửa gửi kèm `updatedAt` đã đọc; action cập nhật với điều kiện `updated_at` khớp, không khớp thì báo "Nội dung vừa được người khác thay đổi. Hãy tải lại trang."
- Form dùng `onSubmit` phải có `method="post"`: bấm gửi trước khi JavaScript sẵn sàng không được đưa dữ liệu lên URL.
- Không log email, số điện thoại, tên khách. Không đưa dữ liệu khách lên URL.
- Truy cập được bằng bàn phím, có nhãn, vùng chạm từ 44px trên trang khách, không tràn ngang ở 320px.
- Hàm thuần có test `*.test.ts` đặt cạnh, chạy bằng `bun test`.

## Lệnh
`bun run dev` (cổng 3100) · `bun run lint` · `bun run typecheck` · `bun test` · `bun run build` · `bun run db:migrate` · `bun run db:seed`
