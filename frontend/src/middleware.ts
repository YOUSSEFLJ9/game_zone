import { NextResponse, type NextRequest } from "next/server";
import { isGuestPath } from "@/utils/guestPaths";
import { DEMO_COOKIE, isDemoHost } from "@/utils/demoMode";

// Sends a signed-out visitor to sign in before the page renders, so they never
// see a protected page flash first. It only looks for the auth cookie; the
// client-side check in AuthUserProvider still verifies the session itself.
export function middleware(req: NextRequest) {
  const { search } = req.nextUrl;
  // The Vercel build serves this app under /frontend (see the root vercel.json);
  // drop that prefix so the checks below see the public path.
  const pathname = req.nextUrl.pathname.replace(/^\/frontend(?=\/|$)/, "") || "/";
  if (isGuestPath(pathname) || /^\/(api|socket\.io|_next)(\/|$)/.test(pathname)) {
    return NextResponse.next();
  }

  const demo = isDemoHost(req.nextUrl.hostname);
  const signedIn =
    req.cookies.has("access_token") ||
    req.cookies.has("refresh_token") ||
    (demo && req.cookies.has(DEMO_COOKIE));

  if (pathname === "/") {
    return NextResponse.redirect(new URL(signedIn ? "/gzone" : "/login", req.url));
  }
  if (signedIn) return NextResponse.next();

  const login = new URL("/login", req.url);
  login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = {
  // Pages only: skip the API, sockets, Next.js assets and any file with an extension.
  matcher: ["/((?!api/|socket\\.io/|_next/|.*\\.[^/]+$).*)"],
};
