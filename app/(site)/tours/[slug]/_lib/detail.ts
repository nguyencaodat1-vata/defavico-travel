import { SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/site/url";
import { formatDuration } from "@/modules/tours/lib/format";
import type { TourDetail } from "@/modules/tours/queries/public";

const SMALL_WORDS = new Set(["de", "du", "des", "la", "le", "les", "et", "sur", "di", "da", "del", "von", "van"]);

/** `MONACO · GRASSE` hoặc `Paris → Nice` thành danh sách điểm dừng; tên viết hoa toàn bộ được đổi về dạng chữ hoa đầu từ. */
export function splitRoute(route: string): string[] {
  return route
    .split(/\s*(?:→|->|·|›|»)\s*/)
    .map((stop) => stop.trim())
    .filter(Boolean)
    .map(titleCaseIfShouting);
}

/** Tên viết hoa toàn bộ (dữ liệu catalogue) về dạng chữ hoa đầu từ; tên đã viết thường hoa giữ nguyên. */
export function titleCaseIfShouting(text: string): string {
  const hasLetters = /\p{L}/u.test(text);
  if (!hasLetters || text !== text.toLocaleUpperCase("vi")) return text;
  return text
    .toLocaleLowerCase("vi")
    .replace(/(^|[\s\-'’])(\p{L}+)/gu, (match, lead: string, word: string, offset: number) =>
      offset > 0 && lead.trim() === "" && SMALL_WORDS.has(word) ? match : lead + word.charAt(0).toLocaleUpperCase("vi") + word.slice(1),
    );
}

/** Nội dung ngày tách theo ` · `. Một đoạn duy nhất trả về mảng một phần tử. */
export function splitActivities(activities: string): string[] {
  return activities
    .split(/\s+·\s+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Tiêu đề toàn chữ hoa (dữ liệu catalogue) hiển thị nhỏ hơn và giãn chữ thay vì cỡ lớn. */
export function isAllCaps(text: string): boolean {
  return /\p{L}/u.test(text) && text === text.toLocaleUpperCase("vi");
}

/** `2026-05-01` thành `01/05/2026`. Ngày lịch không qua múi giờ. */
export function formatDepartureDate(date: string): string {
  const [year, month, day] = date.split("-");
  return year && month && day ? `${day}/${month}/${year}` : date;
}

export const DEPARTURE_STATUS_LABELS = { open: "Còn chỗ", full: "Hết chỗ", cancelled: "Đã hủy" } as const;

/** Câu báo khi số ngày có chương trình khác số ngày của tour; `null` khi khớp. */
export function itineraryMismatchNote(listedDays: number, durationDays: number): string | null {
  if (listedDays === durationDays) return null;
  if (listedDays === 0) return `Hành trình ${durationDays} ngày. Chương trình từng ngày chưa được đăng, bạn có thể hỏi tư vấn viên.`;
  return `Chương trình dưới đây mới có ${listedDays} trên ${durationDays} ngày của hành trình. Hãy liên hệ để biết phần còn lại.`;
}

/** Tiêu đề trang: nhiều tour trùng tên nên luôn kèm số ngày và mã. */
export function tourPageTitle(tour: Pick<TourDetail, "seoTitle" | "name" | "durationDays" | "code">): string {
  return tour.seoTitle || `${tour.name}, ${tour.durationDays} ngày${tour.code ? ` (${tour.code})` : ""}`;
}

/** Mô tả cho Google: câu nhân viên viết, hoặc câu ghép từ dữ kiện khi tóm tắt chỉ là khẩu hiệu viết hoa. */
export function tourPageDescription(
  tour: Pick<TourDetail, "seoDescription" | "summary" | "introduction" | "durationDays" | "nights" | "destinations" | "route">,
): string {
  if (tour.seoDescription) return tour.seoDescription;
  if (tour.summary && !isAllCaps(tour.summary)) return tour.summary;
  if (tour.introduction && !isAllCaps(tour.introduction)) return tour.introduction.replace(/\s+/g, " ").slice(0, 300);
  const stops = splitRoute(tour.route).slice(0, 8).join(", ");
  const places = tour.destinations.join(", ");
  return `Hành trình ${formatDuration(tour.durationDays, tour.nights)}${places ? ` qua ${places}` : ""}.${stops ? ` Lộ trình: ${stops}.` : ""}`;
}

/**
 * Ảnh thường của tour, bỏ trùng; thiếu ảnh thì dùng ảnh bìa. Ảnh bản đồ tách riêng. Chú thích ảnh bìa
 * ưu tiên `caption` vì đó là nơi ghi nguồn ảnh bắt buộc (CC BY-SA).
 */
export function splitImages(tour: Pick<TourDetail, "images" | "coverImage" | "coverAlt" | "name">) {
  const photos: { url: string; caption: string }[] = [];
  const seen = new Set<string>();
  const add = (url: string, caption: string) => {
    if (url && !seen.has(url)) {
      seen.add(url);
      photos.push({ url, caption });
    }
  };
  const real = tour.images.filter((image) => image.kind === "photo");
  const cover = real.find((image) => image.url === tour.coverImage);
  if (tour.coverImage) add(tour.coverImage, cover?.caption || tour.coverAlt || tour.name);
  for (const image of real) add(image.url, image.caption);
  const map = tour.images.find((image) => image.kind === "map") ?? null;
  return { photos, map };
}

/** Dữ liệu cấu trúc TouristTrip. Chỉ có `offers` khi tour công bố giá "từ". */
export function buildTourJsonLd(tour: TourDetail, description: string): Record<string, unknown> {
  const url = absoluteUrl(`/tours/${tour.slug}`);
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: tour.name,
    description,
    url,
    provider: { "@type": "TravelAgency", name: SITE_NAME, url: SITE_URL },
  };
  if (tour.coverImage) data.image = absoluteUrl(tour.coverImage);
  if (tour.code) data.identifier = tour.code;
  if (tour.days.length) {
    data.itinerary = {
      "@type": "ItemList",
      numberOfItems: tour.days.length,
      itemListElement: tour.days.map((day, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: { "@type": "TouristAttraction", name: `Ngày ${day.dayNo}: ${titleCaseIfShouting(day.title)}`, description: splitActivities(day.activities).join("; ") },
      })),
    };
  }
  if (tour.priceMode === "from" && tour.priceFrom && tour.currency) {
    data.offers = { "@type": "Offer", price: tour.priceFrom, priceCurrency: tour.currency, url };
  }
  return data;
}
