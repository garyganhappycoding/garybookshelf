import { notFound, redirect } from "next/navigation";
import Link from "@/components/Link";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { BUY_REASONS, FORMS, GRADES, SKIP_REASONS, SURVEY_ID } from "@/lib/survey";

export const dynamic = "force-dynamic";
export const metadata = { title: "Year-end survey", robots: { index: false, follow: false } };

type Row = { form: string; grade_before: string; grade_now: string; bought: boolean; rating: number; reasons: string[]; improve: string | null; message: string | null; can_quote: boolean; created_at: string };

function Counts({ title, options, values }: { title: string; options: string[]; values: string[] }) {
  const max = Math.max(1, ...options.map((o) => values.filter((v) => v === o).length));
  return (
    <div className="card">
      <p className="mb-2 font-medium">{title}</p>
      <div className="space-y-1.5">
        {options.map((o) => {
          const n = values.filter((v) => v === o).length;
          return (
            <div key={o} className="flex items-center gap-2 text-sm">
              <span className="w-32 shrink-0">{o}</span>
              <span className="h-3 flex-1 overflow-hidden rounded-full bg-ink/5"><span className="block h-full bg-clay-400" style={{ width: `${(n / max) * 100}%` }} /></span>
              <span className="w-8 text-right tabular-nums">{n}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Group({ title, rows, reasons, buyers }: { title: string; rows: Row[]; reasons: string[]; buyers: boolean }) {
  const avg = rows.length ? (rows.reduce((s, r) => s + r.rating, 0) / rows.length).toFixed(1) : "—";
  const words = rows.filter((r) => r.improve || r.message);
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-medium">{title}: {rows.length} · average rating {avg} / 10</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Counts title={buyers ? "Why they bought" : "Why they have not bought"} options={reasons} values={rows.flatMap((r) => r.reasons)} />
        <Counts title="Rating" options={["10", "9", "8", "7", "6", "5", "4", "3", "2", "1"]} values={rows.map((r) => String(r.rating))} />
        <Counts title="Form" options={FORMS} values={rows.map((r) => r.form)} />
        <Counts title="Grades before knowing you" options={GRADES} values={rows.map((r) => r.grade_before)} />
        <Counts title="Grades now" options={GRADES} values={rows.map((r) => r.grade_now)} />
      </div>
      {words.map((r, i) => (
        <div key={i} className="card space-y-1 text-sm">
          <p className="text-xs text-ink/50">{r.form} · {r.rating}/10 · {r.can_quote ? "✅ may quote" : "🔒 do not quote"}</p>
          {r.improve && <p><span className="text-ink/50">Change in the notes: </span>{r.improve}</p>}
          {r.message && <p><span className="text-ink/50">Message: </span>{r.message}</p>}
        </div>
      ))}
    </section>
  );
}

export default async function SurveyResults() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: p } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (p?.role !== "admin") notFound();

  const admin = createAdminClient();
  const rows: Row[] = [];
  for (let from = 0; from < 20000; from += 1000) {
    const { data } = await admin.from("survey_responses").select("form, grade_before, grade_now, bought, rating, reasons, improve, message, can_quote, created_at")
      .eq("survey", SURVEY_ID).order("created_at", { ascending: false }).range(from, from + 999);
    rows.push(...((data ?? []) as Row[]));
    if (!data || data.length < 1000) break;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-5 py-10">
      <Link href="/admin" className="text-sm text-clay-600">&larr; Admin</Link>
      <div>
        <h1 className="text-2xl font-medium">Year-end survey: {rows.length} answers</h1>
        <p className="mt-1 text-sm text-ink/60">Link for your story sticker: /survey. Grades are what students say about themselves, not proof.</p>
      </div>
      <Group title="Bought your notes" rows={rows.filter((r) => r.bought)} reasons={BUY_REASONS} buyers />
      <Group title="Not bought" rows={rows.filter((r) => !r.bought)} reasons={SKIP_REASONS} buyers={false} />
    </div>
  );
}
