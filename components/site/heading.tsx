import { cn } from "@/lib/utils";

/** Dòng chữ hoa nhỏ phía trên tiêu đề. */
export function Kicker({ children, tone = "light", className }: { children: React.ReactNode; tone?: "light" | "dark"; className?: string }) {
  if (!children) return null;
  return (
    <p
      className={cn(
        "flex items-center gap-3 text-[0.6875rem] font-bold tracking-[0.2em] uppercase before:h-px before:w-7 before:shrink-0 before:bg-current",
        tone === "dark" ? "text-gold-soft" : "text-gold-strong",
        className,
      )}
    >
      {children}
    </p>
  );
}

/**
 * Tiêu đề hai phần: dòng đầu chữ thường, các dòng sau nghiêng. `title` chứa ký tự xuống dòng do
 * nhân viên nhập. `stacked` đặt hai phần trên hai dòng.
 */
export function SplitTitle({ title, stacked = false }: { title: string; stacked?: boolean }) {
  const [first = "", ...rest] = title.split(/\r?\n/);
  if (!rest.length) return <>{first}</>;
  return (
    <>
      {first}
      {stacked ? <br /> : " "}
      <em>{rest.join(" ")}</em>
    </>
  );
}
