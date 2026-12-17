import type { InquiryStatus } from "@/lib/db/schemas/inquiry.schema";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { INQUIRY_STATUS_LABELS } from "@/modules/inquiries/lib/status";

const VARIANTS: Record<InquiryStatus, React.ComponentProps<typeof Badge>["variant"]> = {
  new: "default",
  in_progress: "secondary",
  won: "outline",
  cancelled: "outline",
};

export function InquiryStatusBadge({ status, className }: { status: InquiryStatus; className?: string }) {
  return (
    <Badge variant={VARIANTS[status]} className={cn(status === "cancelled" && "text-muted-foreground", className)}>
      {INQUIRY_STATUS_LABELS[status]}
    </Badge>
  );
}
