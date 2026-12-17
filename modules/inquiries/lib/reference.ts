/**
 * Mã yêu cầu đưa cho khách: `TV-` + 8 ký tự ngẫu nhiên. Bảng chữ bỏ 0/O và 1/I để đọc qua điện
 * thoại không nhầm. 32 ký tự nên mỗi byte ngẫu nhiên lấy 5 bit, không lệch phân phối; 8 ký tự là
 * 40 bit, không đoán được.
 */
export const REFERENCE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export const REFERENCE_LENGTH = 8;
export const REFERENCE_PATTERN = /^TV-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/;

type RandomBytes = (length: number) => Uint8Array;

const cryptoBytes: RandomBytes = (length) => globalThis.crypto.getRandomValues(new Uint8Array(length));

export function generateReference(randomBytes: RandomBytes = cryptoBytes): string {
  const bytes = randomBytes(REFERENCE_LENGTH);
  let code = "";
  for (const byte of bytes) code += REFERENCE_ALPHABET[byte & 31];
  return `TV-${code}`;
}
