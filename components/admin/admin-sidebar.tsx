"use client";

import { ExternalLinkIcon } from "lucide-react";
import {
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import type { Permission } from "@/modules/auth/lib/permissions";
import { AdminNav, type AdminNavBadges } from "./admin-nav";
import { UserMenu } from "./user-menu";

/** Phần thanh bên phụ thuộc người đăng nhập: menu theo quyền, xem website, menu tài khoản. */
export function AdminSidebarBody({ viewer, permissions, badges }: {
  viewer: { name: string; email: string; roleLabel: string };
  permissions: readonly Permission[];
  badges: AdminNavBadges;
}) {
  return (
    <>
      <SidebarContent>
        <nav aria-label="Menu quản trị" className="contents">
          <AdminNav permissions={permissions} badges={badges} />
        </nav>
      </SidebarContent>
      <SidebarSeparator className="mx-0" />
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Xem website (mở tab mới)"
              className="h-9 md:h-8"
              render={<a href="/" target="_blank" rel="noopener noreferrer" />}
            >
              <ExternalLinkIcon />
              <span>
                Xem website<span className="sr-only"> (mở tab mới)</span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <UserMenu name={viewer.name} email={viewer.email} roleLabel={viewer.roleLabel} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </>
  );
}

const SKELETON_WIDTHS = ["w-24", "w-32", "w-16", "w-20", "w-28", "w-24", "w-32"];

/** Chỗ giữ thanh bên trong lúc đọc phiên. */
export function AdminSidebarSkeleton() {
  return (
    <>
      <SidebarContent aria-busy="true" className="px-2 py-4">
        <span className="sr-only">Đang tải menu</span>
        <div className="grid gap-3">
          {SKELETON_WIDTHS.map((width, i) => (
            <div key={i} className="flex h-8 items-center gap-2 px-2">
              <Skeleton className="size-4 rounded-md" />
              <Skeleton className={`h-4 ${width} group-data-[collapsible=icon]:hidden`} />
            </div>
          ))}
        </div>
      </SidebarContent>
      <SidebarSeparator className="mx-0" />
      <SidebarFooter>
        <div className="flex h-12 items-center gap-2 px-2">
          <Skeleton className="size-8 rounded-lg" />
          <div className="grid flex-1 gap-1 group-data-[collapsible=icon]:hidden">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      </SidebarFooter>
    </>
  );
}
