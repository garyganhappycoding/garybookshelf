"use client";

import Link from "@/components/Link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Login state is read in the browser so the header (and every page around it) can be cached.
// The top right corner always holds one account button: "Log in" or "My orders". Sign out is at the bottom of My orders.
export default function HeaderAccount() {
  const [state, setState] = useState<"loading" | "out" | "in">("loading");
  const [isAdmin, setIsAdmin] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const path = usePathname() ?? "/";

  // checked again on every page change: logging in or out redirects without reloading the header. getSession reads the cookie
  // in the browser; the admin role is asked once per sign-in.
  useEffect(() => {
    let alive = true;
    createClient()
      .auth.getSession()
      .then(({ data: { session } }) => {
        if (!alive) return;
        setState(session ? "in" : "out");
        setUserId(session?.user.id ?? null);
      });
    return () => {
      alive = false;
    };
  }, [path]);

  useEffect(() => {
    setIsAdmin(false);
    if (!userId) return;
    let alive = true;
    createClient()
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single()
      .then(({ data }) => alive && setIsAdmin(data?.role === "admin"));
    return () => {
      alive = false;
    };
  }, [userId]);

  if (state === "loading") return <div className="h-8 w-20" aria-hidden />;

  if (state === "out") {
    // come back to the same page after logging in
    const stay = path !== "/" && !["/login", "/signup", "/forgot-password", "/reset-password"].includes(path);
    return (
      <Link href={stay ? `/login?next=${encodeURIComponent(path)}` : "/login"} className="btn-primary !py-1.5 whitespace-nowrap">
        Log in
      </Link>
    );
  }

  return (
    <>
      {isAdmin && (
        <Link href="/admin" className="hover:text-clay-600 py-1.5">
          Admin
        </Link>
      )}
      <Link href="/dashboard" aria-current={path === "/dashboard" ? "page" : undefined} className="btn-secondary !py-1.5 whitespace-nowrap">
        My orders
      </Link>
    </>
  );
}
