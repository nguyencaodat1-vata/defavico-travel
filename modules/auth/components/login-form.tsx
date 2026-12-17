"use client";

import { CircleCheckIcon } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { signIn } from "@/modules/auth/actions/sign-in";
import { PasswordInput } from "./password-input";

export function LoginForm({ next, notice }: { next: string; notice?: string }) {
  const [state, action, pending] = useActionState(signIn, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form
      action={action}
      noValidate
      // Tự gọi action để React không xóa các ô sau khi đăng nhập sai. Ô nhập không điều khiển bằng
      // state, nên chữ trình duyệt tự điền trước khi trang sẵn sàng vẫn còn.
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="grid gap-5"
    >
      {notice && !state && (
        <Alert>
          <CircleCheckIcon />
          <AlertDescription className="text-foreground">{notice}</AlertDescription>
        </Alert>
      )}
      {state && !state.ok && !errors && (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      <input type="hidden" name="next" value={next} />
      <Field data-invalid={!!errors?.email || undefined}>
        <FieldLabel htmlFor="email">Email</FieldLabel>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoFocus
          required
          aria-invalid={!!errors?.email || undefined}
          aria-describedby={errors?.email ? "email-loi" : undefined}
        />
        {errors?.email && <FieldError id="email-loi">{errors.email}</FieldError>}
      </Field>
      <Field data-invalid={!!errors?.password || undefined}>
        <div className="flex items-center justify-between gap-2">
          <FieldLabel htmlFor="password">Mật khẩu</FieldLabel>
          <Link href="/admin/quen-mat-khau" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Quên mật khẩu?
          </Link>
        </div>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          required
          aria-invalid={!!errors?.password || undefined}
          aria-describedby={errors?.password ? "password-loi" : undefined}
        />
        {errors?.password && <FieldError id="password-loi">{errors.password}</FieldError>}
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Spinner data-icon="inline-start" />}
        Đăng nhập
      </Button>
    </form>
  );
}
