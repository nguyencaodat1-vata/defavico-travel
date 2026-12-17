import { describe, expect, test } from "bun:test";
import { computeReadiness, normalizeName, type SiteFacts, type TourFacts } from "./readiness";

const tour = (over: Partial<TourFacts> & { id: string }): TourFacts => ({
  name: `Tour ${over.id}`,
  status: "published",
  priceMode: "from",
  inclusionsCount: 3,
  durationDays: 5,
  dayCount: 5,
  ...over,
});

const site: SiteFacts = {
  legalPages: [
    { title: "Thông tin pháp lý", published: true },
    { title: "Chính sách bảo mật", published: true },
    { title: "Điều khoản đặt tour", published: true },
  ],
  zaloUrl: "https://zalo.me/0000",
  whatsappUrl: "https://wa.me/0000",
};

const byKey = (items: ReturnType<typeof computeReadiness>) => Object.fromEntries(items.map((i) => [i.key, i]));

describe("computeReadiness", () => {
  test("mọi mục xong khi dữ liệu đầy đủ", () => {
    const items = computeReadiness([tour({ id: "a" }), tour({ id: "b" })], site);
    expect(items.every((i) => i.done)).toBe(true);
    expect(items.every((i) => i.links.length === 0)).toBe(true);
  });

  test("bắt tour thiếu giá, thiếu dịch vụ bao gồm, lệch số ngày", () => {
    const items = byKey(
      computeReadiness(
        [
          tour({ id: "a", priceMode: "on_request" }),
          tour({ id: "b", inclusionsCount: 0 }),
          tour({ id: "c", dayCount: 4, durationDays: 6 }),
        ],
        site,
      ),
    );
    expect(items.price!.links.map((l) => l.id)).toEqual(["a"]);
    expect(items.price!.links[0]!.href).toBe("/admin/tour/a");
    expect(items.inclusions!.links.map((l) => l.id)).toEqual(["b"]);
    expect(items.days!.links).toEqual([{ id: "c", label: "Tour c", detail: "4/6 ngày", href: "/admin/tour/c" }]);
  });

  test("tên trùng không phân biệt hoa thường và khoảng trắng", () => {
    const items = byKey(
      computeReadiness(
        [tour({ id: "a", name: "Hà Nội  Huế" }), tour({ id: "b", name: "hà nội huế " }), tour({ id: "c", name: "Sapa" })],
        site,
      ),
    );
    expect(items.duplicates!.done).toBe(false);
    expect(items.duplicates!.links.map((l) => l.id).sort()).toEqual(["a", "b"]);
    expect(items.duplicates!.links.map((l) => l.detail)).toEqual(["bản 1/2", "bản 2/2"]);
  });

  test("trang pháp lý chưa bật và thiếu Zalo/WhatsApp", () => {
    const items = byKey(
      computeReadiness([], {
        legalPages: [
          { title: "Thông tin pháp lý", published: false },
          { title: "Chính sách bảo mật", published: true },
          { title: "Điều khoản đặt tour", published: false },
        ],
        zaloUrl: "",
        whatsappUrl: "https://wa.me/0000",
      }),
    );
    expect(items.legal!.links.map((l) => l.label)).toEqual(["Thông tin pháp lý", "Điều khoản đặt tour"]);
    expect(items.legal!.links[0]!.href).toBe("/admin/noi-dung");
    expect(items.chat!.links.map((l) => l.label)).toEqual(["Chưa có liên kết Zalo"]);
  });

  test("không đọc được nội dung website thì hai mục cuối chưa xong", () => {
    const items = byKey(computeReadiness([], null));
    expect(items.legal!.done).toBe(false);
    expect(items.chat!.done).toBe(false);
  });
});

test("normalizeName", () => {
  expect(normalizeName("  Đà  Nẵng ")).toBe("đà nẵng");
  expect(normalizeName("Hà Nội")).toBe(normalizeName("Hà Nội"));
});
