import { ArrowRightIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { ButtonLink } from "@/components/site/button-link";
import { Container } from "@/components/site/container";
import { RichText } from "@/components/site/rich-text";
import { SiteImage } from "@/components/site/site-image";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";
import { getPublishedServices } from "@/modules/services/queries/public";
import { OtherServices } from "@/modules/services/components/other-services";
import { pageMetadata } from "@/lib/site/page-metadata";
import { ServiceGallery } from "@/modules/services/components/service-gallery";

/**
 * Chờ dựng xong trang rồi mới trả lời, để địa chỉ không tồn tại nhận đúng mã 404 ở production (mặc định
 * Next gửi khung trang với mã 200 trước). Mục đăng sau khi build vẫn được dựng ở lần mở đầu tiên.
 */
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  const services = await getPublishedServices();
  // Cache Components cần ít nhất một giá trị mẫu; slug này không tồn tại nên trả 404.
  return services.length ? services.map(({ slug }) => ({ slug })) : [{ slug: "khong-co-dich-vu" }];
}

async function findService(slug: string) {
  const services = await getPublishedServices();
  const service = services.find((item) => item.slug === slug);
  if (!service) notFound();
  return { service, others: services.filter((item) => item.slug !== slug) };
}

export async function generateMetadata({ params }: PageProps<"/dich-vu/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [{ service }, { seo }] = await Promise.all([findService(slug), getSiteContent()]);
  return pageMetadata({
    path: `/dich-vu/${service.slug}`,
    title: service.title,
    description: service.summary || seo.description,
    image: service.image || seo.image,
  });
}

export default async function ServicePage({ params }: PageProps<"/dich-vu/[slug]">) {
  const { slug } = await params;
  const { service, others } = await findService(slug);
  return (
    <>
      <article>
        <header className="pt-6 pb-12 md:pt-10 md:pb-16">
          <Container>
            <Breadcrumbs items={[{ label: "Dịch vụ", href: "/dich-vu" }, { label: service.title, href: `/dich-vu/${service.slug}` }]} />
            <div className="mt-10 grid items-end gap-10 md:mt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-20">
              <div>
                {service.topic && <p className="text-[0.8125rem] font-semibold text-gold-strong">{service.topic}</p>}
                <h1 className="mt-3 text-[clamp(2.5rem,6vw,4.5rem)] wrap-break-word">{service.title}</h1>
                {service.summary && <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">{service.summary}</p>}
              </div>
              <div className="relative aspect-[4/3] w-full max-w-[26rem] overflow-hidden rounded-sm bg-secondary">
                <SiteImage src={service.image} alt="" fill preload sizes="(min-width: 1024px) 416px, 100vw" className="object-cover" />
              </div>
            </div>
          </Container>
        </header>
        <div className="border-t"><Container className="grid gap-12 pt-12 pb-16 md:pt-16 md:pb-24 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-20">
          <div className="min-w-0">
            <RichText source={service.body} className="text-[1.0625rem] leading-[1.8]" />
            <ServiceGallery images={service.images} heading="Hình ảnh" />
          </div>
          <aside aria-labelledby="tu-van-dich-vu" className="lg:sticky lg:top-28 lg:self-start">
            <div className="border-l-2 border-gold pl-6">
              <h2 id="tu-van-dich-vu" className="text-2xl">Cần tư vấn về dịch vụ này?</h2>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">Mô tả nhu cầu của bạn để Defavico trao đổi cụ thể.</p>
              <ButtonLink href={`/tu-van?service=${encodeURIComponent(service.slug)}`} className="mt-6">
                Gửi yêu cầu tư vấn
                <ArrowRightIcon aria-hidden />
              </ButtonLink>
            </div>
          </aside>
        </Container></div>
      </article>
      <OtherServices services={others} heading="Dịch vụ khác" />
    </>
  );
}
