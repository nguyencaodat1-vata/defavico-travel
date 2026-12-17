import { describe, expect, test } from "bun:test";
import {
  activitiesToLines,
  copySlug,
  emptyTourForm,
  linesToActivities,
  slugFromName,
  tourFormSchema,
  type TourFormValues,
} from "./tour";

function form(overrides: Partial<TourFormValues> = {}): TourFormValues {
  return { ...emptyTourForm(), name: "Pháp – Thụy Sĩ – Ý", slug: "phap-thuy-si-y", durationDays: 12, nights: 11, ...overrides };
}

function errors(values: TourFormValues): Record<string, string> {
  const result = tourFormSchema.safeParse(values);
  if (result.success) return {};
  const map: Record<string, string> = {};
  for (const issue of result.error.issues) map[issue.path.join(".")] ??= issue.message;
  return map;
}

describe("tourFormSchema", () => {
  test("form tối thiểu hợp lệ, mã trống thành null, catalogue trống thành null", () => {
    const result = tourFormSchema.safeParse(form());
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.code).toBeNull();
    expect(result.data.catalogueUrl).toBeNull();
    expect(result.data.priceFrom).toBeNull();
    expect(result.data.currency).toBeNull();
  });

  test("bắt buộc tên và đường dẫn đúng dạng", () => {
    expect(errors(form({ name: "  " })).name).toBe("Nhập tên tour");
    expect(errors(form({ slug: "" })).slug).toBe("Nhập đường dẫn");
    expect(errors(form({ slug: "Phap Y" })).slug).toContain("chữ thường không dấu");
    expect(errors(form({ slug: "phap--y" })).slug).toBeDefined();
    expect(errors(form({ slug: "-phap" })).slug).toBeDefined();
  });

  test("mã tour không có khoảng trắng", () => {
    expect(errors(form({ code: "EU 001" })).code).toBeDefined();
    const result = tourFormSchema.safeParse(form({ code: " EU001 " }));
    expect(result.success && result.data.code).toBe("EU001");
  });

  test("giá 'từ' bắt buộc số tiền và đơn vị tiền", () => {
    const e = errors(form({ priceMode: "from", priceFrom: null, currency: null }));
    expect(e.priceFrom).toBe("Nhập giá từ mỗi khách");
    expect(e.currency).toBe("Chọn đơn vị tiền");
    expect(errors(form({ priceMode: "from", priceFrom: 0, currency: "EUR" })).priceFrom).toBe("Giá phải lớn hơn 0");
    const ok = tourFormSchema.safeParse(form({ priceMode: "from", priceFrom: 1990.456, currency: "EUR" }));
    expect(ok.success && ok.data.priceFrom).toBe(1990.46);
  });

  test("báo giá theo yêu cầu thì bỏ số tiền đã nhập", () => {
    const result = tourFormSchema.safeParse(form({ priceMode: "on_request", priceFrom: 1500, currency: "USD" }));
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.priceFrom).toBeNull();
    expect(result.data.currency).toBeNull();
  });

  test("số ngày, số đêm", () => {
    expect(errors(form({ durationDays: null as unknown as number })).durationDays).toBe("Nhập số ngày");
    expect(errors(form({ durationDays: 0 })).durationDays).toBe("Ít nhất 1 ngày");
    expect(errors(form({ durationDays: 2.5 })).durationDays).toBe("Số ngày phải là số nguyên");
    expect(errors(form({ durationDays: 5, nights: 6 })).nights).toBe("Số đêm không được nhiều hơn số ngày");
    expect(tourFormSchema.safeParse(form({ nights: null })).success).toBe(true);
  });

  test("ảnh chỉ nhận đường dẫn nội bộ hoặc https, không nhận javascript:", () => {
    expect(errors(form({ coverImage: "javascript:alert(1)" })).coverImage).toBe("Ảnh không hợp lệ");
    expect(errors(form({ coverImage: "//evil.example/x.jpg" })).coverImage).toBe("Ảnh không hợp lệ");
    expect(errors(form({ coverImage: "http://example.com/x.jpg" })).coverImage).toBe("Ảnh không hợp lệ");
    expect(tourFormSchema.safeParse(form({ coverImage: "https://cdn.example.com/x.webp" })).success).toBe(true);
    expect(tourFormSchema.safeParse(form({ coverImage: "/media/images/a.webp" })).success).toBe(true);
  });

  test("bộ ảnh: thiếu ảnh báo đúng dòng, loại ảnh lạ bị từ chối", () => {
    const e = errors(
      form({
        images: [
          { url: "/a.webp", caption: "", kind: "map" },
          { url: "", caption: "", kind: "photo" },
          { url: "/b.webp", caption: "", kind: "video" as "photo" },
        ],
      }),
    );
    expect(e["images.1.url"]).toBe("Chọn ảnh hoặc xóa dòng này");
    expect(e["images.2.kind"]).toBe("Chọn loại ảnh");
    expect(e["images.0.kind"]).toBeUndefined();
  });

  test("lịch trình: tiêu đề bắt buộc, hoạt động mỗi dòng nối bằng ·", () => {
    expect(errors(form({ days: [{ title: "", activities: "", image: "" }] }))["days.0.title"]).toBe("Nhập tiêu đề ngày");
    const result = tourFormSchema.safeParse(form({ days: [{ title: "Paris", activities: "Louvre\n\n  Tháp Eiffel \nDu thuyền", image: "" }] }));
    expect(result.success && result.data.days[0]!.activities).toBe("Louvre · Tháp Eiffel · Du thuyền");
  });

  test("ngày khởi hành: đúng định dạng và không trùng", () => {
    const e = errors(
      form({
        departures: [
          { departsOn: "2027-05-01", status: "open", note: "" },
          { departsOn: "2027-05-01", status: "full", note: "" },
          { departsOn: "01/06/2027", status: "open", note: "" },
        ],
      }),
    );
    expect(e["departures.1.departsOn"]).toBe("Ngày này đã có trong danh sách");
    expect(e["departures.2.departsOn"]).toBe("Chọn ngày khởi hành");
    expect(e["departures.0.departsOn"]).toBeUndefined();
  });

  test("danh sách chữ bỏ dòng trống và cắt khoảng trắng", () => {
    const result = tourFormSchema.safeParse(form({ inclusions: [" Vé máy bay ", "", "  "], destinations: ["Paris", ""] }));
    expect(result.success && result.data.inclusions).toEqual(["Vé máy bay"]);
    expect(result.success && result.data.destinations).toEqual(["Paris"]);
  });

  test("catalogue: chỉ / hoặc https", () => {
    expect(errors(form({ catalogueUrl: "mailto:a@b.c" })).catalogueUrl).toBeDefined();
    expect(errors(form({ catalogueUrl: "javascript:alert(1)" })).catalogueUrl).toBeDefined();
    const result = tourFormSchema.safeParse(form({ catalogueUrl: "/assets/catalogue-26/pages/p05.pdf" }));
    expect(result.success && result.data.catalogueUrl).toBe("/assets/catalogue-26/pages/p05.pdf");
  });

  test("giới hạn độ dài SEO", () => {
    expect(errors(form({ seoTitle: "x".repeat(71) })).seoTitle).toBe("Tối đa 70 ký tự");
    expect(errors(form({ seoDescription: "x".repeat(201) })).seoDescription).toBe("Tối đa 200 ký tự");
  });

  test("từ chối giá trị lạ cho dòng tour và trạng thái", () => {
    expect(errors(form({ category: "space" as TourFormValues["category"] })).category).toBe("Chọn dòng tour");
    expect(errors(form({ status: "archived" as TourFormValues["status"] })).status).toBe("Chọn trạng thái");
  });
});

describe("activities", () => {
  test("đổi qua lại giữa chuỗi ` · ` và từng dòng", () => {
    const stored = "Zaanse Schans · Dam Square · 16:30 đi Bruxelles";
    expect(activitiesToLines(stored)).toBe("Zaanse Schans\nDam Square\n16:30 đi Bruxelles");
    expect(linesToActivities(activitiesToLines(stored))).toBe(stored);
    expect(linesToActivities("")).toBe("");
  });
});

describe("copySlug", () => {
  test("thêm -ban-sao, rồi số tăng dần khi đã có", () => {
    expect(copySlug("eu001", new Set())).toBe("eu001-ban-sao");
    expect(copySlug("eu001", new Set(["eu001-ban-sao"]))).toBe("eu001-ban-sao-2");
    expect(copySlug("eu001", new Set(["eu001-ban-sao", "eu001-ban-sao-2"]))).toBe("eu001-ban-sao-3");
  });

  test("không vượt quá 120 ký tự và vẫn đúng dạng slug", () => {
    const slug = copySlug(`${"a".repeat(110)}-b`, new Set());
    expect(slug.length).toBeLessThanOrEqual(120);
    expect(tourFormSchema.safeParse(form({ slug })).success).toBe(true);
  });
});

describe("slugFromName", () => {
  test("bỏ dấu tiếng Việt", () => {
    expect(slugFromName("Về bên Đức Mẹ Lộ Đức")).toBe("ve-ben-duc-me-lo-duc");
    expect(slugFromName("Pháp – Thụy Sĩ – Ý")).toBe("phap-thuy-si-y");
  });
});
