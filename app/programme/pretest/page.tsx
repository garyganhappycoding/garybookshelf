import Shell from "@/components/programme/Shell";
import PretestForm from "@/components/programme/PretestForm";
import { requireProgramme } from "@/lib/programme/gate";
import { myPretests } from "@/lib/programme/pretest";

export const dynamic = "force-dynamic";
export const metadata = { title: "起点作文 · 陪你读书", robots: { index: false, follow: false } };

export default async function PretestPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const a = await requireProgramme({ allowNoPretest: true });
  const rows = await myPretests(a.userId);
  const done = (l: "BI" | "BM") => rows.some((p) => p.lang === l && p.body.split(/\s+/).filter(Boolean).length >= 30);
  const skipped = (l: "BI" | "BM") => !done(l) && rows.some((p) => p.lang === l && p.skipped);
  // first-time setup (step 3) until both essays are written or skipped; later it is a page under 我的
  const handled = (l: "BI" | "BM") => done(l) || skipped(l);
  const setup = a.isAdmin ? (await searchParams).new === "1" : !(handled("BI") && handled("BM"));
  return (
    <Shell admin={a.isAdmin} active="settings" step={setup ? 3 : undefined} back={setup ? undefined : { href: "/programme/settings", label: "我的" }}>
      <h1 className="mb-1 text-2xl font-medium">起点作文</h1>
      <p className="mb-4 text-sm text-ink/60">开始之前，请交一篇英文作文和一篇马来文作文，让我们知道你现在的水平。以后每周、每个月的作文测验，都会和这一篇比较。现在还没有作文的话，按下面的「两篇都先跳过」就可以开始（只缺一篇的话，勾那一篇的「以后再补」），有了再回来交。</p>
      <PretestForm have={{ BI: done("BI"), BM: done("BM") }} skipped={{ BI: skipped("BI"), BM: skipped("BM") }} />
    </Shell>
  );
}
