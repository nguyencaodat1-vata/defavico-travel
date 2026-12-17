"use client";

import { ChevronDownIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { SmartLink } from "./button-link";

export type NavChild = { label: string; href: string };
export type NavItem = { label: string; href: string; children: NavChild[] };

/** Trang hiện tại có thuộc mục `href` không (bỏ query và hash). */
export function isActivePath(pathname: string, href: string): boolean {
  const path = href.split(/[?#]/)[0] ?? "";
  if (!path.startsWith("/")) return false;
  if (path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(`${path}/`);
}

const linkClass =
  "inline-flex min-h-11 items-center px-3 text-[0.9375rem] text-foreground transition-colors hover:text-gold-strong focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring aria-[current=page]:font-semibold aria-[current=page]:text-card-foreground";

/** Thanh menu chính: bàn phím, rê chuột và chạm đều mở được menu con. */
export function SiteNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const baseId = useId();
  const [open, setOpen] = useState<string | null>(null);
  const toggles = useRef(new Map<string, HTMLButtonElement>());

  return (
    <nav aria-label="Menu chính">
      <ul className="flex items-center">
        {items.map((item) => {
          const active = isActivePath(pathname, item.href);
          const current = active ? "page" : undefined;
          if (!item.children.length) {
            return (
              <li key={item.href + item.label}>
                <SmartLink href={item.href} aria-current={current} className={linkClass}>
                  {item.label}
                </SmartLink>
              </li>
            );
          }
          const key = item.href + item.label;
          const menuId = `${baseId}-${key}`;
          const isOpen = open === key;
          return (
            <li
              key={key}
              className="relative"
              onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(key)}
              onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(null)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setOpen(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape" && isOpen) {
                  setOpen(null);
                  toggles.current.get(key)?.focus();
                }
              }}
            >
              <div className="flex items-center">
                <SmartLink href={item.href} aria-current={current} className={cn(linkClass, "pr-1")}>
                  {item.label}
                </SmartLink>
                <button
                  type="button"
                  ref={(el) => {
                    if (el) toggles.current.set(key, el);
                    else toggles.current.delete(key);
                  }}
                  aria-expanded={isOpen}
                  aria-controls={menuId}
                  aria-label={`Menu con của ${item.label}`}
                  onClick={(e) => {
                    const mouse = (e.nativeEvent as PointerEvent).pointerType === "mouse";
                    setOpen((cur) => (mouse ? key : cur === key ? null : key));
                  }}
                  className="inline-flex min-h-11 w-8 items-center justify-center text-foreground hover:text-gold-strong focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
                >
                  <ChevronDownIcon aria-hidden className={cn("size-4 transition-transform duration-150", isOpen && "rotate-180")} />
                </button>
              </div>
              <div
                id={menuId}
                data-open={isOpen}
                className="invisible absolute top-full left-0 z-10 min-w-64 -translate-y-1 pt-2 opacity-0 transition-[opacity,translate,visibility] duration-150 data-[open=true]:visible data-[open=true]:translate-y-0 data-[open=true]:opacity-100"
              >
                <ul className="rounded-sm border bg-popover py-2 shadow-lg">
                  {item.children.map((child) => (
                    <li key={child.href}>
                      <SmartLink
                        href={child.href}
                        onClick={() => setOpen(null)}
                        className="flex min-h-11 items-center px-5 text-[0.9375rem] text-popover-foreground transition-colors hover:bg-secondary hover:text-gold-strong focus-visible:bg-secondary focus-visible:outline-none"
                      >
                        {child.label}
                      </SmartLink>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Menu hiển thị tạm khi chưa biết đường dẫn hiện tại (lúc dựng sẵn). */
export function SiteNavFallback({ items }: { items: NavItem[] }) {
  return (
    <nav aria-label="Menu chính">
      <ul className="flex items-center">
        {items.map((item) => (
          <li key={item.href + item.label}>
            <SmartLink href={item.href} className={linkClass}>
              {item.label}
            </SmartLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
