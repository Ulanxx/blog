import { NextResponse, type NextRequest } from "next/server";

// Resolve language from the public path, independent of browser preferences.
export function middleware(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-blog-locale", /^\/en(\/|$)/.test(request.nextUrl.pathname) ? "en" : "zh");
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/((?!api/|_next/|artwork/|.*\\..*).*)"] };
