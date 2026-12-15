// Helpers for the sign-up and login forms, so they say clearly when the
// account service can't be reached (for example on a Vercel preview, which
// hosts only the frontend) instead of failing silently.

export const AUTH_UNAVAILABLE_MESSAGE =
  "Can't reach the account service right now. Sign up and login need the GameZone backend, which isn't running here.";

/** Reads a JSON body if there is one. `unavailable` means the auth service didn't answer. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function readAuthResponse(res: Response): Promise<{ data: any; unavailable: boolean }> {
  const isJson = (res.headers.get("content-type") ?? "").includes("application/json");
  const data = isJson ? await res.json().catch(() => ({})) : {};
  const unavailable = [502, 503, 504].includes(res.status) || (!res.ok && !isJson);
  return { data, unavailable };
}
