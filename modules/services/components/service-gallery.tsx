import { SiteImage } from "@/components/site/site-image";
import type { PublicService } from "@/modules/services/queries/public";

/** Ảnh minh họa của dịch vụ. Chú thích (ví dụ "Hình minh họa do AI tạo") luôn hiển thị. */
export function ServiceGallery({ images, heading }: { images: PublicService["images"]; heading: string }) {
  if (!images.length) return null;
  return (
    <section aria-labelledby="hinh-minh-hoa" className="mt-14 md:mt-16">
      <h2 id="hinh-minh-hoa" className="text-3xl">{heading}</h2>
      <ul className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2">
        {images.map((image) => (
          <li key={image.id}>
            <figure>
              <div className="relative aspect-[16/9] overflow-hidden rounded-sm bg-secondary">
                <SiteImage src={image.url} alt={image.title} fill sizes="(min-width: 1024px) 400px, (min-width: 640px) 45vw, 100vw" className="object-cover" />
              </div>
              <figcaption className="mt-3 text-[0.9375rem] leading-snug">
                {image.title && <span className="block font-semibold text-card-foreground">{image.title}</span>}
                {image.caption && <span className="block text-muted-foreground">{image.caption}</span>}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
