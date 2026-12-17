import type { PublishStatus } from "@/lib/db/schemas/catalog.schema";
import { Badge } from "@/components/ui/badge";

export const PUBLISH_STATUS_LABELS: Record<PublishStatus, string> = { draft: "Bản nháp", published: "Đang hiển thị" };

export function PublishBadge({ status }: { status: PublishStatus }) {
  return <Badge variant={status === "published" ? "default" : "secondary"}>{PUBLISH_STATUS_LABELS[status]}</Badge>;
}
