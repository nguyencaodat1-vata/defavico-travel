import Link from "next/link";
import { absoluteUrl } from "@/lib/site/url";
import { JsonLd } from "./json-ld";

/** Đường dẫn phân cấp, kèm dữ liệu cấu trúc cho Google. Mục cuối là trang hiện tại. */
export function Breadcrumbs({ items }: { items: { label: string; href: string }[] }) {
  const all = [{ label: "Trang chủ", href: "/" }, ...items];
  return (
    <nav aria-label="Đường dẫn" className="text-[0.8125rem] text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {all.map((item, i) => (
          <li key={item.href} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            {i === all.length - 1 ? (
              <span aria-current="page" className="text-foreground">{item.label}</span>
            ) : (
              <Link href={item.href} className="underline-offset-4 hover:underline">{item.label}</Link>
            )}
          </li>
        ))}
      </ol>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: all.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.label, item: absoluteUrl(item.href) })),
        }}
      />
    </nav>
  );
}
