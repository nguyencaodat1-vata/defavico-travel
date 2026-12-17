import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { siteSections } from "@/lib/db/schemas/site.schema";
import { countPlaceholders, isLegalKey } from "@/modules/site-content/lib/legal";
import { SECTION_KEYS, SECTION_SCHEMAS, type SectionData, type SectionKey } from "@/modules/site-content/schemas/sections";

export type SectionSummary = {
  key: SectionKey;
  updatedAt: Date | null;
  /** Chỉ có ở trang pháp lý. */
  legal?: { published: boolean; placeholders: number };
};

/** Thời điểm sửa gần nhất và tình trạng của từng khu vực. */
export async function listSectionSummaries(): Promise<SectionSummary[]> {
  const rows = await db.select({ key: siteSections.key, data: siteSections.data, updatedAt: siteSections.updatedAt }).from(siteSections);
  const byKey = new Map(rows.map((row) => [row.key, row]));
  return SECTION_KEYS.map((key) => {
    const row = byKey.get(key);
    const summary: SectionSummary = { key, updatedAt: row?.updatedAt ?? null };
    if (row && isLegalKey(key)) {
      const parsed = SECTION_SCHEMAS[key as "terms"].safeParse(row.data);
      if (parsed.success) summary.legal = { published: parsed.data.published, placeholders: countPlaceholders(parsed.data.body) };
    }
    return summary;
  });
}

export type AdminSection<K extends SectionKey = SectionKey> =
  | { status: "ok"; data: SectionData<K>; updatedAt: Date }
  | { status: "missing" }
  | { status: "invalid" };

/** Đọc một khu vực để sửa. `key` phải đã được kiểm là khóa hợp lệ. */
export async function getAdminSection(key: SectionKey): Promise<AdminSection> {
  const [row] = await db.select({ data: siteSections.data, updatedAt: siteSections.updatedAt }).from(siteSections).where(eq(siteSections.key, key));
  if (!row) return { status: "missing" };
  const parsed = SECTION_SCHEMAS[key].safeParse(row.data);
  return parsed.success ? { status: "ok", data: parsed.data as SectionData<SectionKey>, updatedAt: row.updatedAt } : { status: "invalid" };
}
