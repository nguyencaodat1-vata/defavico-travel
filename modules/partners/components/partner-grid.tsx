import { SiteImage } from "@/components/site/site-image";
import type { PublicPartner } from "@/modules/partners/queries/public";

function PartnerMark({ partner }: { partner: PublicPartner }) {
  return (
    <div className="relative flex aspect-[3/2] items-center justify-center rounded-sm border bg-card p-6">
      {partner.logo ? (
        <div className="relative size-full">
          <SiteImage src={partner.logo} alt={partner.url ? "" : partner.name} fill sizes="(min-width: 1024px) 280px, (min-width: 640px) 33vw, 50vw" className="object-contain" />
        </div>
      ) : (
        <span className="text-center font-display text-2xl text-[var(--ink)]">{partner.name}</span>
      )}
    </div>
  );
}

/** Lưới logo đối tác. Đối tác có website thì logo là liên kết mở tab mới. */
export function PartnerGrid({ partners }: { partners: PublicPartner[] }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
      {partners.map((partner) => (
        <li key={partner.id}>
          {partner.url ? (
            <a
              href={partner.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${partner.name} (mở trang mới)`}
              className="block transition-colors hover:[&>div]:border-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              <PartnerMark partner={partner} />
            </a>
          ) : (
            <PartnerMark partner={partner} />
          )}
          {partner.description && <p className="mt-3 text-[0.9375rem] leading-snug text-muted-foreground">{partner.description}</p>}
        </li>
      ))}
    </ul>
  );
}
