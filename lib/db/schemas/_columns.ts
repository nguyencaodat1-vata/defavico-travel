import { date, timestamp, uuid } from "drizzle-orm/pg-core";

/** Khóa chính `id uuid` do DB tự sinh. */
export const id = () => uuid("id").primaryKey().defaultRandom();

/** Cột ngày lịch `YYYY-MM-DD`, không lệch múi giờ. */
export const dateCol = (name: string) => date(name, { mode: "string" });

/** Cột mốc thời gian `timestamptz`, giá trị JS `Date`. */
export const timestampCol = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

/** `created_at` và `updated_at` cho mọi bảng nghiệp vụ. */
export const timestamps = () => ({
  createdAt: timestampCol("created_at").notNull().defaultNow(),
  updatedAt: timestampCol("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
