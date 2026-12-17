import { cacheLife } from "next/cache";
import Image from "next/image";
import Link from "next/link";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";
import { SmartLink } from "./button-link";
import { Container } from "./container";

/** Năm hiện tại theo giờ Paris, nằm trong hàm cache để không làm hỏng việc dựng sẵn trang. */
async function getCurrentYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return Number(new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Europe/Paris" }).format(new Date()));
}

const linkClass =
  "inline-flex min-h-11 items-center text-[0.9375rem] text-foreground underline-offset-4 hover:text-gold-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function LinkColumn({ title, links }: { title: string; links: { label: string; url: string }[] }) {
  return (
    <div>
      <h2 className="text-2xl">{title}</h2>
      <ul className="mt-3">
        {links.map((l) => (
          <li key={l.url + l.label}>
            <SmartLink href={l.url} className={linkClass}>
              {l.label}
            </SmartLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function SiteFooter() {
  const [content, year] = await Promise.all([getSiteContent(), getCurrentYear()]);
  const { footer, contact, legalNotice, privacy, terms } = content;
  const legal = [
    { label: legalNotice.title, url: "/thong-tin-phap-ly", published: legalNotice.published },
    { label: privacy.title, url: "/chinh-sach-bao-mat", published: privacy.published },
    { label: terms.title, url: "/dieu-khoan", published: terms.published },
  ].filter((l) => l.published);

  return (
    <footer className="border-t bg-secondary">
      <Container className="grid gap-12 py-14 md:grid-cols-2 md:py-20 lg:grid-cols-[1.3fr_1fr_1fr_1.3fr] lg:gap-10">
        <div className="space-y-5">
          <Link href="/" aria-label="Defavico Travel, trang chủ" className="inline-block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
            <Image src="/assets/logo.png" alt="Defavico Travel" width={820} height={164} className="h-10 w-auto mix-blend-multiply" />
          </Link>
          {footer.tagline && <p className="max-w-xs text-[0.9375rem] leading-relaxed text-muted-foreground">{footer.tagline}</p>}
        </div>
        <LinkColumn title={footer.exploreTitle} links={footer.exploreLinks} />
        <LinkColumn title={footer.companyTitle} links={footer.companyLinks} />
        <div>
          <h2 className="text-2xl">{footer.contactTitle}</h2>
          <address className="mt-3 space-y-1 text-[0.9375rem] not-italic">
            <p className="py-1.5 text-xs font-semibold tracking-wide text-gold-strong uppercase">{contact.officeLabel}</p>
            <p className="max-w-[18rem] leading-relaxed text-foreground">{contact.address}</p>
            <p>
              <a href={`mailto:${contact.email}`} className={linkClass}>
                {contact.email}
              </a>
            </p>
            <p>
              <a href={`tel:${contact.tel}`} className={linkClass}>
                {contact.phone}
              </a>
            </p>
            {(contact.zaloUrl || contact.whatsappUrl) && (
              <p className="flex flex-wrap gap-x-5">
                {contact.zaloUrl && (
                  <SmartLink href={contact.zaloUrl} className={linkClass}>
                    Zalo
                  </SmartLink>
                )}
                {contact.whatsappUrl && (
                  <SmartLink href={contact.whatsappUrl} className={linkClass}>
                    WhatsApp
                  </SmartLink>
                )}
              </p>
            )}
          </address>
        </div>
      </Container>
      <div className="border-t">
        <Container className="flex flex-col gap-x-8 gap-y-1 py-4 text-[0.8125rem] text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p className="py-2">
            © {year} Defavico Travel{footer.location ? `, ${footer.location}` : ""}
          </p>
          {legal.length > 0 && (
            <ul className="flex flex-wrap gap-x-6">
              {legal.map((l) => (
                <li key={l.url}>
                  <Link href={l.url} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Container>
      </div>
    </footer>
  );
}
