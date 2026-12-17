/** Chỉ giữ chuyến chưa qua (theo giờ Paris). Hàm có cache nên được phép đọc đồng hồ. */
export async function upcomingDepartures<T extends { departsOn: string }>(departures: T[]): Promise<T[]> {
  "use cache";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
  return departures.filter((departure) => departure.departsOn >= today);
}
