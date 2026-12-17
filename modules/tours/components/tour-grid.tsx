/** Lưới thẻ tour dùng chung cho danh sách, kết quả lọc và tour liên quan. */
export function TourGrid({ items, columns = 3 }: { items: { slug: string; node: React.ReactNode }[]; columns?: 2 | 3 }) {
  return (
    <ul className={columns === 3 ? "grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-x-8 gap-y-14 sm:grid-cols-2"}>
      {items.map((item) => (
        <li key={item.slug} className="flex">
          <div className="flex w-full flex-col">{item.node}</div>
        </li>
      ))}
    </ul>
  );
}
