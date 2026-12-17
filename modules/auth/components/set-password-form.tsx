"use client";

import { useActionState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { resetPassword } from "@/modules/auth/actions/password";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/modules/auth/lib/password-policy";
import { PasswordInput } from "./password-input";

export function SetPasswordForm({ token, email }: { token: string; email: string }) {
  const [state, action, pending] = useActionState(resetPassword, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={action} noValidate className="grid gap-5">
      {state && !state.ok && !errors && (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      <input type="hidden" name="token" value={token} />
      {/* Giúp trình quản lý mật khẩu gắn mật khẩu mới với đúng tài khoản. */}
      <input type="email" name="username" autoComplete="username" value={email} hidden readOnly />
      <Field data-invalid={!!errors?.password || undefined}>
        <FieldLabel htmlFor="password">Mật khẩu mới</FieldLabel>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          autoFocus
          required
          minLength={PASSWORD_MIN_LENGTH}
          maxLength={PASSWORD_MAX_LENGTH}
          aria-invalid={!!errors?.password || undefined}
          aria-describedby={errors?.password ? "password-mo-ta password-loi" : "password-mo-ta"}
        />
        <FieldDescription id="password-mo-ta">Ít nhất {PASSWORD_MIN_LENGTH} ký tự. Nên dùng một câu dễ nhớ.</FieldDescription>
        {errors?.password && <FieldError id="password-loi">{errors.password}</FieldError>}
      </Field>
      <Field data-invalid={!!errors?.confirm || undefined}>
        <FieldLabel htmlFor="confirm">Nhập lại mật khẩu mới</FieldLabel>
        <PasswordInput
          id="confirm"
          name="confirm"
          autoComplete="new-password"
          required
          maxLength={PASSWORD_MAX_LENGTH}
          aria-invalid={!!errors?.confirm || undefined}
          aria-describedby={errors?.confirm ? "confirm-loi" : undefined}
        />
        {errors?.confirm && <FieldError id="confirm-loi">{errors.confirm}</FieldError>}
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Spinner data-icon="inline-start" />}
        Lưu mật khẩu
      </Button>
    </form>
  );
}
