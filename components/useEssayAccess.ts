"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Whether to show the way into essay marking. Once essay marking is open to everyone (`open`) it is always shown. While it is closed,
// only admins and beta testers see it: the answer comes from /api/writing/access, asked only when someone is logged in, and
// remembered for this browser tab so it is not asked on every page.
let pending: Promise<boolean> | null = null; // the top menu and the bottom bar share one request

function ask(): Promise<boolean> {
  pending ??= (async () => {
    try {
      const cached = sessionStorage.getItem("essay-nav");
      if (cached) return cached === "yes";
    } catch {
      /* storage blocked: just ask */
    }
    const {
      data: { session },
    } = await createClient().auth.getSession(); // read locally, no network call
    if (!session) {
      pending = null;
      return false;
    }
    try {
      const res = await fetch("/api/writing/access");
      const { allowed } = (await res.json()) as { allowed?: boolean };
      try {
        sessionStorage.setItem("essay-nav", allowed ? "yes" : "no");
      } catch {
        /* ignore */
      }
      return !!allowed;
    } catch {
      pending = null;
      return false; // the link simply stays hidden
    }
  })();
  return pending;
}

export function useEssayAccess(open: boolean) {
  const [show, setShow] = useState(open);
  useEffect(() => {
    if (open) return;
    let alive = true;
    ask().then((v) => alive && setShow(v));
    return () => {
      alive = false;
    };
  }, [open]);
  return show;
}
