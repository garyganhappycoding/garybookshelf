// The ONE list of main places on the site. The top menu (wide screens) and the bottom bar (phones) both use it,
// so a place always has the same name, the same icon and the same position everywhere.
export type NavItem = {
  href: string;
  label: string; // full name: top menu
  short: string; // phone bottom bar
  icon: string;
  also: string[]; // other pages that belong to this place (so the right tab stays lit)
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/speaking", label: "Speaking", short: "Speaking", icon: "🎤", also: [] },
  { href: "/writing", label: "Essay marking", short: "Essay", icon: "✍️", also: [] },
  { href: "/shop", label: "Shop", short: "Shop", icon: "🛒", also: ["/which-to-buy", "/how-to-buy"] },
  { href: "/free-resources", label: "Free notes", short: "Free notes", icon: "📥", also: ["/content-hub"] },
  { href: "/hi", label: "Say hi", short: "Say hi", icon: "💬", also: ["/question", "/feedback", "/replies", "/vote", "/100", "/track"] },
];

/** First in the menu, only for students who have a 陪你读书 place (components/useProgrammeAccess.ts). */
export const PROGRAMME_ITEM: NavItem = { href: "/programme", label: "陪你读书", short: "陪你读书", icon: "📚", also: [] };

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);
export const isActive = (path: string, item: NavItem) => [item.href, ...item.also].some((base) => under(path, base));
