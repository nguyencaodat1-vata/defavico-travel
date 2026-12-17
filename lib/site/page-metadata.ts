import type { Metadata } from "next";
import { absoluteUrl, SITE_NAME } from "@/lib/site/url";

/** Tiêu đề nhập nhiều dòng (để chia kiểu chữ) thành một dòng cho thẻ title. */
export function plainTitle(title: string): string {
  return title.replace(/\s*\r?\n\s*/g, " ").trim();
}

type PageMetadataInput = {
  path: string;
  title: string;
  description: string;
  image?: string;
  type?: "website" | "article";
  publishedTime?: string;
};

/**
 * Metadata chung cho trang nội dung: canonical và Open Graph đầy đủ. Khai báo `openGraph` ở trang
 * sẽ thay hẳn khối của layout nên phải nêu lại loại, tên site và ảnh.
 */
export function pageMetadata({ path, title, description, image, type = "website", publishedTime }: PageMetadataInput): Metadata {
  const url = absoluteUrl(path);
  return {
    title,
    description: description || undefined,
    alternates: { canonical: url },
    openGraph: {
      type,
      locale: "vi_VN",
      siteName: SITE_NAME,
      url,
      title,
      description: description || undefined,
      images: image ? [absoluteUrl(image)] : [],
      ...(type === "article" && publishedTime ? { publishedTime } : {}),
    },
  };
}
