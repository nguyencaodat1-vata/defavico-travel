"use client";

import { useState, useTransition } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import type { FieldErrors } from "@/lib/action-result";
import { changePassword } from "@/modules/auth/actions/account";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/modules/auth/lib/password-policy";
import { PasswordInput } from "./password-input";

const EMPTY = { currentPassword: "", password: "", confirm: "", signOutOthers: true };

export function ChangePasswordForm({ email }: { email: string }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function set<K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await changePassword(values);
        if (!result.ok) {
          setErrors(result.fieldErrors ?? {});
          setMessage(result.fieldErrors ? null : result.message);
          return;
        }
        setValues(EMPTY);
        setErrors({});
        setMessage(null);
        toast.add({ title: result.message, type: "success" });
      } catch {
        setMessage("Không kết nối được máy chủ. Hãy thử lại.");
      }
    });
  }

  const field = (key: "currentPassword" | "password" | "confirm") => ({
    id: `doi-mk-${key}`,
    value: values[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(key, e.target.value),
    disabled: pending,
    maxLength: PASSWORD_MAX_LENGTH,
    "aria-invalid": !!errors[key] || undefined,
  });

  return (
    <form method="post" onSubmit={submit} noValidate className="grid max-w-md gap-5">
      {message && (
        <Alert variant="destructive">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      <input type="email" name="username" autoComplete="username" value={email} hidden readOnly />
      <Field data-invalid={!!errors.currentPassword || undefined}>
        <FieldLabel htmlFor="doi-mk-currentPassword">Mật khẩu hiện tại</FieldLabel>
        <PasswordInput {...field("currentPassword")} autoComplete="current-password" aria-describedby={errors.currentPassword ? "doi-mk-currentPassword-loi" : undefined} />
        {errors.currentPassword && <FieldError id="doi-mk-currentPassword-loi">{errors.currentPassword}</FieldError>}
      </Field>
      <Field data-invalid={!!errors.password || undefined}>
        <FieldLabel htmlFor="doi-mk-password">Mật khẩu mới</FieldLabel>
        <PasswordInput
          {...field("password")}
          autoComplete="new-password"
          aria-describedby={errors.password ? "doi-mk-password-mo-ta doi-mk-password-loi" : "doi-mk-password-mo-ta"}
        />
        <FieldDescription id="doi-mk-password-mo-ta">Ít nhất {PASSWORD_MIN_LENGTH} ký tự.</FieldDescription>
        {errors.password && <FieldError id="doi-mk-password-loi">{errors.password}</FieldError>}
      </Field>
      <Field data-invalid={!!errors.confirm || undefined}>
        <FieldLabel htmlFor="doi-mk-confirm">Nhập lại mật khẩu mới</FieldLabel>
        <PasswordInput {...field("confirm")} autoComplete="new-password" aria-describedby={errors.confirm ? "doi-mk-confirm-loi" : undefined} />
        {errors.confirm && <FieldError id="doi-mk-confirm-loi">{errors.confirm}</FieldError>}
      </Field>
      <Field orientation="horizontal">
        <Checkbox
          id="doi-mk-signOutOthers"
          checked={values.signOutOthers}
          onCheckedChange={(checked) => set("signOutOthers", checked === true)}
          disabled={pending}
        />
        <FieldLabel htmlFor="doi-mk-signOutOthers" className="font-normal">
          Đăng xuất khỏi các thiết bị khác
        </FieldLabel>
      </Field>
      <div>
        <Button type="submit" disabled={pending}>
          {pending && <Spinner data-icon="inline-start" />}
          Đổi mật khẩu
        </Button>
      </div>
    </form>
  );
}
