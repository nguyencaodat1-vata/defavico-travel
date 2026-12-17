/**
 * Đưa nội dung website cũ vào database. Chạy lại an toàn: bản ghi đã có (theo slug hoặc khóa) được
 * giữ nguyên, không ghi đè nội dung nhân viên đã sửa.
 */
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db";
import { accounts, users } from "../../lib/db/schemas/auth.schema";
import {
  posts,
  serviceImages,
  services,
  tourDays,
  tourImages,
  tours,
  type TourCategory,
} from "../../lib/db/schemas/catalog.schema";
import { siteSections } from "../../lib/db/schemas/site.schema";
import { SECTION_KEYS, SECTION_SCHEMAS } from "../../modules/site-content/schemas/sections";
import legacy from "./seed-data/legacy-catalog.json";
import { siteDefaults } from "./site-defaults";

const CATEGORIES: Record<string, TourCategory> = {
  "Luxury Travel": "luxury",
  "Private Tour": "private",
  "Tour trọn gói": "package",
  "Tour hành hương": "pilgrimage",
  Cruise: "cruise",
  "MICE & Business": "mice",
};

type LegacyTour = {
  slug: string; name: string; code?: string | null; category: string; durationDays: number; nights?: number | null;
  subtitle?: string; summary?: string; introduction?: string; closing?: string; route?: string; suggestedHotels?: string;
  destinations?: string[]; image?: string; imageCredit?: string; catalogueUrl?: string; gallery?: string[];
  galleryDetails?: { url: string; type?: string; caption?: string }[];
  days?: { dayNo: number; title: string; activities?: string; imageUrl?: string }[];
};
type LegacyService = {
  slug: string; title: string; topic?: string; summary?: string; body?: string; image?: string;
  vehicleGallery?: { type: string; caption: string; url: string }[];
};

const now = new Date();
const counts = { tours: 0, days: 0, images: 0, services: 0, posts: 0, sections: 0 };

await db.transaction(async (tx) => {
  for (const [index, t] of (legacy.tours as LegacyTour[]).entries()) {
    const category = CATEGORIES[t.category];
    if (!category) throw new Error(`Dòng sản phẩm lạ: ${t.category}`);
    const details = t.galleryDetails ?? [];
    const [row] = await tx
      .insert(tours)
      .values({
        slug: t.slug,
        code: t.code || null,
        name: t.name,
        subtitle: t.subtitle ?? "",
        summary: t.summary ?? "",
        introduction: t.introduction ?? "",
        closing: t.closing ?? "",
        category,
        durationDays: t.durationDays,
        nights: t.nights ?? null,
        route: t.route ?? "",
        destinations: t.destinations ?? [],
        hotels: (t.suggestedHotels ?? "").split("\n").map((h) => h.trim()).filter(Boolean),
        coverImage: t.image ?? "",
        coverAlt: details.find((g) => g.url === t.image)?.caption || t.name,
        catalogueUrl: t.catalogueUrl || null,
        // Ba tour đầu làm tour nổi bật như trang chủ cũ.
        featured: index < 3,
        sortOrder: index,
        status: "published",
        publishedAt: now,
      })
      .onConflictDoNothing({ target: tours.slug })
      .returning({ id: tours.id });
    if (!row) continue;
    counts.tours++;
    if (t.days?.length) {
      await tx.insert(tourDays).values(
        t.days.map((day) => ({ tourId: row.id, dayNo: day.dayNo, title: day.title, activities: day.activities ?? "", image: day.imageUrl || null })),
      );
      counts.days += t.days.length;
    }
    const gallery = details.length ? details : (t.gallery ?? []).map((url) => ({ url, type: "photo", caption: "" }));
    if (gallery.length) {
      await tx.insert(tourImages).values(
        gallery.map((g, i) => ({
          tourId: row.id,
          url: g.url,
          caption: [g.caption, g.url === t.image && t.imageCredit ? t.imageCredit : ""].filter(Boolean).join(". "),
          kind: g.type === "map" ? ("map" as const) : ("photo" as const),
          sortOrder: i,
        })),
      );
      counts.images += gallery.length;
    }
  }

  for (const [index, s] of (legacy.services as LegacyService[]).entries()) {
    const [row] = await tx
      .insert(services)
      .values({ slug: s.slug, title: s.title, topic: s.topic ?? "", summary: s.summary ?? "", body: s.body ?? "", image: s.image ?? "", sortOrder: index, status: "published" })
      .onConflictDoNothing({ target: services.slug })
      .returning({ id: services.id });
    if (!row) continue;
    counts.services++;
    if (s.vehicleGallery?.length) {
      await tx.insert(serviceImages).values(
        s.vehicleGallery.map((g, i) => ({ serviceId: row.id, url: g.url, title: g.type, caption: g.caption, sortOrder: i })),
      );
    }
  }

  for (const [index, p] of legacy.posts.entries()) {
    const inserted = await tx
      .insert(posts)
      .values({
        slug: p.slug, title: p.title, topic: p.topic ?? "", summary: p.summary ?? "", body: p.body ?? "", image: p.image ?? "",
        status: "published",
        // Website cũ không lưu ngày đăng: để trống thay vì bịa. `createdAt` lệch 1 giây để giữ thứ tự.
        publishedAt: null,
        createdAt: new Date(now.getTime() - index * 1000),
      })
      .onConflictDoNothing({ target: posts.slug })
      .returning({ id: posts.id });
    counts.posts += inserted.length;
  }

  for (const key of SECTION_KEYS) {
    const inserted = await tx
      .insert(siteSections)
      .values({ key, data: SECTION_SCHEMAS[key].parse(siteDefaults[key]) })
      .onConflictDoNothing({ target: siteSections.key })
      .returning({ key: siteSections.key });
    counts.sections += inserted.length;
  }

  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (email && password && process.env.NODE_ENV !== "production") {
    const [existing] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (!existing) {
      const [user] = await tx
        .insert(users)
        .values({ name: "Quản trị (local)", email, role: "admin", emailVerified: true })
        .returning({ id: users.id });
      await tx.insert(accounts).values({ userId: user!.id, accountId: user!.id, providerId: "credential", password: await hashPassword(password) });
      console.info("Đã tạo tài khoản quản trị local từ SEED_ADMIN_* trong .env");
    }
  }
});

console.info("Đã thêm:", counts);
process.exit(0);
