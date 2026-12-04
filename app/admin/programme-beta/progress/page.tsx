import Link from "@/components/Link";
import { addDays, buildCalendar, key, parse, programmeEnd } from "@/lib/programme/calendar";
import { resolveDay } from "@/lib/programme/dayflow";
import { defaultExams } from "@/lib/programme/calendar";
import { betaToday } from "@/lib/programme/gate";
import { assertAdmin, loadTesters } from "../shared";

export const dynamic = "force-dynamic";
export const metadata = { title: "Beta progress · 陪你读书", robots: { index: false, follow: false } };

type Cell = "done" | "late" | "missed" | "pending" | "none" | "future";
const LANGS = ["BI", "BM"] as const;

// Which beta tester has not done which day's task. One row per tester, one column per programme day; each cell has English and Malay.
// A day only counts as a task day when it is a school day for that tester's state and the day card has something to hand in (Saturday, Sunday's optional test and rest days do not).
export default async function BetaProgressPage() {
  await assertAdmin();
  const { admin, testers, who, userIds } = await loadTesters();
  const idOf = new Map([...who.entries()].map(([id, email]) => [email, id]));
  const [{ data: subs }, { data: profs }] = userIds.length
    ? await Promise.all([
        admin.from("programme_submissions").select("user_id, day, lang, made_up").in("user_id", userIds).limit(20000),
        admin.from("programme_profiles").select("user_id, state, form, exams").in("user_id", userIds),
      ])
    : [{ data: [] as any[] }, { data: [] as any[] }];
  const sub = new Map<string, boolean>(); // user|day|lang -> made_up
  for (const s of subs ?? []) sub.set(`${s.user_id}|${s.day}|${s.lang}`, !!s.made_up);
  const prof = new Map((profs ?? []).map((p) => [p.user_id as string, p]));

  const rows = testers.map((t) => {
    const start = t.demo_today ?? "2027-01-04";
    const today = betaToday({ demo_today: t.demo_today, added_at: t.added_at });
    const uid = idOf.get(t.email) ?? null;
    return { email: t.email as string, start, today, uid };
  });
  const first = rows.length ? rows.map((r) => r.start).sort()[0] : "2027-01-04";
  const last = rows.length ? rows.map((r) => r.today).sort().slice(-1)[0] : first;
  const dates: string[] = [];
  for (let d = parse(first); key(d) <= last && dates.length < 70; d = addDays(d, 1)) dates.push(key(d));

  const table = rows.map((r) => {
    const p = r.uid ? prof.get(r.uid) : null;
    const state = (p?.state as string) ?? "KL", form = p?.form === 5 ? 5 : 4;
    const exams = Array.isArray(p?.exams) ? (p!.exams as { id: string; name: string; start: string; end: string }[]) : defaultExams(form);
    const cal = buildCalendar(state), end = programmeEnd(exams, form);
    let required = 0, doneN = 0, missedN = 0;
    const cells: Record<string, Record<"BI" | "BM", Cell>> = {};
    for (const day of dates) {
      const c: Record<"BI" | "BM", Cell> = { BI: "none", BM: "none" };
      if (day < r.start || day > r.today) { for (const l of LANGS) c[l] = day > r.today ? "future" : "none"; cells[day] = c; continue; }
      for (const l of LANGS) {
        const found = resolveDay(cal, day, l, exams, end, form);
        const task = found && "day" in found && found.day.response && found.day.response.kind !== "none" && !("optional" in found.day.response && found.day.response.optional) && cal.isSchool(parse(day));
        if (!task) continue;
        required++;
        const has = r.uid ? sub.get(`${r.uid}|${day}|${l}`) : undefined;
        if (has === undefined) { if (day === r.today) c[l] = "pending"; else { c[l] = "missed"; missedN++; } }
        else { c[l] = has ? "late" : "done"; doneN++; }
      }
      cells[day] = c;
    }
    return { ...r, cells, required, doneN, missedN };
  });

  const SHORT: Record<Cell, [string, string]> = {
    done: ["✓", "bg-sage-400/40 text-sage-600"], late: ["补", "bg-yellow-200 text-yellow-900"], missed: ["✗", "bg-red-200 text-red-800"],
    pending: ["·", "bg-ink/5 text-ink/40"], none: ["", ""], future: ["", ""],
  };
  const dayLabel = (d: string) => { const x = parse(d); return `${x.getDate()}/${x.getMonth() + 1}`; };
  const dow = (d: string) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][parse(d).getDay()];

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 space-y-5">
      <Link href="/admin/programme-beta" className="text-sm text-clay-600">&larr; Beta testers</Link>
      <h1 className="text-2xl font-medium">Who has not done which day</h1>
      <nav className="flex flex-wrap gap-2 text-sm">
        <span className="rounded-full bg-clay-400/25 px-3 py-1 font-medium">Progress table</span>
        <Link href="/admin/programme-beta/feedback" className="rounded-full border border-ink/15 px-3 py-1">Feedback</Link>
        <Link href="/admin/programme-beta/answers" className="rounded-full border border-ink/15 px-3 py-1">Answers</Link>
        <Link href="/admin/programme-beta/results" className="rounded-full border border-ink/15 px-3 py-1">Results and starting essays</Link>
      </nav>
      <p className="text-sm text-ink/70">
        Each box has two marks: the first is English (英), the second Malay (马). <span className="rounded bg-sage-400/40 px-1">✓</span> done on time ·{" "}
        <span className="rounded bg-yellow-200 px-1">补</span> done late · <span className="rounded bg-red-200 px-1">✗</span> not handed in · <span className="rounded bg-ink/5 px-1">·</span> today, not handed in yet.
        Blank = no task that day (weekend, holiday, rest day) or the day has not come for that tester.
      </p>

      {table.length === 0 ? <p className="text-sm text-ink/60">No testers yet.</p> : (
        <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-white">
          <table className="w-max min-w-full border-collapse text-xs">
            <thead>
              <tr className="bg-cream-100">
                <th className="sticky left-0 z-10 bg-cream-100 px-3 py-2 text-left font-medium">Tester</th>
                <th className="px-2 py-2 text-center font-medium">Done</th>
                <th className="px-2 py-2 text-center font-medium">Missed</th>
                {dates.map((d) => <th key={d} className={`px-1.5 py-2 text-center font-normal ${[0, 6].includes(parse(d).getDay()) ? "text-ink/40" : ""}`}><div>{dayLabel(d)}</div><div className="text-[10px] text-ink/50">{dow(d)}</div></th>)}
              </tr>
            </thead>
            <tbody>
              {[...table].sort((a, b) => b.missedN - a.missedN).map((t) => (
                <tr key={t.email} className="border-t border-ink/10">
                  <th className="sticky left-0 z-10 max-w-[14rem] bg-white px-3 py-2 text-left font-normal">
                    <span className="block break-all">{t.email}</span>
                    {!t.uid && <span className="text-[10px] text-clay-700">no account yet</span>}
                  </th>
                  <td className="px-2 text-center tabular-nums">{t.doneN}/{t.required}</td>
                  <td className={`px-2 text-center tabular-nums ${t.missedN ? "font-semibold text-red-700" : "text-ink/40"}`}>{t.missedN}</td>
                  {dates.map((d) => {
                    const c = t.cells[d];
                    return (
                      <td key={d} className="px-1 py-1.5 text-center">
                        {(["BI", "BM"] as const).some((l) => SHORT[c[l]][0]) ? (
                          <span className="inline-flex gap-0.5">
                            {(["BI", "BM"] as const).map((l) => <span key={l} title={`${l === "BI" ? "English" : "Malay"}`} className={`inline-block min-w-[1.25rem] rounded px-1 py-0.5 ${SHORT[c[l]][1]}`}>{SHORT[c[l]][0] || "–"}</span>)}
                          </span>
                        ) : <span className="text-ink/15">{c.BI === "future" ? "" : "–"}</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
