import { index, integer, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { id, timestampCol, timestamps } from "./_columns";
import { users } from "./auth.schema";

/**
 * Nội dung chung của website theo khu vực (đầu trang, trang chủ, liên hệ, pháp lý…).
 * `data` luôn được kiểm bằng Zod khi ghi và khi đọc: `modules/site-content/schemas/sections.ts`.
 */
export const siteSections = pgTable("site_sections", {
  key: text("key").primaryKey(),
  data: jsonb("data").notNull(),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  ...timestamps(),
});

/** Ảnh nhân viên tải lên. */
export const mediaAssets = pgTable(
  "media_assets",
  {
    id: id(),
    key: text("key").notNull().unique(),
    url: text("url").notNull(),
    fileName: text("file_name").notNull(),
    alt: text("alt").notNull().default(""),
    mime: text("mime").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    ...timestamps(),
  },
  (t) => [index("media_assets_created_idx").on(t.createdAt)],
);

/** Dấu vết thay đổi của nhân viên; chỉ thêm. Không ghi dữ liệu cá nhân của khách. */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: id(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    actorName: text("actor_name").notNull(),
    /** Ví dụ `tour.update`, `staff.create`. */
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    summary: text("summary").notNull(),
    createdAt: timestampCol("created_at").notNull().defaultNow(),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt)],
);
