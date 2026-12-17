"use client";

import { useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export type ItineraryDay = {
  dayNo: number;
  title: string;
  /** Các ý đã tách theo ` · `. */
  activities: string[];
  /** Ảnh của ngày, dựng sẵn trên server. */
  media?: React.ReactNode;
};

/**
 * Lịch trình từng ngày. Mọi nội dung nằm sẵn trong HTML (panel đóng chỉ bị ẩn, tìm kiếm trong trang vẫn mở được)
 * để công cụ tìm kiếm đọc được. Ngày đầu mở sẵn.
 */
export function TourItinerary({ days }: { days: ItineraryDay[] }) {
  const ids = days.map((day) => `ngay-${day.dayNo}`);
  const [open, setOpen] = useState<string[]>(ids.slice(0, 1));
  const allOpen = open.length === ids.length;

  return (
    <div>
      <div className="mb-2 flex justify-end">
        <button
          type="button"
          onClick={() => setOpen(allOpen ? [] : ids)}
          aria-pressed={allOpen}
          className="min-h-11 text-[0.9375rem] font-semibold text-gold-strong underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {allOpen ? "Thu gọn tất cả" : "Mở tất cả"}
        </button>
      </div>
      <Accordion multiple keepMounted hiddenUntilFound value={open} onValueChange={(value) => setOpen(value as string[])} className="border-t">
        {days.map((day) => (
          <AccordionItem key={day.dayNo} value={`ngay-${day.dayNo}`}>
            <AccordionTrigger className="min-h-16 items-center gap-4 rounded-none py-4 hover:no-underline">
              <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-6">
                <span className="w-20 shrink-0 text-[0.8125rem] whitespace-nowrap font-bold tracking-[0.14em] text-gold-strong uppercase">Ngày {day.dayNo}</span>
                <span className="font-display text-xl leading-snug text-[color:var(--ink)] md:text-2xl">{day.title}</span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="text-base leading-relaxed sm:pl-[6.5rem]">
              {day.activities.length > 1 ? (
                <ul className="space-y-2 marker:text-gold [&]:list-disc [&]:pl-5">
                  {day.activities.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              ) : (
                day.activities[0] && <p>{day.activities[0]}</p>
              )}
              {day.media && <div className="mt-4 max-w-sm">{day.media}</div>}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
