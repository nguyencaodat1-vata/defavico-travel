const FORMATTER = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", year: "numeric" });

/** Ngày dạng dd/MM/yyyy theo giờ Paris. */
export function formatPostDate(date: Date): string {
  return FORMATTER.format(date);
}

export function PostDate({ date, className }: { date: Date | null; className?: string }) {
  if (!date) return null;
  return (
    <time dateTime={date.toISOString()} className={className}>
      {formatPostDate(date)}
    </time>
  );
}
