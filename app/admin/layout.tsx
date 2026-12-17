import type { Metadata } from "next";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { adminSans } from "@/lib/fonts";
import { cn } from "@/lib/utils";
import "../globals.css";

export const metadata: Metadata = {
  title: { default: "Quản trị Defavico Travel", template: "%s | Quản trị Defavico" },
  robots: { index: false, follow: false },
};

/**
 * Root layout của khu quản trị, chỉ có khung HTML. Kiểm tra đăng nhập nằm ở từng trang
 * (`requirePage`) và từng Server Action (`authorize`), không ở layout.
 */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={cn("theme-admin", adminSans.variable)}>
      <body className="min-h-dvh">
        <NuqsAdapter>
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster />
        </NuqsAdapter>
      </body>
    </html>
  );
}
