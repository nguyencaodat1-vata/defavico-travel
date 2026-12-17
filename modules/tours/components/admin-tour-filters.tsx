"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import type { PublishStatus, TourCategory } from "@/lib/db/schemas/catalog.schema";
import { TOUR_CATEGORIES, TOUR_CATEGORY_LABELS } from "@/modules/tours/lib/categories";
import { hasTourFilters, type TourListFilters, tourListHref } from "@/modules/tours/schemas/admin-list";

const ALL = "all";
const STATUS_OPTIONS = [
  { value: ALL, label: "Mọi trạng thái" },
  { value: "published", label: "Đang hiển thị" },
  { value: "draft", label: "Bản nháp" },
];
const CATEGORY_OPTIONS = [{ value: ALL, label: "Mọi dòng tour" }, ...TOUR_CATEGORIES.map((c) => ({ value: c, label: TOUR_CATEGORY_LABELS[c] }))];

/** Tìm và lọc danh sách tour; bộ lọc nằm trên URL để giữ khi tải lại hoặc chia sẻ. */
export function AdminTourFilters({ filters }: { filters: TourListFilters }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(filters.q);

  function apply(next: Partial<TourListFilters>) {
    startTransition(() => router.replace(tourListHref({ ...filters, q: query.trim(), ...next }), { scroll: false }));
  }

  // Gõ xong 300ms mới cập nhật URL để không tải lại danh sách theo từng phím.
  useEffect(() => {
    const q = query.trim();
    if (q === filters.q) return;
    const timer = setTimeout(() => startTransition(() => router.replace(tourListHref({ ...filters, q }), { scroll: false })), 300);
    return () => clearTimeout(timer);
  }, [query, filters, router]);

  return (
    <div role="search" aria-label="Lọc tour" className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_11rem_12rem_auto] sm:items-center">
      <InputGroup>
        <InputGroupAddon>{pending ? <Spinner aria-hidden /> : <SearchIcon aria-hidden />}</InputGroupAddon>
        <InputGroupInput
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm theo tên, mã hoặc hành trình"
          aria-label="Tìm tour"
          maxLength={100}
        />
      </InputGroup>
      <Select
        items={STATUS_OPTIONS}
        value={filters.status ?? ALL}
        onValueChange={(value) => apply({ status: value === ALL || value === null ? null : (value as PublishStatus) })}
      >
        <SelectTrigger className="w-full" aria-label="Lọc theo trạng thái">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATUS_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        items={CATEGORY_OPTIONS}
        value={filters.category ?? ALL}
        onValueChange={(value) => apply({ category: value === ALL || value === null ? null : (value as TourCategory) })}
      >
        <SelectTrigger className="w-full" aria-label="Lọc theo dòng tour">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {CATEGORY_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hasTourFilters(filters) ? (
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setQuery("");
            apply({ q: "", status: null, category: null });
          }}
        >
          <XIcon data-icon="inline-start" />
          Bỏ lọc
        </Button>
      ) : (
        <span className="hidden sm:block" />
      )}
    </div>
  );
}
