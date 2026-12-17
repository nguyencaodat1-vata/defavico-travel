import "server-only";
import { count, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import type { PublishStatus } from "@/lib/db/schemas/catalog.schema";
import { tourDays, tours } from "@/lib/db/schemas/catalog.schema";
import { emailOutbox, inquiries, type InquiryStatus } from "@/lib/db/schemas/inquiry.schema";
import { siteSections } from "@/lib/db/schemas/site.schema";
import { SECTION_SCHEMAS } from "@/modules/site-content/schemas/sections";
import type { SiteFacts, TourFacts } from "@/modules/staff/lib/readiness";

/**
 * Số liệu cho khung quản trị (huy hiệu trên thanh bên) và trang Tổng quan. Đọc trực tiếp, không
 * cache; gọi trong phần đã kiểm quyền.
 */

/** Số yêu cầu tư vấn đang "Mới tiếp nhận". */
export async function countNewInquiries(): Promise<number> {
  const [row] = await db.select({ n: count() }).from(inquiries).where(eq(inquiries.status, "new"));
  return row?.n ?? 0;
}

export async function getInquiryOverview() {
  const [byStatus, waiting, failed] = await Promise.all([
    db.select({ status: inquiries.status, n: count() }).from(inquiries).groupBy(inquiries.status),
    db
      .select({
        id: inquiries.id,
        reference: inquiries.reference,
        kind: inquiries.kind,
        subject: inquiries.subject,
        partySize: inquiries.partySize,
        createdAt: inquiries.createdAt,
      })
      .from(inquiries)
      .where(eq(inquiries.status, "new"))
      .orderBy(desc(inquiries.createdAt))
      .limit(5),
    db.select({ n: count() }).from(emailOutbox).where(eq(emailOutbox.state, "failed")),
  ]);
  const counts: Record<InquiryStatus, number> = { new: 0, in_progress: 0, won: 0, cancelled: 0 };
  for (const row of byStatus) counts[row.status] = row.n;
  return { counts, waiting, failedEmails: failed[0]?.n ?? 0 };
}
export type InquiryOverview = Awaited<ReturnType<typeof getInquiryOverview>>;

const LEGAL_KEYS = ["legalNotice", "privacy", "terms"] as const;

async function readSiteFacts(): Promise<SiteFacts | null> {
  const rows = await db
    .select({ key: siteSections.key, data: siteSections.data })
    .from(siteSections)
    .where(inArray(siteSections.key, ["contact", ...LEGAL_KEYS]));
  const byKey = new Map(rows.map((r) => [r.key, r.data]));
  const contact = SECTION_SCHEMAS.contact.safeParse(byKey.get("contact"));
  const legalPages: SiteFacts["legalPages"] = [];
  for (const key of LEGAL_KEYS) {
    const page = SECTION_SCHEMAS[key].safeParse(byKey.get(key));
    if (!page.success) return null;
    legalPages.push({ title: page.data.title, published: page.data.published });
  }
  if (!contact.success) return null;
  return { legalPages, zaloUrl: contact.data.zaloUrl, whatsappUrl: contact.data.whatsappUrl };
}

export async function getContentOverview() {
  const dayCount = db
    .select({ tourId: tourDays.tourId, n: count().as("n") })
    .from(tourDays)
    .groupBy(tourDays.tourId)
    .as("day_count");
  const [tourRows, site] = await Promise.all([
    db
      .select({
        id: tours.id,
        name: tours.name,
        status: tours.status,
        priceMode: tours.priceMode,
        inclusionsCount: sql<number>`cardinality(${tours.inclusions})`.mapWith(Number),
        durationDays: tours.durationDays,
        dayCount: sql<number>`coalesce(${dayCount.n}, 0)`.mapWith(Number),
      })
      .from(tours)
      .leftJoin(dayCount, eq(dayCount.tourId, tours.id))
      .orderBy(tours.sortOrder, tours.name),
    readSiteFacts(),
  ]);
  const statusCounts: Record<PublishStatus, number> = { draft: 0, published: 0 };
  for (const t of tourRows) statusCounts[t.status]++;
  return { tours: tourRows satisfies TourFacts[], statusCounts, site };
}
export type ContentOverview = Awaited<ReturnType<typeof getContentOverview>>;
