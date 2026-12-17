// Demo mode: lets the Vercel preview run the sign-up, sign-in and 2D Parcheesi flow
// without the GameZone backend. It is on when NEXT_PUBLIC_DEMO_MODE=1 is set at
// build time, or on *.vercel.app hosts when no backend is configured
// (NEXT_PUBLIC_BACKEND_URL empty). The normal docker setup never uses it.
//
// Demo accounts live in this browser's localStorage only. Passwords are never sent
// anywhere; only a salted SHA-256 hash is kept, and only in this browser.

export const DEMO_COOKIE = "gz_demo_session";
const USERS_KEY = "gz_demo_users";
const SESSION_KEY = "gz_demo_session";
const UNAVAILABLE =
  "This part needs the GameZone server, which isn't included in the demo.";

export function isDemoHost(hostname: string): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "1") return true;
  if (process.env.NEXT_PUBLIC_BACKEND_URL) return false;
  return hostname.endsWith(".vercel.app");
}

export function isDemoMode(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "1") return true;
  return typeof window !== "undefined" && isDemoHost(window.location.hostname);
}

type DemoUser = { id: number; userName: string; fullName: string; email: string; salt: string; hash: string };

function readUsers(): DemoUser[] {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
  } catch {
    return [];
  }
}

function currentUser(): DemoUser | null {
  const id = Number(localStorage.getItem(SESSION_KEY));
  return readUsers().find((u) => u.id === id) ?? null;
}

function setSession(user: DemoUser | null) {
  if (user) {
    localStorage.setItem(SESSION_KEY, String(user.id));
    document.cookie = `${DEMO_COOKIE}=1; path=/; max-age=${7 * 24 * 3600}; SameSite=Lax`;
  } else {
    localStorage.removeItem(SESSION_KEY);
    document.cookie = `${DEMO_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  }
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function readBody(input: RequestInfo | URL, init?: RequestInit): Promise<Record<string, string>> {
  try {
    if (typeof init?.body === "string") return JSON.parse(init.body);
    if (input instanceof Request) return JSON.parse(await input.clone().text());
  } catch {
    /* no JSON body */
  }
  return {};
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function handleApi(path: string, method: string, body: Record<string, string>): Promise<Response> {
  if (path === "/api/auth/session") {
    const user = currentUser();
    return user ? json(200, { id: user.id, userName: user.userName }) : json(401, { message: "No tokens" });
  }

  if (path === "/api/auth/register" && method === "POST") {
    const userName = (body.userName || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    if (userName.length < 3) return json(400, { message: "Username must be at least 3 characters" });
    if (!EMAIL_RE.test(email)) return json(400, { message: "Please enter a valid email" });
    if (password.length < 8) return json(400, { message: "Password must be at least 8 characters" });
    const users = readUsers();
    if (users.some((u) => u.email === email)) return json(400, { message: "Email already registered" });
    if (users.some((u) => u.userName.toLowerCase() === userName.toLowerCase()))
      return json(400, { message: "Username already taken" });
    const salt = crypto.randomUUID();
    const user: DemoUser = {
      id: users.reduce((max, u) => Math.max(max, u.id), 0) + 1,
      userName,
      fullName: (body.fullName || "").trim(),
      email,
      salt,
      hash: await hashPassword(password, salt),
    };
    localStorage.setItem(USERS_KEY, JSON.stringify([...users, user]));
    return json(201, { message: "User registered successfully" });
  }

  if (path === "/api/auth/login" && method === "POST") {
    const email = (body.email || "").trim().toLowerCase();
    const user = readUsers().find((u) => u.email === email);
    if (!user || (await hashPassword(body.password || "", user.salt)) !== user.hash)
      return json(401, { message: "Invalid email or password" });
    setSession(user);
    return json(200, {
      message: "Login successful",
      user: { id: user.id, email: user.email, userName: user.userName, twoFARequired: false },
    });
  }

  if (path === "/api/auth/logout") {
    setSession(null);
    return json(200, { message: "Logged out" });
  }

  if (path === "/api/auth/refresh") return json(401, { message: "No refresh token" });

  return json(503, { message: UNAVAILABLE, demo: true });
}

let installed = false;

/** Answers same-origin /api calls from the in-browser demo store. Demo mode only. */
export function installDemoFetch() {
  if (installed || typeof window === "undefined" || !isDemoMode()) return;
  installed = true;
  // Keep the demo cookie in step with the stored session (for the sign-in redirect).
  setSession(currentUser());
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(raw, window.location.href);
    if (url.origin !== window.location.origin || !url.pathname.startsWith("/api/")) {
      return realFetch(input, init);
    }
    const method = (init?.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
    return handleApi(url.pathname, method, await readBody(input, init));
  };
}

export function demoUserName(): string | null {
  return typeof window === "undefined" ? null : currentUser()?.userName ?? null;
}
