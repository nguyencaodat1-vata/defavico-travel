"use server";

import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { after } from "next/server";
import { type ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schemas/auth.schema";
import { emailOutbox, inquiries, inquiryEvents } from "@/lib/db/schemas/inquiry.schema";
import { formatDateTime } from "@/modules/audit/lib/format";
import { writeAudit } from "@/modules/audit/lib/write";
import { authorize, FORBIDDEN_MESSAGE, type Viewer } from "@/modules/auth/lib/session";
import { canManageInquiryData, INQUIRY_ROLES } from "@/modules/inquiries/lib/access";
import { toCsv } from "@/modules/inquiries/lib/csv";
import { formatIsoDate, parisToday } from "@/modules/inquiries/lib/dates";
import { logSafely } from "@/modules/inquiries/lib/errors";
import { ASSIGNEE_FILTER_LABELS, assigneeSlug } from "@/modules/inquiries/lib/inbox-params";
import { deliverInquiryEmails } from "@/modules/inquiries/lib/outbox";
import { EMAIL_RECIPIENT_LABELS } from "@/modules/inquiries/lib/labels";
import { INQUIRY_KIND_LABELS, INQUIRY_STATUS_LABELS } from "@/modules/inquiries/lib/status";
import {
  type AddNoteInput,
  addNoteSchema,
  type AssignInput,
  assignSchema,
  type ChangeStatusInput,
  changeStatusSchema,
  type ExportInput,
  exportSchema,
  type InquiryIdInput,
  inquiryIdSchema,
  type ResendEmailInput,
  resendEmailSchema,
  type SearchInput,
  searchSchema,
} from "@/modules/inquiries/schemas/manage";
import { CONFLICT_MESSAGE } from "@/modules/site-content/lib/concurrency";
import { EXPORT_MAX_ROWS, type InboxPage, listInquiries, listInquiriesForExport } from "@/modules/inquiries/queries/admin";

/**
 * Thao tác của nhân viên trên yêu cầu tư vấn. Mỗi action: `authorize("inquiries")` → Zod →
 * transaction (ghi + nhật ký) → `refresh()`. Nhật ký chỉ ghi mã yêu cầu, không ghi dữ liệu khách.
 */

const NOT_FOUND = "Không tìm thấy yêu cầu. Có thể yêu cầu đã bị xóa.";
const SYSTEM_ERROR = "Chưa lưu được do lỗi hệ thống. Hãy thử lại.";

/** Chạy phần ghi; lỗi bất ngờ chỉ được log tên và mã (thông điệp lỗi Drizzle chứa dữ liệu khách). */
async function guarded<T>(scope: string, work: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await work();
  } catch (error) {
    logSafely(scope, error);
    return fail(SYSTEM_ERROR);
  }
}

async function adminViewer(): Promise<Viewer | null> {
  const viewer = await authorize("inquiries");
  return viewer && canManageInquiryData(viewer.role) ? viewer : null;
}

/** Tìm và lọc hộp thư. Từ khóa đi trong thân request, không lên URL. */
export async function searchInquiries(input: SearchInput): Promise<ActionResult<InboxPage>> {
  const viewer = await authorize("inquiries");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = searchSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  return guarded("tìm yêu cầu", async () => ok(await listInquiries(parsed.data, viewer.id)));
}

export async function changeInquiryStatus(input: ChangeStatusInput): Promise<ActionResult> {
  const viewer = await authorize("inquiries");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = changeStatusSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, from, to, note } = parsed.data;
  if (from === to) return fail("Hãy chọn trạng thái khác trạng thái hiện tại.", { to: "Hãy chọn trạng thái khác trạng thái hiện tại." });

  const result = await guarded("đổi trạng thái", () =>
    db.transaction(async (tx): Promise<ActionResult> => {
      const [row] = await tx
        .update(inquiries)
        .set({ status: to, updatedAt: sql`now()` })
        .where(and(eq(inquiries.id, id), eq(inquiries.status, from)))
        .returning({ reference: inquiries.reference });
      if (!row) {
        const [still] = await tx.select({ id: inquiries.id }).from(inquiries).where(eq(inquiries.id, id)).limit(1);
        return fail(still ? CONFLICT_MESSAGE : NOT_FOUND);
      }
      await tx.insert(inquiryEvents).values({
        inquiryId: id,
        type: "status",
        fromStatus: from,
        toStatus: to,
        note,
        authorId: viewer.id,
        authorName: viewer.name,
      });
      await writeAudit(tx, viewer, {
        action: "inquiry.status",
        entityType: "inquiry",
        entityId: id,
        summary: `Đổi trạng thái yêu cầu ${row.reference}: ${INQUIRY_STATUS_LABELS[from]} → ${INQUIRY_STATUS_LABELS[to]}`,
      });
      return ok(undefined, `Đã chuyển yêu cầu sang "${INQUIRY_STATUS_LABELS[to]}".`);
    }),
  );
  if (result.ok) refresh();
  return result;
}

export async function assignInquiry(input: AssignInput): Promise<ActionResult> {
  const viewer = await authorize("inquiries");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = assignSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, assigneeId, previousAssigneeId } = parsed.data;
  if (assigneeId === previousAssigneeId) return fail("Người phụ trách không thay đổi.");

  const result = await guarded("giao yêu cầu", () =>
    db.transaction(async (tx): Promise<ActionResult> => {
      let assignee: { id: string; name: string } | null = null;
      if (assigneeId) {
        const [found] = await tx
          .select({ id: users.id, name: users.name })
          .from(users)
          .where(and(eq(users.id, assigneeId), eq(users.active, true), inArray(users.role, [...INQUIRY_ROLES])))
          .limit(1);
        if (!found) return fail("Nhân viên này không còn được giao xử lý yêu cầu. Hãy tải lại trang.");
        assignee = found;
      }
      const [row] = await tx
        .update(inquiries)
        .set({ assignedTo: assigneeId, updatedAt: sql`now()` })
        .where(
          and(
            eq(inquiries.id, id),
            previousAssigneeId ? eq(inquiries.assignedTo, previousAssigneeId) : isNull(inquiries.assignedTo),
          ),
        )
        .returning({ reference: inquiries.reference });
      if (!row) {
        const [still] = await tx.select({ id: inquiries.id }).from(inquiries).where(eq(inquiries.id, id)).limit(1);
        return fail(still ? CONFLICT_MESSAGE : NOT_FOUND);
      }
      const note = assignee ? `Giao cho ${assignee.name}` : "Bỏ người phụ trách";
      await tx.insert(inquiryEvents).values({ inquiryId: id, type: "assignment", note, authorId: viewer.id, authorName: viewer.name });
      await writeAudit(tx, viewer, {
        action: "inquiry.assign",
        entityType: "inquiry",
        entityId: id,
        summary: assignee ? `Giao yêu cầu ${row.reference} cho ${assignee.name}` : `Bỏ người phụ trách của yêu cầu ${row.reference}`,
      });
      return ok(undefined, assignee ? `Đã giao cho ${assignee.name}.` : "Đã bỏ người phụ trách.");
    }),
  );
  if (result.ok) refresh();
  return result;
}

export async function addInquiryNote(input: AddNoteInput): Promise<ActionResult> {
  const viewer = await authorize("inquiries");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = addNoteSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, note } = parsed.data;

  const result = await guarded("thêm ghi chú", () =>
    db.transaction(async (tx): Promise<ActionResult> => {
      const [row] = await tx.select({ reference: inquiries.reference }).from(inquiries).where(eq(inquiries.id, id)).limit(1);
      if (!row) return fail(NOT_FOUND);
      await tx.insert(inquiryEvents).values({ inquiryId: id, type: "note", note, authorId: viewer.id, authorName: viewer.name });
      await writeAudit(tx, viewer, {
        action: "inquiry.note",
        entityType: "inquiry",
        entityId: id,
        summary: `Thêm ghi chú vào yêu cầu ${row.reference}`,
      });
      return ok(undefined, "Đã thêm ghi chú.");
    }),
  );
  if (result.ok) refresh();
  return result;
}

/**
 * Xếp lại một email: thay dòng cũ bằng dòng mới (id mới = khóa chống trùng mới, nên email đã gửi
 * vẫn được gửi thêm một lần), rồi gửi ngay sau khi trả lời.
 */
export async function resendInquiryEmail(input: ResendEmailInput): Promise<ActionResult> {
  const viewer = await authorize("inquiries");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = resendEmailSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, recipient } = parsed.data;

  const result = await guarded("gửi lại email", () =>
    db.transaction(async (tx): Promise<ActionResult> => {
      const [row] = await tx
        .select({ reference: inquiries.reference, email: inquiries.email })
        .from(inquiries)
        .where(eq(inquiries.id, id))
        .for("update")
        .limit(1);
      if (!row) return fail(NOT_FOUND);
      if (recipient === "customer" && !row.email) return fail("Khách không để lại email.");
      const [current] = await tx
        .select({ state: emailOutbox.state })
        .from(emailOutbox)
        .where(and(eq(emailOutbox.inquiryId, id), eq(emailOutbox.recipient, recipient)))
        .limit(1);
      if (current?.state === "pending") return fail("Email này đang chờ gửi. Hãy tải lại trang sau ít phút.");
      await tx.delete(emailOutbox).where(and(eq(emailOutbox.inquiryId, id), eq(emailOutbox.recipient, recipient)));
      await tx.insert(emailOutbox).values({ inquiryId: id, recipient });
      await writeAudit(tx, viewer, {
        action: "inquiry.email_resend",
        entityType: "inquiry",
        entityId: id,
        summary: `Gửi lại ${EMAIL_RECIPIENT_LABELS[recipient].toLocaleLowerCase("vi")} của yêu cầu ${row.reference}`,
      });
      return ok(undefined, "Đã xếp email vào hàng gửi.");
    }),
  );
  if (result.ok) {
    after(() => deliverInquiryEmails(id).catch((error: unknown) => logSafely("gửi lại email", error)));
    refresh();
  }
  return result;
}

/** Xóa hẳn một yêu cầu (khách yêu cầu xóa dữ liệu). Chỉ quản trị viên; nhật ký chỉ ghi mã. */
export async function deleteInquiry(input: InquiryIdInput): Promise<ActionResult> {
  const viewer = await adminViewer();
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = inquiryIdSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id } = parsed.data;

  return guarded("xóa yêu cầu", () =>
    db.transaction(async (tx): Promise<ActionResult> => {
      const [row] = await tx.delete(inquiries).where(eq(inquiries.id, id)).returning({ reference: inquiries.reference });
      if (!row) return fail(NOT_FOUND);
      await writeAudit(tx, viewer, {
        action: "inquiry.delete",
        entityType: "inquiry",
        entityId: id,
        summary: `Xóa yêu cầu ${row.reference} theo yêu cầu xóa dữ liệu`,
      });
      return ok(undefined, `Đã xóa yêu cầu ${row.reference}.`);
    }),
  );
}

const CSV_HEADER = [
  "Mã yêu cầu",
  "Ngày nhận",
  "Trạng thái",
  "Loại",
  "Chủ đề",
  "Họ và tên",
  "Email",
  "Số điện thoại",
  "Số khách",
  "Điểm đến",
  "Ngày đi",
  "Ngày về",
  "Ghi chú",
  "Người phụ trách",
];

/** Xuất CSV đúng bộ lọc đang xem (kể cả từ khóa). Chỉ quản trị viên; có ghi nhật ký, không ghi từ khóa. */
export async function exportInquiriesCsv(input: ExportInput): Promise<ActionResult<{ fileName: string; csv: string; count: number }>> {
  const viewer = await adminViewer();
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = exportSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const filters = parsed.data;

  return guarded("xuất CSV", async () => {
    const rows = await listInquiriesForExport(filters, viewer.id);
    if (rows.length > EXPORT_MAX_ROWS) {
      return fail(`Có hơn ${EXPORT_MAX_ROWS.toLocaleString("vi-VN")} yêu cầu khớp bộ lọc. Hãy thu hẹp bộ lọc rồi xuất lại.`);
    }
    const csv = toCsv([
      CSV_HEADER,
      ...rows.map((r) => [
        r.reference,
        formatDateTime(r.createdAt),
        INQUIRY_STATUS_LABELS[r.status],
        INQUIRY_KIND_LABELS[r.kind],
        r.subject,
        r.fullName,
        r.email,
        r.phone,
        r.partySize,
        r.destination,
        r.departureDate ? formatIsoDate(r.departureDate) : "",
        r.returnDate ? formatIsoDate(r.returnDate) : "",
        r.notes,
        r.assigneeName,
      ]),
    ]);
    const scope = [
      filters.status ? INQUIRY_STATUS_LABELS[filters.status] : null,
      filters.assignee ? ASSIGNEE_FILTER_LABELS[assigneeSlug(filters.assignee)!] : null,
      filters.query.trim() ? "có từ khóa tìm kiếm" : null,
    ].filter(Boolean);
    await writeAudit(db, viewer, {
      action: "inquiry.export",
      entityType: "inquiry",
      entityId: "csv",
      summary: `Xuất CSV ${rows.length.toLocaleString("vi-VN")} yêu cầu${scope.length ? ` (${scope.join(", ")})` : ""}`,
    });
    return ok({ fileName: `yeu-cau-tu-van-${parisToday()}.csv`, csv, count: rows.length });
  });
}
