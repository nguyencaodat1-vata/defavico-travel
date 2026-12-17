import type { Metadata } from "next";
import { ButtonLink } from "@/components/site/button-link";
import { Container } from "@/components/site/container";
import { Kicker, SplitTitle } from "@/components/site/heading";

export const metadata: Metadata = { title: "Không tìm thấy trang", robots: { index: false, follow: false } };

/** Trang 404 của khu khách. */
export default function NotFound() {
  return (
    <Container className="py-20 md:py-32">
      <div className="max-w-2xl space-y-6">
        <Kicker>Lỗi 404</Kicker>
        <h1 className="text-5xl md:text-6xl [&_em]:text-gold-strong">
          <SplitTitle title={"Không tìm thấy\ntrang này"} stacked />
        </h1>
        <p className="max-w-xl text-lg leading-relaxed">Đường dẫn có thể đã đổi hoặc không còn nữa. Bạn thử về trang chủ hoặc xem các hành trình của chúng tôi.</p>
        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <ButtonLink href="/">Về trang chủ</ButtonLink>
          <ButtonLink href="/tours" variant="outline">
            Xem tour châu Âu
          </ButtonLink>
        </div>
      </div>
    </Container>
  );
}
