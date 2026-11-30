import Shell from "@/components/programme/Shell";
import { requireProgramme } from "@/lib/programme/gate";
import { abilityTotals } from "@/lib/programme/abilities";
import { ABILITIES, RULES } from "@/lib/programme/ability-labels";

export const dynamic = "force-dynamic";
export const metadata = { title: "能力 · 陪你读书", robots: { index: false, follow: false } };

const COLOURS = ["bg-clay-500", "bg-sage-500", "bg-sky-500", "bg-purple-500"];
const SUBJECTS = [{ lang: "BI" as const, name: "英文 English" }, { lang: "BM" as const, name: "马来文 Bahasa Melayu" }];

export default async function AbilitiesPage() {
  const a = await requireProgramme();
  const totals = await abilityTotals(a.userId);
  // the bars of both subjects share one scale, so a student can see which ability is strongest (the scale never drops below 30)
  const top = Math.max(30, ...SUBJECTS.flatMap((s) => ABILITIES.map((x) => totals[s.lang][x.key])));
  const rule = (k: keyof typeof RULES) => ABILITIES.filter((x) => RULES[k][x.key] > 0).map((x) => `${x.zh} +${RULES[k][x.key]}`).join("，");
  return (
    <Shell active="abilities" admin={a.isAdmin}>
      <h1 className="text-2xl font-medium mb-1">我的能力</h1>
      <p className="mb-5 text-sm text-ink/60">每完成一个任务，就会在这几项能力上加分。英文和马来文各自累积。</p>

      <div className="grid gap-4 md:grid-cols-2">
        {SUBJECTS.map((s) => (
          <section key={s.lang} className="card">
            <p className="mb-3 font-medium">{s.name}</p>
            <ul className="space-y-3">
              {ABILITIES.map((x, i) => {
                const v = totals[s.lang][x.key];
                return (
                  <li key={x.key}>
                    <div className="mb-1 flex items-baseline justify-between text-sm">
                      <span>{x.zh} <span className="text-xs text-ink/50">{x.en}</span></span>
                      <b className="tabular-nums">{v}</b>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-ink/10" role="img" aria-label={`${x.zh} ${v}`}>
                      <div className={`h-full rounded-full ${COLOURS[i]}`} style={{ width: `${Math.max(v ? 4 : 0, Math.round((v / top) * 100))}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <section className="card mt-5 text-sm">
        <p className="mb-2 font-medium">怎样加分</p>
        <ul className="space-y-1.5">
          <li><b>第 1 天</b>（读词、造句）：{rule("day1")}</li>
          <li><b>第 2 天</b>（标出范文里的词）：{rule("day2")}</li>
          <li><b>第 3、4、5 天</b>（开头、一个论点、结尾）：{rule("day345")}</li>
          <li><b>写一篇完整的作文</b>（每周测验、每月测验）：每一项都 +{RULES.essay.vocab}</li>
        </ul>
        <p className="mt-2 text-xs text-ink/60">同一个任务只加一次分。补做的日子也算。</p>
      </section>
    </Shell>
  );
}
