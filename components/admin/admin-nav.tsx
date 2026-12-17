"use client";

import {
  BookOpenIcon,
  ConciergeBellIcon,
  HandshakeIcon,
  HistoryIcon,
  ImagesIcon,
  InboxIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  MapIcon,
  PanelsTopLeftIcon,
  UsersIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import type { Permission } from "@/modules/auth/lib/permissions";

/** Số hiển thị cạnh mục menu. */
export type AdminNavBadges = { inquiriesNew: number };

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Không có = mọi nhân viên đều thấy. */
  permission?: Permission;
  badge?: keyof AdminNavBadges;
};

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Vận hành",
    items: [
      { href: "/admin", label: "Tổng quan", icon: LayoutDashboardIcon },
      { href: "/admin/yeu-cau", label: "Yêu cầu tư vấn", icon: InboxIcon, permission: "inquiries", badge: "inquiriesNew" },
    ],
  },
  {
    label: "Nội dung",
    items: [
      { href: "/admin/tour", label: "Tour", icon: MapIcon, permission: "content" },
      { href: "/admin/dich-vu", label: "Dịch vụ", icon: ConciergeBellIcon, permission: "content" },
      { href: "/admin/cam-nang", label: "Cẩm nang", icon: BookOpenIcon, permission: "content" },
      { href: "/admin/doi-tac", label: "Đối tác", icon: HandshakeIcon, permission: "content" },
      { href: "/admin/hinh-anh", label: "Thư viện ảnh", icon: ImagesIcon, permission: "content" },
      { href: "/admin/noi-dung", label: "Nội dung website", icon: PanelsTopLeftIcon, permission: "settings" },
    ],
  },
  {
    label: "Hệ thống",
    items: [
      { href: "/admin/nhan-vien", label: "Nhân viên", icon: UsersIcon, permission: "staff" },
      { href: "/admin/nhat-ky", label: "Nhật ký", icon: HistoryIcon, permission: "audit" },
    ],
  },
];

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Menu quản trị. `permissions` do server tính bằng `can()`; ẩn mục chỉ để gọn giao diện, mỗi trang
 * vẫn tự kiểm quyền bằng `requirePage`.
 */
export function AdminNav({ permissions, badges }: { permissions: readonly Permission[]; badges: AdminNavBadges }) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const allowed = new Set(permissions);

  return NAV_GROUPS.map((group) => {
    const items = group.items.filter((item) => !item.permission || allowed.has(item.permission));
    if (items.length === 0) return null;
    return (
      <SidebarGroup key={group.label}>
        <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {items.map((item) => {
              const active = isActive(pathname, item.href);
              const badge = item.badge ? badges[item.badge] : 0;
              return (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    isActive={active}
                    tooltip={badge > 0 ? `${item.label} (${badge} mới)` : item.label}
                    className="h-9 md:h-8"
                    render={
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => isMobile && setOpenMobile(false)}
                      />
                    }
                  >
                    <item.icon />
                    <span>
                      {item.label}
                      {badge > 0 && <span className="sr-only">, {badge} mới</span>}
                    </span>
                  </SidebarMenuButton>
                  {badge > 0 && (
                    <SidebarMenuBadge aria-hidden className="bg-primary text-primary-foreground peer-data-active/menu-button:text-primary-foreground peer-hover/menu-button:text-primary-foreground">
                      {badge > 99 ? "99+" : badge}
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    );
  });
}
