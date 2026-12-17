import type { VariantProps } from "class-variance-authority";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Liên kết trông như nút (giữ vai trò "liên kết" cho trình đọc màn hình). `external` mở tab mới. */
export function AdminLinkButton({ href, external, variant = "default", size = "default", className, children }: {
  href: string;
  external?: boolean;
  className?: string;
  children: React.ReactNode;
} & VariantProps<typeof buttonVariants>) {
  const classes = cn(buttonVariants({ variant, size }), className);
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>{children}</a>
  ) : (
    <Link href={href} className={classes}>{children}</Link>
  );
}
