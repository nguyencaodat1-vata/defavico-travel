/** Địa chỉ gốc công khai, không có dấu `/` ở cuối. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100").replace(/\/+$/, "");
export const SITE_NAME = "Defavico Travel";

export function absoluteUrl(path: string): string {
  return new URL(path, `${SITE_URL}/`).href;
}
