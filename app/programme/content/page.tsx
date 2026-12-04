import Link from "@/components/Link";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireProgrammeAdmin } from "@/lib/programme/gate";
import type { L } from "@/lib/programme/week-content";
import { studentBlocks } from "@/lib/programme/dayflow";
import { getWeek, weeksAvailable, type FormKey } from "@/lib/programme/content/index";
import Shell from "@/components/programme/Shell";
import DayCard, { type CardData } from "@/components/programme/DayCard";

export const dynamic = "force-dynamic";

// Gary's review pass over the content students really get (the same getWeek() as the 今天 page).
// Admin only: a student (or anyone signed out) gets a 404 here.
// Form 4 marks are saved under the block id as before; Form 5 marks get an "f5:" prefix, because Form 5 is edited on its own.
async function reviewAction(form: FormData) {
  "use server";
  await requireProgrammeAdmin();
  const week = Number(form.get("week")), lang = String(form.get("lang")), item = String(form.get("item") ?? "").slice(0, 80);
  const verdict = String(form.get("verdict")), note = String(form.get("note") ?? "").slice(0, 1500);
  if (!Number.isInteger(week) || !["BI", "BM"].includes(lang) || !item) return;
  const admin = createAdminClient();
  if (verdict === "clear") await admin.from("programme_content_reviews").delete().match({ lang, week, item });
  else if (verdict === "right" || verdict === "wrong")
    await admin.from("programme_content_reviews").upsert({ lang, week, item, verdict, note, updated_at: new Date().toISOString() }, { onConflict: "lang,week,item" });
  revalidatePath("/programme/content");
}

type Review = { week: number; item: string; verdict: string; note: string; updated_at: string };
type Sel = { f: FormKey; s: "BI" | "BM"; w: number; d: string; l: "en" | "zh"; done: boolean };

const href = (x: Sel) => `/programme/content?f=${x.f}&s=${x.s}&w=${x.w}&d=${x.d}&l=${x.l}${x.done ? "&done=1" : ""}`;
const pill = (on: boolean) => `inline-flex min-h-9 items-center justify-center rounded-full border px-3.5 text-sm ${on ? "border-clay-600 bg-clay-600 font-medium text-white" : "border-ink/15 bg-white hover:border-clay-400"}`;
const shortDay = (key: string) => String(["mon", "tue", "wed", "thu", "fri", "sat", "sun"].indexOf(key) + 1);

// One quiet line under each block: ✓ in one tap, ✗ opens a box for what is wrong.
function ReviewLine({ week, lang, item, review }: { week: number; lang: string; item: string; review?: Review }) {
  const wrong = review?.verdict === "wrong";
  return (
    <form action={reviewAction} className="mt-1 text-sm">
      <input type="hidden" name="week" value={week} /><input type="hidden" name="lang" value={lang} /><input type="hidden" name="item" value={item} />
      <div className="flex flex-wrap items-start gap-x-4 gap-y-1">
        {review?.verdict === "right"
          ? <span className="py-1.5 font-medium text-sage-600">✓ 对</span>
          : <button name="verdict" value="right" className="py-1.5 text-ink/60 hover:text-sage-600">✓ 对</button>}
        <details className="min-w-0 flex-1" open={wrong}>
          <summary className={`cursor-pointer py-1.5 ${wrong ? "font-medium text-red-700" : "text-ink/60"}`}>{wrong ? "✗ 要改" : "✗ 有错"}</summary>
          <div className="mt-1 flex flex-wrap gap-2">
            <input name="note" defaultValue={review?.note ?? ""} placeholder="哪里错？应该怎样改？" className="min-w-[12rem] flex-1 rounded-lg border border-ink/20 bg-white px-3 py-1.5" />
            <button name="verdict" value="wrong" className="btn-primary !py-1.5 text-xs">保存</button>
          </div>
        </details>
        {review && <button name="verdict" value="clear" className="py-1.5 text-xs text-ink/50 underline">清除</button>}
      </div>
      {review && <p className="text-xs text-ink/40">记于 {new Date(review.updated_at).toLocaleDateString("en-GB", { timeZone: "Asia/Kuala_Lumpur", day: "numeric", month: "short" })}</p>}
    </form>
  );
}

export default async function ContentReview({ searchParams }: { searchParams: Promise<{ f?: string; s?: string; w?: string; d?: string; l?: string; done?: string }> }) {
  await requireProgrammeAdmin();
  const sp = await searchParams;
  const f: FormKey = sp.f === "f5" ? "f5" : "f4";
  const s: "BI" | "BM" = sp.s === "BI" ? "BI" : "BM"; // same order and default as the student's 今天 page
  const l: "en" | "zh" = sp.l === "zh" ? "zh" : "en";
  const numbers = weeksAvailable(f, s);
  const n = numbers.includes(Number(sp.w)) ? Number(sp.w) : numbers[0];
  const week = getWeek(f, s, n)!;
  const day = week.days.find((d) => d.key === sp.d) ?? week.days[0];
  const done = sp.done === "1";
  const sel: Sel = { f, s, w: n, d: day.key, l, done };
  // exactly what the student's 今天 page builds: the same blocks (notes to Gary removed, model answers only after hand-in)
  const card: CardData = { label: day.label, minutes: day.minutes, blocks: studentBlocks(day, done), response: day.response ?? { kind: "none" }, week: { n: week.n, theme: week.theme, essay: week.essay } };
  const t = (x: L) => x[l];

  const prefix = f === "f5" ? "f5:" : "";
  const { data } = await createAdminClient().from("programme_content_reviews").select("lang, week, item, verdict, note, updated_at");
  const all = (data ?? []) as (Review & { lang: "BI" | "BM" })[];
  const formOf = (r: Review): FormKey => (r.item.startsWith("f5:") ? "f5" : "f4");
  const reviews = new Map(all.filter((r) => r.lang === s && r.week === n && formOf(r) === f).map((r) => [r.item, r]));
  const wrong = all.filter((r) => r.verdict === "wrong").sort((a, b) => a.week - b.week || a.item.localeCompare(b.item));
  const wrongWeeks = new Set(wrong.filter((r) => r.lang === s && formOf(r) === f).map((r) => r.week));
  const at = numbers.indexOf(n);

  return (
    <Shell admin wide back={{ href: "/admin", label: "后台" }}>
      <h1 className="text-2xl font-medium">内容审核</h1>
      <p className="mb-3 text-sm text-ink/60">下面的任务卡和学生的「今天」页一样。在这里按交上去不会保存任何东西。</p>

      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {(["f4", "f5"] as const).map((x) => <Link key={x} href={href({ ...sel, f: x })} className={pill(x === f)}>{x === "f4" ? "中四" : "中五"}</Link>)}
      </div>

      <section className="card mb-3 !p-4">
        <div className="flex items-center gap-2">
          {at > 0 ? <Link href={href({ ...sel, w: numbers[at - 1], d: "mon" })} className={pill(false)} aria-label="上一周">‹</Link> : <span className={`${pill(false)} opacity-30`}>‹</span>}
          <p className="min-w-0 flex-1 text-center font-medium">第 {n} 周 · {t(week.theme)}</p>
          {at < numbers.length - 1 ? <Link href={href({ ...sel, w: numbers[at + 1], d: "mon" })} className={pill(false)} aria-label="下一周">›</Link> : <span className={`${pill(false)} opacity-30`}>›</span>}
        </div>
        <p className="mt-2 text-center text-sm text-ink/70">{week.essay}</p>
        {week.source && (week.source.startsWith("http")
          ? <p className="text-center text-xs"><a href={week.source} target="_blank" rel="noreferrer" className="text-clay-700 underline">范文原稿</a></p>
          : <p className="text-center text-xs text-ink/50">{week.source}</p>)}
        <details className="mt-1">
          <summary className="cursor-pointer py-1.5 text-center text-sm text-ink/60">选别的周（共 {numbers.length} 周）</summary>
          <div className="mt-1 grid grid-cols-8 gap-1.5 sm:grid-cols-11">
            {numbers.map((x) => (
              <Link key={x} href={href({ ...sel, w: x, d: "mon" })} className={`relative flex h-9 items-center justify-center rounded-lg border text-sm ${x === n ? "border-clay-600 bg-clay-600 text-white" : "border-ink/15 bg-white hover:border-clay-400"}`}>
                {x}{wrongWeeks.has(x) && <span aria-label="有要改的" className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-red-600" />}
              </Link>
            ))}
          </div>
        </details>
      </section>

      {wrong.length > 0 && (
        <details className="mb-3 rounded-2xl border border-red-200 bg-white px-4 text-sm">
          <summary className="cursor-pointer py-3 font-medium text-red-700">记下要改的：{wrong.length} 个</summary>
          <ul className="divide-y divide-ink/10 pb-2">
            {wrong.map((r) => {
              const rf = formOf(r);
              const [d, id] = r.item.replace(/^f5:/, "").split(".");
              return (
                <li key={`${r.lang}.${r.week}.${r.item}`}>
                  <Link href={href({ ...sel, f: rf, s: r.lang, w: r.week, d })} className="block py-2 hover:text-clay-700">
                    <span className="font-medium">{rf === "f5" ? "中五" : "中四"} · {r.lang} · 第 {r.week} 周 · 第 {shortDay(d)} 天 · {id}</span>
                    <span className="block text-ink/60">{r.note || "（没写原因）"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </details>
      )}

      {/* the day strip and the language switch look the same as on the student's page */}
      <nav aria-label="第几天" className="mb-3 grid grid-cols-7 gap-1.5">
        {week.days.map((d) => (
          <Link key={d.key} href={href({ ...sel, d: d.key })} aria-current={d.key === day.key ? "page" : undefined}
            className={`flex h-11 items-center justify-center rounded-xl border text-sm ${d.key === day.key ? "border-clay-600 bg-clay-600 text-white" : "border-ink/10 bg-white text-ink/60"}`}>{shortDay(d.key)}</Link>
        ))}
      </nav>
      <div className="mb-3 grid grid-cols-2 rounded-full border border-ink/10 bg-white p-1 text-sm">
        {(["BM", "BI"] as const).map((x) => (
          <Link key={x} href={href({ ...sel, s: x })} className={`flex min-h-11 items-center justify-center rounded-full ${x === s ? "bg-clay-400/30 font-semibold text-clay-700" : "text-ink/60"}`}>{x === "BM" ? "马来文 BM" : "英文 BI"}</Link>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        <Link href={href({ ...sel, done: false })} scroll={false} className={pill(!done)}>学生交之前</Link>
        <Link href={href({ ...sel, done: true })} scroll={false} className={pill(done)}>学生交之后</Link>
      </div>

      <DayCard key={`${f}.${s}.${n}.${day.key}.${l}.${done}`} day="" lang={s} ilang={l} card={card} submitted={done} submissionId={null}
        feedback={done ? (l === "zh" ? "（这里会是 AI 给这个学生的反馈）" : "(The AI's feedback to this student appears here)") : null}
        aiStatus={null} answerText={done ? (l === "zh" ? "（这里会是学生写的答案）" : "(The student's answer appears here)") : null} marks={null}
        preview={{ langHref: href({ ...sel, l: l === "en" ? "zh" : "en" }) }} />

      <section className="card mt-8 !p-4">
        <h2 className="font-medium">审核这一天（学生看不到）</h2>
        <ul className="divide-y divide-ink/10">
          {day.blocks.map((b) => {
            const item = `${prefix}${day.key}.${b.id}`;
            return (
              <li key={`${s}.${n}.${item}`} className="py-3">
                <p className="text-sm font-medium">{t(b.title)}{b.reveal && <span className="ml-2 rounded bg-clay-400/20 px-2 py-0.5 text-xs text-clay-700">交了之后才看到</span>}</p>
                <ReviewLine week={n} lang={s} item={item} review={reviews.get(item)} />
              </li>
            );
          })}
        </ul>
      </section>
    </Shell>
  );
}
