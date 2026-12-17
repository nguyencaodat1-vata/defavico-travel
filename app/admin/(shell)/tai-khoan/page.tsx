import type { Metadata } from "next";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChangePasswordForm } from "@/modules/auth/components/change-password-form";
import { OtherSessions } from "@/modules/auth/components/other-sessions";
import { ROLE_LABELS } from "@/modules/auth/lib/permissions";
import { requirePage } from "@/modules/auth/lib/session";
import { countActiveSessions } from "@/modules/auth/queries/sessions";

export const metadata: Metadata = { title: "Tài khoản" };

export default function AccountPage() {
  return (
    <AdminBoundary>
      <AccountContent />
    </AdminBoundary>
  );
}

async function AccountContent() {
  const viewer = await requirePage();
  const activeSessions = await countActiveSessions(viewer.id);
  return (
    <AdminPage title="Tài khoản" description="Thông tin đăng nhập của bạn.">
      <div className="grid max-w-3xl gap-6">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Thông tin</h2>
            </CardTitle>
            <CardDescription>Cần đổi họ tên, email hay vai trò, hãy nhờ quản trị viên.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3 text-sm">
              {[
                ["Họ tên", viewer.name],
                ["Email", viewer.email],
                ["Vai trò", ROLE_LABELS[viewer.role]],
              ].map(([label, value]) => (
                <div key={label} className="grid gap-0.5 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-4">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium break-all">{value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Đổi mật khẩu</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ChangePasswordForm email={viewer.email} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Thiết bị đang đăng nhập</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <OtherSessions activeSessions={activeSessions} />
          </CardContent>
        </Card>
      </div>
    </AdminPage>
  );
}
