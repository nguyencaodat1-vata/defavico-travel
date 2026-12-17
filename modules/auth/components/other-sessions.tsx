"use client";

import { LogOutIcon } from "lucide-react";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { toast } from "@/components/ui/toast";
import { signOutOtherSessions } from "@/modules/auth/actions/account";

/** Số thiết bị đang đăng nhập và nút đăng xuất các thiết bị khác. */
export function OtherSessions({ activeSessions }: { activeSessions: number }) {
  const others = Math.max(0, activeSessions - 1);
  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">
        {others === 0
          ? "Bạn chỉ đang đăng nhập trên thiết bị này."
          : `Ngoài thiết bị này, bạn còn đăng nhập trên ${others} thiết bị khác.`}
      </p>
      <div>
        <ConfirmButton
          variant="outline"
          disabled={others === 0}
          title="Đăng xuất các thiết bị khác?"
          description="Mọi phiên đăng nhập khác của bạn bị thu hồi ngay. Thiết bị này vẫn giữ đăng nhập."
          confirmLabel="Đăng xuất các thiết bị khác"
          onConfirm={async () => {
            const result = await signOutOtherSessions();
            if (result.ok && result.message) toast.add({ title: result.message, type: "success" });
            return result;
          }}
        >
          <LogOutIcon data-icon="inline-start" />
          Đăng xuất các thiết bị khác
        </ConfirmButton>
      </div>
    </div>
  );
}
