"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const IDLE_LIMIT_MS = 5 * 60 * 1000;

export default function SessionIdleGuard() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    const supabase = createClient();

    const signOutForIdle = async () => {
      if (!active) return;
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !active) return;
      await supabase.auth.signOut();
      if (active) {
        const next = pathname + (window.location.search || "");
        router.replace("/login?reason=idle&next=" + encodeURIComponent(next));
      }
    };

    const reset = () => {
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(() => { void signOutForIdle(); }, IDLE_LIMIT_MS);
    };

    const activityEvents: (keyof WindowEventMap)[] = ["pointerdown", "keydown", "mousemove", "scroll", "touchstart", "click"];
    activityEvents.forEach((event) => window.addEventListener(event, reset, { passive: true }));
    reset();

    return () => {
      active = false;
      if (timeout) clearTimeout(timeout);
      activityEvents.forEach((event) => window.removeEventListener(event, reset));
    };
  }, [pathname, router, searchParams]);

  return null;
}
