import { ExternalLinkIcon, MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";
import { ButtonLink } from "@/components/site/button-link";
import type { SectionData } from "@/modules/site-content/schemas/sections";

type Contact = SectionData<"contact">;

/** Google Maps mở bằng liên kết (không nhúng khung), nên không có cookie bên thứ ba. */
export function mapsUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

const ROW = "flex min-h-11 items-center gap-3 py-1 text-lg text-card-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-gold-strong";

/** Địa chỉ văn phòng, email, điện thoại và các kênh nhắn tin khi đã khai báo. */
export function ContactDetails({ contact }: { contact: Contact }) {
  return (
    <div>
      <h2 className="text-3xl md:text-4xl">{contact.officeLabel}</h2>
      <address className="mt-6 flex items-start gap-3 text-lg leading-relaxed not-italic text-card-foreground">
        <MapPinIcon aria-hidden className="mt-1.5 size-4 shrink-0 text-gold-strong" />
        <span>{contact.address}</span>
      </address>
      <a
        href={mapsUrl(contact.address)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 inline-flex min-h-11 items-center gap-2 pl-7 text-[0.9375rem] font-semibold text-gold-strong underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Xem trên Google Maps
        <ExternalLinkIcon aria-hidden className="size-3.5" />
        <span className="sr-only">(mở tab mới)</span>
      </a>
      <ul className="mt-6 divide-y border-y">
        <li>
          <a href={`mailto:${contact.email}`} className={ROW}>
            <MailIcon aria-hidden />
            {contact.email}
          </a>
        </li>
        <li>
          <a href={`tel:${contact.tel}`} className={ROW}>
            <PhoneIcon aria-hidden />
            {contact.phone}
          </a>
        </li>
      </ul>
      {(contact.zaloUrl || contact.whatsappUrl) && (
        <div className="mt-6 flex flex-wrap gap-3">
          {contact.zaloUrl && (
            <ButtonLink href={contact.zaloUrl} variant="outline">
              Nhắn qua Zalo
            </ButtonLink>
          )}
          {contact.whatsappUrl && (
            <ButtonLink href={contact.whatsappUrl} variant="outline">
              Nhắn qua WhatsApp
            </ButtonLink>
          )}
        </div>
      )}
    </div>
  );
}
