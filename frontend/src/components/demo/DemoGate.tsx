"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { demoUserName, isDemoMode } from "@/utils/demoMode";

const GAME_2D = "/gzone/games/parchisi/2d";

async function signOut() {
  await fetch("/api/auth/logout", { method: "DELETE" });
  window.location.href = "/login";
}

const card =
  "rounded-[25px] border border-white/20 bg-gray-800/40 p-6 text-white shadow-xl backdrop-blur-md";

function DemoHome() {
  const name = demoUserName();
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center gap-5 p-4">
      <div className={`${card} flex items-center justify-between gap-4`}>
        <div>
          <p className="text-sm text-white/60">Welcome to GameZone</p>
          <h1 className="text-2xl font-bold">{name ?? "Player"}</h1>
        </div>
        <button
          onClick={signOut}
          className="rounded-full border border-white/30 px-4 py-2 text-sm hover:bg-white/10"
        >
          Sign out
        </button>
      </div>

      <Link
        href="/gzone/games/parchisi/2d"
        className="group relative overflow-hidden rounded-[25px] border border-amber-300/40 bg-gradient-to-br from-fuchsia-700 via-purple-800 to-indigo-900 p-6 text-white shadow-2xl transition-transform hover:scale-[1.01]"
      >
        <div className="grid grid-cols-2 gap-1.5 absolute right-5 top-1/2 h-24 w-24 -translate-y-1/2 rotate-6 opacity-90 transition-transform group-hover:rotate-12">
          <span className="rounded-lg bg-red-500" />
          <span className="rounded-lg bg-blue-500" />
          <span className="rounded-lg bg-green-500" />
          <span className="rounded-lg bg-yellow-400" />
        </div>
        <p className="text-sm uppercase tracking-widest text-amber-200">Play now</p>
        <h2 className="mt-1 text-3xl font-extrabold">Parcheesi</h2>
        <p className="mt-2 max-w-[60%] text-white/80">Two to four players on one screen. Roll, race and capture.</p>
      </Link>

      <div className={card}>
        <h3 className="font-semibold">Not in this demo</h3>
        <p className="mt-1 text-sm text-white/70">
          Chat, ping-pong, online matches, friends and profiles need the full GameZone server. They work
          when the app runs with its backend.
        </p>
      </div>
    </div>
  );
}

function DemoUnavailable() {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-4 text-center">
      <div className={card}>
        <h1 className="text-xl font-bold">Not available in the demo</h1>
        <p className="mt-2 text-white/70">
          This part of GameZone needs the full server, which the demo doesn&apos;t include.
        </p>
        <Link
          href="/gzone"
          className="mt-4 inline-block rounded-full bg-amber-400 px-5 py-2 font-semibold text-black hover:bg-amber-300"
        >
          Back to GameZone
        </Link>
      </div>
    </div>
  );
}

/** In demo mode, shows a demo home and keeps backend-only pages from hanging. */
export default function DemoGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (!isDemoMode()) return <>{children}</>;
  if (pathname === "/gzone") return <DemoHome />;
  if (pathname === GAME_2D || pathname?.startsWith(`${GAME_2D}/`)) return <>{children}</>;
  return <DemoUnavailable />;
}
