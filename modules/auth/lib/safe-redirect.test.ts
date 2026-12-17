import { describe, expect, test } from "bun:test";
import { isPublicAdminPath, loginPath, safeAdminPath } from "./safe-redirect";

describe("safeAdminPath", () => {
  test("giữ đường dẫn nội bộ trong /admin", () => {
    expect(safeAdminPath("/admin")).toBe("/admin");
    expect(safeAdminPath("/admin/tour")).toBe("/admin/tour");
    expect(safeAdminPath("/admin/nhat-ky?loai=staff&trang=2")).toBe("/admin/nhat-ky?loai=staff&trang=2");
    expect(safeAdminPath("/admin/tour/9c1f3c1e-0000-4000-8000-000000000000")).toBe(
      "/admin/tour/9c1f3c1e-0000-4000-8000-000000000000",
    );
  });

  test("bỏ phần # và giữ truy vấn", () => {
    expect(safeAdminPath("/admin/tour?x=1#muc")).toBe("/admin/tour?x=1");
  });

  test("từ chối giá trị không phải chuỗi hoặc rỗng", () => {
    expect(safeAdminPath(undefined)).toBe("/admin");
    expect(safeAdminPath(null)).toBe("/admin");
    expect(safeAdminPath(["/admin/tour"])).toBe("/admin");
    expect(safeAdminPath("")).toBe("/admin");
    expect(safeAdminPath(`/admin/${"a".repeat(600)}`)).toBe("/admin");
  });

  test("từ chối URL ngoài và đường dẫn ngoài /admin", () => {
    expect(safeAdminPath("https://evil.example/admin")).toBe("/admin");
    expect(safeAdminPath("//evil.example")).toBe("/admin");
    expect(safeAdminPath("/\\evil.example")).toBe("/admin");
    expect(safeAdminPath("\\\\evil.example")).toBe("/admin");
    expect(safeAdminPath("/")).toBe("/admin");
    expect(safeAdminPath("/tour")).toBe("/admin");
    expect(safeAdminPath("/administrator")).toBe("/admin");
    expect(safeAdminPath("/admin-x")).toBe("/admin");
    expect(safeAdminPath("javascript:alert(1)")).toBe("/admin");
  });

  test("từ chối mẹo mã hóa, dấu gạch ngược và ký tự điều khiển", () => {
    expect(safeAdminPath("/admin//evil.example")).toBe("/admin");
    expect(safeAdminPath("/admin/%2F%2Fevil.example")).toBe("/admin");
    expect(safeAdminPath("/admin/%252F%252Fevil.example")).toBe("/admin");
    expect(safeAdminPath("/admin/%5Cevil")).toBe("/admin");
    expect(safeAdminPath("/admin\\..\\evil")).toBe("/admin");
    expect(safeAdminPath("/admin/%0d%0aSet-Cookie:x")).toBe("/admin");
    expect(safeAdminPath("/admin/\ttour")).toBe("/admin");
    expect(safeAdminPath("/admin/%E0%A4%A")).toBe("/admin");
  });

  test("từ chối đi ngược thư mục", () => {
    expect(safeAdminPath("/admin/../api/x")).toBe("/admin");
    expect(safeAdminPath("/admin/%2e%2e/api")).toBe("/admin");
    expect(safeAdminPath("/admin/./tour")).toBe("/admin");
  });

  test("không quay lại các trang đăng nhập, quên và đặt mật khẩu", () => {
    expect(safeAdminPath("/admin/dang-nhap")).toBe("/admin");
    expect(safeAdminPath("/admin/dang-nhap?tiep=/admin/tour")).toBe("/admin");
    expect(safeAdminPath("/admin/dat-mat-khau?token=abc")).toBe("/admin");
    expect(safeAdminPath("/admin/quen-mat-khau")).toBe("/admin");
  });
});

describe("loginPath", () => {
  test("chỉ thêm ?tiep= khi đích khác /admin", () => {
    expect(loginPath()).toBe("/admin/dang-nhap");
    expect(loginPath("/admin")).toBe("/admin/dang-nhap");
    expect(loginPath("//evil.example")).toBe("/admin/dang-nhap");
    expect(loginPath("/admin/nhat-ky?trang=2")).toBe("/admin/dang-nhap?tiep=%2Fadmin%2Fnhat-ky%3Ftrang%3D2");
  });
});

test("isPublicAdminPath", () => {
  expect(isPublicAdminPath("/admin/dang-nhap")).toBe(true);
  expect(isPublicAdminPath("/admin/dat-mat-khau")).toBe(true);
  expect(isPublicAdminPath("/admin/dang-nhap-x")).toBe(false);
  expect(isPublicAdminPath("/admin")).toBe(false);
});
