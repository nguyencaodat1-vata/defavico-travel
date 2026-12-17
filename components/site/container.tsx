import { cn } from "@/lib/utils";

/** Khung nội dung 1320px với lề co giãn, dùng cho mọi khối của trang khách. */
export function Container({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-[1320px] px-[clamp(1.25rem,5.45vw,6.25rem)] 2xl:px-0", className)} {...props} />;
}
