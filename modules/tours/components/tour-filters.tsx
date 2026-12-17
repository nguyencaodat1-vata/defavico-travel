"use client";

import { ChevronDownIcon, SearchIcon, XIcon } from "lucide-react";
import { useId } from "react";
import { cn } from "@/lib/utils";
import type { FilterOptions, TourFilters } from "@/modules/tours/lib/filters";

type Props = {
  options: FilterOptions;
  filters: TourFilters;
  /** Giá trị ô tìm kiếm đang gõ (chưa cắt khoảng trắng). */
  query: string;
  total: number;
  searchRef: React.Ref<HTMLInputElement>;
  onQuery: (value: string) => void;
  onChange: (patch: { dong?: string; diemDen?: string; ngay?: string; sapXep?: string }) => void;
};

/** Ô tìm kiếm và bộ lọc. Chỉ hiển thị, trạng thái nằm ở URL (xem `tour-results.tsx`). */
export function TourFilterBar({ options, filters, query, total, searchRef, onQuery, onChange }: Props) {
  const searchId = useId();
  return (
    <div className="space-y-6" role="search" aria-label="Tìm và lọc tour">
      <div>
        <label htmlFor={searchId} className="sr-only">
          Tìm tour theo tên, mã hoặc điểm đến
        </label>
        <div className="relative">
          <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={searchRef}
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder="Tên tour, mã hoặc điểm đến"
            autoComplete="off"
            enterKeyHint="search"
            className="h-14 w-full rounded-sm border border-input bg-card pr-12 pl-12 text-base placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQuery("")}
              className="absolute top-1/2 right-1 flex size-12 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <XIcon aria-hidden className="size-5" />
              <span className="sr-only">Xóa nội dung tìm kiếm</span>
            </button>
          )}
        </div>
      </div>

      {options.categories.length > 1 && (
        <div role="group" aria-label="Dòng sản phẩm" className="flex flex-wrap gap-2">
          <Chip pressed={!filters.category} onClick={() => onChange({ dong: "" })}>
            Tất cả <span className="text-[0.8125rem] opacity-70">{total}</span>
          </Chip>
          {options.categories.map((option) => (
            <Chip key={option.value} pressed={filters.category === option.value} onClick={() => onChange({ dong: option.value })}>
              {option.label} <span className="text-[0.8125rem] opacity-70">{option.count}</span>
            </Chip>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {options.destinations.length > 1 && (
          <SelectField label="Điểm đến" value={filters.destination ?? ""} onChange={(value) => onChange({ diemDen: value })} emptyLabel="Mọi điểm đến" options={options.destinations} />
        )}
        {options.lengths.length > 1 && (
          <SelectField label="Số ngày" value={filters.length ?? ""} onChange={(value) => onChange({ ngay: value })} emptyLabel="Mọi độ dài" options={options.lengths} />
        )}
        <SelectField
          className="col-span-2 sm:col-span-1"
          label="Sắp xếp"
          value={filters.sort ?? ""}
          onChange={(value) => onChange({ sapXep: value })}
          emptyLabel="Thứ tự gợi ý"
          options={options.sorts.map((sort) => ({ ...sort, count: null }))}
        />
      </div>
    </div>
  );
}

function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-sm border px-4 text-[0.9375rem] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        pressed ? "border-deep bg-deep text-deep-foreground" : "border-input bg-card text-card-foreground hover:border-deep/60",
      )}
    >
      {children}
    </button>
  );
}

function SelectField({
  className,
  label,
  value,
  onChange,
  emptyLabel,
  options,
}: {
  className?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  emptyLabel: string;
  options: { value: string; label: string; count: number | null }[];
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[0.8125rem] font-semibold text-muted-foreground">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-12 w-full appearance-none rounded-sm border border-input bg-card pr-10 pl-4 text-base focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <option value="">{emptyLabel}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.count === null ? option.label : `${option.label} (${option.count})`}
            </option>
          ))}
        </select>
        <ChevronDownIcon aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
      </div>
    </div>
  );
}
