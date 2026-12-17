import { ArrowRightIcon } from "lucide-react";
import { ButtonLink } from "@/components/site/button-link";
import { SplitTitle } from "@/components/site/heading";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";

/** Khối mời gửi yêu cầu tư vấn: lời mời lấy từ khu "Lời mời tư vấn", luôn dẫn tới /tu-van. */
export async function ContactCta() {
  const { invitation } = await getSiteContent();
  return (
    <aside aria-labelledby="gui-yeu-cau" className="rounded-sm bg-deep p-8 text-deep-foreground md:p-10 lg:self-start">
      <h2 id="gui-yeu-cau" className="text-3xl text-deep-foreground md:text-4xl [&_em]:text-gold-soft">
        <SplitTitle title={invitation.title} />
      </h2>
      <ButtonLink href="/tu-van" variant="gold" className="mt-8">
        {invitation.ctaLabel}
        <ArrowRightIcon aria-hidden />
      </ButtonLink>
    </aside>
  );
}
