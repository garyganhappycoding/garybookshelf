"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Whether to show the 陪你读书 button in the menu: only for a signed-in student with a paid, approved place (and the admin).
// While the programme is closed (`open` is false) nothing is asked and nothing is shown. When it is open the server is asked
// once per sign-in for this browser tab, so it costs no request on every page.
const asked = new Map<string, Promise<boolean>>(); // the top menu and the bottom bar share one request

function ask(userId: string): Promise<boolean> {
  let p = asked.get(userId);
  if (!p) {
    p = (async () => {
      const store = `pnd-member:${userId}`;
      try {
        if (sessionStorage.getItem(store) === "yes") return true;
      } catch {
        /* storage blocked: just ask */
      }
      try {
        const res = await fetch("/api/programme/member");
        const { member } = (await res.json()) as { member?: boolean };
        if (member) try { sessionStorage.setItem(store, "yes"); } catch { /* ignore */ }
        return !!member;
      } catch {
        asked.delete(userId);
        return false; // the button simply stays hidden
      }
    })();
    asked.set(userId, p);
  }
  return p;
}

export function useProgrammeAccess(open: boolean) {
  const [show, setShow] = useState(false);
  const path = usePathname(); // logging in or out changes page without reloading the menu
  useEffect(() => {
    if (!open) return;
    let alive = true;
    createClient()
      .auth.getSession() // read locally, no network call
      .then(({ data: { session } }) => (session ? ask(session.user.id) : false))
      .then((v) => alive && setShow(v));
    return () => {
      alive = false;
    };
  }, [open, path]);
  return show;
}
