import { revalidatePath } from "next/cache";
import Link from "@/components/Link";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertAdmin } from "./shared";

export const dynamic = "force-dynamic";
export const metadata = { title: "Beta testers · 陪你读书", robots: { index: false, follow: false } };

async function addAction(form: FormData) {
  "use server";
  await assertAdmin();
  const date = String(form.get("demo_today") ?? "").trim();
  const emails = [...new Set(String(form.get("emails") ?? "").split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)))].slice(0, 100);
  if (!emails.length) return;
  await createAdminClient().from("programme_beta_testers").upsert(
    emails.map((email) => ({ email, demo_today: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null })), { onConflict: "email" });
  revalidatePath("/admin/programme-beta");
}
async function removeAction(form: FormData) {
  "use server";
  await assertAdmin();
  await createAdminClient().from("programme_beta_testers").delete().eq("email", String(form.get("email")));
  revalidatePath("/admin/programme-beta");
}

export default async function BetaPage() {
  await assertAdmin();
  const admin = createAdminClient();
  const { data: testers } = await admin.from("programme_beta_testers").select("email, demo_today, added_at").order("added_at");
  const emails = (testers ?? []).map((t) => t.email);
  // who has already made an account (so you know who still needs to sign up)
  const { data: profiles } = emails.length ? await admin.from("profiles").select("email").in("email", emails) : { data: [] as { email: string }[] };
  const signedUp = new Set((profiles ?? []).map((p) => p.email.toLowerCase()));

  const { data: ids } = emails.length ? await admin.from("profiles").select("id").in("email", emails) : { data: [] as { id: string }[] };
  const userIds = (ids ?? []).map((i) => i.id);
  const [{ count: fbCount }, { count: ansCount }, { count: essayCount }] = userIds.length
    ? await Promise.all([
        admin.from("programme_beta_feedback").select("id", { count: "exact", head: true }).in("user_id", userIds),
        admin.from("programme_submissions").select("id", { count: "exact", head: true }).in("user_id", userIds),
        admin.from("programme_essay_tests").select("id", { count: "exact", head: true }).in("user_id", userIds),
      ])
    : [{ count: 0 }, { count: 0 }, { count: 0 }];
  return (
    <div className="max-w-2xl mx-auto px-5 py-10 space-y-6">
      <Link href="/admin" className="text-sm text-clay-600">&larr; Admin</Link>
      <h1 className="text-2xl font-medium">陪你读书 · Beta testers</h1>
      <p className="text-sm text-ink/70">
        The people on this list can open 陪你读书 while it is still closed to everyone else. They need no payment and no friend group. They log in with the same Gmail
        (log in with Google, or sign up with that email). Their programme date starts on 4 Jan 2027 (week 1) unless you set another start date below, and moves forward one day for every real day since you added them
        (so a two-week beta is weeks 1 and 2, and streak badges can build up). They can open earlier days to catch up, never later ones. AI feedback is on; you check their answers in <Link href="/admin/programme-inbox" className="underline">the inbox</Link> and the{" "}
        <Link href="/admin/programme-performance" className="underline">performance page</Link>.
      </p>

      <form action={addAction} className="card space-y-3">
        <label className="block text-sm">Gmail addresses (one per line, or separated by commas)
          <textarea name="emails" rows={5} required className="mt-1 w-full rounded-lg border border-ink/20 p-2 text-sm" placeholder="name@gmail.com" />
        </label>
        <label className="block text-sm">Their start date (YYYY-MM-DD). It is filled in as 4 Jan 2027 (week 1); every tester added gets this date unless you change it
          <input name="demo_today" defaultValue="2027-01-04" className="mt-1 w-full rounded-lg border border-ink/20 p-2 text-sm" placeholder="2027-01-04" />
        </label>
        <button type="submit" className="btn-primary">Add to beta list</button>
      </form>

      <div className="card">
        <p className="font-medium mb-2">{emails.length} beta tester{emails.length === 1 ? "" : "s"}</p>
        {emails.length === 0 ? <p className="text-sm text-ink/60">No one yet.</p> : (
          <ul className="divide-y divide-ink/10 text-sm">
            {(testers ?? []).map((t) => (
              <li key={t.email} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 break-all">{t.email}
                  <span className="ml-2 text-xs text-ink/50">{signedUp.has(t.email.toLowerCase()) ? "has an account" : "no account yet"}{t.demo_today ? ` · date ${t.demo_today}` : ""}</span>
                </span>
                <form action={removeAction}><input type="hidden" name="email" value={t.email} /><button type="submit" className="text-xs text-ink/50 underline">Remove</button></form>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Link href="/admin/programme-beta/progress" className="card block hover:bg-cream-100">
        <p className="font-medium">Progress table: who has not done which day</p>
        <p className="text-sm text-ink/60">One row per tester, one column per day, English and Malay marked separately</p>
      </Link>
      <Link href="/admin/programme-beta/results" className="card block hover:bg-cream-100">
        <p className="font-medium">Results and starting essays</p>
        <p className="text-sm text-ink/60">Each tester's exam marks, result slips and papers, and their two starting essays</p>
      </Link>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/admin/programme-beta/feedback" className="card block hover:bg-cream-100">
          <p className="font-medium">Feedback from testers</p>
          <p className="text-sm text-ink/60">{fbCount ?? 0} daily feedback forms, one block per tester</p>
        </Link>
        <Link href="/admin/programme-beta/answers" className="card block hover:bg-cream-100">
          <p className="font-medium">Answers and essays</p>
          <p className="text-sm text-ink/60">{ansCount ?? 0} answers with the AI feedback, {essayCount ?? 0} essays, one block per tester</p>
        </Link>
      </div>
    </div>
  );
}
