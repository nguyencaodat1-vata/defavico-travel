import type { InquiryStatus } from "@/lib/db/schemas/inquiry.schema";

/**
 * Bộ lọc hộp thư yêu cầu trên URL: `?trang-thai=moi&phu-trach=cua-toi&trang=2`. Từ khóa tìm kiếm
 * (tên, email, số điện thoại) KHÔNG bao giờ lên URL: nó đi qua Server Action.
 */
export const INBOX_PAGE_SIZE = 25;

export const STATUS_PARAM = "trang-thai";
export const ASSIGNEE_PARAM = "phu-trach";
export const PAGE_PARAM = "trang";

export const STATUS_SLUGS = { new: "moi", in_progress: "dang-tu-van", won: "da-chot", cancelled: "da-huy" } as const satisfies Record<
  InquiryStatus,
  string
>;
export type StatusSlug = (typeof STATUS_SLUGS)[InquiryStatus];
export const STATUS_SLUG_VALUES = Object.values(STATUS_SLUGS) as StatusSlug[];

export const ASSIGNEE_SLUGS = ["cua-toi", "chua-giao"] as const;
export type AssigneeSlug = (typeof ASSIGNEE_SLUGS)[number];
export type AssigneeFilter = "mine" | "unassigned" | null;

export const ASSIGNEE_FILTER_LABELS: Record<AssigneeSlug, string> = { "cua-toi": "Của tôi", "chua-giao": "Chưa giao" };

export function statusFromSlug(slug: string | null | undefined): InquiryStatus | null {
  const entry = Object.entries(STATUS_SLUGS).find(([, value]) => value === slug);
  return entry ? (entry[0] as InquiryStatus) : null;
}

export function assigneeFromSlug(slug: string | null | undefined): AssigneeFilter {
  if (slug === "cua-toi") return "mine";
  if (slug === "chua-giao") return "unassigned";
  return null;
}

export function assigneeSlug(filter: AssigneeFilter): AssigneeSlug | null {
  if (filter === "mine") return "cua-toi";
  if (filter === "unassigned") return "chua-giao";
  return null;
}

export type InboxFilters = { status: InquiryStatus | null; assignee: AssigneeFilter; page: number };

/** Đọc bộ lọc từ `searchParams`; giá trị lạ bị bỏ, trang ngoài khoảng về 1. */
export function parseInboxParams(params: Record<string, string | string[] | undefined>): InboxFilters {
  const one = (key: string) => (typeof params[key] === "string" ? (params[key] as string).trim() : "");
  const rawPage = one(PAGE_PARAM);
  const page = /^\d{1,5}$/.test(rawPage) ? Number(rawPage) : 1;
  return {
    status: statusFromSlug(one(STATUS_PARAM)),
    assignee: assigneeFromSlug(one(ASSIGNEE_PARAM)),
    page: page >= 1 ? page : 1,
  };
}

/** Đường dẫn hộp thư với bộ lọc (bỏ tham số mặc định). */
export function inboxHref(filters: InboxFilters): string {
  const query = new URLSearchParams();
  if (filters.status) query.set(STATUS_PARAM, STATUS_SLUGS[filters.status]);
  const assignee = assigneeSlug(filters.assignee);
  if (assignee) query.set(ASSIGNEE_PARAM, assignee);
  if (filters.page > 1) query.set(PAGE_PARAM, String(filters.page));
  const search = query.toString();
  return search ? `/admin/yeu-cau?${search}` : "/admin/yeu-cau";
}
