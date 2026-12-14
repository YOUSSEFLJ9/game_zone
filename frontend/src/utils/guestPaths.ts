// Pages that a signed-out visitor may stay on. Everything else sends them to
// /login. The account pages must be here, or opening Sign up bounces straight
// back to the login page. src/middleware.ts uses the same list, so a signed-out
// visitor to any other page goes to sign in before anything renders.
export const GUEST_PATHS = ["/login", "/register", "/verify", "/twofa-verify"];

export function isGuestPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return GUEST_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** The page the visitor is on right now (checked when a redirect is about to happen). */
export function onGuestPage(): boolean {
  return typeof window !== "undefined" && isGuestPath(window.location.pathname);
}
