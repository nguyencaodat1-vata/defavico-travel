"use client";

import { ArrowDownIcon, ArrowUpIcon, EyeIcon, EyeOffIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useTransition } from "react";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action-result";
import type { PublishStatus } from "@/lib/db/schemas/catalog.schema";
import { AdminLinkButton } from "./admin-link-button";

type StatusInput = { id: string; status: PublishStatus; updatedAt: string };

/**
 * Nút thao tác trên một dòng danh sách: sửa, đổi vị trí, hiện hoặc ẩn, xóa. Các action do trang
 * server truyền xuống nên dùng chung cho dịch vụ, cẩm nang và đối tác.
 */
export function AdminRowActions({ id, name, noun, status, updatedAt, editHref, setStatus, remove, move, position }: {
  id: string;
  name: string;
  noun: string;
  status: PublishStatus;
  updatedAt: string;
  editHref: string;
  setStatus: (input: StatusInput) => Promise<ActionResult>;
  remove: (input: { id: string }) => Promise<ActionResult>;
  move?: (input: { id: string; direction: "up" | "down" }) => Promise<ActionResult>;
  /** Vị trí trong danh sách đầy đủ (chưa lọc); không có thì ẩn nút đổi vị trí. */
  position?: { index: number; total: number };
}) {
  const [pending, startTransition] = useTransition();
  const next: PublishStatus = status === "published" ? "draft" : "published";

  function run(action: () => Promise<ActionResult>) {
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) toast.add({ title: result.message, type: "error" });
        else if (result.message) toast.add({ title: result.message, type: "success" });
      } catch {
        toast.add({ title: "Không kết nối được máy chủ. Hãy thử lại.", type: "error" });
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      {move && position && (
        <>
          <Button type="button" variant="ghost" size="icon-sm" disabled={pending || position.index === 0} aria-label={`Đưa ${name} lên trên`} onClick={() => run(() => move({ id, direction: "up" }))}>
            <ArrowUpIcon />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" disabled={pending || position.index === position.total - 1} aria-label={`Đưa ${name} xuống dưới`} onClick={() => run(() => move({ id, direction: "down" }))}>
            <ArrowDownIcon />
          </Button>
        </>
      )}
      <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => run(() => setStatus({ id, status: next, updatedAt }))}>
        {status === "published" ? <EyeOffIcon data-icon="inline-start" /> : <EyeIcon data-icon="inline-start" />}
        {status === "published" ? "Ẩn" : "Hiển thị"}
        <span className="sr-only"> {name}</span>
      </Button>
      <AdminLinkButton variant="outline" size="sm" href={editHref}>
        <PencilIcon data-icon="inline-start" />
        Sửa<span className="sr-only"> {name}</span>
      </AdminLinkButton>
      <ConfirmButton
        variant="ghost"
        size="sm"
        title={`Xóa ${noun} này?`}
        description={`"${name}" sẽ bị xóa vĩnh viễn và không khôi phục được. Nếu chỉ muốn tạm ngừng hiển thị, hãy chọn Ẩn.`}
        confirmLabel="Xóa vĩnh viễn"
        onConfirm={() => remove({ id })}
        disabled={pending}
      >
        <Trash2Icon data-icon="inline-start" />
        Xóa<span className="sr-only"> {name}</span>
      </ConfirmButton>
    </div>
  );
}
