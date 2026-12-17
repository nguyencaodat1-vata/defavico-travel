import { z } from "zod";
import { inquiryStatus } from "@/lib/db/schemas/inquiry.schema";
import { NOTE_MAX_LENGTH } from "@/modules/inquiries/lib/labels";
import { SEARCH_MAX_LENGTH } from "@/modules/inquiries/lib/search";

/** Schema các thao tác quản trị trên yêu cầu tư vấn (dùng chung cho form và Server Action). */
const id = z.uuid("Yêu cầu không hợp lệ. Hãy tải lại trang.");
const status = z.enum(inquiryStatus.enumValues, "Trạng thái không hợp lệ.");
const staffId = z.uuid("Nhân viên không hợp lệ.").nullable();
const note = z
  .string()
  .transform((v) => v.normalize("NFC").replace(/\r\n?/g, "\n").trim())
  .pipe(z.string().max(NOTE_MAX_LENGTH, `Ghi chú tối đa ${NOTE_MAX_LENGTH.toLocaleString("vi-VN")} ký tự.`));

const filters = {
  status: status.nullable(),
  assignee: z.enum(["mine", "unassigned"]).nullable(),
  query: z.string().max(SEARCH_MAX_LENGTH, `Từ khóa tối đa ${SEARCH_MAX_LENGTH} ký tự.`),
};

export const searchSchema = z.object({ ...filters, page: z.number().int().min(1).max(100_000) });
export type SearchInput = z.input<typeof searchSchema>;

export const exportSchema = z.object(filters);
export type ExportInput = z.input<typeof exportSchema>;

export const changeStatusSchema = z.object({ id, from: status, to: status, note });
export type ChangeStatusInput = z.input<typeof changeStatusSchema>;

export const assignSchema = z.object({ id, assigneeId: staffId, previousAssigneeId: staffId });
export type AssignInput = z.input<typeof assignSchema>;

export const addNoteSchema = z.object({ id, note: note.pipe(z.string().min(1, "Nhập nội dung ghi chú.")) });
export type AddNoteInput = z.input<typeof addNoteSchema>;

export const resendEmailSchema = z.object({ id, recipient: z.enum(["customer", "sales"]) });
export type ResendEmailInput = z.input<typeof resendEmailSchema>;

export const inquiryIdSchema = z.object({ id });
export type InquiryIdInput = z.input<typeof inquiryIdSchema>;
