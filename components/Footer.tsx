import Link from "@/components/Link";
import { CONTACT_EMAIL } from "@/lib/legal";

const GROUPS: { title: string; links: [string, string][] }[] = [
  { title: "Study", links: [["/speaking", "Speaking"], ["/free-resources", "Free notes"], ["/content-hub", "Study tips videos"], ["/start", "Start here"]] },
  { title: "Buy", links: [["/shop", "Shop"], ["/which-to-buy", "Which one to buy"], ["/how-to-buy", "How to buy"], ["/dashboard", "My orders"]] },
  { title: "Gary", links: [["/hi", "Say hi"], ["/100", "The Bookshelf 100"], ["/#about", "About"], ["https://instagram.com/gary_bookshelf", "Instagram"]] },
];

export default function Footer() {
  return (
    // extra space at the bottom on phones so the fixed bottom bar never covers the last links
    <footer className="border-t border-ink/10 mt-16 pb-24 md:pb-0">
      <div className="max-w-5xl mx-auto px-5 py-8 text-sm text-ink/60">
        <div className="grid grid-cols-3 gap-4 mb-6">
          {GROUPS.map((g) => (
            <div key={g.title}>
              <p className="font-semibold text-ink/80 mb-1">{g.title}</p>
              <ul>
                {g.links.map(([href, label]) => (
                  <li key={href}>
                    {href.startsWith("http") ? (
                      <a href={href} target="_blank" rel="noopener noreferrer" className="inline-block py-1.5 hover:text-clay-600">{label}</a>
                    ) : (
                      <Link href={href} className="inline-block py-1.5 hover:text-clay-600">{label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-ink/10 pt-4 text-xs">
          <p>&copy; {new Date().getFullYear()} Gary&apos;s Bookshelf</p>
          <Link href="/privacy" className="hover:text-clay-600">Privacy</Link>
          <Link href="/terms" className="hover:text-clay-600">Terms</Link>
          <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-clay-600">Contact</a>
        </div>
      </div>
    </footer>
  );
}
