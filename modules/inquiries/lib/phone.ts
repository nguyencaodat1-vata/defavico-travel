/**
 * Số điện thoại khách nhập: số Việt Nam (`0912 345 678`), số quốc tế (`+84 912 345 678`,
 * `0033 1 56 30 93 16`) hay kiểu Pháp `+33 (0)1 56 30 93 16`. Chỉ nhận chữ số, khoảng trắng, dấu
 * chấm, gạch nối, ngoặc và một dấu `+` ở đầu.
 */
export const PHONE_MIN_DIGITS = 7;
export const PHONE_MAX_DIGITS = 15;

const ALLOWED = /^\+?[\d\s().-]+$/;

/**
 * Mã nước mà số trong nước bắt đầu bằng `0` (đầu số trung kế). Khi khách viết `+84 0912…` hay
 * `+33 (0)1…`, số 0 đó bị bỏ. Không áp dụng cho nước giữ số 0 (Ý: `+39 06…`).
 */
const TRUNK_ZERO_COUNTRIES = ["84", "33", "44", "49", "32", "41", "31", "43"];

/**
 * Chuẩn hóa số điện thoại, `null` nếu không hợp lệ.
 * - Số quốc tế (`+` hoặc `00` ở đầu) → `+` và chữ số, bỏ số 0 trung kế thừa.
 * - Số trong nước → chỉ giữ chữ số (vẫn giữ số 0 đầu), không đoán mã nước vì `09…` có thể là số
 *   Việt Nam hay số Pháp.
 */
export function normalizePhone(raw: string): string | null {
  const value = raw.normalize("NFKC").trim();
  if (!value || !ALLOWED.test(value)) return null;
  let international = value.startsWith("+");
  let digits = value.replace(/\D/g, "");
  if (!international && digits.startsWith("00")) {
    international = true;
    digits = digits.slice(2);
  }
  if (international) {
    const country = TRUNK_ZERO_COUNTRIES.find((code) => digits.startsWith(`${code}0`));
    if (country) digits = country + digits.slice(country.length + 1);
  }
  if (digits.length < PHONE_MIN_DIGITS || digits.length > PHONE_MAX_DIGITS) return null;
  return international ? `+${digits}` : digits;
}
