import type { TourCategory } from "@/lib/db/schemas/catalog.schema";

/** Nhãn dòng sản phẩm. Khóa cũng là giá trị của tham số `?dong=` trên `/tours`. */
export const TOUR_CATEGORY_LABELS: Record<TourCategory, string> = {
  luxury: "Luxury Travel",
  private: "Private Tour",
  package: "Tour trọn gói",
  pilgrimage: "Tour hành hương",
  cruise: "Cruise",
  mice: "MICE & Business",
};

export const TOUR_CATEGORIES = Object.keys(TOUR_CATEGORY_LABELS) as TourCategory[];
