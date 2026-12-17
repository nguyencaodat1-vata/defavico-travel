"use client";

import { ArrowLeftIcon, ExternalLinkIcon, SaveIcon, TriangleAlertIcon, WandSparklesIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { NumberField, SelectField, StringListField, SwitchField, TextareaField, TextField } from "@/components/admin/form-fields";
import { PublishBadge } from "@/components/admin/publish-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldContent, FieldDescription, FieldLabel, FieldLegend, FieldSet, FieldTitle } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import type { FieldErrors } from "@/lib/action-result";
import type { PublishStatus } from "@/lib/db/schemas/catalog.schema";
import { cn } from "@/lib/utils";
import { ImageField } from "@/modules/media/components/image-field";
import { createTour, updateTour } from "@/modules/tours/actions/tours";
import { TOUR_CATEGORIES, TOUR_CATEGORY_LABELS } from "@/modules/tours/lib/categories";
import { formatTourPrice } from "@/modules/tours/lib/format";
import type { TourEditorData } from "@/modules/tours/queries/admin";
import {
  CURRENCIES,
  type Currency,
  CURRENCY_LABELS,
  emptyTourForm,
  PRICE_MODE_LABELS,
  PRICE_MODES,
  slugFromName,
  type TourFormValues,
} from "@/modules/tours/schemas/tour";
import { DaysEditor, type DayRow, type DepartureRow, DeparturesEditor, GalleryEditor, type ImageRow, rowKey } from "./admin-tour-editor-lists";

const OFFLINE = "Không kết nối được máy chủ. Thay đổi vẫn còn trên trang, hãy thử lưu lại.";
const LEAVE_CONFIRM = "Bạn có thay đổi chưa lưu. Rời trang và bỏ các thay đổi này?";

type State = Omit<TourFormValues, "days" | "images" | "departures"> & {
  days: DayRow[];
  images: ImageRow[];
  departures: DepartureRow[];
};
type Meta = { id: string; updatedAt: string; savedSlug: string; savedStatus: PublishStatus; savedName: string };

const SECTIONS = [
  { id: "thong-tin", title: "Thông tin chính" },
  { id: "gioi-thieu", title: "Giới thiệu" },
  { id: "gia", title: "Giá và điều kiện" },
  { id: "lich-trinh", title: "Lịch trình" },
  { id: "hinh-anh", title: "Hình ảnh" },
  { id: "hien-thi", title: "Hiển thị" },
] as const;

function toState(values: TourFormValues): State {
  return {
    ...values,
    days: values.days.map((day) => ({ ...day, key: rowKey() })),
    images: values.images.map((image) => ({ ...image, key: rowKey() })),
    departures: values.departures.map((departure) => ({ ...departure, key: rowKey() })),
  };
}

function toValues(state: State): TourFormValues {
  return {
    ...state,
    days: state.days.map(({ title, activities, image }) => ({ title, activities, image })),
    images: state.images.map(({ url, caption, kind }) => ({ url, caption, kind })),
    departures: state.departures.map(({ departsOn, status, note }) => ({ departsOn, status, note })),
  };
}

/** Dữ liệu gửi lên: báo giá theo yêu cầu thì không gửi số tiền đang ẩn. */
function toPayload(state: State): TourFormValues {
  const values = toValues(state);
  return values.priceMode === "from" ? values : { ...values, priceFrom: null, currency: null };
}

function metaFrom(tour: TourEditorData): Meta {
  return { id: tour.id, updatedAt: tour.updatedAt, savedSlug: tour.savedSlug, savedStatus: tour.savedStatus, savedName: tour.values.name };
}

function Section({ id, title, description, children }: { id: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-tieu-de`} className="scroll-mt-16 rounded-lg border bg-card p-4 sm:p-6">
      <h2 id={`${id}-tieu-de`} className="text-base font-semibold">
        {title}
      </h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5 grid grid-cols-1 gap-5">{children}</div>
    </section>
  );
}

function RadioCards<T extends string>({ legend, value, options, onChange, disabled, idPrefix }: {
  legend: string;
  value: T;
  options: readonly { value: T; label: string; description?: string }[];
  onChange: (value: T) => void;
  disabled?: boolean;
  idPrefix: string;
}) {
  return (
    <FieldSet>
      <FieldLegend variant="label">{legend}</FieldLegend>
      <RadioGroup value={value} onValueChange={(v) => onChange(v as T)} disabled={disabled} className="gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <FieldLabel key={option.value} htmlFor={`${idPrefix}-${option.value}`}>
            <Field orientation="horizontal">
              <RadioGroupItem value={option.value} id={`${idPrefix}-${option.value}`} />
              <FieldContent>
                <FieldTitle>{option.label}</FieldTitle>
                {option.description && <FieldDescription>{option.description}</FieldDescription>}
              </FieldContent>
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
    </FieldSet>
  );
}

/**
 * Form tạo và sửa tour trên một trang. Lỗi trả về từ server đặt đúng ô và đưa con trỏ tới ô đầu tiên;
 * thanh lưu dính đáy màn hình; cảnh báo khi rời trang lúc còn thay đổi chưa lưu.
 */
export function AdminTourEditor({ tour }: { tour: TourEditorData | null }) {
  const router = useRouter();
  const idPrefix = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const messageRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>(() => toState(tour?.values ?? emptyTourForm()));
  const [baseline, setBaseline] = useState(() => JSON.stringify(tour?.values ?? emptyTourForm()));
  const [meta, setMeta] = useState<Meta | null>(() => (tour ? metaFrom(tour) : null));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [savedMessage, setMessage] = useState<{ text: string; stale?: boolean; fields?: boolean } | null>(null);
  const [slugTouched, setSlugTouched] = useState(!!tour);
  const [openDays, setOpenDays] = useState<Set<string>>(() => new Set());
  const [slugConfirm, setSlugConfirm] = useState(false);
  const [focusTick, setFocusTick] = useState(0);
  const [pending, startTransition] = useTransition();
  const leaving = useRef(false);
  const focusedTick = useRef(0);

  const dirty = useMemo(() => JSON.stringify(toValues(state)) !== baseline, [state, baseline]);
  const slugChangedWhilePublished = !!meta && meta.savedStatus === "published" && state.slug.trim() !== meta.savedSlug;
  const errorCount = Object.keys(errors).length;
  // Thông báo "kiểm tra các ô" tự ẩn khi người dùng đã sửa hết các ô lỗi.
  const message = savedMessage?.fields && errorCount === 0 ? null : savedMessage;

  // Cảnh báo khi đóng tab, tải lại, hoặc bấm liên kết sang trang khác lúc còn thay đổi chưa lưu.
  useEffect(() => {
    if (!dirty) return;
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (leaving.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement) || (anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin === window.location.origin && url.pathname === window.location.pathname && url.search === window.location.search) return;
      if (window.confirm(LEAVE_CONFIRM)) {
        leaving.current = true;
        return;
      }
      event.preventDefault();
      event.stopPropagation();
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  // Sau khi nhận lỗi: đưa con trỏ tới ô lỗi đầu tiên, không có thì tới thông báo. Chờ hết trạng thái
  // đang lưu vì lúc đó các ô còn bị khóa, không nhận focus.
  useEffect(() => {
    if (pending || focusTick === focusedTick.current) return;
    focusedTick.current = focusTick;
    const target = formRef.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"], [data-invalid="true"] input, [data-invalid="true"] textarea, [data-invalid="true"] button',
    );
    const element = target ?? messageRef.current;
    element?.focus({ preventScroll: true });
    element?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focusTick, pending]);

  function error(path: string): string | undefined {
    return errors[path];
  }

  /** Lỗi đầu tiên của một danh sách chữ (`inclusions` hoặc `inclusions.3`). */
  function listError(name: string): string | undefined {
    if (errors[name]) return errors[name];
    const key = Object.keys(errors).find((k) => k.startsWith(`${name}.`));
    return key ? errors[key] : undefined;
  }

  function clearErrors(name: string) {
    setErrors((current) => {
      const keys = Object.keys(current).filter((k) => k === name || k.startsWith(`${name}.`));
      if (keys.length === 0) return current;
      const next = { ...current };
      for (const key of keys) delete next[key];
      return next;
    });
  }

  function set<K extends keyof State>(name: K, value: State[K]) {
    setState((current) => ({ ...current, [name]: value }));
    clearErrors(name);
  }

  function setName(name: string) {
    setState((current) => ({ ...current, name, slug: slugTouched ? current.slug : slugFromName(name) }));
    clearErrors("name");
    if (!slugTouched) clearErrors("slug");
  }

  function save() {
    setSlugConfirm(false);
    startTransition(async () => {
      const payload = toPayload(state);
      try {
        const result = meta ? await updateTour({ id: meta.id, updatedAt: meta.updatedAt, tour: payload }) : await createTour(payload);
        if (!result.ok) {
          setErrors(result.fieldErrors ?? {});
          const fields = !!result.fieldErrors && Object.keys(result.fieldErrors).length > 0;
          setMessage({ text: result.message, fields, stale: !fields && result.message.includes("tải lại trang") });
          setFocusTick((n) => n + 1);
          return;
        }
        setErrors({});
        setMessage(null);
        toast.add({ title: result.message, type: "success" });
        if (!meta) {
          setBaseline(JSON.stringify(toValues(state)));
          leaving.current = true;
          router.replace(`/admin/tour/${result.data.id}`);
          return;
        }
        setState(toState(result.data.values));
        setBaseline(JSON.stringify(result.data.values));
        setMeta(metaFrom(result.data));
      } catch {
        setMessage({ text: OFFLINE });
        setFocusTick((n) => n + 1);
      }
    });
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (slugChangedWhilePublished) return setSlugConfirm(true);
    save();
  }

  const listedDays = state.days.length;
  const daysMismatch = typeof state.durationDays === "number" && state.durationDays > 0 && listedDays !== state.durationDays;
  const publicUrl = meta && meta.savedStatus === "published" ? `/tours/${meta.savedSlug}` : null;
  const categoryOptions = TOUR_CATEGORIES.map((c) => ({ value: c, label: TOUR_CATEGORY_LABELS[c] }));
  const currencyOptions = CURRENCIES.map((c) => ({ value: c, label: CURRENCY_LABELS[c] }));
  const pricePreview =
    state.priceMode === "from" && state.priceFrom && state.priceFrom > 0 && state.currency
      ? formatTourPrice({ priceMode: "from", priceFrom: state.priceFrom, currency: state.currency })
      : null;

  return (
    <AdminPage
      title={meta ? meta.savedName : "Thêm tour"}
      description={meta ? (publicUrl ? `Đang hiển thị tại ${publicUrl}` : "Bản nháp, khách chưa thấy tour này.") : "Điền thông tin rồi bấm Lưu. Tour mới là bản nháp cho tới khi bạn chọn hiển thị."}
      actions={
        <>
          <Link href="/admin/tour" className={buttonVariants({ variant: "ghost" })}>
            <ArrowLeftIcon data-icon="inline-start" />
            Danh sách tour
          </Link>
          {publicUrl && (
            <a href={publicUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
              <ExternalLinkIcon data-icon="inline-start" />
              Xem trang<span className="sr-only"> (mở tab mới)</span>
            </a>
          )}
        </>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[11rem_minmax(0,1fr)]">
        <nav aria-label="Các phần của form" className="hidden lg:block">
          <ul className="sticky top-16 grid gap-1 text-sm">
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="block rounded-md px-2 py-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <form method="post" ref={formRef} onSubmit={submit} noValidate className="grid min-w-0 grid-cols-1 gap-6 [&_*]:scroll-mb-24" aria-describedby={message ? `${idPrefix}-thong-bao` : undefined}>
          <Section id="thong-tin" title="Thông tin chính">
            <TextField label="Tên tour" value={state.name} onChange={setName} error={error("name")} maxLength={200} required disabled={pending} />
            <div className="grid grid-cols-1 gap-2">
              <TextField
                label="Đường dẫn"
                description={`Địa chỉ trang: /tours/${state.slug || "…"}`}
                value={state.slug}
                onChange={(slug) => {
                  setSlugTouched(true);
                  set("slug", slug.toLowerCase().replace(/\s+/g, "-"));
                }}
                error={error("slug")}
                maxLength={120}
                required
                disabled={pending}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="justify-self-start"
                disabled={pending || !state.name.trim() || slugFromName(state.name) === state.slug}
                onClick={() => {
                  set("slug", slugFromName(state.name));
                  setSlugTouched(false);
                }}
              >
                <WandSparklesIcon data-icon="inline-start" />
                Tạo lại từ tên tour
              </Button>
              {slugChangedWhilePublished && (
                <Alert>
                  <TriangleAlertIcon />
                  <AlertTitle>Đổi đường dẫn của tour đang hiển thị</AlertTitle>
                  <AlertDescription>
                    Liên kết cũ /tours/{meta?.savedSlug} sẽ không mở được nữa, kể cả liên kết đã gửi cho khách hay trên Google.
                  </AlertDescription>
                </Alert>
              )}
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <TextField
                label="Mã tour (không bắt buộc)"
                value={state.code}
                onChange={(code) => set("code", code)}
                error={error("code")}
                placeholder="Ví dụ: EU001"
                maxLength={40}
                disabled={pending}
              />
              <SelectField label="Dòng tour" value={state.category} options={categoryOptions} onChange={(category) => set("category", category)} error={error("category")} disabled={pending} />
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <NumberField label="Số ngày" value={state.durationDays} onChange={(v) => set("durationDays", v as number)} error={error("durationDays")} min={1} max={60} step={1} disabled={pending} />
              <NumberField label="Số đêm (không bắt buộc)" value={state.nights} onChange={(v) => set("nights", v)} error={error("nights")} min={0} max={60} step={1} disabled={pending} />
            </div>
            <StringListField
              label="Điểm đến"
              description="Mỗi dòng một quốc gia hoặc thành phố. Khách lọc tour theo các điểm đến này."
              value={state.destinations}
              onChange={(v) => set("destinations", v)}
              error={listError("destinations")}
              addLabel="Thêm điểm đến"
              disabled={pending}
            />
            <TextField
              label="Hành trình"
              description="Các điểm dừng nối bằng →, ví dụ Paris → Lucerne → Milan."
              value={state.route}
              onChange={(v) => set("route", v)}
              error={error("route")}
              maxLength={300}
              disabled={pending}
            />
          </Section>

          <Section id="gioi-thieu" title="Giới thiệu">
            <TextField label="Phụ đề" description="Một dòng dưới tên tour." value={state.subtitle} onChange={(v) => set("subtitle", v)} error={error("subtitle")} maxLength={300} disabled={pending} />
            <TextareaField label="Tóm tắt" description="Hiện trên thẻ tour ở danh sách." value={state.summary} onChange={(v) => set("summary", v)} error={error("summary")} rows={3} maxLength={600} disabled={pending} />
            <TextareaField
              label="Giới thiệu"
              description="Cách đoạn bằng một dòng trống."
              value={state.introduction}
              onChange={(v) => set("introduction", v)}
              error={error("introduction")}
              rows={6}
              maxLength={10_000}
              disabled={pending}
            />
            <TextareaField label="Lời kết" description="Hiện cuối lịch trình." value={state.closing} onChange={(v) => set("closing", v)} error={error("closing")} rows={2} maxLength={1000} disabled={pending} />
          </Section>

          <Section id="gia" title="Giá và điều kiện">
            <RadioCards
              legend="Cách hiển thị giá"
              idPrefix={`${idPrefix}-gia`}
              value={state.priceMode}
              options={PRICE_MODES.map((mode) => ({ value: mode, label: PRICE_MODE_LABELS[mode] }))}
              onChange={(v) => {
                set("priceMode", v);
                clearErrors("priceFrom");
                clearErrors("currency");
              }}
              disabled={pending}
            />
            {state.priceMode === "from" && (
              <div className="grid grid-cols-1 gap-2">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <NumberField label="Giá từ (mỗi khách)" value={state.priceFrom} onChange={(v) => set("priceFrom", v)} error={error("priceFrom")} min={0} step={1} disabled={pending} />
                  <SelectField
                    label="Đơn vị tiền"
                    value={state.currency as Currency}
                    options={currencyOptions}
                    placeholder="Chọn đơn vị tiền"
                    onChange={(v) => set("currency", v)}
                    error={error("currency")}
                    disabled={pending}
                  />
                </div>
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  {pricePreview ? `Khách sẽ thấy: ${pricePreview}` : "Nhập giá và đơn vị tiền để xem cách hiển thị."}
                </p>
              </div>
            )}
            <StringListField label="Giá đã bao gồm" value={state.inclusions} onChange={(v) => set("inclusions", v)} error={listError("inclusions")} addLabel="Thêm mục đã bao gồm" disabled={pending} />
            <StringListField label="Giá chưa bao gồm" value={state.exclusions} onChange={(v) => set("exclusions", v)} error={listError("exclusions")} addLabel="Thêm mục chưa bao gồm" disabled={pending} />
            <StringListField label="Khách sạn" value={state.hotels} onChange={(v) => set("hotels", v)} error={listError("hotels")} addLabel="Thêm khách sạn" disabled={pending} />
            <TextareaField
              label="Điều kiện"
              description="Hỗ trợ **chữ đậm**, *nghiêng*, [liên kết](https://…) và dòng bắt đầu bằng - để liệt kê."
              value={state.terms}
              onChange={(v) => set("terms", v)}
              error={error("terms")}
              rows={6}
              maxLength={10_000}
              disabled={pending}
            />
            <div className="grid grid-cols-1 gap-3">
              <h3 className="text-sm font-medium">Ngày khởi hành</h3>
              <DeparturesEditor
                items={state.departures}
                onChange={(v) => set("departures", v)}
                error={(path) => errors[path]}
                disabled={pending}
              />
              {error("departures") && <p role="alert" className="text-sm text-destructive">{error("departures")}</p>}
            </div>
          </Section>

          <Section id="lich-trinh" title="Lịch trình" description="Số thứ tự ngày theo thứ tự dòng. Dùng nút mũi tên để đổi chỗ.">
            {daysMismatch && (
              <p className="flex items-start gap-2 rounded-md bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                Lịch trình có {listedDays} ngày, tour kéo dài {state.durationDays} ngày. Trang tour sẽ báo khách phần còn thiếu.
              </p>
            )}
            <DaysEditor
              items={state.days}
              onChange={(v) => set("days", v)}
              error={(path) => errors[path]}
              disabled={pending}
              open={openDays}
              onToggle={(key, open) =>
                setOpenDays((current) => {
                  const next = new Set(current);
                  if (open) next.add(key);
                  else next.delete(key);
                  return next;
                })
              }
            />
            {error("days") && <p role="alert" className="text-sm text-destructive">{error("days")}</p>}
          </Section>

          <Section id="hinh-anh" title="Hình ảnh">
            <ImageField
              label="Ảnh bìa"
              description="Hiện ở thẻ tour, đầu bộ ảnh và khi chia sẻ lên mạng xã hội."
              value={state.coverImage}
              onChange={(v) => set("coverImage", v)}
              error={error("coverImage")}
              disabled={pending}
            />
            <TextField
              label="Mô tả ảnh bìa"
              description="Câu ngắn mô tả nội dung ảnh, cho người dùng trình đọc màn hình."
              value={state.coverAlt}
              onChange={(v) => set("coverAlt", v)}
              error={error("coverAlt")}
              maxLength={200}
              disabled={pending}
            />
            <div className="grid grid-cols-1 gap-3">
              <h3 className="text-sm font-medium">Bộ ảnh</h3>
              <GalleryEditor items={state.images} onChange={(v) => set("images", v)} error={(path) => errors[path]} disabled={pending} />
              {error("images") && <p role="alert" className="text-sm text-destructive">{error("images")}</p>}
            </div>
          </Section>

          <Section id="hien-thi" title="Hiển thị">
            <RadioCards
              legend="Trạng thái"
              idPrefix={`${idPrefix}-trang-thai`}
              value={state.status}
              options={[
                { value: "draft", label: "Bản nháp", description: "Chỉ nhân viên thấy." },
                { value: "published", label: "Đang hiển thị", description: "Khách xem được trên website." },
              ]}
              onChange={(v) => set("status", v)}
              disabled={pending}
            />
            <SwitchField
              label="Tour nổi bật"
              description="Trang chủ hiện tối đa 3 tour nổi bật, theo thứ tự trong danh sách tour."
              value={state.featured}
              onChange={(v) => set("featured", v)}
              disabled={pending}
            />
            <TextField
              label="Tiêu đề trên Google"
              description={`Để trống thì dùng tên tour. ${state.seoTitle.length}/70 ký tự.`}
              value={state.seoTitle}
              onChange={(v) => set("seoTitle", v)}
              error={error("seoTitle")}
              maxLength={70}
              disabled={pending}
            />
            <TextareaField
              label="Mô tả trên Google"
              description={`Để trống thì dùng phần tóm tắt. ${state.seoDescription.length}/200 ký tự.`}
              value={state.seoDescription}
              onChange={(v) => set("seoDescription", v)}
              error={error("seoDescription")}
              rows={3}
              maxLength={200}
              disabled={pending}
            />
            <TextField
              label="Catalogue PDF (không bắt buộc)"
              description="Đường dẫn bắt đầu bằng / hoặc https://. Trang tour hiện nút tải catalogue."
              value={state.catalogueUrl}
              onChange={(v) => set("catalogueUrl", v)}
              error={error("catalogueUrl")}
              maxLength={500}
              disabled={pending}
            />
          </Section>

          <div className="sticky bottom-3 z-10 rounded-lg border bg-background/95 px-4 py-3 shadow-md backdrop-blur supports-backdrop-filter:bg-background/85">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                id={`${idPrefix}-thong-bao`}
                ref={messageRef}
                tabIndex={-1}
                role={message ? "alert" : "status"}
                className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 text-sm outline-none"
              >
                {message ? (
                  <span className="text-destructive">
                    {message.text}
                    {errorCount > 1 && ` (${errorCount} ô)`}
                  </span>
                ) : dirty ? (
                  <span className="font-medium">Có thay đổi chưa lưu</span>
                ) : meta ? (
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <PublishBadge status={meta.savedStatus} />
                    Đã lưu mọi thay đổi
                  </span>
                ) : (
                  <span className="text-muted-foreground">Tour mới, chưa lưu</span>
                )}
                {message?.stale && (
                  <Button type="button" variant="outline" size="sm" onClick={() => window.location.reload()}>
                    Tải lại trang
                  </Button>
                )}
              </div>
              <div className="flex items-center gap-2">
                {publicUrl && (
                  <a href={publicUrl} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline" }), "hidden sm:inline-flex")}>
                    <ExternalLinkIcon data-icon="inline-start" />
                    Xem trang<span className="sr-only"> (mở tab mới)</span>
                  </a>
                )}
                <Button type="submit" disabled={pending || (!dirty && !!meta)}>
                  {pending ? <Spinner aria-hidden data-icon="inline-start" /> : <SaveIcon data-icon="inline-start" />}
                  {pending ? "Đang lưu" : meta ? "Lưu thay đổi" : "Tạo tour"}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </div>

      <AlertDialog open={slugConfirm} onOpenChange={setSlugConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Đổi đường dẫn của tour đang hiển thị?</AlertDialogTitle>
            <AlertDialogDescription>
              Liên kết cũ /tours/{meta?.savedSlug} sẽ không mở được nữa. Đường dẫn mới: /tours/{state.slug.trim()}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Xem lại</AlertDialogCancel>
            <Button onClick={save}>Đổi và lưu</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminPage>
  );
}
