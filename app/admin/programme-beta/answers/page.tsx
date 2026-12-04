import { revalidatePath } from "next/cache";
import Link from "@/components/Link";
import { createAdminClient } from "@/lib/supabase/admin";
import { AI_ZH, assertAdmin, byTester, loadTesters, when } from "../shared";

export const dynamic = "force-dynamic";
export const metadata = { title: "Beta answers · 陪你读书", robots: { index: false, follow: false } };

// You may replace the feedback the student sees with your own words (the AI's version is then gone from the student's page).
async function replyAction(form: FormData) {
  "use server";
  await assertAdmin();
  const text = String(form.get("feedback") ?? "").trim().slice(0, 1500);
  if (!text) return;
  await createAdminClient().from("programme_submissions").update({ ai_feedback: text, ai_status: "done" }).eq("id", String(form.get("id")));
  revalidatePath("/admin/programme-beta/answers");
}

// Everyone's answers (with the AI feedback next to each) and essays, one block per tester. ?who=name@gmail.com shows one tester only.
export default async function BetaAnswersPage({ searchParams }: { searchParams: Promise<{ who?: string }> }) {
  await assertAdmin();
  const sp = await searchParams;
  const { admin, emails, who, userIds } = await loadTesters();
  const only = sp.who && emails.includes(sp.who) ? sp.who : null;
  const ids = only ? userIds.filter((id) => who.get(id) === only) : userIds;
  const [{ data: subs }, { data: essays }] = ids.length
    ? await Promise.all([
        admin.from("programme_submissions").select("id, user_id, day, lang, answer, ai_feedback, ai_status, created_at").in("user_id", ids).order("created_at", { ascending: false }).limit(300),
        admin.from("programme_essay_tests").select("user_id, lang, kind, period, question, essay, score, label, created_at").in("user_id", ids).order("created_at", { ascending: false }).limit(100),
      ])
    : [{ data: [] as any[] }, { data: [] as any[] }];
  const subGroups = byTester((subs ?? []) as any[], who), essayGroups = byTester((essays ?? []) as any[], who);
  return (
    <div className="max-w-2xl mx-auto px-5 py-10 space-y-6">
      <Link href="/admin/programme-beta" className="text-sm text-clay-600">&larr; Beta testers</Link>
      <h1 className="text-2xl font-medium">Beta answers ({(subs ?? []).length}) and essays ({(essays ?? []).length})</h1>
      <nav className="flex flex-wrap gap-2 text-sm">
        <Link href="/admin/programme-beta/progress" className="rounded-full border border-ink/15 px-3 py-1">Progress table</Link>
        <Link href={`/admin/programme-beta/feedback${only ? `?who=${encodeURIComponent(only)}` : ""}`} className="rounded-full border border-ink/15 px-3 py-1">Feedback</Link>
        <span className="rounded-full bg-clay-400/25 px-3 py-1 font-medium">Answers</span>
        <Link href="/admin/programme-beta/results" className="rounded-full border border-ink/15 px-3 py-1">Results and starting essays</Link>
      </nav>
      <div className="flex flex-wrap gap-2 text-xs">
        <Link href="/admin/programme-beta/answers" className={`rounded-full border px-3 py-1 ${!only ? "border-ink bg-ink text-white" : "border-ink/20"}`}>Everyone</Link>
        {emails.map((e) => <Link key={e} href={`/admin/programme-beta/answers?who=${encodeURIComponent(e)}`} className={`rounded-full border px-3 py-1 ${only === e ? "border-ink bg-ink text-white" : "border-ink/20"}`}>{e}</Link>)}
      </div>

      {subGroups.map(([email, rows]) => (
        <section key={email} className="space-y-3">
          <h2 className="font-medium break-all">{email} <span className="text-sm text-ink/50">({rows.length} answers)</span></h2>
          {rows.map((s: any) => (
            <div key={s.id} className="card text-sm">
              <p className="text-xs text-ink/60">{s.day} · {s.lang} · handed in {when(s.created_at)}</p>
              <p className="mt-2 whitespace-pre-wrap">{s.answer}</p>
              <p className="mt-2 rounded-lg bg-ink/5 p-2 text-ink/80"><span className="mr-1 rounded bg-white px-1.5 py-0.5 text-xs">{AI_ZH[s.ai_status ?? "pending"] ?? s.ai_status}</span>{s.ai_feedback || "（还没有反馈）"}</p>
              <form action={replyAction} className="mt-2 space-y-2">
                <input type="hidden" name="id" value={s.id} />
                <textarea name="feedback" rows={2} placeholder="Replace the feedback the student sees with your own (optional)" className="w-full rounded-lg border border-ink/20 bg-white p-2" />
                <button className="btn-secondary text-xs">Send my feedback</button>
              </form>
            </div>
          ))}
        </section>
      ))}
      {!subGroups.length && <p className="text-sm text-ink/60">Nothing handed in yet.</p>}

      {essayGroups.length > 0 && <h2 className="pt-2 text-xl font-medium">Essays and the AI score</h2>}
      {essayGroups.map(([email, rows]) => (
        <section key={email} className="space-y-3">
          <h3 className="font-medium break-all">{email} <span className="text-sm text-ink/50">({rows.length})</span></h3>
          {rows.map((e: any, i: number) => (
            <div key={i} className="card text-sm">
              <p className="text-xs text-ink/60">{e.lang} · {e.kind} {e.period} · {when(e.created_at)}</p>
              <p className="mt-1 font-medium">AI score: {e.score != null ? `${Math.round(Number(e.score))}%` : "—"} {e.label ? `· ${e.label}` : ""}</p>
              <p className="mt-1 text-ink/60">{e.question}</p>
              <p className="mt-2 whitespace-pre-wrap">{e.essay}</p>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
