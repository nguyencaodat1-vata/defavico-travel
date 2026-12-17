"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { InquiryStatus } from "@/lib/db/schemas/inquiry.schema";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { SelectField, TextareaField } from "@/components/admin/form-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action-result";
import { formatDateTime } from "@/modules/audit/lib/format";
import {
  addInquiryNote,
  assignInquiry,
  changeInquiryStatus,
  deleteInquiry,
  resendInquiryEmail,
} from "@/modules/inquiries/actions/manage";
import {
  EMAIL_RECIPIENT_LABELS,
  EMAIL_STATE_LABELS,
  type EmailRecipient,
  type EmailState,
  NOTE_MAX_LENGTH,
} from "@/modules/inquiries/lib/labels";
import { INQUIRY_STATUS_LABELS, INQUIRY_STATUSES } from "@/modules/inquiries/lib/status";

/** Thao tác trên trang chi tiết yêu cầu. Action tự `refresh()`, trang dựng lại với dữ liệu mới. */

const OFFLINE = "Không kết nối được máy chủ. Hãy thử lại.";

/** Gọi action, báo kết quả bằng toast; lỗi trả về để hiện cạnh form. */
function useAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  function run(action: () => Promise<ActionResult<unknown>>, onSuccess?: () => void) {
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) {
          setError(result.message);
          setFieldErrors(result.fieldErrors ?? {});
          return;
        }
        if (result.message) toast.add({ title: result.message, type: "success" });
        onSuccess?.();
      } catch {
        setError(OFFLINE);
      }
    });
  }
  return { pending, error, fieldErrors, run };
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

export function StatusForm({ id, status }: { id: string; status: InquiryStatus }) {
  const [to, setTo] = useState<InquiryStatus>(status);
  const [note, setNote] = useState("");
  const { pending, error, fieldErrors, run } = useAction();
  const options = INQUIRY_STATUSES.map((value) => ({ value, label: INQUIRY_STATUS_LABELS[value] }));
  return (
    <form
      method="post"
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => changeInquiryStatus({ id, from: status, to, note }));
      }}
    >
      <SelectField label="Chuyển sang" value={to} onChange={setTo} options={options} error={fieldErrors.to} disabled={pending} />
      <TextareaField
        label="Ghi chú (không bắt buộc)"
        value={note}
        onChange={setNote}
        rows={3}
        maxLength={NOTE_MAX_LENGTH}
        error={fieldErrors.note}
        disabled={pending}
      />
      <FormError message={error} />
      <Button type="submit" disabled={pending || to === status} className="justify-self-start">
        {pending && <Spinner data-icon="inline-start" />}
        Cập nhật trạng thái
      </Button>
    </form>
  );
}

const UNASSIGNED = "chua-giao";

export function AssigneeForm({ id, assignee, staff, viewerId }: {
  id: string;
  assignee: { id: string; name: string } | null;
  staff: { id: string; name: string }[];
  viewerId: string;
}) {
  const [value, setValue] = useState(assignee?.id ?? UNASSIGNED);
  const { pending, error, run } = useAction();
  const options = [
    { value: UNASSIGNED, label: "Chưa giao" },
    ...staff.map((s) => ({ value: s.id, label: s.id === viewerId ? `${s.name} (tôi)` : s.name })),
  ];
  if (assignee && !staff.some((s) => s.id === assignee.id)) {
    options.push({ value: assignee.id, label: `${assignee.name} (không còn xử lý yêu cầu)` });
  }
  const previousAssigneeId = assignee?.id ?? null;
  const canTakeOver = staff.some((s) => s.id === viewerId) && previousAssigneeId !== viewerId;

  function assign(next: string | null) {
    run(() => assignInquiry({ id, assigneeId: next, previousAssigneeId }));
  }

  return (
    <form
      method="post"
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        assign(value === UNASSIGNED ? null : value);
      }}
    >
      <SelectField label="Giao cho" value={value} onChange={setValue} options={options} disabled={pending} />
      <FormError message={error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="outline" disabled={pending || value === (previousAssigneeId ?? UNASSIGNED)}>
          {pending && <Spinner data-icon="inline-start" />}
          Lưu người phụ trách
        </Button>
        {canTakeOver && (
          <Button type="button" variant="secondary" disabled={pending} onClick={() => assign(viewerId)}>
            Nhận xử lý
          </Button>
        )}
      </div>
    </form>
  );
}

export function NoteComposer({ id }: { id: string }) {
  const [note, setNote] = useState("");
  const { pending, error, fieldErrors, run } = useAction();
  return (
    <form
      method="post"
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => addInquiryNote({ id, note }), () => setNote(""));
      }}
    >
      <TextareaField
        label="Ghi chú nội bộ"
        description="Chỉ nhân viên xem được."
        value={note}
        onChange={setNote}
        rows={3}
        maxLength={NOTE_MAX_LENGTH}
        error={fieldErrors.note}
        disabled={pending}
      />
      <FormError message={fieldErrors.note ? null : error} />
      <Button type="submit" variant="outline" disabled={pending || !note.trim()} className="justify-self-start">
        {pending && <Spinner data-icon="inline-start" />}
        Thêm ghi chú
      </Button>
    </form>
  );
}

type EmailRow = { recipient: EmailRecipient; state: EmailState; attempts: number; lastError: string | null; sentAt: Date | null; updatedAt: Date };

const STATE_VARIANTS: Record<EmailState, React.ComponentProps<typeof Badge>["variant"]> = {
  pending: "secondary",
  sent: "outline",
  failed: "destructive",
};

export function EmailDeliveryList({ id, hasCustomerEmail, emails }: { id: string; hasCustomerEmail: boolean; emails: EmailRow[] }) {
  const recipients: EmailRecipient[] = ["customer", "sales"];
  return (
    <ul className="grid gap-4">
      {recipients.map((recipient) => (
        <li key={recipient} className="grid gap-2">
          <p className="text-sm font-medium">{EMAIL_RECIPIENT_LABELS[recipient]}</p>
          {recipient === "customer" && !hasCustomerEmail ? (
            <p className="text-sm text-muted-foreground">Khách không để lại email.</p>
          ) : (
            <EmailRowView id={id} recipient={recipient} row={emails.find((e) => e.recipient === recipient) ?? null} />
          )}
        </li>
      ))}
    </ul>
  );
}

function EmailRowView({ id, recipient, row }: { id: string; recipient: EmailRecipient; row: EmailRow | null }) {
  const { pending, error, run } = useAction();
  const resend = () => resendInquiryEmail({ id, recipient });
  return (
    <div className="grid gap-2">
      {row ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <Badge variant={STATE_VARIANTS[row.state]}>{EMAIL_STATE_LABELS[row.state]}</Badge>
          <span className="text-muted-foreground tabular-nums">
            {row.state === "sent" && row.sentAt
              ? formatDateTime(new Date(row.sentAt))
              : row.attempts > 0
                ? `Đã thử ${row.attempts} lần, gần nhất ${formatDateTime(new Date(row.updatedAt))}`
                : null}
          </span>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Chưa có trong hàng gửi.</p>
      )}
      {row?.state === "pending" && <p className="text-xs text-muted-foreground">Thường gửi xong sau vài giây. Tải lại trang để xem kết quả.</p>}
      {row?.state === "failed" && row.lastError && <p className="text-xs break-words text-muted-foreground">Lỗi: {row.lastError}</p>}
      <FormError message={error} />
      {row?.state === "pending" ? null : row?.state === "sent" ? (
        <div>
          <ConfirmButton
            title="Gửi lại email này?"
            description="Email đã được gửi. Người nhận sẽ nhận thêm một bản nữa."
            confirmLabel="Gửi lại"
            variant="outline"
            size="sm"
            onConfirm={resend}
            onDone={() => toast.add({ title: "Đã xếp email vào hàng gửi.", type: "success" })}
          >
            Gửi lại
          </ConfirmButton>
        </div>
      ) : (
        <Button type="button" variant="outline" size="sm" disabled={pending} className="justify-self-start" onClick={() => run(resend)}>
          {pending && <Spinner data-icon="inline-start" />}
          {row ? "Gửi lại" : "Gửi"}
        </Button>
      )}
    </div>
  );
}

export function DeleteInquiryButton({ id, reference }: { id: string; reference: string }) {
  const router = useRouter();
  return (
    <ConfirmButton
      title={`Xóa yêu cầu ${reference}?`}
      description="Yêu cầu, lịch sử xử lý và hàng đợi email sẽ bị xóa vĩnh viễn, không khôi phục được. Chỉ dùng khi khách yêu cầu xóa dữ liệu."
      confirmLabel="Xóa vĩnh viễn"
      onConfirm={() => deleteInquiry({ id })}
      onDone={() => {
        toast.add({ title: `Đã xóa yêu cầu ${reference}.`, type: "success" });
        router.replace("/admin/yeu-cau");
        router.refresh();
      }}
    >
      Xóa yêu cầu
    </ConfirmButton>
  );
}
