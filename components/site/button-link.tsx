import Link from "next/link";
import { cn } from "@/lib/utils";

const VARIANTS = {
  primary: "bg-deep text-deep-foreground hover:bg-deep/90",
  gold: "bg-[#efc77d] text-[#192f32] hover:bg-[#e9bd6b]",
  outline: "border border-input bg-card text-card-foreground hover:bg-secondary",
} as const;

/** Lớp nút của trang khách, dùng chung cho `<button>` và `<Link>`. Cao tối thiểu 48px cho màn hình chạm. */
export function siteButton(variant: keyof typeof VARIANTS = "primary", className?: string) {
  return cn(
    "inline-flex min-h-12 items-center justify-center gap-3 rounded-sm px-6 text-sm font-semibold transition-[background-color,scale] duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0",
    VARIANTS[variant],
    className,
  );
}

type SmartLinkProps = Omit<React.ComponentProps<"a">, "href"> & { href: string };

/** `<Link>` cho đường dẫn nội bộ, `<a>` cho `https:`, `mailto:`, `tel:`. Trang ngoài mở tab mới. */
export function SmartLink({ href, children, ...props }: SmartLinkProps) {
  if (href.startsWith("/") || href.startsWith("#")) {
    return (
      <Link href={href} {...props}>
        {children}
      </Link>
    );
  }
  const external = href.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return (
    <a href={href} {...external} {...props}>
      {children}
    </a>
  );
}

export function ButtonLink({ variant, className, ...props }: SmartLinkProps & { variant?: keyof typeof VARIANTS }) {
  return <SmartLink className={siteButton(variant, className)} {...props} />;
}
