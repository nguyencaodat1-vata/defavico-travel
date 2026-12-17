import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { AuthCard, AuthFormSkeleton } from "@/modules/auth/components/auth-card";
import { SetPasswordForm } from "@/modules/auth/components/set-password-form";
import { findSetPasswordTarget } from "@/modules/auth/queries/set-password";

export const metadata: Metadata = { title: "Đặt mật khẩu", referrer: "no-referrer" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function SetPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AuthCard
      title="Đặt mật khẩu"
      description="Chọn mật khẩu để đăng nhập trang quản trị."
      footer={
        <Link href="/admin/dang-nhap" className="underline-offset-4 hover:text-foreground hover:underline">
          Quay lại đăng nhập
        </Link>
      }
    >
      <Suspense fallback={<AuthFormSkeleton />}>
        <SetPasswordGate searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function SetPasswordGate({ searchParams }: { searchParams: SearchParams }) {
  const { token } = await searchParams;
  const target = typeof token === "string" ? await findSetPasswordTarget(token) : null;
  if (!target || typeof token !== "string") {
    return (
      <div className="grid gap-4">
        <p className="text-sm text-muted-foreground">
          Liên kết đã hết hạn, đã được dùng hoặc không đúng. Hãy yêu cầu liên kết mới.
        </p>
        <Link href="/admin/quen-mat-khau" className={buttonVariants({ size: "lg", className: "w-full" })}>
          Gửi lại liên kết
        </Link>
      </div>
    );
  }
  return <SetPasswordForm token={token} email={target.email} />;
}
