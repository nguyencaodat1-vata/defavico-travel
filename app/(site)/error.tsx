"use client";

import { ButtonLink, siteButton } from "@/components/site/button-link";
import { Container } from "@/components/site/container";
import { SplitTitle } from "@/components/site/heading";

/** Trang lỗi của khu khách. Không hiển thị chi tiết lỗi kỹ thuật. */
export default function SiteError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <Container className="py-20 md:py-32">
      <div className="max-w-2xl space-y-6">
        <h1 className="text-5xl md:text-6xl [&_em]:text-gold-strong">
          <SplitTitle title={"Đã có trục trặc\nở phía chúng tôi"} stacked />
        </h1>
        <p className="max-w-xl text-lg leading-relaxed">Trang chưa tải được. Bạn thử lại sau ít phút, hoặc liên hệ để chúng tôi hỗ trợ trực tiếp.</p>
        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <button type="button" onClick={() => retry()} className={siteButton("primary")}>
            Thử lại
          </button>
          <ButtonLink href="/lien-he" variant="outline">
            Liên hệ
          </ButtonLink>
        </div>
      </div>
    </Container>
  );
}
