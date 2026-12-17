"use client";

import { CopyIcon, TrashIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { TextareaField } from "@/components/admin/form-fields";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { formatDateTime } from "@/modules/audit/lib/format";
import { deleteMedia, updateMediaAlt } from "@/modules/media/actions/media";
import { ALT_MAX_LENGTH, formatBytes } from "@/modules/media/lib/limits";
import type { MediaItem, MediaUsage } from "@/modules/media/schemas/media";

const OFFLINE = "Không kết nối được máy chủ. Hãy thử lại.";

/** Chi tiết một ảnh: xem lớn, sao chép liên kết, sửa mô tả, xóa. */
export function MediaDetailsDialog({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  const [alt, setAlt] = useState(item.alt);
  const [altError, setAltError] = useState<string | undefined>();
  const [message, setMessage] = useState<string | null>(null);
  const [usages, setUsages] = useState<MediaUsage[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const altChanged = alt.trim() !== item.alt;

  function close(open: boolean) {
    if (!open && !pending) onClose();
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(item.url);
      toast.add({ title: "Đã sao chép liên kết ảnh.", type: "success" });
    } catch {
      toast.add({ title: "Trình duyệt không cho sao chép. Hãy chọn ô liên kết và sao chép thủ công.", type: "error" });
    }
  }

  function saveAlt(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await updateMediaAlt({ id: item.id, alt, updatedAt: item.updatedAt });
        if (!result.ok) {
          setAltError(result.fieldErrors?.alt);
          setMessage(result.fieldErrors?.alt ? null : result.message);
          return;
        }
        setAltError(undefined);
        setMessage(null);
        toast.add({ title: result.message, type: "success" });
      } catch {
        setMessage(OFFLINE);
      }
    });
  }

  function remove() {
    startTransition(async () => {
      try {
        const result = await deleteMedia({ id: item.id });
        if (!result.ok) {
          setMessage(result.message);
          setUsages("usages" in result ? result.usages : []);
          setConfirming(false);
          return;
        }
        toast.add({ title: result.message, type: "success" });
        onClose();
      } catch {
        setMessage(OFFLINE);
      }
    });
  }

  return (
    <Dialog open onOpenChange={close}>
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="break-all">{item.fileName}</DialogTitle>
          <DialogDescription>
            {formatBytes(item.sizeBytes)} · {item.mime.replace("image/", "").toUpperCase()} · Tải lên {formatDateTime(item.createdAt)}
          </DialogDescription>
        </DialogHeader>

        <div className="relative aspect-[16/10] w-full overflow-clip rounded-md border bg-muted">
          <Image src={item.url} alt={item.alt || ""} fill unoptimized sizes="(min-width: 640px) 640px, 100vw" className="object-contain" />
        </div>

        {message && (
          <Alert variant="destructive">
            <AlertTitle>{message}</AlertTitle>
            {usages.length > 0 && (
              <AlertDescription>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  {usages.map((usage) => (
                    <li key={usage.label}>
                      <Link href={usage.href} className="underline underline-offset-4">
                        {usage.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </AlertDescription>
            )}
          </Alert>
        )}

        <div className="grid gap-2">
          <span id={`lien-ket-${item.id}`} className="text-sm font-medium">
            Liên kết ảnh
          </span>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input readOnly value={item.url} aria-labelledby={`lien-ket-${item.id}`} onFocus={(e) => e.currentTarget.select()} />
            <Button type="button" variant="outline" className="shrink-0" onClick={() => void copyLink()}>
              <CopyIcon data-icon="inline-start" />
              Sao chép liên kết
            </Button>
          </div>
        </div>

        <form method="post" onSubmit={saveAlt} className="grid gap-3">
          <TextareaField
            label="Mô tả ảnh"
            description="Câu ngắn mô tả nội dung ảnh cho người dùng trình đọc màn hình và Google."
            value={alt}
            onChange={setAlt}
            error={altError}
            rows={2}
            maxLength={ALT_MAX_LENGTH}
            disabled={pending}
          />
          <Button type="submit" variant="secondary" className="justify-self-start" disabled={pending || !altChanged}>
            {pending && !confirming && <Spinner aria-hidden data-icon="inline-start" />}
            Lưu mô tả
          </Button>
        </form>

        {confirming ? (
          <Alert variant="destructive">
            <AlertTitle>Xóa vĩnh viễn ảnh này?</AlertTitle>
            <AlertDescription>
              <p>Không hoàn tác được. Ảnh đang được dùng ở đâu đó sẽ không bị xóa.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" variant="destructive" disabled={pending} onClick={remove}>
                  {pending && <Spinner aria-hidden data-icon="inline-start" />}
                  Xóa ảnh
                </Button>
                <Button type="button" variant="outline" disabled={pending} onClick={() => setConfirming(false)}>
                  Không xóa
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        ) : null}

        <DialogFooter className="sm:justify-between">
          <Button
            type="button"
            variant="destructive"
            disabled={pending || confirming}
            onClick={() => {
              setMessage(null);
              setUsages([]);
              setConfirming(true);
            }}
          >
            <TrashIcon data-icon="inline-start" />
            Xóa ảnh
          </Button>
          <Button type="button" variant="outline" disabled={pending} onClick={onClose}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
