import { ChevronRightIcon, CircleAlertIcon, CircleCheckIcon, MailWarningIcon } from "lucide-react";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatElapsed } from "@/modules/audit/lib/format";
import { INQUIRY_KIND_LABELS, INQUIRY_STATUS_LABELS, INQUIRY_STATUSES } from "@/modules/inquiries/lib/status";
import { computeReadiness, SITE_CONTENT_HREF } from "@/modules/staff/lib/readiness";
import type { ContentOverview, InquiryOverview } from "@/modules/staff/queries/overview";

/** Đường dẫn chi tiết một yêu cầu tư vấn. */
const inquiryHref = (id: string) => `/admin/yeu-cau/${id}`;
const MAX_LINKS = 5;

function SectionHeading({ id, title, href, linkLabel }: { id: string; title: string; href: string; linkLabel: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <h2 id={id} className="text-base font-semibold">
        {title}
      </h2>
      <Link href={href} className="inline-flex items-center gap-0.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
        {linkLabel}
        <ChevronRightIcon className="size-4" aria-hidden />
      </Link>
    </div>
  );
}

function Stat({ label, value, href, emphasis }: { label: string; value: number; href: string; emphasis?: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-col gap-1 rounded-lg border bg-card p-4 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
        emphasis && value > 0 && "border-primary/40 bg-primary/5",
      )}
    >
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-2xl font-semibold tabular-nums">{value.toLocaleString("vi-VN")}</span>
    </Link>
  );
}

export function InquiryOverviewSection({ data, now }: { data: InquiryOverview; now: Date }) {
  return (
    <section aria-labelledby="tong-quan-yeu-cau" className="grid gap-4">
      <SectionHeading id="tong-quan-yeu-cau" title="Yêu cầu tư vấn" href="/admin/yeu-cau" linkLabel="Xem tất cả" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {INQUIRY_STATUSES.map((status) => (
          <Stat
            key={status}
            label={INQUIRY_STATUS_LABELS[status]}
            value={data.counts[status]}
            href="/admin/yeu-cau"
            emphasis={status === "new"}
          />
        ))}
      </div>
      {data.failedEmails > 0 && (
        <Alert variant="destructive">
          <MailWarningIcon />
          <AlertTitle>{data.failedEmails.toLocaleString("vi-VN")} email thông báo chưa gửi được</AlertTitle>
          <AlertDescription>
            Khách hoặc bộ phận bán hàng có thể chưa nhận được thông báo. <Link href="/admin/yeu-cau">Xem yêu cầu</Link>
          </AlertDescription>
        </Alert>
      )}
      <Card size="sm">
        <CardHeader>
          <CardTitle>
            <h3>Đang chờ xử lý</h3>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.waiting.length === 0 ? (
            <p className="text-sm text-muted-foreground">Không có yêu cầu nào đang chờ.</p>
          ) : (
            <ul className="-mx-2 divide-y">
              {data.waiting.map((inquiry) => (
                <li key={inquiry.id}>
                  <Link
                    href={inquiryHref(inquiry.id)}
                    className="flex min-h-11 items-center gap-3 rounded-md px-2 py-2.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <span className="truncate font-medium">{inquiry.subject}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        <span className="font-mono">{inquiry.reference}</span> · {INQUIRY_KIND_LABELS[inquiry.kind]} ·{" "}
                        {inquiry.partySize} khách
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-xs text-muted-foreground">
                      chờ <span className="font-medium text-foreground">{formatElapsed(inquiry.createdAt, now)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

export function ContentOverviewSection({ data, canEditSite }: { data: ContentOverview; canEditSite: boolean }) {
  const items = computeReadiness(data.tours, data.site);
  const pending = items.filter((i) => !i.done).length;
  return (
    <section aria-labelledby="tong-quan-noi-dung" className="grid gap-4">
      <SectionHeading id="tong-quan-noi-dung" title="Tour" href="/admin/tour" linkLabel="Quản lý tour" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Đang hiển thị" value={data.statusCounts.published} href="/admin/tour" />
        <Stat label="Bản nháp" value={data.statusCounts.draft} href="/admin/tour" />
      </div>
      <Card size="sm">
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            <h3>Cần hoàn thiện trước khi chạy thật</h3>
            <Badge variant={pending > 0 ? "secondary" : "outline"}>
              {pending > 0 ? `Còn ${pending} mục` : "Đã xong"}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-4">
            {items.map((item) => {
              const siteItem = item.key === "legal" || item.key === "chat";
              const linkable = !siteItem || canEditSite;
              const shown = item.links.slice(0, MAX_LINKS);
              const more = item.links.length - shown.length;
              return (
                <li key={item.key} className="flex gap-3">
                  {item.done ? (
                    <CircleCheckIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  ) : (
                    <CircleAlertIcon className="mt-0.5 size-4 shrink-0 text-(--gold-strong)" aria-hidden />
                  )}
                  <div className="grid min-w-0 flex-1 gap-1">
                    <p className="font-medium">
                      {item.title}
                      {!item.done && item.links.length > 0 && !siteItem && (
                        <span className="text-muted-foreground"> ({item.links.length})</span>
                      )}
                      <span className="sr-only">{item.done ? ": đã xong" : ": cần xử lý"}</span>
                    </p>
                    {item.done ? (
                      <p className="text-sm text-muted-foreground">Đã xong.</p>
                    ) : (
                      <>
                        <p className="text-sm text-muted-foreground">
                          {item.hint}
                          {siteItem && !canEditSite && " Cần quản trị viên cập nhật."}
                        </p>
                        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                          {shown.map((link) => (
                            <li key={link.id} className="min-w-0">
                              {linkable ? (
                                <Link href={link.href} className="underline underline-offset-4 hover:text-primary">
                                  {link.label}
                                </Link>
                              ) : (
                                <span>{link.label}</span>
                              )}
                              {link.detail && <span className="text-muted-foreground"> ({link.detail})</span>}
                            </li>
                          ))}
                          {more > 0 && (
                            <li>
                              <Link href={siteItem ? SITE_CONTENT_HREF : "/admin/tour"} className="text-muted-foreground underline underline-offset-4 hover:text-foreground">
                                và {more} tour khác
                              </Link>
                            </li>
                          )}
                        </ul>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </section>
  );
}
