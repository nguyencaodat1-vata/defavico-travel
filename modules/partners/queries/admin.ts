import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { partners } from "@/lib/db/schemas/catalog.schema";
import { isUuid } from "@/modules/site-content/lib/validators";

export type AdminPartnerRow = {
  id: string;
  name: string;
  logo: string;
  url: string;
  status: "draft" | "published";
  updatedAt: Date;
};

/** Mọi đối tác theo thứ tự hiển thị (chưa lọc). */
export async function listAdminPartners(): Promise<AdminPartnerRow[]> {
  return db
    .select({ id: partners.id, name: partners.name, logo: partners.logo, url: partners.url, status: partners.status, updatedAt: partners.updatedAt })
    .from(partners)
    .orderBy(asc(partners.sortOrder), asc(partners.name), asc(partners.id));
}

export async function getAdminPartner(id: string) {
  if (!isUuid(id)) return null;
  const [partner] = await db.select().from(partners).where(eq(partners.id, id)).limit(1);
  return partner ?? null;
}
