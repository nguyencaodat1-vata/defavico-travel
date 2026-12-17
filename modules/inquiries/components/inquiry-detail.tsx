import { ExternalLinkIcon, MailIcon, PhoneIcon } from "lucide-react";
import { formatDateTime } from "@/modules/audit/lib/format";
import type { Viewer } from "@/modules/auth/lib/session";
import {
  AssigneeForm,
  DeleteInquiryButton,
  EmailDeliveryList,
  NoteComposer,
  StatusForm,
} from "@/modules/inquiries/components/inquiry-detail-actions";
import { InquiryStatusBadge } from "@/modules/inquiries/components/inquiry-status-badge";
import { canManageInquiryData } from "@/modules/inquiries/lib/access";
import { formatIsoDate } from "@/modules/inquiries/lib/dates";
import { INQUIRY_KIND_LABELS, INQUIRY_STATUS_LABELS } from "@/modules/inquiries/lib/status";
import type { InquiryDetail } from "@/modules/inquiries/queries/admin";

/** Trang chi tiết một yêu cầu: khách và chuyến đi, thao tác xử lý, lịch sử. */
export function InquiryDetailView({ inquiry, staff, viewer }: {
  inquiry: InquiryDetail;
  staff: { id: string; name: string }[];
  viewer: Viewer;
}) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="grid min-w-0 content-start gap-6 lg:col-start-1 lg:row-start-1">
        <ContactCard inquiry={inquiry} />
        <TripCard inquiry={inquiry} />
      </div>

      <div className="grid min-w-0 content-start gap-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <Card title="Trạng thái" aside={<InquiryStatusBadge status={inquiry.status} />}>
          <StatusForm key={inquiry.status} id={inquiry.id} status={inquiry.status} />
        </Card>
        <Card title="Người phụ trách">
          <AssigneeForm
            key={inquiry.assignee?.id ?? "chua-giao"}
            id={inquiry.id}
            assignee={inquiry.assignee ? { id: inquiry.assignee.id, name: inquiry.assignee.name } : null}
            staff={staff}
            viewerId={viewer.id}
          />
        </Card>
        <Card title="Email tự động">
          <EmailDeliveryList
            id={inquiry.id}
            hasCustomerEmail={!!inquiry.email}
            emails={inquiry.emails.map((e) => ({
              recipient: e.recipient,
              state: e.state,
              attempts: e.attempts,
              lastError: e.lastError,
              sentAt: e.sentAt,
              updatedAt: e.updatedAt,
            }))}
          />
        </Card>
        {canManageInquiryData(viewer.role) && (
          <Card title="Xóa dữ liệu">
            <p className="text-sm text-muted-foreground">
              Khi khách yêu cầu xóa dữ liệu cá nhân, xóa hẳn yêu cầu này. Nhật ký chỉ ghi lại mã yêu cầu.
            </p>
            <div>
              <DeleteInquiryButton id={inquiry.id} reference={inquiry.reference} />
            </div>
          </Card>
        )}
      </div>

      <Card title="Lịch sử xử lý" className="lg:col-start-1 lg:row-start-2">
        <NoteComposer id={inquiry.id} />
        <Timeline events={inquiry.events} />
      </Card>
    </div>
  );
}

function Card({ title, aside, className, children }: { title: string; aside?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={`grid min-w-0 content-start gap-4 rounded-lg border bg-card p-4 sm:p-5 ${className ?? ""}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function ContactCard({ inquiry }: { inquiry: InquiryDetail }) {
  const link = "inline-flex min-h-9 items-center gap-2 break-all underline-offset-4 hover:underline";
  return (
    <Card title="Liên hệ khách">
      <div className="grid gap-2">
        <p className="text-lg font-medium break-words">{inquiry.fullName}</p>
        <ul className="grid gap-1">
          {inquiry.email && (
            <li>
              <a href={`mailto:${inquiry.email}`} className={link}>
                <MailIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                {inquiry.email}
              </a>
            </li>
          )}
          {inquiry.phone && (
            <li>
              <a href={`tel:${inquiry.phone}`} className={link}>
                <PhoneIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                {inquiry.phone}
              </a>
            </li>
          )}
        </ul>
        <p className="text-xs text-muted-foreground">
          Khách đồng ý cho Defavico liên hệ lúc {formatDateTime(inquiry.consentAt)}.
        </p>
      </div>
    </Card>
  );
}

function publicHref(inquiry: InquiryDetail): { href: string; label: string } | null {
  if (inquiry.tour?.status === "published") return { href: `/tours/${inquiry.tour.slug}`, label: "Xem trang tour" };
  if (inquiry.service?.status === "published") return { href: `/dich-vu/${inquiry.service.slug}`, label: "Xem trang dịch vụ" };
  return null;
}

function TripCard({ inquiry }: { inquiry: InquiryDetail }) {
  const page = publicHref(inquiry);
  const missing = <span className="text-muted-foreground">Chưa nêu</span>;
  return (
    <Card title="Thông tin chuyến đi">
      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <Item label={INQUIRY_KIND_LABELS[inquiry.kind]} wide>
          <span className="font-medium">{inquiry.subject}</span>
          {page && (
            <a href={page.href} target="_blank" rel="noopener" className="ml-2 inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline">
              {page.label}
              <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
              <span className="sr-only">(mở thẻ mới)</span>
            </a>
          )}
        </Item>
        <Item label="Số khách">{inquiry.partySize.toLocaleString("vi-VN")} người</Item>
        <Item label="Điểm đến mong muốn">{inquiry.destination || missing}</Item>
        <Item label="Ngày đi dự kiến">{inquiry.departureDate ? formatIsoDate(inquiry.departureDate) : missing}</Item>
        <Item label="Ngày về dự kiến">{inquiry.returnDate ? formatIsoDate(inquiry.returnDate) : missing}</Item>
        <Item label="Nhu cầu khác" wide>
          {inquiry.notes ? <span className="whitespace-pre-wrap">{inquiry.notes}</span> : <span className="text-muted-foreground">Không có</span>}
        </Item>
      </dl>
    </Card>
  );
}

function Item({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={wide ? "grid min-w-0 gap-1 sm:col-span-2" : "grid min-w-0 gap-1"}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}

function eventTitle(event: InquiryDetail["events"][number]): string {
  switch (event.type) {
    case "created":
      return "Khách gửi yêu cầu qua website";
    case "status":
      return event.fromStatus && event.toStatus
        ? `Chuyển từ "${INQUIRY_STATUS_LABELS[event.fromStatus]}" sang "${INQUIRY_STATUS_LABELS[event.toStatus]}"`
        : "Đổi trạng thái";
    case "note":
      return "Ghi chú";
    case "assignment":
      return event.note || "Đổi người phụ trách";
  }
}

function Timeline({ events }: { events: InquiryDetail["events"] }) {
  return (
    <ol className="grid gap-4 border-t pt-4">
      {events.map((event) => (
        <li key={event.id} className="grid gap-1 border-l-2 pl-4">
          <p className="text-sm font-medium">{eventTitle(event)}</p>
          {event.type !== "assignment" && event.note && <p className="text-sm break-words whitespace-pre-wrap">{event.note}</p>}
          <p className="text-xs text-muted-foreground">
            {event.authorName} · <time dateTime={event.createdAt.toISOString()}>{formatDateTime(event.createdAt)}</time>
          </p>
        </li>
      ))}
    </ol>
  );
}
