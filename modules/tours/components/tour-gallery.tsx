"use client";

import { Dialog } from "@base-ui/react/dialog";
import { ChevronLeftIcon, ChevronRightIcon, Maximize2Icon, XIcon } from "lucide-react";
import { useState } from "react";
import { SiteImage } from "@/components/site/site-image";
import { cn } from "@/lib/utils";

type Photo = { url: string; caption: string };

/**
 * Ảnh tour: một ảnh chính, dải ảnh nhỏ, và khung xem ảnh lớn có chú thích (phím mũi tên, Esc để đóng).
 * Ảnh trong catalogue thường chỉ rộng 500 đến 800px nên khung xem không phóng to quá kích thước gốc.
 */
export function TourGallery({ photos, name }: { photos: Photo[]; name: string }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const count = photos.length;
  const current = photos[active];
  if (!current) return null;

  const go = (step: number) => setActive((index) => (index + step + count) % count);

  return (
    <figure className="max-w-[760px]">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group relative block aspect-[3/2] w-full overflow-hidden rounded-sm bg-secondary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        <SiteImage
          src={current.url}
          alt={current.caption || name}
          fill
          preload={active === 0}
          sizes="(min-width: 1024px) 760px, 100vw"
          className="object-cover"
        />
        <span className="absolute right-3 bottom-3 inline-flex min-h-9 items-center gap-2 rounded-sm bg-card/95 px-3 text-[0.8125rem] font-semibold text-card-foreground">
          <Maximize2Icon aria-hidden className="size-3.5" />
          Xem ảnh lớn
        </span>
        <span className="sr-only">Mở ảnh {active + 1} trên {count}</span>
      </button>

      {current.caption && <figcaption className="mt-3 text-[0.9375rem] text-muted-foreground">{current.caption}</figcaption>}

      {count > 1 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Chọn ảnh">
          {photos.map((photo, index) => (
            <li key={photo.url}>
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Ảnh ${index + 1}: ${photo.caption || name}`}
                aria-current={index === active}
                className={cn(
                  "relative block h-14 w-[5.5rem] overflow-hidden rounded-sm bg-secondary outline-offset-2 transition-opacity focus-visible:outline-2 focus-visible:outline-ring sm:h-16 sm:w-24",
                  index === active ? "ring-2 ring-deep ring-offset-2 ring-offset-background" : "opacity-70 hover:opacity-100",
                )}
              >
                <SiteImage src={photo.url} alt="" fill sizes="96px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-deep transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
          <Dialog.Popup
            onKeyDown={(event) => {
              if (count < 2) return;
              if (event.key === "ArrowRight") go(1);
              if (event.key === "ArrowLeft") go(-1);
            }}
            className="fixed inset-0 z-50 flex flex-col text-deep-foreground outline-none transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0"
          >
            <Dialog.Title className="sr-only">Ảnh của {name}</Dialog.Title>
            <Dialog.Description className="sr-only">Dùng phím mũi tên trái phải để đổi ảnh, Esc để đóng.</Dialog.Description>
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-8">
              <p aria-live="polite" className="text-[0.9375rem]">
                Ảnh {active + 1} trên {count}
              </p>
              <Dialog.Close className="inline-flex min-h-12 items-center gap-2 rounded-sm px-3 text-[0.9375rem] font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold-soft">
                <XIcon aria-hidden className="size-5" />
                Đóng
              </Dialog.Close>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-20">
              {count > 1 && (
                <button type="button" onClick={() => go(-1)} className="absolute top-1/2 left-1 z-10 flex size-12 -translate-y-1/2 items-center justify-center rounded-sm bg-deep/80 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-gold-soft sm:left-4">
                  <ChevronLeftIcon aria-hidden className="size-6" />
                  <span className="sr-only">Ảnh trước</span>
                </button>
              )}
              {/* Ảnh có thể ở host bất kỳ và không được phóng quá cỡ gốc, nên dùng <img> thường. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={current.url} alt={current.caption || name} className="max-h-full max-w-full object-contain" />
              {count > 1 && (
                <button type="button" onClick={() => go(1)} className="absolute top-1/2 right-1 z-10 flex size-12 -translate-y-1/2 items-center justify-center rounded-sm bg-deep/80 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-gold-soft sm:right-4">
                  <ChevronRightIcon aria-hidden className="size-6" />
                  <span className="sr-only">Ảnh sau</span>
                </button>
              )}
            </div>
            <p className="mx-auto min-h-16 max-w-3xl px-6 py-4 text-center text-[0.9375rem] text-deep-foreground/85">{current.caption}</p>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </figure>
  );
}
