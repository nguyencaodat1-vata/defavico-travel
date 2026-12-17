import { ArrowRightIcon } from "lucide-react";
import { ButtonLink } from "@/components/site/button-link";
import { Container } from "@/components/site/container";
import { Kicker, SplitTitle } from "@/components/site/heading";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";

/** Dải mời tư vấn cuối trang. Truyền `href` để gắn sẵn tour hoặc dịch vụ đang xem. */
export async function Invitation({ href }: { href?: string }) {
  const { invitation } = await getSiteContent();
  return (
    <section className="border-t bg-secondary/60">
      <Container className="flex flex-col items-start justify-between gap-8 py-14 md:flex-row md:items-center md:py-20">
        <div className="space-y-4">
          <Kicker>{invitation.eyebrow}</Kicker>
          <h2 className="max-w-xl text-4xl md:text-5xl"><SplitTitle title={invitation.title} /></h2>
        </div>
        <ButtonLink href={href ?? invitation.ctaUrl}>
          {invitation.ctaLabel}
          <ArrowRightIcon aria-hidden />
        </ButtonLink>
      </Container>
    </section>
  );
}
