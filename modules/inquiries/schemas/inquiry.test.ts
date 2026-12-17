import { describe, expect, test } from "bun:test";
import { buildInquirySchema, INQUIRY_MESSAGES, type InquiryFormValues } from "./inquiry";

const schema = buildInquirySchema(() => "2026-12-17");

const valid: InquiryFormValues = {
  requestKey: "6f1c2a8e-2b0e-4c5a-9f3e-1d2b3c4d5e6f",
  tourSlug: "",
  serviceSlug: "",
  fullName: "  Nguyễn   Văn An ",
  email: " An.Nguyen@Example.com ",
  phone: "",
  partySize: "4",
  destination: "Nice, Monaco",
  departureDate: "",
  returnDate: "",
  notes: "",
  consent: true,
};

function errors(values: Partial<InquiryFormValues>) {
  const result = schema.safeParse({ ...valid, ...values });
  if (result.success) return {};
  const out: Record<string, string> = {};
  for (const issue of result.error.issues) out[issue.path.join(".")] ??= issue.message;
  return out;
}

describe("inquirySchema", () => {
  test("chuẩn hóa dữ liệu hợp lệ", () => {
    const result = schema.parse({ ...valid, phone: "+84 (0)912 345 678", notes: " Có người lớn tuổi\r\nĐi chậm " });
    expect(result.fullName).toBe("Nguyễn Văn An");
    expect(result.email).toBe("an.nguyen@example.com");
    expect(result.phone).toBe("+84912345678");
    expect(result.partySize).toBe(4);
    expect(result.notes).toBe("Có người lớn tuổi\nĐi chậm");
    expect(result.departureDate).toBeNull();
    expect(result.tourSlug).toBeNull();
  });

  test("cần email hoặc số điện thoại", () => {
    expect(errors({ email: "", phone: "" })).toEqual({ email: INQUIRY_MESSAGES.contact });
    expect(errors({ email: "", phone: "0912 345 678" })).toEqual({});
  });

  test("báo mọi lỗi cùng lúc", () => {
    const out = errors({ fullName: "A", email: "", phone: "", partySize: "0", consent: false as unknown as true });
    expect(Object.keys(out).sort()).toEqual(["consent", "email", "fullName", "partySize"]);
  });

  test("email và số điện thoại sai dạng", () => {
    expect(errors({ email: "an@" }).email).toBe(INQUIRY_MESSAGES.email);
    expect(errors({ phone: "12ab" }).phone).toBe(INQUIRY_MESSAGES.phone);
  });

  test("số khách từ 1 đến 10.000", () => {
    for (const bad of ["", "0", "10001", "2.5", "-1", "abc", "1e3"]) expect(errors({ partySize: bad }).partySize).toBe(INQUIRY_MESSAGES.partySize);
    expect(errors({ partySize: "10000" })).toEqual({});
  });

  test("ngày đi không ở quá khứ theo giờ Paris, ngày về không trước ngày đi", () => {
    expect(errors({ departureDate: "2026-12-16" }).departureDate).toBe(INQUIRY_MESSAGES.departurePast);
    expect(errors({ departureDate: "2026-12-17" })).toEqual({});
    expect(errors({ departureDate: "2027-01-10", returnDate: "2027-01-09" }).returnDate).toBe(INQUIRY_MESSAGES.returnBeforeDeparture);
    expect(errors({ departureDate: "2027-01-10", returnDate: "2027-01-10" })).toEqual({});
    expect(errors({ returnDate: "2026-12-01" }).returnDate).toBe(INQUIRY_MESSAGES.returnPast);
    expect(errors({ departureDate: "2027-02-30" }).departureDate).toBe(INQUIRY_MESSAGES.date);
  });

  test("giới hạn độ dài", () => {
    expect(errors({ notes: "a".repeat(2001) }).notes).toBe(INQUIRY_MESSAGES.notes);
    expect(errors({ notes: "a".repeat(2000) })).toEqual({});
    expect(errors({ destination: "a".repeat(201) }).destination).toBe(INQUIRY_MESSAGES.destination);
    expect(errors({ fullName: "a".repeat(121) }).fullName).toBe(INQUIRY_MESSAGES.fullNameMax);
  });

  test("họ tên một dòng, bỏ ký tự điều khiển", () => {
    expect(schema.parse({ ...valid, fullName: "An\r\nBcc: x@y.z\u0000" }).fullName).toBe("An Bcc: x@y.z");
  });

  test("bắt buộc đồng ý", () => {
    expect(errors({ consent: false as unknown as true }).consent).toBe(INQUIRY_MESSAGES.consent);
  });

  test("tour/dịch vụ: slug hợp lệ và không chọn cả hai", () => {
    expect(errors({ tourSlug: "french-riviera" })).toEqual({});
    expect(errors({ tourSlug: "../admin" }).tourSlug).toBe(INQUIRY_MESSAGES.subject);
    expect(errors({ tourSlug: "a", serviceSlug: "b" }).tourSlug).toBe(INQUIRY_MESSAGES.subject);
  });

  test("khóa gửi phải là UUID", () => {
    expect(errors({ requestKey: "abc" }).requestKey).toBe(INQUIRY_MESSAGES.requestKey);
  });
});
