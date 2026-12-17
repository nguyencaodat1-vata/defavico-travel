import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard, AuthFormSkeleton } from "@/modules/auth/components/auth-card";
import { LoginForm } from "@/modules/auth/components/login-form";
import { safeAdminPath } from "@/modules/auth/lib/safe-redirect";
import { getViewer } from "@/modules/auth/lib/session";

export const metadata: Metadata = { title: "Đăng nhập" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const NOTICES: Record<string, string> = {
  "da-dat-mat-khau": "Đã lưu mật khẩu mới. Hãy đăng nhập.",
};

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AuthCard title="Đăng nhập quản trị" description="Dành cho nhân viên Defavico Travel.">
      <Suspense fallback={<AuthFormSkeleton />}>
        <LoginGate searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function LoginGate({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = safeAdminPath(params.tiep);
  if (await getViewer()) redirect(next);
  const notice = typeof params.thongbao === "string" ? NOTICES[params.thongbao] : undefined;
  return <LoginForm next={next} notice={notice} />;
}
