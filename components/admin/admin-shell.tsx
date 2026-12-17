"use client";

import { PanelLeftIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";

function SidebarToggle() {
  const { toggleSidebar, isMobile, open, openMobile } = useSidebar();
  const expanded = isMobile ? openMobile : open;
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleSidebar}
      aria-label={isMobile ? "Mở menu" : expanded ? "Thu gọn menu" : "Mở rộng menu"}
      aria-expanded={expanded}
      title="Ctrl/Cmd + B"
    >
      <PanelLeftIcon />
    </Button>
  );
}

function Brand() {
  const { isMobile, setOpenMobile } = useSidebar();
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size="lg"
          tooltip="Tổng quan"
          render={<Link href="/admin" onClick={() => isMobile && setOpenMobile(false)} />}
        >
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
          >
            D
          </span>
          <span className="grid min-w-0 flex-1 text-left leading-tight">
            <span className="truncate text-sm font-semibold">Defavico Travel</span>
            <span className="truncate text-xs text-muted-foreground">Quản trị</span>
          </span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

/**
 * Khung quản trị: thanh bên thu gọn được (Sheet trên điện thoại) và vùng nội dung. `sidebar` là phần
 * phụ thuộc người đăng nhập, do server dựng trong `<Suspense>`. Khung không kiểm quyền.
 */
export function AdminShell({ sidebar, children }: { sidebar: React.ReactNode; children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <a
        href="#noi-dung"
        className="sr-only z-50 rounded-md bg-background px-3 py-2 text-sm shadow focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Bỏ qua menu
      </a>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <Brand />
        </SidebarHeader>
        {sidebar}
        <SidebarRail aria-label="Thu gọn hoặc mở rộng menu" title="Thu gọn hoặc mở rộng menu" />
      </Sidebar>
      <SidebarInset id="noi-dung" tabIndex={-1} className="min-w-0 outline-none">
        <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b bg-background/95 px-2 backdrop-blur supports-backdrop-filter:bg-background/80 sm:px-4">
          <SidebarToggle />
          <Link href="/admin" className="text-sm font-semibold md:hidden">
            Defavico Travel
          </Link>
        </header>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
