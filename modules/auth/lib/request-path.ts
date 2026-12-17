/**
 * Header `proxy.ts` gắn vào mọi request `/admin`: đường dẫn trang đang mở (kèm truy vấn). Chỉ dùng
 * để dựng `?tiep=` sau khi đăng nhập và luôn đi qua `safeAdminPath`, nên client có giả cũng vô hại.
 */
export const ADMIN_PATH_HEADER = "x-defavico-admin-path";
