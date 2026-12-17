/**
 * Danh sách "Cần hoàn thiện trước khi chạy thật" trên trang Tổng quan, tính thuần từ dữ liệu để
 * kiểm thử được. Mỗi mục trỏ tới đúng chỗ sửa.
 */

export type TourFacts = {
  id: string;
  name: string;
  status: "draft" | "published";
  priceMode: "on_request" | "from";
  inclusionsCount: number;
  durationDays: number;
  dayCount: number;
};

export type SiteFacts = {
  /** Trang pháp lý theo thứ tự hiển thị; `published = false` là chưa bật. */
  legalPages: { title: string; published: boolean }[];
  zaloUrl: string;
  whatsappUrl: string;
};

export type ReadinessLink = { id: string; label: string; detail?: string; href: string };

export type ReadinessItem = {
  key: "price" | "inclusions" | "days" | "duplicates" | "legal" | "chat";
  title: string;
  /** Câu ngắn khi còn việc phải làm. */
  hint: string;
  done: boolean;
  links: ReadinessLink[];
};

/** Đường dẫn sửa tour, dùng chung cho trang quản trị tour. */
export const tourEditHref = (id: string) => `/admin/tour/${id}`;
export const SITE_CONTENT_HREF = "/admin/noi-dung";

/** So sánh tên không phân biệt hoa thường, dấu cách thừa và dạng Unicode. */
export function normalizeName(name: string): string {
  return name.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("vi");
}

function tourLink(t: TourFacts, detail?: string): ReadinessLink {
  return { id: t.id, label: t.name, detail, href: tourEditHref(t.id) };
}

export function computeReadiness(tours: TourFacts[], site: SiteFacts | null): ReadinessItem[] {
  const noPrice = tours.filter((t) => t.priceMode !== "from");
  const noInclusions = tours.filter((t) => t.inclusionsCount === 0);
  const dayMismatch = tours.filter((t) => t.dayCount !== t.durationDays);

  const byName = new Map<string, TourFacts[]>();
  for (const t of tours) {
    const key = normalizeName(t.name);
    byName.set(key, [...(byName.get(key) ?? []), t]);
  }
  const duplicates = [...byName.values()]
    .filter((group) => group.length > 1)
    .flatMap((group) => group.map((t, i) => tourLink(t, `bản ${i + 1}/${group.length}`)));

  const legalOff = site ? site.legalPages.filter((p) => !p.published) : [];
  const chatMissing = site ? [!site.zaloUrl && "Zalo", !site.whatsappUrl && "WhatsApp"].filter((v): v is string => !!v) : [];

  return [
    {
      key: "price",
      title: "Tour chưa có giá",
      hint: "Đang hiện “Báo giá theo yêu cầu”. Thêm giá “từ” nếu đã có.",
      done: noPrice.length === 0,
      links: noPrice.map((t) => tourLink(t)),
    },
    {
      key: "inclusions",
      title: "Tour chưa ghi dịch vụ bao gồm",
      hint: "Khách cần biết giá đã gồm những gì.",
      done: noInclusions.length === 0,
      links: noInclusions.map((t) => tourLink(t)),
    },
    {
      key: "days",
      title: "Lịch trình lệch số ngày",
      hint: "Số ngày trong lịch trình khác thời lượng tour.",
      done: dayMismatch.length === 0,
      links: dayMismatch.map((t) => tourLink(t, `${t.dayCount}/${t.durationDays} ngày`)),
    },
    {
      key: "duplicates",
      title: "Tên tour bị trùng",
      hint: "Hai tour cùng tên dễ làm khách nhầm.",
      done: duplicates.length === 0,
      links: duplicates,
    },
    {
      key: "legal",
      title: "Trang pháp lý chưa bật",
      hint: "Trang chưa bật sẽ không hiện trên website.",
      done: site !== null && legalOff.length === 0,
      links: site ? legalOff.map((p) => ({ id: p.title, label: p.title, href: SITE_CONTENT_HREF })) : [{ id: "site", label: "Nội dung website chưa đọc được", href: SITE_CONTENT_HREF }],
    },
    {
      key: "chat",
      title: "Chưa có liên kết Zalo hoặc WhatsApp",
      hint: "Nút nhắn tin chỉ hiện khi có liên kết.",
      done: site !== null && chatMissing.length === 0,
      links: site
        ? chatMissing.map((name) => ({ id: name, label: `Chưa có liên kết ${name}`, href: SITE_CONTENT_HREF }))
        : [{ id: "site", label: "Nội dung website chưa đọc được", href: SITE_CONTENT_HREF }],
    },
  ];
}
