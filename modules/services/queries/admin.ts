import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { serviceImages, services } from "@/lib/db/schemas/catalog.schema";
import { isUuid } from "@/modules/site-content/lib/validators";

export type AdminServiceRow = {
  id: string;
  slug: string;
  title: string;
  topic: string;
  image: string;
  status: "draft" | "published";
  updatedAt: Date;
};

/** Mọi dịch vụ theo thứ tự hiển thị (chưa lọc), để biết vị trí thật của từng dòng. */
export async function listAdminServices(): Promise<AdminServiceRow[]> {
  return db
    .select({
      id: services.id,
      slug: services.slug,
      title: services.title,
      topic: services.topic,
      image: services.image,
      status: services.status,
      updatedAt: services.updatedAt,
    })
    .from(services)
    .orderBy(asc(services.sortOrder), asc(services.title), asc(services.id));
}

export async function getAdminService(id: string) {
  if (!isUuid(id)) return null;
  const [service] = await db.select().from(services).where(eq(services.id, id)).limit(1);
  if (!service) return null;
  const images = await db
    .select({ url: serviceImages.url, title: serviceImages.title, caption: serviceImages.caption })
    .from(serviceImages)
    .where(eq(serviceImages.serviceId, id))
    .orderBy(asc(serviceImages.sortOrder), asc(serviceImages.id));
  return { ...service, images };
}
