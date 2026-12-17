import { defineRelationsPart, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { dateCol, id, timestampCol, timestamps } from "./_columns";

/** Trạng thái hiển thị: chỉ `published` xuất hiện trên trang khách. */
export const publishStatus = pgEnum("publish_status", ["draft", "published"]);
export type PublishStatus = (typeof publishStatus.enumValues)[number];

/** Dòng sản phẩm; nhãn tiếng Việt ở `modules/tours/lib/categories.ts`. */
export const tourCategory = pgEnum("tour_category", [
  "luxury",
  "private",
  "package",
  "pilgrimage",
  "cruise",
  "mice",
]);
export type TourCategory = (typeof tourCategory.enumValues)[number];

export const priceMode = pgEnum("price_mode", ["on_request", "from"]);
export const currency = pgEnum("currency", ["VND", "EUR", "USD"]);
export const tourImageKind = pgEnum("tour_image_kind", ["photo", "map"]);
export const departureStatus = pgEnum("departure_status", ["open", "full", "cancelled"]);

export const tours = pgTable(
  "tours",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    code: text("code").unique(),
    name: text("name").notNull(),
    subtitle: text("subtitle").notNull().default(""),
    summary: text("summary").notNull().default(""),
    introduction: text("introduction").notNull().default(""),
    closing: text("closing").notNull().default(""),
    category: tourCategory("category").notNull(),
    durationDays: integer("duration_days").notNull(),
    nights: integer("nights"),
    route: text("route").notNull().default(""),
    destinations: text("destinations").array().notNull().default(sql`'{}'::text[]`),
    priceMode: priceMode("price_mode").notNull().default("on_request"),
    /** Giá "từ" mỗi khách; bắt buộc khi `price_mode = 'from'`. */
    priceFrom: numeric("price_from", { precision: 14, scale: 2, mode: "number" }),
    currency: currency("currency"),
    hotels: text("hotels").array().notNull().default(sql`'{}'::text[]`),
    inclusions: text("inclusions").array().notNull().default(sql`'{}'::text[]`),
    exclusions: text("exclusions").array().notNull().default(sql`'{}'::text[]`),
    terms: text("terms").notNull().default(""),
    coverImage: text("cover_image").notNull().default(""),
    coverAlt: text("cover_alt").notNull().default(""),
    /** PDF trang catalogue gốc. */
    catalogueUrl: text("catalogue_url"),
    featured: boolean("featured").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    status: publishStatus("status").notNull().default("draft"),
    publishedAt: timestampCol("published_at"),
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    ...timestamps(),
  },
  (t) => [
    index("tours_status_sort_idx").on(t.status, t.sortOrder),
    check("tours_duration_positive", sql`${t.durationDays} > 0`),
    check(
      "tours_price_complete",
      sql`${t.priceMode} <> 'from' or (${t.priceFrom} > 0 and ${t.currency} is not null)`,
    ),
  ],
);

export const tourDays = pgTable(
  "tour_days",
  {
    id: id(),
    tourId: uuid("tour_id")
      .notNull()
      .references(() => tours.id, { onDelete: "cascade" }),
    dayNo: integer("day_no").notNull(),
    title: text("title").notNull(),
    activities: text("activities").notNull().default(""),
    image: text("image"),
  },
  (t) => [unique("tour_days_tour_day_uq").on(t.tourId, t.dayNo)],
);

export const tourImages = pgTable(
  "tour_images",
  {
    id: id(),
    tourId: uuid("tour_id")
      .notNull()
      .references(() => tours.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    caption: text("caption").notNull().default(""),
    kind: tourImageKind("kind").notNull().default("photo"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("tour_images_tour_idx").on(t.tourId, t.sortOrder)],
);

export const tourDepartures = pgTable(
  "tour_departures",
  {
    id: id(),
    tourId: uuid("tour_id")
      .notNull()
      .references(() => tours.id, { onDelete: "cascade" }),
    departsOn: dateCol("departs_on").notNull(),
    status: departureStatus("status").notNull().default("open"),
    note: text("note").notNull().default(""),
  },
  (t) => [unique("tour_departures_tour_date_uq").on(t.tourId, t.departsOn)],
);

export const services = pgTable("services", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  topic: text("topic").notNull().default(""),
  summary: text("summary").notNull().default(""),
  body: text("body").notNull().default(""),
  image: text("image").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  status: publishStatus("status").notNull().default("draft"),
  ...timestamps(),
});

/** Ảnh minh họa của dịch vụ (ví dụ các loại xe). */
export const serviceImages = pgTable(
  "service_images",
  {
    id: id(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    title: text("title").notNull().default(""),
    caption: text("caption").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("service_images_service_idx").on(t.serviceId, t.sortOrder)],
);

export const posts = pgTable(
  "posts",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    topic: text("topic").notNull().default(""),
    summary: text("summary").notNull().default(""),
    /** Markdown giới hạn, hiển thị qua `components/site/rich-text.tsx` (không HTML thô). */
    body: text("body").notNull().default(""),
    image: text("image").notNull().default(""),
    imageAlt: text("image_alt").notNull().default(""),
    status: publishStatus("status").notNull().default("draft"),
    publishedAt: timestampCol("published_at"),
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    ...timestamps(),
  },
  (t) => [index("posts_status_published_idx").on(t.status, t.publishedAt)],
);

export const partners = pgTable("partners", {
  id: id(),
  name: text("name").notNull(),
  logo: text("logo").notNull().default(""),
  url: text("url").notNull().default(""),
  description: text("description").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  status: publishStatus("status").notNull().default("draft"),
  ...timestamps(),
});

export const catalogRelations = defineRelationsPart(
  { tours, tourDays, tourImages, tourDepartures, services, serviceImages, posts, partners },
  (r) => ({
    tours: {
      days: r.many.tourDays({ from: r.tours.id, to: r.tourDays.tourId }),
      images: r.many.tourImages({ from: r.tours.id, to: r.tourImages.tourId }),
      departures: r.many.tourDepartures({ from: r.tours.id, to: r.tourDepartures.tourId }),
    },
    services: { images: r.many.serviceImages({ from: r.services.id, to: r.serviceImages.serviceId }) },
    serviceImages: { service: r.one.services({ from: r.serviceImages.serviceId, to: r.services.id }) },
    tourDays: { tour: r.one.tours({ from: r.tourDays.tourId, to: r.tours.id }) },
    tourImages: { tour: r.one.tours({ from: r.tourImages.tourId, to: r.tours.id }) },
    tourDepartures: { tour: r.one.tours({ from: r.tourDepartures.tourId, to: r.tours.id }) },
  }),
);
