import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { SiteImage } from "@/components/site/site-image";
import type { PublicService } from "@/modules/services/queries/public";

type ServiceSummary = Pick<PublicService, "slug" | "title" | "topic" | "summary" | "image">;

/** Một dịch vụ trong danh sách: ảnh nhỏ bên trái, chữ bên phải. Cả hàng là một liên kết. */
export function ServiceRow({ service, priority = false }: { service: ServiceSummary; priority?: boolean }) {
  return (
    <article className="group relative grid gap-5 border-t py-8 sm:grid-cols-[minmax(0,15rem)_1fr] sm:gap-8 md:grid-cols-[minmax(0,20rem)_1fr] md:gap-12 md:py-10">
      <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-secondary">
        <SiteImage
          src={service.image}
          alt=""
          fill
          preload={priority}
          sizes="(min-width: 768px) 320px, (min-width: 640px) 240px, 100vw"
          className="object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-col justify-center">
        {service.topic && <p className="text-[0.8125rem] font-semibold text-gold-strong">{service.topic}</p>}
        <h2 className="mt-2 text-3xl md:text-4xl">
          <Link
            href={`/dich-vu/${service.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring"
          >
            {service.title}
          </Link>
        </h2>
        {service.summary && <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">{service.summary}</p>}
        <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-deep">
          Xem chi tiết
          <ArrowRightIcon aria-hidden className="size-4 transition-transform duration-200 motion-safe:group-hover:translate-x-1" />
        </p>
      </div>
    </article>
  );
}
