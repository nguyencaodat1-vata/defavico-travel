import { describe, expect, test } from "bun:test";
import { detectImageKind, kindFromKey } from "./detect-image";
import { cleanFileName, formatBytes } from "./limits";

const bytes = (...values: (number | string)[]) =>
  new Uint8Array(values.flatMap((v) => (typeof v === "string" ? [...v].map((c) => c.charCodeAt(0)) : [v])));

const JPEG = bytes(0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, "JFIF", 0x00);
const PNG = bytes(0x89, "PNG", 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, "IHDR");
const webp = (chunk: string) => bytes("RIFF", 0x24, 0x00, 0x00, 0x00, "WEBP", chunk, 0x00, 0x00);

describe("detectImageKind", () => {
  test("nhận JPEG, PNG và WebP theo byte đầu", () => {
    expect(detectImageKind(JPEG)).toBe("jpg");
    expect(detectImageKind(PNG)).toBe("png");
    expect(detectImageKind(webp("VP8 "))).toBe("webp");
    expect(detectImageKind(webp("VP8L"))).toBe("webp");
    expect(detectImageKind(webp("VP8X"))).toBe("webp");
  });

  test("từ chối GIF, SVG, HTML, PDF dù tên tệp là .jpg", () => {
    expect(detectImageKind(bytes("GIF89a", 0x01, 0x00, 0x01, 0x00))).toBeNull();
    expect(detectImageKind(bytes('<svg xmlns="http://www.w3.org/2000/svg">'))).toBeNull();
    expect(detectImageKind(bytes("<!DOCTYPE html><script>"))).toBeNull();
    expect(detectImageKind(bytes("%PDF-1.7\n"))).toBeNull();
  });

  test("từ chối RIFF không phải WebP và WebP thiếu chunk VP8", () => {
    expect(detectImageKind(bytes("RIFF", 0x24, 0x00, 0x00, 0x00, "WAVE", "fmt ", 0x00))).toBeNull();
    expect(detectImageKind(webp("ABCD"))).toBeNull();
  });

  test("từ chối PNG sai chữ ký và tệp quá ngắn", () => {
    expect(detectImageKind(bytes(0x89, "PNG", 0x0d, 0x0a, 0x00, 0x0a))).toBeNull();
    expect(detectImageKind(bytes(0xff, 0xd8))).toBeNull();
    expect(detectImageKind(new Uint8Array())).toBeNull();
  });

  test("JPEG phải có marker ngay sau SOI", () => {
    expect(detectImageKind(bytes(0xff, 0xd8, 0x00, 0xe0))).toBeNull();
  });
});

describe("kindFromKey", () => {
  test("đọc đuôi khóa", () => {
    expect(kindFromKey("images/0b7c6f2e-3f1a-4c55-9a51-3b8c0f1e2d3a.webp")).toBe("webp");
    expect(kindFromKey("images/x.jpg")).toBe("jpg");
    expect(kindFromKey("images/x.svg")).toBeNull();
  });
});

describe("cleanFileName", () => {
  test("bỏ thư mục, ký tự điều khiển và đổi đuôi theo loại thật", () => {
    expect(cleanFileName("C:\\Users\\a\\Hạ Long.HEIC", "webp")).toBe("Hạ Long.webp");
    expect(cleanFileName("../../etc/passwd", "jpg")).toBe("passwd.jpg");
    expect(cleanFileName("a\u0000b  c.png", "png")).toBe("ab c.png");
    expect(cleanFileName("", "jpg")).toBe("anh.jpg");
    expect(cleanFileName("x".repeat(500), "webp").length).toBeLessThanOrEqual(200);
  });
});

describe("formatBytes", () => {
  test("đơn vị dễ đọc", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(850_000)).toBe("850 KB");
    expect(formatBytes(1_200_000)).toBe("1,2 MB");
  });
});
