"use client";

import Link from "@/components/Link";
import { logout } from "@/actions/auth";

// The one list of places in the programme, shown in the bottom bar.
// Today comes first because it is what a student opens the programme for.
const TABS = [
  { href: "/programme/today", label: "今天", id: "today" },
  { href: "/programme", label: "日历", id: "calendar" },
  { href: "/programme/abilities", label: "能力", id: "abilities" },
  { href: "/programme/badges", label: "徽章", id: "badges" },
  { href: "/programme/settings", label: "我的", id: "settings" },
] as const;

function Icon({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      {id === "today" && <><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></>}
      {id === "calendar" && <><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" /></>}
      {id === "abilities" && <><path d="M5 20V12M12 20V5M19 20V9" /></>}
      {id === "badges" && <><path d="M6 4h9a3 3 0 0 1 3 3v13H9a3 3 0 0 1-3-3V4z" /><path d="M9 4v13a3 3 0 0 0 3 3" /></>}
      {id === "settings" && <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c0-3.9 3.1-6 7-6s7 2.1 7 6" /></>}
    </svg>
  );
}

/** The ways out (website, admin, sign out), at the bottom of 我的. Never mixed with the study tabs. */
export function AccountLinks({ admin }: { admin: boolean }) {
  const item = "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm";
  return (
    <div className="flex flex-col gap-1">
      {admin && <Link href="/admin" className={`${item} text-ink/60 hover:bg-ink/5`}>后台 Admin</Link>}
      <Link href="/" className={`${item} text-ink/60 hover:bg-ink/5`}>← 回到网站</Link>
      <form action={logout}><button type="submit" className={`${item} w-full text-left text-ink/50 hover:bg-ink/5`}>退出登录</button></form>
    </div>
  );
}

// The same bar at the bottom on a phone, iPad and laptop, so a button is always in the same place (Gary, 4 Dec 2026).
export default function ProgrammeNav({ active }: { active?: string }) {
  return (
    <nav aria-label="陪你读书" className="bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-xl">
        {TABS.map((t) => {
          const on = active === t.id;
          return (
            <li key={t.id} className="min-w-0 flex-1">
              <Link href={t.href} aria-current={on ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-xs leading-none ${on ? "font-semibold text-clay-700" : "text-ink/65 hover:text-ink"}`}>
                <span aria-hidden className={`flex h-7 w-12 items-center justify-center rounded-full ${on ? "bg-clay-400/25" : ""}`}><Icon id={t.id} /></span>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
