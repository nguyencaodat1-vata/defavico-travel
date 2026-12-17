"use client";

import { LockIcon, LockOpenIcon, MailIcon, ShieldIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action-result";
import type { StaffRole } from "@/lib/db/schemas/auth.schema";
import { changeStaffRole, resendSetPasswordEmail, setStaffActive } from "@/modules/staff/actions/staff";
import { RolePicker } from "./role-picker";

type Member = { id: string; name: string; role: StaffRole; active: boolean };

/** Báo kết quả bằng toast khi thành công; lỗi do `ConfirmButton` hiện trong hộp xác nhận. */
async function withToast(run: () => Promise<ActionResult>): Promise<ActionResult> {
  const result = await run();
  if (result.ok && result.message) toast.add({ title: result.message, type: "success" });
  return result;
}

function ChangeRoleDialog({ member }: { member: Member }) {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<StaffRole>(member.role);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await changeStaffRole({ id: member.id, role });
        if (!result.ok) return setError(result.message);
        if (result.message) toast.add({ title: result.message, type: "success" });
        setOpen(false);
      } catch {
        setError("Không kết nối được máy chủ. Hãy thử lại.");
      }
    });
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => { setRole(member.role); setError(null); setOpen(true); }}>
        <ShieldIcon data-icon="inline-start" />
        Đổi vai trò
      </Button>
      <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
        <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Đổi vai trò của {member.name}</DialogTitle>
            <DialogDescription>Quyền mới có hiệu lực ngay ở lần tải trang kế tiếp của người đó.</DialogDescription>
          </DialogHeader>
          <form method="post" onSubmit={submit} className="grid gap-5">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <RolePicker idPrefix={`vai-tro-${member.id}`} value={role} onChange={setRole} disabled={pending} />
            <DialogFooter>
              <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
                Hủy
              </Button>
              <Button type="submit" disabled={pending || role === member.role}>
                {pending && <Spinner data-icon="inline-start" />}
                Lưu vai trò
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * Thao tác trên một nhân viên. Với chính mình chỉ hiện ghi chú: không tự khóa, không tự đổi vai
 * trò (server vẫn chặn lại lần nữa).
 */
export function StaffRowActions({ member, isSelf }: { member: Member; isSelf: boolean }) {
  if (isSelf) {
    return <p className="text-xs text-muted-foreground">Tài khoản của bạn. Đổi mật khẩu ở trang Tài khoản.</p>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {member.active && <ChangeRoleDialog member={member} />}
      {member.active && (
        <ConfirmButton
          variant="outline"
          size="sm"
          title={`Gửi lại email cho ${member.name}?`}
          description="Nhân viên nhận một liên kết mới để đặt mật khẩu, có hiệu lực 2 ngày. Các liên kết cũ sẽ hết hiệu lực."
          confirmLabel="Gửi email"
          onConfirm={() => withToast(() => resendSetPasswordEmail({ id: member.id }))}
        >
          <MailIcon data-icon="inline-start" />
          Gửi lại email
        </ConfirmButton>
      )}
      {member.active ? (
        <ConfirmButton
          size="sm"
          title={`Khóa tài khoản ${member.name}?`}
          description="Người này bị đăng xuất khỏi mọi thiết bị ngay và không đăng nhập được cho tới khi được mở khóa."
          confirmLabel="Khóa tài khoản"
          onConfirm={() => withToast(() => setStaffActive({ id: member.id, active: false }))}
        >
          <LockIcon data-icon="inline-start" />
          Khóa
        </ConfirmButton>
      ) : (
        <ConfirmButton
          variant="outline"
          size="sm"
          title={`Mở khóa tài khoản ${member.name}?`}
          description="Người này đăng nhập lại được bằng mật khẩu cũ. Nếu họ quên, hãy gửi lại email đặt mật khẩu sau khi mở khóa."
          confirmLabel="Mở khóa"
          onConfirm={() => withToast(() => setStaffActive({ id: member.id, active: true }))}
        >
          <LockOpenIcon data-icon="inline-start" />
          Mở khóa
        </ConfirmButton>
      )}
    </div>
  );
}
