import { z } from "zod";
import type { PublishStatus, TourCategory } from "@/lib/db/schemas/catalog.schema";
import { slugify } from "@/lib/text/slug";
import { imageUrl, safeLink } from "@/modules/site-content/schemas/sections";
import { TOUR_CATEGORIES } from "@/modules/tours/lib/categories";

/**
 * Dữ liệu form sửa tour: một schema dùng cho Server Action (tạo và cập nhật). Trình duyệt gửi đúng
 * dạng `TourFormValues`; schema làm sạch (cắt khoảng trắng, bỏ dòng trống) và trả dạng ghi DB.
 */

export const PRICE_MODES = ["on_request", "from"] as const;
export const CURRENCIES = ["EUR", "USD", "VND"] as const;
export const IMAGE_KINDS = ["photo", "map"] as const;
export const DEPARTURE_STATUSES = ["open", "full", "cancelled"] as const;
export const PUBLISH_STATUSES = ["draft", "published"] as const satisfies readonly PublishStatus[];

export type PriceMode = (typeof PRICE_MODES)[number];
export type Currency = (typeof CURRENCIES)[number];
export type ImageKind = (typeof IMAGE_KINDS)[number];
export type DepartureStatus = (typeof DEPARTURE_STATUSES)[number];

export const PRICE_MODE_LABELS: Record<PriceMode, string> = { on_request: "Báo giá theo yêu cầu", from: "Giá từ (mỗi khách)" };
export const CURRENCY_LABELS: Record<Currency, string> = { EUR: "EUR (€)", USD: "USD ($)", VND: "VND (₫)" };
export const IMAGE_KIND_LABELS: Record<ImageKind, string> = { photo: "Ảnh", map: "Bản đồ" };
export const DEPARTURE_STATUS_LABELS: Record<DepartureStatus, string> = { open: "Còn chỗ", full: "Hết chỗ", cancelled: "Đã hủy" };

/** Đường dẫn tour trên website: chữ thường không dấu, số, gạch nối. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SLUG_MAX_LENGTH = 120;
const CODE_PATTERN = /^(?:[A-Za-z0-9][A-Za-z0-9._-]*)?$/;
const ACTIVITY_SEPARATOR = " · ";
const MAX_PRICE = 1_000_000_000;

const text = (max: number) => z.string().trim().max(max, `Tối đa ${max} ký tự`);
const requiredText = (max: number, message: string) => text(max).min(1, message);
const lines = (maxItems: number, maxLength: number) =>
  z
    .array(z.string().trim().max(maxLength, `Mỗi dòng tối đa ${maxLength} ký tự`))
    .max(maxItems, `Tối đa ${maxItems} dòng`)
    .transform((items) => items.filter(Boolean));

/** Hoạt động trong ngày lưu nối bằng ` · `; form hiển thị mỗi hoạt động một dòng. */
export function activitiesToLines(activities: string): string {
  return activities
    .split(/\s+·\s+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .join("\n");
}

export function linesToActivities(value: string): string {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean)
    .join(ACTIVITY_SEPARATOR);
}

/** Slug cho bản sao: `abc-ban-sao`, rồi `abc-ban-sao-2`, … không trùng slug đã có. */
export function copySlug(slug: string, taken: ReadonlySet<string>): string {
  const suffix = "-ban-sao";
  const base = slug.slice(0, SLUG_MAX_LENGTH - suffix.length - 4).replace(/-+$/, "");
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? `${base}${suffix}` : `${base}${suffix}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

/** Slug gợi ý từ tên tour. */
export function slugFromName(name: string): string {
  return slugify(name).slice(0, SLUG_MAX_LENGTH).replace(/-+$/, "");
}

const departureSchema = z.object({
  departsOn: z.iso.date({ error: "Chọn ngày khởi hành" }),
  status: z.enum(DEPARTURE_STATUSES, { error: "Chọn tình trạng" }),
  note: text(200),
});

const daySchema = z.object({
  title: requiredText(200, "Nhập tiêu đề ngày"),
  /** Mỗi dòng một hoạt động. */
  activities: z.string().max(6000, "Tối đa 6000 ký tự").transform(linesToActivities),
  image: imageUrl,
});

const galleryImageSchema = z.object({
  url: imageUrl.min(1, "Chọn ảnh hoặc xóa dòng này"),
  caption: text(300),
  kind: z.enum(IMAGE_KINDS, { error: "Chọn loại ảnh" }),
});

/** Liên kết catalogue PDF: đường dẫn nội bộ hoặc `https://`. */
const catalogueLink = safeLink.refine((v) => v === "" || v.startsWith("/") || v.startsWith("https://"), {
  message: "Dùng đường dẫn bắt đầu bằng / hoặc địa chỉ https://",
});

export const tourFormSchema = z
  .object({
    name: requiredText(200, "Nhập tên tour"),
    slug: z
      .string()
      .trim()
      .min(1, "Nhập đường dẫn")
      .max(SLUG_MAX_LENGTH, `Tối đa ${SLUG_MAX_LENGTH} ký tự`)
      .regex(SLUG_PATTERN, "Chỉ dùng chữ thường không dấu, số và dấu gạch nối, ví dụ phap-thuy-si-y"),
    code: text(40)
      .regex(CODE_PATTERN, "Chỉ dùng chữ, số, dấu chấm hoặc gạch nối, không có khoảng trắng")
      .transform((v) => v || null),
    category: z.enum(TOUR_CATEGORIES as [TourCategory, ...TourCategory[]], { error: "Chọn dòng tour" }),
    durationDays: z
      .number({ error: "Nhập số ngày" })
      .int("Số ngày phải là số nguyên")
      .min(1, "Ít nhất 1 ngày")
      .max(60, "Tối đa 60 ngày"),
    nights: z
      .number({ error: "Số đêm không hợp lệ" })
      .int("Số đêm phải là số nguyên")
      .min(0, "Số đêm không được âm")
      .max(60, "Tối đa 60 đêm")
      .nullable(),
    destinations: lines(30, 80),
    route: text(300),
    subtitle: text(300),
    summary: text(600),
    introduction: text(10_000),
    closing: text(1000),
    priceMode: z.enum(PRICE_MODES, { error: "Chọn cách hiển thị giá" }),
    priceFrom: z
      .number({ error: "Giá không hợp lệ" })
      .positive("Giá phải lớn hơn 0")
      .max(MAX_PRICE, "Giá quá lớn")
      .transform((v) => Math.round(v * 100) / 100)
      .nullable(),
    currency: z.enum(CURRENCIES, { error: "Chọn đơn vị tiền" }).nullable(),
    inclusions: lines(60, 300),
    exclusions: lines(60, 300),
    terms: text(10_000),
    hotels: lines(40, 200),
    departures: z.array(departureSchema).max(100, "Tối đa 100 ngày khởi hành"),
    days: z.array(daySchema).max(60, "Tối đa 60 ngày"),
    coverImage: imageUrl,
    coverAlt: text(200),
    images: z.array(galleryImageSchema).max(40, "Tối đa 40 ảnh"),
    status: z.enum(PUBLISH_STATUSES, { error: "Chọn trạng thái" }),
    featured: z.boolean(),
    seoTitle: text(70),
    seoDescription: text(200),
    catalogueUrl: catalogueLink.transform((v) => v || null),
  })
  .superRefine((tour, ctx) => {
    if (tour.priceMode === "from") {
      if (tour.priceFrom === null) ctx.addIssue({ code: "custom", path: ["priceFrom"], message: "Nhập giá từ mỗi khách" });
      if (tour.currency === null) ctx.addIssue({ code: "custom", path: ["currency"], message: "Chọn đơn vị tiền" });
    }
    if (tour.nights !== null && tour.nights > tour.durationDays) {
      ctx.addIssue({ code: "custom", path: ["nights"], message: "Số đêm không được nhiều hơn số ngày" });
    }
    const seen = new Set<string>();
    tour.departures.forEach((departure, i) => {
      if (seen.has(departure.departsOn)) {
        ctx.addIssue({ code: "custom", path: ["departures", i, "departsOn"], message: "Ngày này đã có trong danh sách" });
      }
      seen.add(departure.departsOn);
    });
  })
  .transform((tour) =>
    // Báo giá theo yêu cầu thì không lưu số tiền, để trang khách và bảng kiểm tra hiểu giống nhau.
    tour.priceMode === "from" ? tour : { ...tour, priceFrom: null, currency: null },
  );

/** Dữ liệu form như trình duyệt gửi lên. */
export type TourFormValues = z.input<typeof tourFormSchema>;
/** Dữ liệu đã làm sạch để ghi DB. */
export type TourFormData = z.output<typeof tourFormSchema>;

export const createTourSchema = z.object({ tour: tourFormSchema });

export const updateTourSchema = z.object({
  id: z.uuid("Tour không hợp lệ."),
  /** Mốc `updated_at` đã đọc, ISO; khác với DB nghĩa là có người vừa sửa. */
  updatedAt: z.iso.datetime({ error: "Thiếu mốc thời gian. Hãy tải lại trang." }),
  tour: tourFormSchema,
});

export const tourIdSchema = z.object({ id: z.uuid("Tour không hợp lệ.") });

export const tourStatusSchema = z.object({
  id: z.uuid("Tour không hợp lệ."),
  status: z.enum(PUBLISH_STATUSES),
});

export const moveTourSchema = z.object({
  id: z.uuid("Tour không hợp lệ."),
  direction: z.enum(["up", "down"]),
});

/** Form trống cho tour mới. */
export function emptyTourForm(): TourFormValues {
  return {
    name: "",
    slug: "",
    code: "",
    category: "package",
    durationDays: 1,
    nights: null,
    destinations: [],
    route: "",
    subtitle: "",
    summary: "",
    introduction: "",
    closing: "",
    priceMode: "on_request",
    priceFrom: null,
    currency: null,
    inclusions: [],
    exclusions: [],
    terms: "",
    hotels: [],
    departures: [],
    days: [],
    coverImage: "",
    coverAlt: "",
    images: [],
    status: "draft",
    featured: false,
    seoTitle: "",
    seoDescription: "",
    catalogueUrl: "",
  };
}
