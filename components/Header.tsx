import Link from "@/components/Link";
import HeaderAccount from "@/components/HeaderAccount";
import { BottomNav, TopNav } from "@/components/MainNav";
import { WRITING_OPEN } from "@/lib/writing/config";

// Plain server component with no cookies, so pages can be cached. Login state lives in HeaderAccount.
// Always the same layout: logo (home) on the left, account button on the right. The main places are in the header on wide
// screens and in a bottom bar on phones (components/MainNav.tsx).
export default function Header() {
  const programmeOpen = process.env.PROGRAMME_OPEN === "true";
  return (
    <>
      <header className="border-b border-ink/10 bg-paper/90 backdrop-blur sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-5 h-14 md:h-16 flex items-center justify-between gap-3">
          <Link href="/" aria-label="Gary's Bookshelf, home" className="flex items-center gap-2 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/dolphin-icon.png" alt="" className="w-8 h-8 rounded-full" />
            <span className="font-hand text-xl lg:text-2xl text-clay-700 whitespace-nowrap md:hidden lg:inline">gary&apos;s bookshelf</span>
          </Link>

          <TopNav essayOpen={WRITING_OPEN} programmeOpen={programmeOpen} />

          <nav aria-label="Account" className="flex items-center gap-3 text-sm">
            <HeaderAccount />
          </nav>
        </div>
      </header>
      <BottomNav essayOpen={WRITING_OPEN} programmeOpen={programmeOpen} />
    </>
  );
}
