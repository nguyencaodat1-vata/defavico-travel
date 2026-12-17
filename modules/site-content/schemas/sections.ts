import { z } from "zod";

/**
 * Nội dung chung của website, mỗi khu vực một schema. Dùng cho cả form quản trị, Server Action và
 * lúc đọc từ DB. Tiêu đề có thể xuống dòng: dòng thứ hai hiển thị nghiêng màu vàng đồng.
 */
const line = (max = 160) => z.string().trim().max(max, `Tối đa ${max} ký tự`);
const required = (max = 160) => line(max).min(1, "Không được để trống");

/** Liên kết an toàn: đường dẫn nội bộ, hoặc `https:`, `mailto:`, `tel:`. */
export const safeLink = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^\/(?![/\\])[^\s\\]*$/.test(v) || /^https:\/\/[^\s\\]+$/.test(v) || /^(mailto|tel):[^\s]+$/.test(v), {
    message: "Dùng đường dẫn bắt đầu bằng / hoặc địa chỉ https://",
  });

/** Ảnh: đường dẫn nội bộ hoặc `https:`. */
export const imageUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^\/(?![/\\])[^\s\\]+$/.test(v) || /^https:\/\/[^\s\\]+$/.test(v), { message: "Ảnh không hợp lệ" });

const link = z.object({ label: required(80), url: safeLink });
const pageIntro = { eyebrow: line(), title: required(), description: line(600), image: imageUrl, imageAlt: line() };
const legalPage = z.object({
  title: required(),
  /** Markdown giới hạn như bài viết. */
  body: z.string().max(40_000),
  /** Chưa bật thì trang trả 404 và không có liên kết ở chân trang. */
  published: z.boolean(),
});

export const SECTION_SCHEMAS = {
  header: z.object({
    menu: z.array(link.extend({ submenu: z.enum(["none", "tours", "services"]) })).max(8),
    ctaLabel: required(40),
    ctaUrl: safeLink,
  }),
  footer: z.object({
    tagline: line(300),
    exploreTitle: required(60),
    exploreLinks: z.array(link).max(10),
    companyTitle: required(60),
    companyLinks: z.array(link).max(10),
    contactTitle: required(60),
    location: line(),
  }),
  home: z.object({
    eyebrow: line(),
    title: required(),
    description: line(600),
    slides: z.array(z.object({ image: imageUrl.min(1, "Chọn ảnh"), alt: line(), location: line() })).min(1).max(6),
    featuredVisible: z.boolean(),
    featuredTitle: required(),
    stylesVisible: z.boolean(),
    stylesTitle: required(),
    styles: z.array(z.object({ label: required(80), description: line(200), url: safeLink })).max(8),
    journalVisible: z.boolean(),
    journalTitle: required(),
  }),
  invitation: z.object({ eyebrow: line(), title: required(), ctaLabel: required(60), ctaUrl: safeLink }),
  tours: z.object({ eyebrow: line(), title: required(), description: line(600) }),
  services: z.object(pageIntro).extend({ listTitle: required() }),
  journal: z.object({ eyebrow: line(), title: required(), description: line(600) }),
  about: z.object(pageIntro).extend({ body: line(6000), ctaLabel: required(60), ctaUrl: safeLink, imageCredits: line(1000) }),
  partners: z.object(pageIntro).extend({ ctaLabel: required(60), ctaUrl: safeLink }),
  contact: z.object({
    eyebrow: line(),
    title: required(),
    description: line(600),
    officeLabel: required(80),
    address: required(300),
    email: z.email("Email không hợp lệ"),
    phone: required(40),
    /** Số gọi được, dạng quốc tế `+33156309316`. */
    tel: z.string().trim().regex(/^\+[0-9]{8,15}$/, "Dạng quốc tế, ví dụ +33156309316"),
    /** Link Zalo/WhatsApp; bỏ trống thì không hiển thị nút. */
    zaloUrl: safeLink,
    whatsappUrl: safeLink,
  }),
  consultation: z.object({ ...pageIntro, asideTitle: line(), asideDescription: line(600) }),
  seo: z.object({ title: required(70), description: required(200), image: imageUrl }),
  legalNotice: legalPage,
  privacy: legalPage,
  terms: legalPage,
} as const;

export type SectionKey = keyof typeof SECTION_SCHEMAS;
export type SectionData<K extends SectionKey> = z.infer<(typeof SECTION_SCHEMAS)[K]>;
export type SiteContent = { [K in SectionKey]: SectionData<K> };

export const SECTION_KEYS = Object.keys(SECTION_SCHEMAS) as SectionKey[];

export const SECTION_LABELS: Record<SectionKey, string> = {
  header: "Đầu trang",
  footer: "Chân trang",
  home: "Trang chủ",
  invitation: "Lời mời tư vấn",
  tours: "Trang danh sách tour",
  services: "Trang dịch vụ",
  journal: "Trang cẩm nang",
  about: "Trang giới thiệu",
  partners: "Trang đối tác",
  contact: "Thông tin liên hệ",
  consultation: "Trang gửi yêu cầu",
  seo: "Hiển thị trên Google",
  legalNotice: "Thông tin pháp lý",
  privacy: "Chính sách bảo mật",
  terms: "Điều khoản đặt tour",
};
