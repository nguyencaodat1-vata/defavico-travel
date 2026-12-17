"use client";

import { MailWarningIcon, UserPlusIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { TextField } from "@/components/admin/form-fields";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import type { FieldErrors } from "@/lib/action-result";
import type { StaffRole } from "@/lib/db/schemas/auth.schema";
import { createStaff } from "@/modules/staff/actions/staff";
import { RolePicker } from "./role-picker";

const EMPTY = { name: "", email: "", role: "consultant" as StaffRole };

/** Nút "Thêm nhân viên" và hộp tạo tài khoản. Email lỗi thì giữ hộp mở và báo rõ. */
export function CreateStaffDialog() {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [emailWarning, setEmailWarning] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function reset() {
    setValues(EMPTY);
    setErrors({});
    setMessage(null);
    setEmailWarning(null);
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await createStaff(values);
        if (!result.ok) {
          setErrors(result.fieldErrors ?? {});
          setMessage(result.fieldErrors ? null : result.message);
          return;
        }
        if (!result.data.emailSent) {
          setEmailWarning(result.message ?? "Đã tạo tài khoản nhưng chưa gửi được email đặt mật khẩu.");
          return;
        }
        toast.add({ title: result.message, type: "success" });
        setOpen(false);
        reset();
      } catch {
        setMessage("Không kết nối được máy chủ. Hãy thử lại.");
      }
    });
  }

  return (
    <>
      <Button onClick={() => { reset(); setOpen(true); }}>
        <UserPlusIcon data-icon="inline-start" />
        Thêm nhân viên
      </Button>
      <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
        <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Thêm nhân viên</DialogTitle>
            <DialogDescription>
              Hệ thống tạo tài khoản rồi gửi email để nhân viên tự đặt mật khẩu. Liên kết có hiệu lực 2 ngày.
            </DialogDescription>
          </DialogHeader>
          {emailWarning ? (
            <>
              <Alert>
                <MailWarningIcon />
                <AlertTitle>Chưa gửi được email</AlertTitle>
                <AlertDescription>{emailWarning}</AlertDescription>
              </Alert>
              <DialogFooter>
                <Button onClick={() => { setOpen(false); reset(); }}>Đã hiểu</Button>
              </DialogFooter>
            </>
          ) : (
            <form method="post" onSubmit={submit} noValidate className="grid gap-5">
              {message && (
                <Alert variant="destructive">
                  <AlertDescription>{message}</AlertDescription>
                </Alert>
              )}
              <TextField
                label="Họ tên"
                value={values.name}
                onChange={(name) => setValues((v) => ({ ...v, name }))}
                error={errors.name}
                autoComplete="off"
                maxLength={120}
                required
                disabled={pending}
              />
              <TextField
                label="Email"
                type="email"
                inputMode="email"
                value={values.email}
                onChange={(email) => setValues((v) => ({ ...v, email }))}
                error={errors.email}
                autoComplete="off"
                maxLength={254}
                required
                disabled={pending}
              />
              <RolePicker
                idPrefix="tao-vai-tro"
                value={values.role}
                onChange={(role) => setValues((v) => ({ ...v, role }))}
                error={errors.role}
                disabled={pending}
              />
              <DialogFooter>
                <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
                  Hủy
                </Button>
                <Button type="submit" disabled={pending}>
                  {pending && <Spinner data-icon="inline-start" />}
                  Tạo tài khoản
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
