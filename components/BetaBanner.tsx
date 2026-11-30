"use client";

import { useEffect, useState } from "react";
import Link from "@/components/Link";
import { createClient } from "@/lib/supabase/client";

// A banner for 陪你读书 2027 beta testers on the homepage. The page itself stays cached: the browser checks the login, and only a
// signed-in person asks the server once (the answer is remembered for this browser tab, so it is not asked again on every visit).
export default function BetaBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const cached = sessionStorage.getItem("pnd-beta");
        if (cached) {
          if (alive) setShow(cached === "yes");
          return;
        }
      } catch {
        /* storage blocked: just ask */
      }
      const {
        data: { session },
      } = await createClient().auth.getSession(); // read locally, no network call
      if (!session) return;
      try {
        const res = await fetch("/api/programme/beta");
        const { beta } = (await res.json()) as { beta?: boolean };
        try {
          sessionStorage.setItem("pnd-beta", beta ? "yes" : "no");
        } catch {
          /* ignore */
        }
        if (alive) setShow(!!beta);
      } catch {
        /* the banner simply stays hidden */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (!show) return null;
  return (
    <div className="px-5 pt-5">
      <Link
        href="/programme"
        className="mx-auto flex max-w-3xl items-center justify-between gap-4 rounded-2xl border border-sage-400/60 bg-sage-400/15 px-5 py-4 text-left transition hover:bg-sage-400/25"
      >
        <span>
          <span className="block text-sm font-semibold text-ink">🎉 你是「陪你读书 2027」的内测同学</span>
          <span className="block text-sm text-ink/70">谢谢你来测试！点这里，直接进去做今天的任务。</span>
        </span>
        <span className="shrink-0 rounded-full bg-clay-600 px-4 py-2 text-sm font-medium text-white">进去测试 →</span>
      </Link>
    </div>
  );
}
