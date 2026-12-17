type Price = { priceMode: "on_request" | "from"; priceFrom: number | null; currency: "VND" | "EUR" | "USD" | null };

/** Giá hiển thị cho khách. */
export function formatTourPrice({ priceMode, priceFrom, currency }: Price): string {
  if (priceMode !== "from" || !priceFrom || !currency) return "Báo giá theo yêu cầu";
  const amount = new Intl.NumberFormat("vi-VN", { style: "currency", currency, maximumFractionDigits: 0 }).format(priceFrom);
  return `Từ ${amount}/khách`;
}

/** Ví dụ `8 ngày 7 đêm`; thiếu số đêm thì chỉ ghi số ngày. */
export function formatDuration(durationDays: number, nights: number | null): string {
  return nights ? `${durationDays} ngày ${nights} đêm` : `${durationDays} ngày`;
}
