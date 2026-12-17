"use client";

import { ImageIcon, ImageOffIcon, ImagesIcon, LinkIcon, UploadIcon, XIcon } from "lucide-react";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { uploadImageFile } from "@/modules/media/lib/upload-client";
import { imageUrl } from "@/modules/site-content/schemas/sections";
import { MediaPickerDialog } from "./media-picker-dialog";

function Preview({ url, label }: { url: string; label: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const broken = !!url && failedUrl === url;
  return (
    <div className="relative flex aspect-[4/3] w-full max-w-64 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted sm:w-40">
      {url && !broken ? (
        <Image
          src={url}
          alt={`Ảnh đang chọn cho ${label}`}
          fill
          unoptimized
          sizes="160px"
          className="object-cover"
          onError={() => setFailedUrl(url)}
        />
      ) : (
        <span className="flex flex-col items-center gap-1 px-2 text-center text-xs text-muted-foreground">
          {broken ? <ImageOffIcon aria-hidden className="size-5" /> : <ImageIcon aria-hidden className="size-5" />}
          {broken ? "Không tải được ảnh" : "Chưa có ảnh"}
        </span>
      )}
    </div>
  );
}

/**
 * Chọn một ảnh: tải lên (trình duyệt thu nhỏ và mã hóa lại trước), chọn từ thư viện, dán liên kết
 * hoặc gỡ ảnh. `value` là URL, chuỗi rỗng nghĩa là chưa có ảnh. Khi có `error`, nút đầu tiên mang
 * `aria-invalid` để form có thể đưa con trỏ tới đây.
 */
export function ImageField({ label, value, onChange, description, error, disabled, className }: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  description?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const linkInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);

  const busy = !!disabled || uploading;
  const shownError = problem ?? error;
  const describedBy = [description && `${id}-mo-ta`, shownError && `${id}-loi`].filter(Boolean).join(" ") || undefined;

  async function upload(file: File) {
    setProblem(null);
    setUploading(true);
    const result = await uploadImageFile(file);
    setUploading(false);
    if (!result.ok) return setProblem(result.message);
    onChange(result.data.url);
  }

  function applyLink() {
    const parsed = imageUrl.safeParse(link);
    if (!parsed.success || !parsed.data) {
      setProblem("Liên kết ảnh phải bắt đầu bằng https:// hoặc /");
      linkInput.current?.focus();
      return;
    }
    setProblem(null);
    onChange(parsed.data);
    setLinkOpen(false);
  }

  return (
    <Field data-invalid={!!shownError || undefined} className={className} aria-labelledby={`${id}-nhan`}>
      <span id={`${id}-nhan`} className="text-sm leading-snug font-medium">
        {label}
      </span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <Preview url={value} label={label} />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              aria-invalid={!!shownError || undefined}
              aria-describedby={describedBy}
              onClick={() => fileInput.current?.click()}
            >
              {uploading ? <Spinner aria-hidden data-icon="inline-start" /> : <UploadIcon data-icon="inline-start" />}
              {uploading ? "Đang tải lên" : "Tải ảnh lên"}
            </Button>
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setPickerOpen(true)}>
              <ImagesIcon data-icon="inline-start" />
              Chọn từ thư viện
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              aria-expanded={linkOpen}
              aria-controls={`${id}-lien-ket`}
              onClick={() => {
                setLink(/^https:\/\//.test(value) ? value : "");
                setLinkOpen((open) => !open);
                setProblem(null);
              }}
            >
              <LinkIcon data-icon="inline-start" />
              Dán liên kết
            </Button>
            {value && (
              <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => onChange("")}>
                <XIcon data-icon="inline-start" />
                Gỡ ảnh
              </Button>
            )}
          </div>
          {linkOpen && (
            <div id={`${id}-lien-ket`} className="flex flex-col gap-2 sm:flex-row">
              <Input
                ref={linkInput}
                type="url"
                inputMode="url"
                autoFocus
                value={link}
                placeholder="https://"
                aria-label={`Liên kết ảnh cho ${label}`}
                maxLength={500}
                disabled={busy}
                onChange={(e) => setLink(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyLink();
                  }
                  if (e.key === "Escape") setLinkOpen(false);
                }}
              />
              <div className="flex shrink-0 gap-2">
                <Button type="button" size="sm" className="h-9" disabled={busy} onClick={applyLink}>
                  Dùng ảnh này
                </Button>
                <Button type="button" variant="ghost" size="sm" className="h-9" onClick={() => setLinkOpen(false)}>
                  Hủy
                </Button>
              </div>
            </div>
          )}
          <p className={cn("text-xs text-muted-foreground", value && "break-all")}>{value || "Chưa chọn ảnh."}</p>
        </div>
      </div>
      {description && <FieldDescription id={`${id}-mo-ta`}>{description}</FieldDescription>}
      {shownError && <FieldError id={`${id}-loi`}>{shownError}</FieldError>}
      <input
        ref={fileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        hidden
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void upload(file);
        }}
      />
      <MediaPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={(item) => {
          setProblem(null);
          onChange(item.url);
        }}
      />
    </Field>
  );
}
