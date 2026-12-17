import { defineRelationsPart } from "drizzle-orm";
import { boolean, index, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { id, timestampCol, timestamps } from "./_columns";

/** Vai trò nhân viên: quản trị toàn hệ thống, biên tập nội dung, tư vấn khách. */
export const staffRole = pgEnum("staff_role", ["admin", "editor", "consultant"]);
export type StaffRole = (typeof staffRole.enumValues)[number];

/** Tài khoản nhân viên. Không có tự đăng ký: chỉ quản trị viên tạo. */
export const users = pgTable("users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: staffRole("role").notNull().default("consultant"),
  /** `false` = đã khóa: không đăng nhập được, mọi phiên mất hiệu lực ngay. */
  active: boolean("active").notNull().default(true),
  ...timestamps(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: id(),
    expiresAt: timestampCol("expires_at").notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ...timestamps(),
  },
  (t) => [index("sessions_user_id_idx").on(t.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: id(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestampCol("access_token_expires_at"),
    refreshTokenExpiresAt: timestampCol("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    ...timestamps(),
  },
  (t) => [index("accounts_user_id_idx").on(t.userId)],
);

export const verifications = pgTable(
  "verifications",
  {
    id: id(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestampCol("expires_at").notNull(),
    ...timestamps(),
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)],
);

export const authRelations = defineRelationsPart({ users, sessions, accounts, verifications }, (r) => ({
  users: {
    sessions: r.many.sessions({ from: r.users.id, to: r.sessions.userId }),
    accounts: r.many.accounts({ from: r.users.id, to: r.accounts.userId }),
  },
  sessions: { user: r.one.users({ from: r.sessions.userId, to: r.users.id }) },
  accounts: { user: r.one.users({ from: r.accounts.userId, to: r.users.id }) },
}));
