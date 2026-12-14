"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Apply the idle policy to the merchant workspace only. Customer storefront visits
// and checkout pages must never sign a merchant out.
const IDLE_LIMIT_MS = 5 * 60 * 1000;

export default function SessionIdleGuard() {
  const router = useRouter();

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let signingOut = false;
    const supabase = createClient();

    const isWorkspace = () => window.location.pathname.startsWith("/dashboard");

    const signOutForIdle = async () => {
      if (signingOut || !isWorkspace()) return;
      signingOut = true;
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        signingOut = false;
        return;
      }
      const next = window.location.pathname + window.location.search;
      await supabase.auth.signOut();
      router.replace("/login?reason=idle&next=" + encodeURIComponent(next));
    };

    const reset = () => {
      if (timeout) clearTimeout(timeout);
      if (isWorkspace()) {
        timeout = setTimeout(() => { void signOutForIdle(); }, IDLE_LIMIT_MS);
      }
    };

    const activityEvents: (keyof WindowEventMap)[] = [
      "pointerdown", "keydown", "mousemove", "scroll", "touchstart", "click", "wheel"
    ];
    activityEvents.forEach((event) => window.addEventListener(event, reset, { passive: true }));
    window.addEventListener("popstate", reset);
    reset();

    return () => {
      if (timeout) clearTimeout(timeout);
      activityEvents.forEach((event) => window.removeEventListener(event, reset));
      window.removeEventListener("popstate", reset);
    };
  }, [router]);

  return null;
}
