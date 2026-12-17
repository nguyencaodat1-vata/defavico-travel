import { connection } from "next/server";
import { Container } from "@/components/site/container";
import { SiteImage } from "@/components/site/site-image";
import { parisToday } from "@/modules/inquiries/lib/dates";
import { issueFormToken } from "@/modules/inquiries/lib/form-token";
import { INQUIRY_LIMITS } from "@/modules/inquiries/schemas/inquiry";
import { getPublishedServices } from "@/modules/services/queries/public";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";
import { getPublishedTours } from "@/modules/tours/queries/public";
import { InquiryForm, type InquirySubjectView } from "./inquiry-form";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | null {
  return typeof value === "string" && value.length <= INQUIRY_LIMITS.slug ? value : null;
}

/** Ảnh nhỏ trong thẻ chủ đề trên điện thoại. */
function Thumb({ src, alt }: { src: string; alt: string }) {
  return (
    <span className="relative block size-16 shrink-0 overflow-hidden rounded-sm bg-secondary">
      <SiteImage src={src} alt={alt} fill sizes="64px" className="object-cover" />
    </span>
  );
}

/** Ảnh cột bên trên màn hình rộng: khổ 4:3, rộng tối đa 24rem. Tải ngay vì thường là ảnh lớn nhất màn hình đầu (LCP); trên điện thoại `sizes` chỉ lấy bản 1px. */
function AsideImage({ src, alt }: { src: string; alt: string }) {
  return (
    <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-sm bg-secondary">
      <SiteImage src={src} alt={alt} fill loading="eager" sizes="(min-width: 1280px) 384px, (min-width: 1024px) 320px, 1px" className="object-cover" />
    </span>
  );
}

/**
 * Phần động của `/tu-van`: đọc `?tour=` hoặc `?service=` (slug lạ thì bỏ qua lặng lẽ), cấp vé form
 * và ngày hôm nay theo giờ Paris. Danh sách tour/dịch vụ lấy từ query công khai có cache.
 */
export async function InquirySection({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const tourSlug = first(params.tour);
  const serviceSlug = tourSlug ? null : first(params.service);
  const [content, tours, services] = await Promise.all([getSiteContent(), getPublishedTours(), getPublishedServices()]);
  const { consultation, contact, privacy } = content;
  // Vé form và "hôm nay" phụ thuộc thời điểm request: không được dựng sẵn.
  await connection();
  const formToken = issueFormToken();
  const today = parisToday();

  let subject: InquirySubjectView | null = null;
  const tour = tourSlug ? tours.find((t) => t.slug === tourSlug) : undefined;
  const service = serviceSlug ? services.find((s) => s.slug === serviceSlug) : undefined;
  if (tour) {
    const alt = tour.coverAlt || tour.name;
    subject = {
      kind: "tour",
      slug: tour.slug,
      name: tour.name,
      summary: tour.summary,
      href: `/tours/${tour.slug}`,
      destination: tour.destinations.join(", ").slice(0, INQUIRY_LIMITS.destination),
      image: <AsideImage src={tour.coverImage} alt={alt} />,
      thumb: <Thumb src={tour.coverImage} alt="" />,
    };
  } else if (service) {
    subject = {
      kind: "service",
      slug: service.slug,
      name: service.title,
      summary: service.summary,
      href: `/dich-vu/${service.slug}`,
      destination: "",
      image: <AsideImage src={service.image} alt={service.title} />,
      thumb: <Thumb src={service.image} alt="" />,
    };
  }

  return (
    <Container>
      <InquiryForm
        subject={subject}
        fallback={{
          title: consultation.asideTitle || "Chuyến đi thiết kế riêng",
          description: consultation.asideDescription,
          image: consultation.image ? <AsideImage src={consultation.image} alt={consultation.imageAlt} /> : null,
        }}
        office={{ phone: contact.phone, tel: contact.tel, email: contact.email }}
        privacyHref={privacy.published ? "/chinh-sach-bao-mat" : null}
        formToken={formToken}
        today={today}
      />
    </Container>
  );
}

/** Chỗ giữ form trong lúc tải, cùng khung để trang không nhảy. */
export function InquirySectionSkeleton() {
  const bar = "rounded-sm bg-secondary motion-safe:animate-pulse";
  return (
    <Container aria-busy="true">
      <span className="sr-only">Đang tải form</span>
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)] lg:gap-16 xl:gap-24">
        <div className="grid max-w-2xl gap-6">
          <div className={`${bar} h-8 w-56`} />
          <div className={`${bar} h-12`} />
          <div className="grid gap-6 sm:grid-cols-2">
            <div className={`${bar} h-12`} />
            <div className={`${bar} h-12`} />
          </div>
          <div className={`${bar} h-12 sm:w-1/2`} />
          <div className={`${bar} h-28`} />
        </div>
        <div className={`${bar} hidden aspect-[4/3] lg:block`} />
      </div>
    </Container>
  );
}
