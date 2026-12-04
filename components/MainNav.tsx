"use client";

import { usePathname } from "next/navigation";
import Link from "@/components/Link";
import { NAV_ITEMS, PROGRAMME_ITEM, isActive } from "@/components/nav-items";
import { useEssayAccess } from "@/components/useEssayAccess";
import { useProgrammeAccess } from "@/components/useProgrammeAccess";

function useItems({ essayOpen, programmeOpen }: Props) {
  const essay = useEssayAccess(essayOpen);
  const member = useProgrammeAccess(programmeOpen);
  const items = NAV_ITEMS.filter((i) => i.href !== "/writing" || essay);
  return member ? [PROGRAMME_ITEM, ...items] : items;
}

type Props = { essayOpen: boolean; programmeOpen: boolean };

// Wide screens: the menu in the header. The place you are in is highlighted.
export function TopNav(props: Props) {
  const path = usePathname() ?? "";
  const items = useItems(props);
  return (
    <nav aria-label="Main" className="hidden md:flex items-center gap-0.5 lg:gap-1 text-sm ml-auto lg:mr-3 whitespace-nowrap">
      {items.map((i) => {
        const on = isActive(path, i);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={on ? "page" : undefined}
            className={`rounded-full px-2 lg:px-3 py-1.5 transition-colors ${on ? "bg-clay-400/20 text-clay-700 font-semibold" : "text-ink/75 hover:bg-cream-100 hover:text-ink"}`}
          >
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}

// Phones: a bar fixed to the bottom of the screen, within reach of the thumb, in the same place on every page.
// It hides while a student is recording (see useFocusMode), so a stray tap cannot throw the recording away.
export function BottomNav(props: Props) {
  const path = usePathname() ?? "";
  const items = useItems(props);
  if (path.startsWith("/admin")) return null;
  return (
    <nav aria-label="Main" className="bottom-nav md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="flex">
        {items.map((i) => {
          const on = isActive(path, i);
          return (
            <li key={i.href} className="flex-1 min-w-0">
              <Link
                href={i.href}
                aria-current={on ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] leading-none whitespace-nowrap ${on ? "text-clay-700 font-semibold" : "text-ink/65"}`}
              >
                <span aria-hidden className={`flex h-7 w-12 items-center justify-center rounded-full text-lg ${on ? "bg-clay-400/25" : ""}`}>
                  {i.icon}
                </span>
                {i.short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
