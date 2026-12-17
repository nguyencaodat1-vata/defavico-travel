"use client";

import { CircleAlertIcon, CircleCheckIcon, ImagesIcon, SearchIcon, UploadIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { formatBytes } from "@/modules/media/lib/limits";
import { uploadImageFile } from "@/modules/media/lib/upload-client";
import { mediaHref, type MediaItem } from "@/modules/media/schemas/media";
import { MediaDetailsDialog } from "./media-details-dialog";

const MAX_BATCH = 20;

type QueueEntry = { name: string; status: "waiting" | "uploading" | "done" | "error"; message?: string };

/** Lưới ảnh đã tải lên: tải nhiều ảnh (chọn hoặc kéo thả), tìm, mở chi tiết để sửa hoặc xóa. */
export function MediaLibrary({ items, total, page, pageCount, q }: {
  items: MediaItem[];
  total: number;
  page: number;
  pageCount: number;
  q: string;
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const uploading = queue.some((entry) => entry.status === "waiting" || entry.status === "uploading");
  const selected = items.find((item) => item.id === selectedId) ?? null;

  async function uploadFiles(list: FileList | File[]) {
    const files = [...list].slice(0, MAX_BATCH);
    if (files.length === 0 || uploading) return;
    if (list.length > MAX_BATCH) toast.add({ title: `Mỗi lần tải tối đa ${MAX_BATCH} ảnh. Đã nhận ${MAX_BATCH} ảnh đầu.`, type: "warning" });
    setQueue(files.map((file) => ({ name: file.name, status: "waiting" })));
    const update = (index: number, entry: Partial<QueueEntry>) =>
      setQueue((current) => current.map((item, i) => (i === index ? { ...item, ...entry } : item)));
    let done = 0;
    for (const [index, file] of files.entries()) {
      update(index, { status: "uploading" });
      const result = await uploadImageFile(file);
      if (result.ok) done++;
      update(index, result.ok ? { status: "done" } : { status: "error", message: result.message });
    }
    if (done > 0) {
      toast.add({ title: `Đã tải lên ${done} ảnh.`, type: "success" });
      if (q || page > 1) router.push(mediaHref({ q: "", page: 1 }));
      else router.refresh();
    }
  }

  return (
    <div
      className={cn("grid gap-6 rounded-lg", dragging && "outline-2 outline-offset-4 outline-primary outline-dashed")}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        setDragging(false);
        void uploadFiles(e.dataTransfer.files);
      }}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form action="/admin/hinh-anh" role="search" className="flex w-full gap-2 sm:max-w-sm">
          <InputGroup>
            <InputGroupAddon>
              <SearchIcon aria-hidden />
            </InputGroupAddon>
            <InputGroupInput type="search" name="tim" defaultValue={q} placeholder="Tìm theo tên tệp hoặc mô tả" aria-label="Tìm ảnh" maxLength={100} />
          </InputGroup>
          <Button type="submit" variant="outline">
            Tìm
          </Button>
        </form>
        <div className="flex items-center gap-2">
          <Button type="button" disabled={uploading} onClick={() => fileInput.current?.click()}>
            {uploading ? <Spinner aria-hidden data-icon="inline-start" /> : <UploadIcon data-icon="inline-start" />}
            {uploading ? "Đang tải lên" : "Tải ảnh lên"}
          </Button>
          <input
            ref={fileInput}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/*"
            hidden
            tabIndex={-1}
            onChange={(e) => {
              const files = e.target.files ? [...e.target.files] : [];
              e.target.value = "";
              void uploadFiles(files);
            }}
          />
        </div>
      </div>
      <p className="-mt-3 text-sm text-muted-foreground">
        Kéo thả ảnh vào đây hoặc bấm “Tải ảnh lên”, tối đa {MAX_BATCH} ảnh mỗi lần. Ảnh được thu nhỏ còn cạnh dài 2400px và bỏ thông tin vị trí trước khi gửi.
      </p>

      {queue.length > 0 && (
        <section aria-label="Tiến trình tải ảnh" className="rounded-lg border bg-card p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium">
              {uploading
                ? `Đang tải ${queue.filter((e) => e.status === "done" || e.status === "error").length + 1}/${queue.length} ảnh`
                : "Đã xong"}
            </h2>
            {!uploading && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setQueue([])}>
                Ẩn
              </Button>
            )}
          </div>
          <ul className="grid gap-1.5 text-sm" aria-live="polite">
            {queue.map((entry, i) => (
              <li key={i} className="flex items-start gap-2">
                {entry.status === "done" ? (
                  <CircleCheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                ) : entry.status === "error" ? (
                  <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
                ) : entry.status === "uploading" ? (
                  <Spinner aria-hidden className="mt-0.5 shrink-0" />
                ) : (
                  <span aria-hidden className="mt-1.5 ml-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/40" />
                )}
                <span className="min-w-0">
                  <span className="break-all">{entry.name}</span>
                  <span className="sr-only">
                    {entry.status === "done" ? ": đã tải lên" : entry.status === "error" ? ": lỗi" : entry.status === "uploading" ? ": đang tải" : ": đang chờ"}
                  </span>
                  {entry.message && <span className="block text-destructive">{entry.message}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {items.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ImagesIcon />
            </EmptyMedia>
            <EmptyTitle>{q ? "Không có ảnh nào khớp" : "Thư viện chưa có ảnh"}</EmptyTitle>
            <EmptyDescription>
              {q ? (
                <>
                  Thử từ khóa khác hoặc <Link href="/admin/hinh-anh">xem tất cả ảnh</Link>.
                </>
              ) : (
                "Ảnh tải lên ở đây dùng được cho tour, dịch vụ, cẩm nang và nội dung website."
              )}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {q ? `${total.toLocaleString("vi-VN")} ảnh khớp “${q}”` : `${total.toLocaleString("vi-VN")} ảnh`}
          </p>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className="group grid w-full gap-2 rounded-lg border bg-card p-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                  aria-label={`Xem chi tiết ${item.fileName}`}
                >
                  <span className="relative block aspect-[4/3] overflow-hidden rounded-md bg-muted">
                    <Image src={item.url} alt={item.alt} fill unoptimized sizes="(min-width: 1280px) 220px, (min-width: 640px) 30vw, 45vw" className="object-cover" />
                  </span>
                  <span className="grid min-w-0 gap-1 px-0.5">
                    <span className="truncate text-sm font-medium">{item.fileName}</span>
                    <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      {formatBytes(item.sizeBytes)}
                      {!item.alt && <Badge variant="outline">Chưa có mô tả</Badge>}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {pageCount > 1 && (
            <nav aria-label="Phân trang" className="flex items-center justify-between gap-2">
              <PageLink href={mediaHref({ q, page: page - 1 })} disabled={page <= 1}>
                Trang trước
              </PageLink>
              <span className="text-sm text-muted-foreground">
                Trang {page}/{pageCount}
              </span>
              <PageLink href={mediaHref({ q, page: page + 1 })} disabled={page >= pageCount}>
                Trang sau
              </PageLink>
            </nav>
          )}
        </>
      )}

      {selected && <MediaDetailsDialog key={selected.id} item={selected} onClose={() => setSelectedId(null)} />}
    </div>
  );
}

function PageLink({ href, disabled, children }: { href: string; disabled: boolean; children: React.ReactNode }) {
  if (disabled) {
    return (
      <span aria-disabled="true" className={cn(buttonVariants({ variant: "outline" }), "pointer-events-none opacity-50")}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} className={buttonVariants({ variant: "outline" })}>
      {children}
    </Link>
  );
}
