import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";
import { ADMIN_PATH_HEADER } from "@/modules/auth/lib/request-path";
import { isPublicAdminPath, loginPath } from "@/modules/auth/lib/safe-redirect";

/**
 * Kiểm tra lạc quan cho `/admin`: chưa có cookie phiên thì chuyển ngay sang trang đăng nhập kèm
 * `?tiep=`. Đây KHÔNG phải lớp bảo mật: mỗi trang vẫn gọi `requirePage`, mỗi action gọi `authorize`.
 */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const query = new URLSearchParams(searchParams);
  query.delete("_rsc");
  const search = query.size > 0 ? `?${query.toString()}` : "";
  const current = `${pathname}${search}`;

  const isPageRequest = (request.method === "GET" || request.method === "HEAD") && !request.headers.has("next-action");
  if (isPageRequest && !isPublicAdminPath(pathname) && !getSessionCookie(request, { cookiePrefix: "defavico" })) {
    return NextResponse.redirect(new URL(loginPath(current), request.url));
  }

  const forwarded = new Headers(request.headers);
  forwarded.set(ADMIN_PATH_HEADER, current);
  return NextResponse.next({ request: { headers: forwarded } });
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
