"use client";

import { ArrowRightIcon, MenuIcon, PhoneIcon, XIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SmartLink, siteButton } from "./button-link";
import { isActivePath, type NavItem } from "./site-nav";

/** Menu trên điện thoại: ngăn kéo có đủ liên kết, số điện thoại và nút chính. */
export function MobileNav({
  items,
  cta,
  phone,
  tel,
}: {
  items: NavItem[];
  cta: { label: string; href: string };
  phone: string;
  tel: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Mở menu"
        className="inline-flex size-11 items-center justify-center rounded-sm text-card-foreground hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:hidden"
      >
        <MenuIcon aria-hidden className="size-6" />
      </SheetTrigger>
      <SheetContent side="right" showCloseButton={false} className="gap-0 overflow-y-auto data-[side=right]:w-[min(88vw,24rem)]">
        <div className="flex h-16 shrink-0 items-center justify-between border-b pr-2 pl-5">
          <SheetTitle className="font-sans text-sm font-semibold tracking-wide text-card-foreground uppercase">Menu</SheetTitle>
          <SheetClose
            aria-label="Đóng menu"
            className="inline-flex size-11 items-center justify-center rounded-sm hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <XIcon aria-hidden className="size-5" />
          </SheetClose>
        </div>
        <nav aria-label="Menu di động" className="flex-1 px-5 py-4">
          <ul>
            {items.map((item) => (
              <li key={item.href + item.label} className="border-b last:border-b-0">
                <SmartLink
                  href={item.href}
                  onClick={close}
                  aria-current={isActivePath(pathname, item.href) ? "page" : undefined}
                  className="flex min-h-12 items-center font-display text-2xl text-card-foreground aria-[current=page]:text-gold-strong"
                >
                  {item.label}
                </SmartLink>
                {item.children.length > 0 && (
                  <ul className="mb-3 ml-1 border-l pl-4">
                    {item.children.map((child) => (
                      <li key={child.href}>
                        <SmartLink href={child.href} onClick={close} className="flex min-h-11 items-center text-[0.9375rem] text-foreground">
                          {child.label}
                        </SmartLink>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <div className="shrink-0 space-y-3 border-t p-5">
          <SmartLink href={cta.href} onClick={close} className={siteButton("primary", "w-full")}>
            {cta.label}
            <ArrowRightIcon aria-hidden />
          </SmartLink>
          <a href={`tel:${tel}`} className="flex min-h-11 items-center justify-center gap-2 text-[0.9375rem] font-semibold text-card-foreground">
            <PhoneIcon aria-hidden className="size-4" />
            {phone}
          </a>
        </div>
      </SheetContent>
    </Sheet>
  );
}
