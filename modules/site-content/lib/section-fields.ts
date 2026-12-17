import type { SectionKey } from "@/modules/site-content/schemas/sections";

/**
 * Mô tả form sửa từng khu vực: ô nào, nhãn gì, gợi ý gì. Tên ô phải khớp khóa trong
 * `SECTION_SCHEMAS`; `section-fields.test.ts` kiểm hai bên luôn khớp nhau.
 */
type Option = { value: string; label: string };
type Common = { name: string; label: string; hint?: string };

export type LeafField =
  | (Common & { kind: "text" | "link" | "image" | "switch" | "email" | "tel" })
  | (Common & { kind: "textarea" | "markdown"; rows?: number })
  /** Tiêu đề có thể xuống dòng; dòng thứ hai hiển thị nghiêng. */
  | (Common & { kind: "title" })
  | (Common & { kind: "select"; options: readonly Option[] });

export type ListField = Common & {
  kind: "list";
  itemLabel: string;
  addLabel: string;
  min?: number;
  max: number;
  fields: LeafField[];
};
export type FieldDef = LeafField | ListField;
export type FieldGroup = { title?: string; description?: string; fields: FieldDef[] };

export const TITLE_HINT = "Muốn dòng thứ hai hiển thị nghiêng, màu vàng đồng: bấm Enter để xuống dòng.";
const LINK_HINT = "Đường dẫn trong website (ví dụ /tours) hoặc địa chỉ bắt đầu bằng https://.";

const text = (name: string, label: string, hint?: string): LeafField => ({ kind: "text", name, label, hint });
const area = (name: string, label: string, hint?: string, rows = 3): LeafField => ({ kind: "textarea", name, label, hint, rows });
const title = (name = "title", label = "Tiêu đề"): LeafField => ({ kind: "title", name, label, hint: TITLE_HINT });
const plainTitle = (name: string, label: string): LeafField => text(name, label);
const link = (name: string, label: string, hint = LINK_HINT): LeafField => ({ kind: "link", name, label, hint });
const image = (name: string, label: string, hint?: string): LeafField => ({ kind: "image", name, label, hint });
const toggle = (name: string, label: string, hint?: string): LeafField => ({ kind: "switch", name, label, hint });
const eyebrow = (hint = "Dòng chữ nhỏ phía trên tiêu đề."): LeafField => text("eyebrow", "Dòng nhỏ phía trên", hint);

const intro = (): FieldDef[] => [
  eyebrow(),
  title(),
  area("description", "Mô tả"),
  image("image", "Ảnh đầu trang"),
  text("imageAlt", "Mô tả ảnh", "Một câu mô tả điều nhìn thấy trong ảnh."),
];

const linkList = (name: string, label: string, itemLabel: string): ListField => ({
  kind: "list", name, label, itemLabel, addLabel: "Thêm liên kết", max: 10, fields: [text("label", "Chữ hiển thị"), link("url", "Liên kết")],
});

const legal = (): FieldGroup[] => [
  { fields: [plainTitle("title", "Tiêu đề trang")] },
  {
    title: "Nội dung",
    fields: [{ kind: "markdown", name: "body", label: "Nội dung", rows: 24, hint: "Điền hết các đoạn [CẦN BỔ SUNG ...] bằng thông tin thật rồi mới bật hiển thị." }],
  },
  {
    title: "Hiển thị",
    fields: [toggle("published", "Hiển thị trang này trên website", "Khi tắt, trang trả lỗi 404 và không có liên kết ở chân trang. Không bật được khi nội dung còn đoạn [CẦN BỔ SUNG ...].")],
  },
];

export const SECTION_FORMS: Record<SectionKey, FieldGroup[]> = {
  header: [
    {
      title: "Menu",
      fields: [
        {
          kind: "list", name: "menu", label: "Các mục menu", itemLabel: "Mục menu", addLabel: "Thêm mục menu", max: 8,
          fields: [
            text("label", "Chữ hiển thị"),
            link("url", "Liên kết"),
            {
              kind: "select", name: "submenu", label: "Menu con",
              options: [{ value: "none", label: "Không có" }, { value: "tours", label: "Danh sách tour" }, { value: "services", label: "Danh sách dịch vụ" }],
            },
          ],
        },
      ],
    },
    { title: "Nút nổi bật", fields: [text("ctaLabel", "Chữ trên nút"), link("ctaUrl", "Liên kết của nút")] },
  ],
  footer: [
    { fields: [area("tagline", "Câu giới thiệu")] },
    { title: "Cột khám phá", fields: [text("exploreTitle", "Tiêu đề cột"), linkList("exploreLinks", "Liên kết", "Liên kết")] },
    { title: "Cột công ty", fields: [text("companyTitle", "Tiêu đề cột"), linkList("companyLinks", "Liên kết", "Liên kết")] },
    { title: "Cột liên hệ", fields: [text("contactTitle", "Tiêu đề cột"), text("location", "Địa điểm", "Dòng chữ ở cuối chân trang.")] },
  ],
  home: [
    { title: "Đầu trang chủ", fields: [eyebrow(), title(), area("description", "Mô tả")] },
    {
      title: "Ảnh nền chuyển động",
      description: "Các ảnh lớn lần lượt hiện ở đầu trang chủ.",
      fields: [{
        kind: "list", name: "slides", label: "Ảnh", itemLabel: "Ảnh", addLabel: "Thêm ảnh", min: 1, max: 6,
        fields: [image("image", "Ảnh"), text("alt", "Mô tả ảnh"), text("location", "Địa điểm", "Chữ nhỏ ghi nơi chụp.")],
      }],
    },
    {
      title: "Tour nổi bật",
      fields: [toggle("featuredVisible", "Hiển thị khu này"), title("featuredTitle")],
    },
    {
      title: "Phong cách chuyến đi",
      fields: [
        toggle("stylesVisible", "Hiển thị khu này"),
        title("stylesTitle"),
        {
          kind: "list", name: "styles", label: "Các phong cách", itemLabel: "Phong cách", addLabel: "Thêm phong cách", max: 8,
          fields: [text("label", "Tên"), text("description", "Mô tả ngắn"), link("url", "Liên kết")],
        },
      ],
    },
    {
      title: "Cẩm nang",
      fields: [toggle("journalVisible", "Hiển thị khu này"), title("journalTitle")],
    },
  ],
  invitation: [{ fields: [eyebrow(), title(), text("ctaLabel", "Chữ trên nút"), link("ctaUrl", "Liên kết của nút")] }],
  tours: [{ fields: [eyebrow(), title(), area("description", "Mô tả")] }],
  services: [{ fields: [...intro(), text("listTitle", "Tiêu đề danh sách dịch vụ")] }],
  journal: [{ fields: [eyebrow(), title(), area("description", "Mô tả")] }],
  about: [
    { title: "Đầu trang", fields: intro() },
    {
      title: "Nội dung",
      fields: [
        { kind: "markdown", name: "body", label: "Nội dung giới thiệu", rows: 14, hint: "Viết bằng định dạng đơn giản: ## cho tiêu đề, - cho danh sách." },
        text("ctaLabel", "Chữ trên nút"),
        link("ctaUrl", "Liên kết của nút"),
        { kind: "markdown", name: "imageCredits", label: "Ghi công ảnh", rows: 6, hint: "Hiện nhỏ ở cuối trang. Để trống nếu không có." },
      ],
    },
  ],
  partners: [{ fields: [...intro(), text("ctaLabel", "Chữ trên nút"), link("ctaUrl", "Liên kết của nút")] }],
  contact: [
    { title: "Đầu trang", fields: [eyebrow(), title(), area("description", "Mô tả")] },
    {
      title: "Văn phòng",
      fields: [
        text("officeLabel", "Tên văn phòng"),
        area("address", "Địa chỉ", undefined, 2),
        { kind: "email", name: "email", label: "Email" },
        text("phone", "Số điện thoại hiển thị", "Cách viết như trên danh thiếp."),
        { kind: "tel", name: "tel", label: "Số điện thoại để gọi", hint: "Dạng quốc tế, ví dụ +33156309316." },
      ],
    },
    {
      title: "Nhắn tin",
      description: "Bỏ trống thì nút tương ứng không hiện.",
      fields: [link("zaloUrl", "Liên kết Zalo"), link("whatsappUrl", "Liên kết WhatsApp")],
    },
  ],
  consultation: [
    { title: "Đầu trang", fields: intro() },
    { title: "Khung bên cạnh form", fields: [text("asideTitle", "Tiêu đề"), area("asideDescription", "Mô tả")] },
  ],
  seo: [
    {
      description: "Cách website hiện trên kết quả Google và khi chia sẻ liên kết. Các trang không có thông tin riêng sẽ dùng phần này.",
      fields: [text("title", "Tiêu đề", "Tối đa 70 ký tự."), area("description", "Mô tả", "Tối đa 200 ký tự."), image("image", "Ảnh chia sẻ")],
    },
  ],
  legalNotice: legal(),
  privacy: legal(),
  terms: legal(),
};

/** Địa chỉ trang khách tương ứng, để xem lại sau khi lưu. */
export const SECTION_PUBLIC_PATHS: Record<SectionKey, string> = {
  header: "/",
  footer: "/",
  home: "/",
  invitation: "/",
  tours: "/tours",
  services: "/dich-vu",
  journal: "/cam-nang",
  about: "/gioi-thieu",
  partners: "/doi-tac",
  contact: "/lien-he",
  consultation: "/tu-van",
  seo: "/",
  legalNotice: "/thong-tin-phap-ly",
  privacy: "/chinh-sach-bao-mat",
  terms: "/dieu-khoan",
};

/** Nhóm trang trong danh sách `/admin/noi-dung`. */
export const SECTION_OVERVIEW: { title: string; items: { key: SectionKey; description: string }[] }[] = [
  {
    title: "Khung chung",
    items: [
      { key: "header", description: "Menu và nút nổi bật ở đầu mọi trang." },
      { key: "footer", description: "Liên kết và dòng giới thiệu ở cuối mọi trang." },
      { key: "invitation", description: "Khung mời để lại thông tin tư vấn." },
      { key: "seo", description: "Tiêu đề và mô tả mặc định trên Google." },
    ],
  },
  {
    title: "Trang",
    items: [
      { key: "home", description: "Ảnh đầu trang, các khu và tiêu đề trang chủ." },
      { key: "tours", description: "Phần đầu trang danh sách tour." },
      { key: "services", description: "Phần đầu trang dịch vụ." },
      { key: "journal", description: "Phần đầu trang cẩm nang." },
      { key: "about", description: "Nội dung trang giới thiệu." },
      { key: "partners", description: "Phần đầu trang đối tác." },
      { key: "consultation", description: "Phần đầu trang gửi yêu cầu tư vấn." },
      { key: "contact", description: "Địa chỉ, email, điện thoại, Zalo, WhatsApp." },
    ],
  },
  {
    title: "Pháp lý",
    items: [
      { key: "legalNotice", description: "Thông tin đơn vị chủ quản và lưu trữ website." },
      { key: "privacy", description: "Cách xử lý thông tin khách gửi." },
      { key: "terms", description: "Đặt cọc, thanh toán, hủy tour, visa." },
    ],
  },
];
