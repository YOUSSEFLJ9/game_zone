"use client";

import { useEffect, useState } from "react";
import { installDemoFetch, isDemoMode } from "@/utils/demoMode";

// Runs when this module loads, before any page asks for the session.
installDemoFetch();

/** A small "Demo" badge, shown only in demo mode (the Vercel preview). */
export default function DemoBadge() {
  const [demo, setDemo] = useState(false);
  useEffect(() => setDemo(isDemoMode()), []);
  if (!demo) return null;
  return (
    <div
      title="Demo: accounts are kept in this browser only. Chat, online play and profiles need the full GameZone server."
      className="pointer-events-auto fixed bottom-3 left-3 z-[1000] rounded-full border border-amber-300/60 bg-amber-400/90 px-3 py-1 text-xs font-bold uppercase tracking-wider text-black shadow-lg"
    >
      Demo
    </div>
  );
}
