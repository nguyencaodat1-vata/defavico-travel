import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { Container } from "@/components/site/container";
import { Kicker, SplitTitle } from "@/components/site/heading";
import { SiteImage } from "@/components/site/site-image";

type PageIntroProps = {
  /** Mục cuối của đường dẫn: chính trang này. */
  crumb: { label: string; href: string };
  eyebrow?: string;
  title: string;
  description?: string;
  /** Ảnh nhỏ bên phải, giữ ở khổ ảnh gốc chịu được. */
  image?: { src: string; alt: string };
  children?: React.ReactNode;
};

/** Phần đầu trang nội dung: đường dẫn, tiêu đề lớn hai phần, mô tả, ảnh phụ tùy chọn. */
export function PageIntro({ crumb, eyebrow, title, description, image, children }: PageIntroProps) {
  return (
    <section className="pt-6 pb-12 md:pt-10 md:pb-20">
      <Container>
        <Breadcrumbs items={[crumb]} />
        <div className="mt-10 grid items-end gap-10 md:mt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-20">
          <div>
            <Kicker>{eyebrow}</Kicker>
            <h1 className="mt-5 text-[clamp(2.5rem,6.4vw,4.75rem)] wrap-break-word">
              <SplitTitle title={title} stacked />
            </h1>
            {description && <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">{description}</p>}
            {children}
          </div>
          {image && (
            <div className="relative aspect-[4/5] w-full max-w-[26rem] overflow-hidden rounded-sm bg-secondary">
              <SiteImage src={image.src} alt={image.alt} fill preload sizes="(min-width: 1024px) 416px, 100vw" className="object-cover" />
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
