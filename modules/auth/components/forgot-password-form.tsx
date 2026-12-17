"use client";

import { MailCheckIcon } from "lucide-react";
import { useActionState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { requestPasswordReset } from "@/modules/auth/actions/password";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, null);
  const error = state && !state.ok ? state : null;

  if (state?.ok) {
    return (
      <Alert>
        <MailCheckIcon />
        <AlertDescription className="text-foreground">{state.message}</AlertDescription>
      </Alert>
    );
  }

  return (
    <form action={action} noValidate className="grid gap-5">
      {error && !error.fieldErrors && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      <Field data-invalid={!!error?.fieldErrors?.email || undefined}>
        <FieldLabel htmlFor="email">Email đăng nhập</FieldLabel>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoFocus
          required
          aria-invalid={!!error?.fieldErrors?.email || undefined}
          aria-describedby={error?.fieldErrors?.email ? "email-mo-ta email-loi" : "email-mo-ta"}
        />
        <FieldDescription id="email-mo-ta">Chúng tôi sẽ gửi liên kết đặt mật khẩu tới email này.</FieldDescription>
        {error?.fieldErrors?.email && <FieldError id="email-loi">{error.fieldErrors.email}</FieldError>}
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Spinner data-icon="inline-start" />}
        Gửi liên kết
      </Button>
    </form>
  );
}
