import legacy from "./seed-data/legacy-catalog.json";
import type { SiteContent } from "../../modules/site-content/schemas/sections";

const d = legacy.siteDesign;

/** Các dòng sản phẩm đổi từ `?dong=Luxury%20Travel` sang `?dong=luxury`. */
const CATEGORY_LINKS: Record<string, string> = {
  "Luxury Travel": "/tours?dong=luxury",
  "Private Tour": "/tours?dong=private",
  "Tour trọn gói": "/tours?dong=package",
  "Tour hành hương": "/tours?dong=pilgrimage",
  Cruise: "/tours?dong=cruise",
  "MICE & Business": "/tours?dong=mice",
};

const GAP = (what: string) => `**[CẦN BỔ SUNG: ${what}]**`;

/** Nội dung ban đầu, lấy từ website cũ. Trang pháp lý là bản nháp, chưa bật. */
export const siteDefaults: SiteContent = {
  header: {
    menu: d.header.menu.map(({ label, url, submenu }) => ({ label, url, submenu: submenu as "none" | "tours" | "services" })),
    ctaLabel: d.header.ctaLabel,
    ctaUrl: d.header.ctaUrl,
  },
  footer: {
    tagline: d.footer.tagline,
    exploreTitle: d.footer.exploreTitle,
    exploreLinks: d.footer.exploreLinks,
    companyTitle: d.footer.companyTitle,
    companyLinks: d.footer.companyLinks.filter((link) => link.url !== "/admin"),
    contactTitle: d.footer.contactTitle,
    location: d.footer.location,
  },
  home: {
    eyebrow: d.home.eyebrow,
    title: d.home.title,
    description: d.home.description,
    slides: d.home.slides,
    featuredVisible: true,
    featuredTitle: d.home.featuredTitle,
    stylesVisible: true,
    stylesTitle: d.home.stylesTitle,
    styles: d.home.styles.map((style) => ({ ...style, url: CATEGORY_LINKS[style.label] ?? "/tours" })),
    journalVisible: true,
    journalTitle: d.home.journalTitle,
  },
  invitation: d.invitation,
  tours: { eyebrow: d.tours.eyebrow, title: d.tours.title, description: d.tours.description },
  services: {
    eyebrow: d.services.eyebrow,
    title: d.services.title,
    description: d.services.description,
    image: d.services.image,
    imageAlt: d.services.imageAlt,
    listTitle: d.services.listTitle,
  },
  journal: { eyebrow: d.journal.eyebrow, title: d.journal.title, description: d.journal.description },
  about: {
    eyebrow: d.about.eyebrow,
    title: d.about.title,
    description: d.about.description,
    body: d.about.body,
    image: d.about.image,
    imageAlt: d.about.imageAlt,
    ctaLabel: d.about.ctaLabel,
    ctaUrl: d.about.ctaUrl,
    imageCredits: "Ảnh Lộ Đức: Père Igor. Ảnh Fátima: Berthold Werner. Nguồn Wikimedia Commons, giấy phép [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), đã cắt khung.",
  },
  partners: d.partners,
  contact: {
    eyebrow: d.contact.eyebrow,
    title: d.contact.title,
    description: d.contact.description,
    officeLabel: d.contact.officeLabel,
    address: d.contact.address,
    email: d.contact.email,
    phone: d.contact.phone,
    tel: d.contact.tel,
    zaloUrl: "",
    whatsappUrl: "",
  },
  consultation: {
    eyebrow: d.consultation.asideEyebrow,
    title: d.consultation.title,
    description: d.consultation.description,
    image: d.consultation.image,
    imageAlt: d.consultation.imageAlt,
    asideTitle: d.consultation.asideTitle,
    asideDescription: d.consultation.asideDescription,
  },
  seo: {
    title: "Defavico Travel | Tour châu Âu thiết kế riêng",
    description: d.home.description,
    image: "/assets/hero-paris.jpg",
  },
  legalNotice: {
    title: "Thông tin pháp lý",
    published: false,
    body: [
      "## Đơn vị chủ quản",
      `Defavico Travel, ${d.contact.address}.`,
      `Email: ${d.contact.email}. Điện thoại: ${d.contact.phone}.`,
      GAP("loại hình công ty, vốn điều lệ, số SIREN/SIRET và RCS"),
      GAP("số đăng ký Atout France, đơn vị bảo lãnh tài chính và bảo hiểm trách nhiệm nghề nghiệp"),
      GAP("tên người chịu trách nhiệm nội dung"),
      "## Đơn vị lưu trữ website",
      GAP("tên, địa chỉ và điện thoại của đơn vị lưu trữ"),
    ].join("\n\n"),
  },
  privacy: {
    title: "Chính sách bảo mật",
    published: false,
    body: [
      "## Thông tin chúng tôi thu thập",
      "Khi bạn gửi yêu cầu tư vấn, chúng tôi nhận họ tên, email hoặc số điện thoại, số khách, điểm đến, ngày đi dự kiến và ghi chú của bạn.",
      "## Mục đích sử dụng",
      "Thông tin chỉ dùng để tư vấn và chuẩn bị báo giá cho chuyến đi bạn hỏi.",
      "## Thời gian lưu giữ",
      GAP("thời gian lưu yêu cầu tư vấn, ví dụ 3 năm kể từ lần liên hệ cuối"),
      "## Đơn vị nhận dữ liệu",
      GAP("danh sách nhà cung cấp: lưu trữ website, cơ sở dữ liệu, gửi email"),
      "## Quyền của bạn",
      `Bạn có thể yêu cầu xem, sửa hoặc xóa thông tin của mình bằng cách viết đến ${d.contact.email}. Tại Pháp, bạn cũng có thể khiếu nại với CNIL (cnil.fr).`,
    ].join("\n\n"),
  },
  terms: {
    title: "Điều khoản đặt tour",
    published: false,
    body: [
      "## Đặt tour và thanh toán",
      GAP("mức đặt cọc, thời hạn và hình thức thanh toán"),
      "## Thay đổi và hủy tour",
      GAP("mức phí hủy theo số ngày trước khởi hành"),
      "## Visa và bảo hiểm",
      GAP("trách nhiệm của khách và của Defavico Travel"),
    ].join("\n\n"),
  },
};
