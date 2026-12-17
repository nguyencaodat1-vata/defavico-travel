import "server-only";
import { and, asc, count, desc, eq, exists, inArray, isNull, or, type SQL, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schemas/auth.schema";
import { emailOutbox, inquiries, type InquiryStatus } from "@/lib/db/schemas/inquiry.schema";
import { INQUIRY_ROLES } from "@/modules/inquiries/lib/access";
import { type AssigneeFilter, INBOX_PAGE_SIZE } from "@/modules/inquiries/lib/inbox-params";
import { escapeLike, FOLD_FROM, FOLD_TO, foldText, phoneSearchDigits, SEARCH_MAX_LENGTH } from "@/modules/inquiries/lib/search";

/**
 * Đọc yêu cầu tư vấn cho khu quản trị: trực tiếp, không cache. Chỉ gọi sau `requirePage` hoặc
 * `authorize("inquiries")`.
 */

export type InboxQuery = { status: InquiryStatus | null; assignee: AssigneeFilter; query: string };

function searchCondition(raw: string): SQL | undefined {
  const query = raw.trim().slice(0, SEARCH_MAX_LENGTH);
  if (!query) return undefined;
  const like = `%${escapeLike(foldText(query))}%`;
  const conditions: SQL[] = [
    sql`lower(translate(${inquiries.fullName}, ${FOLD_FROM}, ${FOLD_TO})) like ${like}`,
    sql`lower(coalesce(${inquiries.email}, '')) like ${like}`,
    sql`lower(${inquiries.reference}) like ${like}`,
  ];
  for (const digits of phoneSearchDigits(query)) {
    conditions.push(sql`regexp_replace(coalesce(${inquiries.phone}, ''), ${"\\D"}, '', 'g') like ${`%${digits}%`}`);
  }
  return or(...conditions);
}

function assigneeCondition(filter: AssigneeFilter, viewerId: string): SQL | undefined {
  if (filter === "mine") return eq(inquiries.assignedTo, viewerId);
  if (filter === "unassigned") return isNull(inquiries.assignedTo);
  return undefined;
}

const failedEmail = exists(
  db
    .select({ one: sql`1` })
    .from(emailOutbox)
    .where(and(eq(emailOutbox.inquiryId, inquiries.id), eq(emailOutbox.state, "failed"))),
);

const listColumns = {
  id: inquiries.id,
  reference: inquiries.reference,
  kind: inquiries.kind,
  subject: inquiries.subject,
  fullName: inquiries.fullName,
  email: inquiries.email,
  phone: inquiries.phone,
  partySize: inquiries.partySize,
  status: inquiries.status,
  createdAt: inquiries.createdAt,
  assigneeId: inquiries.assignedTo,
  assigneeName: users.name,
  emailFailed: sql<boolean>`${failedEmail}`.mapWith(Boolean),
};

export type InboxRow = {
  id: string;
  reference: string;
  kind: "tour" | "service" | "custom";
  subject: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  partySize: number;
  status: InquiryStatus;
  createdAt: Date;
  assigneeId: string | null;
  assigneeName: string | null;
  emailFailed: boolean;
};

export type InboxPage = {
  rows: InboxRow[];
  total: number;
  page: number;
  pageCount: number;
  /** Số yêu cầu mỗi trạng thái, theo người phụ trách và từ khóa đang lọc. */
  counts: Record<InquiryStatus, number>;
};

/** Một trang hộp thư, mới nhất ở trên. Trang vượt quá cuối danh sách thì trả trang cuối. */
export async function listInquiries(filters: InboxQuery & { page: number }, viewerId: string): Promise<InboxPage> {
  const shared = [assigneeCondition(filters.assignee, viewerId), searchCondition(filters.query)];
  const where = and(...shared, filters.status ? eq(inquiries.status, filters.status) : undefined);

  const grouped = await db
    .select({ status: inquiries.status, n: count() })
    .from(inquiries)
    .where(and(...shared))
    .groupBy(inquiries.status);
  const counts: Record<InquiryStatus, number> = { new: 0, in_progress: 0, won: 0, cancelled: 0 };
  for (const row of grouped) counts[row.status] = row.n;

  const total = filters.status ? counts[filters.status] : Object.values(counts).reduce((a, b) => a + b, 0);
  const pageCount = Math.max(1, Math.ceil(total / INBOX_PAGE_SIZE));
  const page = Math.min(Math.max(1, filters.page), pageCount);

  const rows = await db
    .select(listColumns)
    .from(inquiries)
    .leftJoin(users, eq(users.id, inquiries.assignedTo))
    .where(where)
    .orderBy(desc(inquiries.createdAt), desc(inquiries.id))
    .limit(INBOX_PAGE_SIZE)
    .offset((page - 1) * INBOX_PAGE_SIZE);

  return { rows, total, page, pageCount, counts };
}

export const EXPORT_MAX_ROWS = 10_000;

/** Mọi yêu cầu khớp bộ lọc (không phân trang) để xuất CSV. */
export async function listInquiriesForExport(filters: InboxQuery, viewerId: string) {
  return db
    .select({
      reference: inquiries.reference,
      createdAt: inquiries.createdAt,
      status: inquiries.status,
      kind: inquiries.kind,
      subject: inquiries.subject,
      fullName: inquiries.fullName,
      email: inquiries.email,
      phone: inquiries.phone,
      partySize: inquiries.partySize,
      destination: inquiries.destination,
      departureDate: inquiries.departureDate,
      returnDate: inquiries.returnDate,
      notes: inquiries.notes,
      assigneeName: users.name,
    })
    .from(inquiries)
    .leftJoin(users, eq(users.id, inquiries.assignedTo))
    .where(
      and(
        assigneeCondition(filters.assignee, viewerId),
        searchCondition(filters.query),
        filters.status ? eq(inquiries.status, filters.status) : undefined,
      ),
    )
    .orderBy(desc(inquiries.createdAt), desc(inquiries.id))
    .limit(EXPORT_MAX_ROWS + 1);
}

/** Chi tiết một yêu cầu: lịch sử mới nhất ở trên, trạng thái email, người phụ trách. */
export async function getInquiryDetail(id: string) {
  const inquiry = await db.query.inquiries.findFirst({
    where: { id },
    with: {
      events: { orderBy: { createdAt: "desc" } },
      emails: { orderBy: { recipient: "asc" } },
      assignee: { columns: { id: true, name: true, active: true } },
      tour: { columns: { id: true, slug: true, status: true } },
      service: { columns: { id: true, slug: true, status: true } },
    },
  });
  return inquiry ?? null;
}
export type InquiryDetail = NonNullable<Awaited<ReturnType<typeof getInquiryDetail>>>;

/** Nhân viên có thể được giao: đang hoạt động và có quyền xử lý yêu cầu. */
export async function listAssignableStaff(): Promise<{ id: string; name: string }[]> {
  return db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(and(eq(users.active, true), inArray(users.role, [...INQUIRY_ROLES])))
    .orderBy(asc(users.name));
}
