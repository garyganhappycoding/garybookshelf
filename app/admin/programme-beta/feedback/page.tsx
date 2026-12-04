import Link from "@/components/Link";
import { HELPFUL_ZH, TIME_ZH, assertAdmin, byTester, loadTesters } from "../shared";

export const dynamic = "force-dynamic";
export const metadata = { title: "Beta feedback · 陪你读书", robots: { index: false, follow: false } };

// Everyone's daily feedback, one block per tester. ?who=name@gmail.com shows one tester only.
export default async function BetaFeedbackPage({ searchParams }: { searchParams: Promise<{ who?: string }> }) {
  await assertAdmin();
  const sp = await searchParams;
  const { admin, emails, who, userIds } = await loadTesters();
  const only = sp.who && emails.includes(sp.who) ? sp.who : null;
  const ids = only ? userIds.filter((id) => who.get(id) === only) : userIds;
  const { data } = ids.length
    ? await admin.from("programme_beta_feedback").select("user_id, day, lang, time_spent, ai_helpful, ai_why, stuck, change, badges_note, updated_at").in("user_id", ids).order("updated_at", { ascending: false }).limit(500)
    : { data: [] as any[] };
  const groups = byTester((data ?? []) as any[], who);
  return (
    <div className="max-w-2xl mx-auto px-5 py-10 space-y-6">
      <Link href="/admin/programme-beta" className="text-sm text-clay-600">&larr; Beta testers</Link>
      <h1 className="text-2xl font-medium">Beta feedback ({(data ?? []).length})</h1>
      <nav className="flex flex-wrap gap-2 text-sm">
        <Link href="/admin/programme-beta/progress" className="rounded-full border border-ink/15 px-3 py-1">Progress table</Link>
        <span className="rounded-full bg-clay-400/25 px-3 py-1 font-medium">Feedback</span>
        <Link href={`/admin/programme-beta/answers${only ? `?who=${encodeURIComponent(only)}` : ""}`} className="rounded-full border border-ink/15 px-3 py-1">Answers</Link>
        <Link href="/admin/programme-beta/results" className="rounded-full border border-ink/15 px-3 py-1">Results and starting essays</Link>
      </nav>
      <div className="flex flex-wrap gap-2 text-xs">
        <Link href="/admin/programme-beta/feedback" className={`rounded-full border px-3 py-1 ${!only ? "border-ink bg-ink text-white" : "border-ink/20"}`}>Everyone</Link>
        {emails.map((e) => <Link key={e} href={`/admin/programme-beta/feedback?who=${encodeURIComponent(e)}`} className={`rounded-full border px-3 py-1 ${only === e ? "border-ink bg-ink text-white" : "border-ink/20"}`}>{e}</Link>)}
      </div>
      {groups.map(([email, rows]) => (
        <section key={email} className="space-y-3">
          <h2 className="font-medium break-all">{email} <span className="text-sm text-ink/50">({rows.length})</span></h2>
          {rows.map((f: any, i: number) => (
            <div key={i} className="card text-sm space-y-1">
              <p className="text-xs text-ink/60">day {f.day} · <b className="text-ink/80">{f.lang === "BM" ? "Malay" : "English"}</b> · {TIME_ZH[f.time_spent] ?? "—"} · AI: {HELPFUL_ZH[f.ai_helpful] ?? "—"}</p>
              {f.ai_why && <p><span className="text-ink/50">AI feedback: </span>{f.ai_why}</p>}
              {f.stuck && <p><span className="text-ink/50">Stuck on: </span>{f.stuck}</p>}
              {f.change && <p><span className="text-ink/50">Change one thing: </span>{f.change}</p>}
              {f.badges_note && <p><span className="text-ink/50">Badges / wall / sharing: </span>{f.badges_note}</p>}
            </div>
          ))}
        </section>
      ))}
      {!groups.length && <p className="text-sm text-ink/60">No daily feedback yet.</p>}
    </div>
  );
}
