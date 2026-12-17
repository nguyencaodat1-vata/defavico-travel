import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS } from "@/modules/auth/lib/permissions";
import { formatDate } from "@/modules/audit/lib/format";
import type { StaffRow } from "@/modules/staff/queries/list-staff";
import { StaffRowActions } from "./staff-row-actions";

/** Danh sách nhân viên, xếp dọc trên điện thoại. */
export function StaffList({ staff, viewerId }: { staff: StaffRow[]; viewerId: string }) {
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {staff.map((member) => {
        const isSelf = member.id === viewerId;
        return (
          <li key={member.id} className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
            <div className="grid min-w-0 gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{member.name}</span>
                {isSelf && <Badge variant="outline">Bạn</Badge>}
                <Badge variant="secondary">{ROLE_LABELS[member.role]}</Badge>
                {member.active ? (
                  <Badge variant="outline" className="border-primary/30 text-primary">Đang hoạt động</Badge>
                ) : (
                  <Badge variant="destructive">Đã khóa</Badge>
                )}
              </div>
              <p className="text-sm break-all text-muted-foreground">{member.email}</p>
              <p className="text-xs text-muted-foreground">Tạo ngày {formatDate(member.createdAt)}</p>
            </div>
            <StaffRowActions member={member} isSelf={isSelf} />
          </li>
        );
      })}
    </ul>
  );
}
