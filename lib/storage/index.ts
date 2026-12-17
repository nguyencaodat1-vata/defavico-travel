import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { AwsClient } from "aws4fetch";

/**
 * Nơi lưu ảnh tải lên. Đủ 5 biến `R2_*` → Cloudflare R2. Ngoài production mà thiếu → thư mục
 * `.data/uploads`, đọc lại qua route `/media/[...key]`.
 */
type R2Config = { accountId: string; accessKeyId: string; secretAccessKey: string; bucket: string; publicUrl: string };

function r2Config(): R2Config | null {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL } = process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET || !R2_PUBLIC_URL) return null;
  return {
    accountId: R2_ACCOUNT_ID,
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
    bucket: R2_BUCKET,
    publicUrl: R2_PUBLIC_URL.replace(/\/+$/, ""),
  };
}

/** Chỉ nhận khóa do server sinh: `images/<uuid>.<ext>`. */
export const MEDIA_KEY_PATTERN = /^images\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

const LOCAL_ROOT = join(process.cwd(), ".data", "uploads");

function assertKey(key: string) {
  if (!MEDIA_KEY_PATTERN.test(key)) throw new Error("Khóa ảnh không hợp lệ.");
}

export function isStorageConfigured(): boolean {
  return r2Config() !== null || process.env.NODE_ENV !== "production";
}

async function r2Request(config: R2Config, method: "PUT" | "DELETE", key: string, init?: RequestInit) {
  const client = new AwsClient({ accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey, service: "s3", region: "auto" });
  const url = `https://${config.accountId}.r2.cloudflarestorage.com/${config.bucket}/${key}`;
  const response = await client.fetch(url, { ...init, method });
  if (!response.ok && !(method === "DELETE" && response.status === 404)) {
    throw new Error(`R2 ${method} trả về ${response.status}`);
  }
}

/** Lưu ảnh và trả URL công khai. */
export async function putObject(key: string, body: Uint8Array<ArrayBuffer>, contentType: string): Promise<string> {
  assertKey(key);
  const config = r2Config();
  if (config) {
    await r2Request(config, "PUT", key, {
      body,
      headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=31536000, immutable" },
    });
    return `${config.publicUrl}/${key}`;
  }
  if (process.env.NODE_ENV === "production") throw new Error("Chưa cấu hình nơi lưu ảnh (R2_*).");
  const file = join(LOCAL_ROOT, key);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, body);
  return `/media/${key}`;
}

export async function deleteObject(key: string): Promise<void> {
  assertKey(key);
  const config = r2Config();
  if (config) return r2Request(config, "DELETE", key);
  await rm(join(LOCAL_ROOT, key), { force: true });
}

/** Đọc ảnh lưu local (chỉ dùng cho route `/media`). */
export async function readLocalObject(key: string): Promise<Buffer<ArrayBuffer> | null> {
  assertKey(key);
  try {
    return await readFile(join(LOCAL_ROOT, key));
  } catch {
    return null;
  }
}
