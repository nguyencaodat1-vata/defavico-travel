import Image, { type ImageProps } from "next/image";

/** Ảnh mặc định khi nội dung chưa có ảnh. */
export const FALLBACK_IMAGE = "/assets/alpine-lake.jpg";

/**
 * `next/image` cho ảnh nội dung. Ảnh trong `public/` và host R2 được tối ưu; ảnh ở host khác
 * (nhân viên dán liên kết) hiển thị nguyên bản thay vì làm hỏng trang. Dùng `fill` + `sizes`.
 */
export function SiteImage({ src, alt, ...props }: Omit<ImageProps, "src"> & { src: string }) {
  const url = src || FALLBACK_IMAGE;
  const r2 = process.env.R2_PUBLIC_URL;
  const optimizable = url.startsWith("/assets/") || (!!r2 && url.startsWith(r2));
  return <Image src={url} alt={alt} unoptimized={!optimizable} {...props} />;
}
