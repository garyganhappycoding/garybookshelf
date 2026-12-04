import Link from "@/components/Link";
import { mySets, signedUrls } from "@/lib/programme/results";
import { assertAdmin, loadTesters, when } from "../shared";

export const dynamic = "force-dynamic";
export const metadata = { title: "Beta results and essays · 陪你读书", robots: { index: false, follow: false } };

type Pre = { user_id: string; lang: "BI" | "BM"; body: string; file_path: string | null; score: number | null; label: string | null; skipped: boolean; created_at: string };

// Each tester's exam results (starting marks and later exams, with slip and paper photos) and their two starting essays.
// ?who=name@gmail.com shows one tester only. File links work for one hour.
export default async function BetaResultsPage({ searchParams }: { searchParams: Promise<{ who?: string }> }) {
  await assertAdmin();
  const sp = await searchParams;
  const { admin, emails, who } = await loadTesters();
  const only = sp.who && emails.includes(sp.who) ? sp.who : null;
  const idOf = new Map([...who.entries()].map(([id, e]) => [e, id]));
  const list = (only ? [only] : emails).map((email) => ({ email, id: idOf.get(email) ?? null }));
  const ids = list.map((t) => t.id).filter(Boolean) as string[];
  const { data: pre } = ids.length
    ? await admin.from("programme_pretest").select("user_id, lang, body, file_path, score, label, skipped, created_at").in("user_id", ids)
    : { data: [] as Pre[] };
  const rows = await Promise.all(list.map(async (t) => {
    if (!t.id) return { ...t, sets: [] as any[], essays: [] as any[] };
    const sets = await Promise.all((await mySets(t.id)).map(async (s) => ({ ...s, files: await signedUrls([...(s.slipPath ? [s.slipPath] : []), ...s.paperPaths]) })));
    const essays = await Promise.all(((pre ?? []) as Pre[]).filter((p) => p.user_id === t.id).sort((a, b) => a.lang.localeCompare(b.lang))
      .map(async (p) => ({ ...p, files: p.file_path ? await signedUrls([p.file_path]) : [] })));
    return { ...t, sets, essays };
  }));

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-5 py-10">
      <Link href="/admin/programme-beta" className="text-sm text-clay-600">&larr; Beta testers</Link>
      <h1 className="text-2xl font-medium">Results and starting essays</h1>
      <nav className="flex flex-wrap gap-2 text-sm">
        <Link href="/admin/programme-beta/progress" className="rounded-full border border-ink/15 px-3 py-1">Progress table</Link>
        <Link href="/admin/programme-beta/feedback" className="rounded-full border border-ink/15 px-3 py-1">Feedback</Link>
        <Link href="/admin/programme-beta/answers" className="rounded-full border border-ink/15 px-3 py-1">Answers and test essays</Link>
        <span className="rounded-full bg-clay-400/25 px-3 py-1 font-medium">Results and starting essays</span>
      </nav>
      <div className="flex flex-wrap gap-2 text-xs">
        <Link href="/admin/programme-beta/results" className={`rounded-full border px-3 py-1 ${!only ? "border-ink bg-ink text-white" : "border-ink/20"}`}>Everyone</Link>
        {emails.map((e) => <Link key={e} href={`/admin/programme-beta/results?who=${encodeURIComponent(e)}`} className={`rounded-full border px-3 py-1 ${only === e ? "border-ink bg-ink text-white" : "border-ink/20"}`}>{e}</Link>)}
      </div>

      {rows.map((t) => (
        <section key={t.email} className="space-y-3">
          <h2 className="break-all font-medium">{t.email}</h2>
          {!t.id && <p className="text-sm text-clay-700">No account yet.</p>}
          {t.id && (
            <>
              {t.sets.length === 0 && <div className="card text-sm text-ink/60">Results: not filled in yet.</div>}
              {t.sets.map((s: any) => (
                <div key={s.id} className="card text-sm">
                  <p className="font-medium">{s.kind === "baseline" ? "Starting results" : s.label} <span className="text-xs font-normal text-ink/50">{when(s.createdAt)}</span></p>
                  {Object.keys(s.marks).length === 0
                    ? <p className="mt-1 text-ink/60">{s.files.length ? "No marks typed, file attached." : "Skipped for now (no marks, no file)."}</p>
                    : (
                      <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
                        {Object.entries(s.marks as Record<string, number | null>).map(([subject, mark]) => (
                          <li key={subject} className="flex justify-between gap-2"><span>{subject}</span><b className="tabular-nums">{mark ?? "—"}</b></li>
                        ))}
                      </ul>
                    )}
                  {Object.entries(s.parts as Record<string, Record<string, number>>).map(([subject, parts]) => (
                    <p key={subject} className="mt-1 text-xs text-ink/60">{subject}: {Object.entries(parts).map(([k, v]) => `${k} ${v}`).join(" · ")}</p>
                  ))}
                  {s.files.length > 0 && <p className="mt-2 flex flex-wrap gap-3">{s.files.map((u: string, i: number) => <a key={i} href={u} target="_blank" rel="noreferrer" className="text-clay-600 underline">File {i + 1}</a>)}</p>}
                </div>
              ))}

              {t.essays.length === 0 && <div className="card text-sm text-ink/60">Starting essays: not filled in yet.</div>}
              {t.essays.map((p: any) => (
                <div key={p.lang} className="card text-sm">
                  <p className="font-medium">Starting essay · {p.lang === "BI" ? "English" : "Malay"}
                    {p.score != null && <span className="ml-2 text-xs text-ink/60">AI score {Math.round(Number(p.score))}%{p.label ? ` · ${p.label}` : ""}</span>}
                  </p>
                  {p.body ? <p className="mt-2 whitespace-pre-wrap">{p.body}</p> : <p className="mt-1 text-ink/60">{p.skipped ? "Skipped for now." : "Empty."}</p>}
                  {p.files.length > 0 && <a href={p.files[0]} target="_blank" rel="noreferrer" className="mt-2 inline-block text-clay-600 underline">Uploaded file</a>}
                </div>
              ))}
            </>
          )}
        </section>
      ))}
      {!rows.length && <p className="text-sm text-ink/60">No testers yet.</p>}
    </div>
  );
}
