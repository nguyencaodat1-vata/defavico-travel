"use client";

import { ArrowRightIcon, LoaderCircleIcon, MailIcon, PhoneIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { siteButton } from "@/components/site/button-link";
import type { FieldErrors } from "@/lib/action-result";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";
import { submitInquiry } from "@/modules/inquiries/actions/submit";
import {
  FORM_RETRY_MESSAGE,
  INQUIRY_FIELD_ORDER,
  INQUIRY_LIMITS,
  type InquiryField,
  type InquiryFormValues,
  inquirySchema,
} from "@/modules/inquiries/schemas/inquiry";

/** Tour hoặc dịch vụ khách đang hỏi, do server tìm từ `?tour=` / `?service=`. */
export type InquirySubjectView = {
  kind: "tour" | "service";
  slug: string;
  name: string;
  summary: string;
  href: string;
  /** Điểm đến của tour, điền sẵn vào ô "Điểm đến mong muốn". */
  destination: string;
  image: React.ReactNode;
  thumb: React.ReactNode;
};

type Values = Omit<InquiryFormValues, "requestKey" | "tourSlug" | "serviceSlug">;

const EMPTY: Values = {
  fullName: "",
  email: "",
  phone: "",
  partySize: "",
  destination: "",
  departureDate: "",
  returnDate: "",
  notes: "",
  consent: false,
};

const SUBJECT_LABELS = { tour: "Tour bạn đang hỏi", service: "Dịch vụ bạn đang hỏi" } as const;
const CHECK_FIELDS = "Vui lòng kiểm tra các ô được đánh dấu.";
const NETWORK_ERROR =
  "Chưa nhận được xác nhận từ máy chủ. Hãy kiểm tra kết nối rồi bấm gửi lại: yêu cầu sẽ không bị tạo hai lần.";

/** UUID v4 cho khóa chống gửi trùng; dùng `getRandomValues` khi trình duyệt thiếu `randomUUID`. */
function newRequestKey(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const hex = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** `float` để chú thích nhóm cư xử như khối thường (margin dưới có tác dụng ở mọi trình duyệt). */
const legendClass = "float-left mb-7 w-full p-0 font-display text-[1.75rem] leading-tight text-card-foreground";

const inputClass =
  "block h-12 w-full min-w-0 scroll-mt-28 rounded-sm border border-input bg-card px-4 text-base text-card-foreground transition-colors placeholder:text-muted-foreground hover:border-foreground/45 focus-visible:border-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-destructive disabled:opacity-60";

type FieldProps = {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: (a11y: { id: string; "aria-invalid"?: true; "aria-describedby"?: string; "aria-required"?: true }) => React.ReactNode;
};

/** Nhãn, gợi ý và lỗi của một ô; truyền thuộc tính trợ năng cho ô nhập. */
function Field({ label, required, hint, error, className, children }: FieldProps) {
  const id = useId();
  const describedBy = [hint && `${id}-goi-y`, error && `${id}-loi`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <label htmlFor={id} className="text-[0.9375rem] font-semibold text-card-foreground">
        {label}
        {required && <span className="font-normal text-muted-foreground"> (bắt buộc)</span>}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy, "aria-required": required || undefined })}
      {hint && (
        <p id={`${id}-goi-y`} className="text-[0.9375rem] text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-loi`} className="text-[0.9375rem] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function without(errors: FieldErrors, ...keys: string[]): FieldErrors {
  return Object.fromEntries(Object.entries(errors).filter(([key]) => !keys.includes(key)));
}

function errorsFrom(issues: { path: PropertyKey[]; message: string }[]): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of issues) out[issue.path.map(String).join(".")] ??= issue.message;
  return out;
}

/**
 * Form yêu cầu tư vấn và phần xác nhận sau khi gửi. Kiểm tra bằng cùng schema với server; giữ
 * nguyên mọi giá trị khi có lỗi. Khóa `requestKey` giữ nguyên khi mạng lỗi để bấm gửi lại không tạo
 * yêu cầu thứ hai, và đổi khi khách sửa nội dung hoặc gửi yêu cầu mới.
 */
export function InquiryForm({
  subject: initialSubject,
  fallback,
  office,
  privacyHref,
  formToken,
  today,
}: {
  subject: InquirySubjectView | null;
  fallback: { title: string; description: string; image: React.ReactNode };
  office: { phone: string; tel: string; email: string };
  privacyHref: string | null;
  formToken: string;
  today: string;
}) {
  const router = useRouter();
  const [subject, setSubject] = useState(initialSubject);
  const [values, setValues] = useState<Values>(() => ({ ...EMPTY, destination: initialSubject?.destination ?? "" }));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [attempted, setAttempted] = useState(false);
  const [phase, setPhase] = useState<"idle" | "sending" | "done">("idle");
  const [notice, setNotice] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const [reference, setReference] = useState("");
  const [sentEmail, setSentEmail] = useState("");

  const requestKey = useRef<string | null>(null);
  const uncertain = useRef(false);
  const honeypot = useRef<HTMLInputElement>(null);
  const receipt = useRef<HTMLElement>(null);
  const fields = useRef(new Map<InquiryField, HTMLElement>());

  useEffect(() => {
    if (phase === "done") receipt.current?.focus();
  }, [phase]);

  const register = (name: InquiryField) => (el: HTMLElement | null) => {
    if (el) fields.current.set(name, el);
    else fields.current.delete(name);
  };

  function payload(nextValues: Values) {
    requestKey.current ??= newRequestKey();
    return {
      ...nextValues,
      tourSlug: subject?.kind === "tour" ? subject.slug : "",
      serviceSlug: subject?.kind === "service" ? subject.slug : "",
      requestKey: requestKey.current,
    };
  }

  function validate(nextValues: Values): FieldErrors {
    const result = inquirySchema.safeParse(payload(nextValues));
    return result.success ? {} : errorsFrom(result.error.issues);
  }

  function update<K extends keyof Values>(name: K, value: Values[K]) {
    const next = { ...values, [name]: value };
    setValues(next);
    // Sau lỗi mạng, sửa nội dung thì đây là yêu cầu khác: cần khóa mới.
    if (uncertain.current) {
      uncertain.current = false;
      requestKey.current = null;
    }
    if (attempted) setErrors(validate(next));
    else if (errors[name]) setErrors((current) => without(current, name));
    if (notice?.tone === "error") setNotice(null);
  }

  function focusFirstError(found: FieldErrors) {
    const name = INQUIRY_FIELD_ORDER.find((field) => found[field]);
    if (name) fields.current.get(name)?.focus();
  }

  function removeSubject() {
    if (!subject) return;
    if (values.destination === subject.destination) setValues((v) => ({ ...v, destination: "" }));
    setSubject(null);
    setErrors((current) => without(current, "tourSlug", "serviceSlug"));
    requestKey.current = null;
    uncertain.current = false;
    const url = new URL(window.location.href);
    url.searchParams.delete("tour");
    url.searchParams.delete("service");
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    setNotice({ tone: "info", text: "Đã bỏ chọn. Yêu cầu sẽ được gửi như một chuyến đi thiết kế riêng." });
    fields.current.get("destination")?.focus();
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (phase !== "idle") return;
    setAttempted(true);
    const data = payload(values);
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setNotice({ tone: "error", text: found.tourSlug ?? CHECK_FIELDS });
      focusFirstError(found);
      return;
    }
    setPhase("sending");
    setNotice({ tone: "info", text: "Đang gửi yêu cầu tới Defavico…" });
    try {
      const result = await submitInquiry({ ...data, website: honeypot.current?.value ?? "", formToken });
      uncertain.current = false;
      requestKey.current = null;
      if (result.ok) {
        setReference(result.data.reference);
        setSentEmail(result.data.confirmationEmail ? values.email.trim() : "");
        setNotice(null);
        setPhase("done");
        return;
      }
      setPhase("idle");
      // Vé form hết hiệu lực: lấy vé mới ở nền, khách chỉ cần bấm gửi lại.
      if (result.message === FORM_RETRY_MESSAGE) router.refresh();
      const serverErrors = result.fieldErrors ?? {};
      setErrors(serverErrors);
      setNotice({ tone: "error", text: result.message });
      focusFirstError(serverErrors);
    } catch {
      uncertain.current = true;
      setPhase("idle");
      setNotice({ tone: "error", text: NETWORK_ERROR });
    }
  }

  function startOver() {
    setValues({ ...EMPTY, destination: subject?.destination ?? "" });
    setErrors({});
    setAttempted(false);
    setNotice(null);
    setReference("");
    setPhase("idle");
    requestKey.current = null;
  }

  const sending = phase === "sending";
  // Chữ gõ trước khi form sẵn sàng sẽ bị React xóa, nên khóa ô nhập trong khoảnh khắc đó.
  const hydrated = useHydrated();
  const locked = sending || !hydrated;

  return (
    <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)] lg:gap-16 xl:gap-24">
      <div className="min-w-0 max-w-2xl">
        {phase === "done" ? (
          <section
            ref={receipt}
            tabIndex={-1}
            aria-labelledby="da-nhan-yeu-cau"
            className="scroll-mt-28 outline-none motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500"
          >
            <h2 id="da-nhan-yeu-cau" className="text-[clamp(2.125rem,4.4vw,3rem)]">
              Đã nhận yêu cầu <em>của bạn</em>
            </h2>
            <div className="mt-8 border-y py-7">
              <p className="text-[0.9375rem] text-muted-foreground">Mã yêu cầu</p>
              <p className="mt-1 font-display text-[2.5rem] leading-none tracking-[0.06em] text-card-foreground">{reference}</p>
              <p className="mt-3 text-[0.9375rem] text-muted-foreground">Hãy giữ mã này khi trao đổi với Defavico.</p>
            </div>
            <h3 className="mt-10 text-2xl">Tiếp theo</h3>
            <ul className="mt-4 space-y-4 text-base leading-relaxed">
              <li className="border-l-2 border-gold pl-4">
                Chuyên viên Defavico sẽ đọc yêu cầu và liên hệ với bạn qua thông tin bạn đã để lại.
              </li>
              {sentEmail && (
                <li className="border-l-2 border-gold pl-4">
                  Email xác nhận kèm mã yêu cầu sẽ được gửi tới <strong className="font-semibold wrap-anywhere text-card-foreground">{sentEmail}</strong>.
                  Nếu không thấy, hãy xem thêm trong thư mục thư rác.
                </li>
              )}
              <li className="border-l-2 border-gold pl-4">
                Cần bổ sung thông tin? Gọi{" "}
                <a href={`tel:${office.tel}`} className="font-semibold text-gold-strong underline underline-offset-4">
                  {office.phone}
                </a>{" "}
                hoặc viết tới{" "}
                <a href={`mailto:${office.email}`} className="font-semibold wrap-anywhere text-gold-strong underline underline-offset-4">
                  {office.email}
                </a>
                , nhớ ghi mã yêu cầu.
              </li>
            </ul>
            <button type="button" onClick={startOver} className={siteButton("outline", "mt-10")}>
              Gửi yêu cầu khác
            </button>
          </section>
        ) : (
          <form method="post" noValidate onSubmit={submit} aria-busy={sending} aria-describedby="trang-thai-gui" className="grid gap-12">
            {subject && (
              <div className="flex items-center gap-4 rounded-sm border bg-card p-3 lg:hidden">
                {subject.thumb}
                <div className="min-w-0 flex-1">
                  <p className="text-[0.8125rem] text-muted-foreground">{SUBJECT_LABELS[subject.kind]}</p>
                  <p className="font-semibold text-card-foreground">{subject.name}</p>
                </div>
                <button
                  type="button"
                  onClick={removeSubject}
                  disabled={locked}
                  aria-label={`Bỏ chọn ${subject.name}`}
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-secondary hover:text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <XIcon aria-hidden className="size-5" />
                </button>
              </div>
            )}

            <fieldset disabled={locked} className="min-w-0">
              <legend className={legendClass}>Chuyến đi của bạn</legend>
              <div className="clear-left grid gap-7 sm:grid-cols-2 sm:gap-x-6">
                <Field label="Điểm đến mong muốn" error={errors.destination} className="sm:col-span-2">
                  {(a11y) => (
                    <input
                      {...a11y}
                      ref={register("destination")}
                      type="text"
                      maxLength={INQUIRY_LIMITS.destination}
                      placeholder="Ví dụ: Nice, Monaco"
                      value={values.destination}
                      onChange={(e) => update("destination", e.target.value)}
                      className={inputClass}
                    />
                  )}
                </Field>
                <Field label="Ngày đi dự kiến" error={errors.departureDate}>
                  {(a11y) => (
                    <input
                      {...a11y}
                      ref={register("departureDate")}
                      type="date"
                      min={today}
                      value={values.departureDate}
                      onChange={(e) => update("departureDate", e.target.value)}
                      className={cn(inputClass, "pr-3")}
                    />
                  )}
                </Field>
                <Field label="Ngày về dự kiến" error={errors.returnDate}>
                  {(a11y) => (
                    <input
                      {...a11y}
                      ref={register("returnDate")}
                      type="date"
                      min={values.departureDate || today}
                      value={values.returnDate}
                      onChange={(e) => update("returnDate", e.target.value)}
                      className={cn(inputClass, "pr-3")}
                    />
                  )}
                </Field>
                <Field label="Số khách" required error={errors.partySize}>
                  {(a11y) => (
                    <input
                      {...a11y}
                      ref={register("partySize")}
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={5}
                      placeholder="Ví dụ: 2"
                      value={values.partySize}
                      onChange={(e) => update("partySize", e.target.value)}
                      className={inputClass}
                    />
                  )}
                </Field>
                <Field
                  label="Nhu cầu khác"
                  error={errors.notes}
                  hint={values.notes.length > 1500 ? `${values.notes.length.toLocaleString("vi-VN")}/2.000 ký tự` : undefined}
                  className="sm:col-span-2"
                >
                  {(a11y) => (
                    <textarea
                      {...a11y}
                      ref={register("notes")}
                      rows={4}
                      maxLength={INQUIRY_LIMITS.notes}
                      placeholder="Ví dụ: có người lớn tuổi, muốn đi chậm và ở gần trung tâm"
                      value={values.notes}
                      onChange={(e) => update("notes", e.target.value)}
                      className={cn(inputClass, "h-auto min-h-32 resize-y py-3 leading-relaxed")}
                    />
                  )}
                </Field>
              </div>
            </fieldset>

            <fieldset disabled={locked} className="min-w-0" aria-describedby="lien-he-goi-y">
              <legend className={cn(legendClass, "mb-2")}>Thông tin liên hệ</legend>
              <p id="lien-he-goi-y" className="clear-left mb-7 text-[0.9375rem] text-muted-foreground">
                Điền email hoặc số điện thoại, ít nhất một, để chuyên viên liên hệ lại.
              </p>
              <div className="grid gap-7 sm:grid-cols-2 sm:gap-x-6">
                <Field label="Họ và tên" required error={errors.fullName} className="sm:col-span-2">
                  {(a11y) => (
                    <input
                      {...a11y}
                      ref={register("fullName")}
                      type="text"
                      autoComplete="name"
                      maxLength={INQUIRY_LIMITS.fullName}
                      value={values.fullName}
                      onChange={(e) => update("fullName", e.target.value)}
                      className={inputClass}
                    />
                  )}
                </Field>
                <Field label="Email" error={errors.email}>
                  {(a11y) => (
                    <input
                      {...a11y}
                      ref={register("email")}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      maxLength={INQUIRY_LIMITS.email}
                      value={values.email}
                      onChange={(e) => update("email", e.target.value)}
                      className={inputClass}
                    />
                  )}
                </Field>
                <Field label="Số điện thoại" error={errors.phone}>
                  {(a11y) => (
                    <input
                      {...a11y}
                      ref={register("phone")}
                      type="tel"
                      autoComplete="tel"
                      maxLength={INQUIRY_LIMITS.phone}
                      placeholder="Ví dụ: 0912 345 678"
                      value={values.phone}
                      onChange={(e) => update("phone", e.target.value)}
                      className={inputClass}
                    />
                  )}
                </Field>
                <ConsentField
                  checked={values.consent}
                  onChange={(checked) => update("consent", checked)}
                  error={errors.consent}
                  privacyHref={privacyHref}
                  register={register("consent")}
                />
              </div>
            </fieldset>

            {/* Ô bẫy cho bot: người dùng không thấy và không tab tới được. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label>
                Để trống ô này
                <input ref={honeypot} type="text" name="dv_lien_he_phu" tabIndex={-1} autoComplete="off" defaultValue="" />
              </label>
            </div>

            <div className="grid gap-4">
              <button type="submit" disabled={locked} className={siteButton("primary", "w-full sm:w-auto sm:justify-self-start")}>
                {sending ? (
                  <>
                    <LoaderCircleIcon aria-hidden className="motion-safe:animate-spin" />
                    Đang gửi…
                  </>
                ) : (
                  <>
                    Gửi yêu cầu tư vấn
                    <ArrowRightIcon aria-hidden />
                  </>
                )}
              </button>
              <p
                id="trang-thai-gui"
                role={notice?.tone === "error" ? "alert" : "status"}
                className={cn("min-h-6 text-[0.9375rem]", notice?.tone === "error" ? "text-destructive" : "text-muted-foreground")}
              >
                {notice?.text}
              </p>
            </div>
          </form>
        )}
      </div>

      <aside aria-label="Chủ đề và liên hệ" className="grid content-start gap-8 lg:sticky lg:top-28 lg:self-start">
        <div className="hidden gap-5 lg:grid">
          {subject ? subject.image : fallback.image}
          <div className="grid gap-3">
            <p className="text-[0.8125rem] text-muted-foreground">{subject ? SUBJECT_LABELS[subject.kind] : "Chưa chọn tour hay dịch vụ"}</p>
            <h2 className="text-[1.875rem]">{subject ? subject.name : fallback.title}</h2>
            {(subject ? subject.summary : fallback.description) && (
              <p className="line-clamp-5 text-[0.9375rem] leading-relaxed text-muted-foreground">{subject ? subject.summary : fallback.description}</p>
            )}
            {subject && phase !== "done" && (
              <div className="flex flex-wrap items-center gap-x-5">
                <Link href={subject.href} className="inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-semibold text-gold-strong underline-offset-4 hover:underline">
                  {subject.kind === "tour" ? "Xem lại hành trình" : "Xem lại dịch vụ"}
                </Link>
                <button
                  type="button"
                  onClick={removeSubject}
                  disabled={locked}
                  className="inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] text-muted-foreground underline-offset-4 hover:text-card-foreground hover:underline disabled:opacity-60"
                >
                  <XIcon aria-hidden className="size-4" />
                  Bỏ chọn
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="border-t pt-6 lg:pt-7">
          <p className="text-[0.9375rem] text-muted-foreground">Muốn trao đổi trực tiếp?</p>
          <ul className="mt-2">
            <li>
              <a href={`tel:${office.tel}`} className="inline-flex min-h-11 items-center gap-3 text-base text-card-foreground underline-offset-4 hover:underline">
                <PhoneIcon aria-hidden className="size-4 text-gold-strong" />
                {office.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${office.email}`} className="inline-flex min-h-11 items-center gap-3 text-base wrap-anywhere text-card-foreground underline-offset-4 hover:underline">
                <MailIcon aria-hidden className="size-4 shrink-0 text-gold-strong" />
                {office.email}
              </a>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  );
}

function ConsentField({
  checked,
  onChange,
  error,
  privacyHref,
  register,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
  privacyHref: string | null;
  register: (el: HTMLElement | null) => void;
}) {
  const id = useId();
  return (
    <div className="grid gap-2 sm:col-span-2">
      <div className="flex items-start gap-3">
        <input
          ref={register}
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-loi` : undefined}
          aria-required
          className="mt-0.5 size-5 shrink-0 scroll-mt-28 cursor-pointer accent-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
        <label htmlFor={id} className="-mt-2.5 cursor-pointer py-2.5 text-[0.9375rem] leading-relaxed text-foreground">
          Tôi đồng ý để Defavico lưu thông tin trong yêu cầu này và liên hệ tư vấn chuyến đi.
          {privacyHref && (
            <>
              {" "}
              Xem{" "}
              <Link href={privacyHref} className="font-semibold text-gold-strong underline underline-offset-4">
                chính sách bảo mật
              </Link>
              .
            </>
          )}
        </label>
      </div>
      {error && (
        <p id={`${id}-loi`} className="pl-8 text-[0.9375rem] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
