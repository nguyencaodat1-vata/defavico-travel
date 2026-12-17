"use client";

import {
  ArrowDownIcon,
  ArrowUpIcon,
  CopyIcon,
  EllipsisIcon,
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  PencilIcon,
  TrashIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action-result";
import type { PublishStatus } from "@/lib/db/schemas/catalog.schema";
import { deleteTour, duplicateTour, moveTour, setTourStatus } from "@/modules/tours/actions/tours";

const OFFLINE = "Không kết nối được máy chủ. Hãy thử lại.";

type Tour = { id: string; name: string; slug: string; status: PublishStatus };

/** Sắp thứ tự, sửa, đăng hoặc ẩn, nhân bản, xóa một tour trong danh sách. */
export function AdminTourRowActions({ tour, canMoveUp, canMoveDown, reorderHint }: {
  tour: Tour;
  canMoveUp: boolean;
  canMoveDown: boolean;
  /** Có giá trị khi không sắp được thứ tự (đang lọc), dùng làm chú thích nút. */
  reorderHint?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const upRef = useRef<HTMLButtonElement>(null);
  const downRef = useRef<HTMLButtonElement>(null);
  const moved = useRef<"up" | "down" | null>(null);

  // Sau khi đổi chỗ, hàng có thể được dựng lại và mất con trỏ: đưa con trỏ về nút vừa bấm,
  // hoặc nút còn lại nếu tour đã lên đầu hay xuống cuối.
  useEffect(() => {
    const direction = moved.current;
    if (pending || !direction) return;
    moved.current = null;
    const active = document.activeElement;
    if (active && active !== document.body && active !== upRef.current && active !== downRef.current) return;
    const preferred = direction === "up" ? (canMoveUp ? upRef : downRef) : canMoveDown ? downRef : upRef;
    preferred.current?.focus();
  }, [pending, canMoveUp, canMoveDown]);

  function move(direction: "up" | "down") {
    if (pending) return;
    moved.current = direction;
    run(() => moveTour({ id: tour.id, direction }));
  }

  function run<T>(action: () => Promise<ActionResult<T>>, after?: (result: Extract<ActionResult<T>, { ok: true }>) => void) {
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) return void toast.add({ title: result.message, type: "error" });
        if (result.message) toast.add({ title: result.message, type: "success" });
        after?.(result);
      } catch {
        toast.add({ title: OFFLINE, type: "error" });
      }
    });
  }

  const published = tour.status === "published";

  return (
    <div className="flex items-center gap-1">
      <Button
        ref={upRef}
        type="button"
        variant="ghost"
        size="icon"
        disabled={!canMoveUp}
        aria-disabled={pending || undefined}
        aria-label={`Chuyển “${tour.name}” lên trên`}
        title={reorderHint ?? "Chuyển lên"}
        onClick={() => move("up")}
      >
        <ArrowUpIcon />
      </Button>
      <Button
        ref={downRef}
        type="button"
        variant="ghost"
        size="icon"
        disabled={!canMoveDown}
        aria-disabled={pending || undefined}
        aria-label={`Chuyển “${tour.name}” xuống dưới`}
        title={reorderHint ?? "Chuyển xuống"}
        onClick={() => move("down")}
      >
        <ArrowDownIcon />
      </Button>
      <Link href={`/admin/tour/${tour.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
        <PencilIcon data-icon="inline-start" />
        Sửa<span className="sr-only"> {tour.name}</span>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button type="button" variant="ghost" size="icon" disabled={pending} aria-label={`Thao tác khác với “${tour.name}”`} />}
        >
          {pending ? <Spinner aria-hidden /> : <EllipsisIcon />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuGroup>
            {published && (
              <DropdownMenuItem render={<a href={`/tours/${tour.slug}`} target="_blank" rel="noopener noreferrer" />}>
                <ExternalLinkIcon />
                Xem trên website<span className="sr-only"> (mở tab mới)</span>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              onClick={() => run(() => setTourStatus({ id: tour.id, status: published ? "draft" : "published" }))}
            >
              {published ? <EyeOffIcon /> : <EyeIcon />}
              {published ? "Ẩn khỏi website" : "Đăng lên website"}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => run(() => duplicateTour({ id: tour.id }), (result) => router.push(`/admin/tour/${result.data.id}`))}
            >
              <CopyIcon />
              Nhân bản thành bản nháp
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => {
              setDeleteError(null);
              setDeleteOpen(true);
            }}
          >
            <TrashIcon />
            Xóa tour
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={deleteOpen} onOpenChange={(next) => !pending && setDeleteOpen(next)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa tour “{tour.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Lịch trình, ảnh và ngày khởi hành của tour bị xóa vĩnh viễn, không hoàn tác được. Các yêu cầu tư vấn đã
              gửi vẫn giữ tên tour.
              {published && ` Tour đang hiển thị: trang /tours/${tour.slug} sẽ không còn.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteError && (
            <p role="alert" className="text-sm text-destructive">
              {deleteError}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Không xóa</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  try {
                    const result = await deleteTour({ id: tour.id });
                    if (!result.ok) return setDeleteError(result.message);
                    setDeleteOpen(false);
                    toast.add({ title: result.message, type: "success" });
                  } catch {
                    setDeleteError(OFFLINE);
                  }
                })
              }
            >
              {pending && <Spinner aria-hidden data-icon="inline-start" />}
              Xóa tour
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
