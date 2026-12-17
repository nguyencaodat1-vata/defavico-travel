import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/site/container";
import type { PublicService } from "@/modules/services/queries/public";

/** Danh sách các dịch vụ còn lại ở cuối trang chi tiết. */
export function OtherServices({ services, heading }: { services: Pick<PublicService, "slug" | "title" | "topic">[]; heading: string }) {
  if (!services.length) return null;
  return (
    <section aria-labelledby="dich-vu-khac" className="border-t bg-secondary/60 py-14 md:py-20">
      <Container>
        <h2 id="dich-vu-khac" className="text-3xl md:text-4xl">{heading}</h2>
        <ul className="mt-8 grid gap-x-12 md:grid-cols-2">
          {services.map((service) => (
            <li key={service.slug} className="border-t">
              <Link href={`/dich-vu/${service.slug}`} className="group flex min-h-16 items-center justify-between gap-4 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <span>
                  <span className="block font-display text-2xl text-[var(--ink)]">{service.title}</span>
                  {service.topic && <span className="block text-[0.9375rem] text-muted-foreground">{service.topic}</span>}
                </span>
                <ArrowRightIcon aria-hidden className="size-4 shrink-0 text-gold-strong transition-transform duration-200 motion-safe:group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
