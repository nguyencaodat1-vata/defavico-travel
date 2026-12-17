import { defineRelationsPart } from "drizzle-orm";
import { index, integer, pgEnum, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { dateCol, id, timestampCol, timestamps } from "./_columns";
import { users } from "./auth.schema";
import { services, tours } from "./catalog.schema";

export const inquiryKind = pgEnum("inquiry_kind", ["tour", "service", "custom"]);
export type InquiryKind = (typeof inquiryKind.enumValues)[number];

/** Mới tiếp nhận → Đang tư vấn → Đã chốt / Đã hủy. Nhãn ở `modules/inquiries/lib/status.ts`. */
export const inquiryStatus = pgEnum("inquiry_status", ["new", "in_progress", "won", "cancelled"]);
export type InquiryStatus = (typeof inquiryStatus.enumValues)[number];

export const inquiries = pgTable(
  "inquiries",
  {
    id: id(),
    /** Mã đưa cho khách, dạng `TV-XXXXXXXX`. */
    reference: text("reference").notNull().unique(),
    /** Khóa chống gửi trùng do form sinh (UUID). */
    requestKey: uuid("request_key").notNull().unique(),
    kind: inquiryKind("kind").notNull(),
    status: inquiryStatus("status").notNull().default("new"),
    fullName: text("full_name").notNull(),
    email: text("email"),
    phone: text("phone"),
    partySize: integer("party_size").notNull(),
    destination: text("destination").notNull().default(""),
    departureDate: dateCol("departure_date"),
    returnDate: dateCol("return_date"),
    notes: text("notes").notNull().default(""),
    tourId: uuid("tour_id").references(() => tours.id, { onDelete: "set null" }),
    serviceId: uuid("service_id").references(() => services.id, { onDelete: "set null" }),
    /** Tên tour/dịch vụ tại thời điểm gửi, giữ lại kể cả khi tour bị xóa. */
    subject: text("subject").notNull(),
    assignedTo: uuid("assigned_to").references(() => users.id, { onDelete: "set null" }),
    consentAt: timestampCol("consent_at").notNull(),
    ...timestamps(),
  },
  (t) => [
    index("inquiries_status_created_idx").on(t.status, t.createdAt),
    index("inquiries_created_idx").on(t.createdAt),
    index("inquiries_assigned_idx").on(t.assignedTo),
  ],
);

export const inquiryEventType = pgEnum("inquiry_event_type", ["created", "status", "note", "assignment"]);

/** Nhật ký xử lý, chỉ thêm, không sửa hay xóa. */
export const inquiryEvents = pgTable(
  "inquiry_events",
  {
    id: id(),
    inquiryId: uuid("inquiry_id")
      .notNull()
      .references(() => inquiries.id, { onDelete: "cascade" }),
    type: inquiryEventType("type").notNull(),
    fromStatus: inquiryStatus("from_status"),
    toStatus: inquiryStatus("to_status"),
    note: text("note").notNull().default(""),
    /** `null` = hệ thống (khách gửi qua website). */
    authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
    authorName: text("author_name").notNull(),
    createdAt: timestampCol("created_at").notNull().defaultNow(),
  },
  (t) => [index("inquiry_events_inquiry_idx").on(t.inquiryId, t.createdAt)],
);

export const emailRecipient = pgEnum("email_recipient", ["customer", "sales"]);
export const emailState = pgEnum("email_state", ["pending", "sent", "failed"]);

/** Hàng đợi email của yêu cầu: ghi cùng transaction với yêu cầu nên không mất thông báo. */
export const emailOutbox = pgTable(
  "email_outbox",
  {
    id: id(),
    inquiryId: uuid("inquiry_id")
      .notNull()
      .references(() => inquiries.id, { onDelete: "cascade" }),
    recipient: emailRecipient("recipient").notNull(),
    state: emailState("state").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    providerId: text("provider_id"),
    sentAt: timestampCol("sent_at"),
    ...timestamps(),
  },
  (t) => [
    unique("email_outbox_inquiry_recipient_uq").on(t.inquiryId, t.recipient),
    index("email_outbox_state_idx").on(t.state),
  ],
);

export const inquiryRelations = defineRelationsPart(
  { inquiries, inquiryEvents, emailOutbox, tours, services, users },
  (r) => ({
    inquiries: {
      events: r.many.inquiryEvents({ from: r.inquiries.id, to: r.inquiryEvents.inquiryId }),
      emails: r.many.emailOutbox({ from: r.inquiries.id, to: r.emailOutbox.inquiryId }),
      tour: r.one.tours({ from: r.inquiries.tourId, to: r.tours.id }),
      service: r.one.services({ from: r.inquiries.serviceId, to: r.services.id }),
      assignee: r.one.users({ from: r.inquiries.assignedTo, to: r.users.id }),
    },
    inquiryEvents: { inquiry: r.one.inquiries({ from: r.inquiryEvents.inquiryId, to: r.inquiries.id }) },
    emailOutbox: { inquiry: r.one.inquiries({ from: r.emailOutbox.inquiryId, to: r.inquiries.id }) },
  }),
);
