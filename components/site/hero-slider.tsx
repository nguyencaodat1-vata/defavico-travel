"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { SiteImage } from "./site-image";

export type HeroSlide = { image: string; alt: string; location: string };

const stepClass =
  "inline-flex size-11 items-center justify-center rounded-sm border border-input bg-card text-card-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/**
 * Khung ảnh điểm đến của trang chủ. Không tự chạy: người xem bấm trước/sau. Ảnh đầu được tải trước,
 * các ảnh còn lại tải khi cần. Chuyển ảnh chỉ đổi độ mờ nên không gây chuyển động mạnh.
 */
export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const total = slides.length;
  const go = (step: number) => setIndex((i) => (i + step + total) % total);
  const current = slides[index];

  return (
    <div role="group" aria-roledescription="carousel" aria-label="Ảnh điểm đến">
      <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-secondary sm:aspect-[5/4] lg:aspect-[4/5]">
        {slides.map((slide, i) => (
          <div
            key={slide.image + i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} trên ${total}`}
            aria-hidden={i !== index}
            className={cn("absolute inset-0 transition-opacity duration-500 ease-out", i === index ? "opacity-100" : "opacity-0")}
          >
            <SiteImage
              src={slide.image}
              alt={slide.alt}
              fill
              preload={i === 0}
              sizes="(min-width: 1024px) 480px, (min-width: 640px) 560px, 92vw"
              className="object-cover"
            />
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between gap-4">
        <p aria-live="polite" className="min-w-0 border-l-2 border-gold pl-3 text-[0.9375rem] text-card-foreground">
          {current?.location}
        </p>
        {total > 1 && (
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => go(-1)} aria-label="Ảnh trước" className={stepClass}>
              <ChevronLeftIcon aria-hidden className="size-5" />
            </button>
            <span className="min-w-12 text-center text-[0.9375rem] tabular-nums text-muted-foreground" aria-hidden>
              {index + 1} / {total}
            </span>
            <button type="button" onClick={() => go(1)} aria-label="Ảnh sau" className={stepClass}>
              <ChevronRightIcon aria-hidden className="size-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
