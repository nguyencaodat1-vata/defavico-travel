"use client";

import { ArrowDownIcon, ArrowUpIcon, ChevronDownIcon, PlusIcon, TrashIcon } from "lucide-react";
import { useId } from "react";
import { SelectField, TextareaField, TextField } from "@/components/admin/form-fields";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ImageField } from "@/modules/media/components/image-field";
import {
  DEPARTURE_STATUS_LABELS,
  DEPARTURE_STATUSES,
  IMAGE_KIND_LABELS,
  IMAGE_KINDS,
  type TourFormValues,
} from "@/modules/tours/schemas/tour";

/**
 * Các danh sách lặp lại trong form tour: lịch trình, bộ ảnh, ngày khởi hành. Mỗi dòng có `key` riêng
 * ở trình duyệt để React giữ đúng ô khi đổi thứ tự; `key` bị bỏ trước khi gửi lên server.
 */
export type Keyed<T> = T & { key: string };
export type DayRow = Keyed<TourFormValues["days"][number]>;
export type ImageRow = Keyed<TourFormValues["images"][number]>;
export type DepartureRow = Keyed<TourFormValues["departures"][number]>;

let counter = 0;
export function rowKey(): string {
  counter += 1;
  return `r${counter}`;
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

type ListProps<T> = {
  items: T[];
  onChange: (items: T[]) => void;
  /** Lỗi theo đường dẫn đầy đủ, ví dụ `days.2.title`. */
  error: (path: string) => string | undefined;
  disabled?: boolean;
};

function RowControls({ index, count, label, onMove, onRemove, disabled }: {
  index: number;
  count: number;
  label: string;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex shrink-0 items-center">
      <Button type="button" variant="ghost" size="icon-sm" disabled={disabled || index === 0} aria-label={`Chuyển ${label} lên`} onClick={() => onMove(index, index - 1)}>
        <ArrowUpIcon />
      </Button>
      <Button type="button" variant="ghost" size="icon-sm" disabled={disabled || index === count - 1} aria-label={`Chuyển ${label} xuống`} onClick={() => onMove(index, index + 1)}>
        <ArrowDownIcon />
      </Button>
      <Button type="button" variant="ghost" size="icon-sm" disabled={disabled} aria-label={`Xóa ${label}`} onClick={() => onRemove(index)}>
        <TrashIcon />
      </Button>
    </div>
  );
}

function update<T>(items: T[], index: number, patch: Partial<T>): T[] {
  return items.map((item, i) => (i === index ? { ...item, ...patch } : item));
}

function DayItem({ day, index, items, onChange, error, disabled, expanded, onToggle }: ListProps<DayRow> & {
  day: DayRow;
  index: number;
  expanded: boolean;
  onToggle: (key: string, open: boolean) => void;
}) {
  const panelId = useId();
  const hasError = Object.keys(day).some((field) => error(`days.${index}.${field}`));
  return (
    <li className={cn("rounded-lg border bg-background", hasError && "border-destructive/50")}>
      <div className="flex items-center gap-2 p-2 pl-3">
        <button
          type="button"
          className="flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-md text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => onToggle(day.key, !expanded)}
        >
          <ChevronDownIcon aria-hidden className={cn("size-4 shrink-0 transition-transform", !expanded && "-rotate-90")} />
          <span className="shrink-0 font-medium">Ngày {index + 1}</span>
          <span className="truncate text-muted-foreground">{day.title || "Chưa có tiêu đề"}</span>
        </button>
        <RowControls
          index={index}
          count={items.length}
          label={`ngày ${index + 1}`}
          disabled={disabled}
          onMove={(from, to) => onChange(moveItem(items, from, to))}
          onRemove={(i) => onChange(items.filter((_, j) => j !== i))}
        />
      </div>
      <fieldset id={panelId} hidden={!expanded} className="grid grid-cols-1 gap-4 border-t p-3 sm:p-4">
        <legend className="sr-only">Ngày {index + 1}</legend>
        <TextField
          label="Tiêu đề"
          value={day.title}
          onChange={(title) => onChange(update(items, index, { title }))}
          error={error(`days.${index}.title`)}
          placeholder="Ví dụ: Paris → Bruxelles"
          maxLength={200}
          disabled={disabled}
        />
        <TextareaField
          label="Hoạt động"
          description="Mỗi dòng một hoạt động."
          value={day.activities}
          onChange={(activities) => onChange(update(items, index, { activities }))}
          error={error(`days.${index}.activities`)}
          rows={4}
          disabled={disabled}
        />
        <ImageField
          label="Ảnh của ngày (không bắt buộc)"
          value={day.image}
          onChange={(image) => onChange(update(items, index, { image }))}
          error={error(`days.${index}.image`)}
          disabled={disabled}
        />
      </fieldset>
    </li>
  );
}

/** Lịch trình từng ngày; số ngày theo thứ tự dòng. Ngày đã có thì thu gọn, ngày có lỗi luôn mở. */
export function DaysEditor({ items, onChange, error, disabled, open, onToggle }: ListProps<DayRow> & {
  open: ReadonlySet<string>;
  onToggle: (key: string, open: boolean) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3">
      {items.length === 0 && <p className="text-sm text-muted-foreground">Chưa có ngày nào.</p>}
      <ol className="grid grid-cols-1 gap-3">
        {items.map((day, index) => {
          const hasError = Object.keys(day).some((field) => error(`days.${index}.${field}`));
          return (
            <DayItem
              key={day.key}
              day={day}
              index={index}
              items={items}
              onChange={onChange}
              error={error}
              disabled={disabled}
              expanded={hasError || open.has(day.key)}
              onToggle={onToggle}
            />
          );
        })}
      </ol>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="justify-self-start"
        disabled={disabled}
        onClick={() => {
          const key = rowKey();
          onChange([...items, { key, title: "", activities: "", image: "" }]);
          onToggle(key, true);
        }}
      >
        <PlusIcon data-icon="inline-start" />
        Thêm ngày
      </Button>
    </div>
  );
}

/** Bộ ảnh của tour: ảnh thường và bản đồ hành trình (trang tour hiện bản đồ đầu tiên). */
export function GalleryEditor({ items, onChange, error, disabled }: ListProps<ImageRow>) {
  const kindOptions = IMAGE_KINDS.map((kind) => ({ value: kind, label: IMAGE_KIND_LABELS[kind] }));
  const maps = items.filter((image) => image.kind === "map").length;
  return (
    <div className="grid grid-cols-1 gap-3">
      {items.length === 0 && <p className="text-sm text-muted-foreground">Chưa có ảnh nào. Trang tour sẽ dùng ảnh bìa.</p>}
      {maps > 1 && (
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          Có {maps} ảnh loại Bản đồ. Trang tour chỉ hiện bản đồ đầu tiên.
        </p>
      )}
      <ol className="grid grid-cols-1 gap-3">
        {items.map((image, index) => {
          const label = `ảnh ${index + 1}`;
          return (
            <li key={image.key} className="rounded-lg border bg-background">
              <fieldset className="grid grid-cols-1 gap-4 p-3 sm:p-4">
                <legend className="sr-only">Ảnh {index + 1}</legend>
                <div className="flex items-center justify-between gap-2">
                  <span aria-hidden className="text-sm font-medium">
                    Ảnh {index + 1}
                  </span>
                  <RowControls
                    index={index}
                    count={items.length}
                    label={label}
                    disabled={disabled}
                    onMove={(from, to) => onChange(moveItem(items, from, to))}
                    onRemove={(i) => onChange(items.filter((_, j) => j !== i))}
                  />
                </div>
                <ImageField
                  label="Ảnh"
                  value={image.url}
                  onChange={(url) => onChange(update(items, index, { url }))}
                  error={error(`images.${index}.url`)}
                  disabled={disabled}
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
                  <TextField
                    label="Chú thích"
                    value={image.caption}
                    onChange={(caption) => onChange(update(items, index, { caption }))}
                    error={error(`images.${index}.caption`)}
                    maxLength={300}
                    disabled={disabled}
                  />
                  <SelectField
                    label="Loại"
                    value={image.kind}
                    options={kindOptions}
                    onChange={(kind) => onChange(update(items, index, { kind }))}
                    error={error(`images.${index}.kind`)}
                    disabled={disabled}
                  />
                </div>
              </fieldset>
            </li>
          );
        })}
      </ol>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="justify-self-start"
        disabled={disabled}
        onClick={() => onChange([...items, { key: rowKey(), url: "", caption: "", kind: "photo" }])}
      >
        <PlusIcon data-icon="inline-start" />
        Thêm ảnh
      </Button>
    </div>
  );
}

/** Ngày khởi hành cố định; tự sắp theo ngày khi lưu. */
export function DeparturesEditor({ items, onChange, error, disabled }: ListProps<DepartureRow>) {
  const statusOptions = DEPARTURE_STATUSES.map((status) => ({ value: status, label: DEPARTURE_STATUS_LABELS[status] }));
  return (
    <div className="grid grid-cols-1 gap-3">
      {items.length === 0 && <p className="text-sm text-muted-foreground">Chưa có ngày khởi hành. Trang tour sẽ mời khách hỏi lịch.</p>}
      <ol className="grid grid-cols-1 gap-3">
        {items.map((departure, index) => (
          <li key={departure.key} className="rounded-lg border bg-background p-3">
            <fieldset className="grid grid-cols-1 gap-3 sm:grid-cols-[10rem_9rem_minmax(0,1fr)_auto] sm:items-start">
              <legend className="sr-only">Ngày khởi hành {index + 1}</legend>
              <TextField
                label="Ngày đi"
                type="date"
                value={departure.departsOn}
                onChange={(departsOn) => onChange(update(items, index, { departsOn }))}
                error={error(`departures.${index}.departsOn`)}
                disabled={disabled}
              />
              <SelectField
                label="Tình trạng"
                value={departure.status}
                options={statusOptions}
                onChange={(status) => onChange(update(items, index, { status }))}
                error={error(`departures.${index}.status`)}
                disabled={disabled}
              />
              <TextField
                label="Ghi chú"
                value={departure.note}
                onChange={(note) => onChange(update(items, index, { note }))}
                error={error(`departures.${index}.note`)}
                maxLength={200}
                disabled={disabled}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="justify-self-end sm:mt-6"
                disabled={disabled}
                aria-label={`Xóa ngày khởi hành ${index + 1}`}
                onClick={() => onChange(items.filter((_, j) => j !== index))}
              >
                <TrashIcon />
              </Button>
            </fieldset>
          </li>
        ))}
      </ol>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="justify-self-start"
        disabled={disabled}
        onClick={() => onChange([...items, { key: rowKey(), departsOn: "", status: "open", note: "" }])}
      >
        <PlusIcon data-icon="inline-start" />
        Thêm ngày khởi hành
      </Button>
    </div>
  );
}
