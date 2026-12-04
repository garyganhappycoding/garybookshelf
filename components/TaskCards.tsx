import Link from "@/components/Link";

// "What do you want to do?": the same cards on the home page and on Start here. One card = one job = one destination, and the
// button words match the menu, so students learn each name once.
export default function TaskCards({ essayOpen }: { essayOpen: boolean }) {
  // 陪你读书 only appears once Gary opens it (PROGRAMME_OPEN=true). While it is closed the public sees no trace of it.
  const programme = process.env.PROGRAMME_OPEN === "true";
  const tasks = [
    ...(programme ? [{ href: "/programme/join", icon: "📅", title: "陪你读书 2027", text: "一年的读书陪伴计划，一年 RM200，可以和朋友一起报名。", go: "打开陪你读书" }] : []),
    { href: "/speaking", icon: "🎤", title: "Practise speaking", text: "Speak, get a score out of 24 and what to fix. 2 free tries a day.", go: "Open Speaking" },
    ...(essayOpen ? [{ href: "/writing", icon: "✍️", title: "Mark my essay", text: "AI marking for your SPM English essay, with what to fix.", go: "Open Essay marking" }] : []),
    { href: "/shop", icon: "🛒", title: "Buy notes and packs", text: "English and BM essay notes, Sains Komputer, and extra AI attempts.", go: "Open Shop" },
    { href: "/free-resources", icon: "📥", title: "Get free notes", text: "Sample notes and templates for your subjects. No charge.", go: "Open Free notes" },
  ];
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {tasks.map((t) => (
        <li key={t.href}>
          <Link href={t.href} prefetch={t.href === "/shop"} className="card h-full !p-4 flex items-center gap-4 hover:border-clay-400 transition-colors">
            <span aria-hidden className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl bg-cream-100 text-2xl">{t.icon}</span>
            <span className="flex-1">
              <span className="block font-semibold">{t.title}</span>
              <span className="block text-sm text-ink/60">{t.text}</span>
              <span className="block text-sm font-medium text-clay-700 mt-1">{t.go} →</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
