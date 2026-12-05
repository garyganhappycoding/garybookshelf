import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import Link from "@/components/Link";
import TestEmailButton from "@/components/TestEmailButton";
import TestBackupAiButton from "@/components/TestBackupAiButton";

export const dynamic = "force-dynamic";

type Todo = { href: string; label: string; count: number };
type Row = { href: string; title: string; text: string; badge?: number };

function Badge({ n }: { n: number }) {
  return <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-red-600 px-2 text-xs font-semibold text-white">{n > 99 ? "99+" : n}</span>;
}

// One line per place: the name, a few words, and a red number only when something is waiting.
function List({ rows }: { rows: Row[] }) {
  return (
    <ul className="divide-y divide-ink/10 overflow-hidden rounded-2xl border border-ink/10 bg-white">
      {rows.map((r) => (
        <li key={r.href}>
          <Link href={r.href} className="flex min-h-14 items-center gap-3 px-4 py-2.5 hover:bg-cream-100">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{r.title}</span>
              <span className="block text-xs text-ink/55">{r.text}</span>
            </span>
            {r.badge ? <Badge n={r.badge} /> : null}
            <span aria-hidden className="text-ink/30">›</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Group({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold text-ink/70">{title}</h2>
      <List rows={rows} />
    </section>
  );
}

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") redirect("/");

  // How many things are waiting for you in each place. Speaking never counts: it is not something to approve.
  const admin = createAdminClient();
  const head = (table: string) => admin.from(table).select("id", { count: "exact", head: true });
  const counts = await Promise.all([
    head("orders").eq("status", "pending_verification"),
    head("redownload_requests").eq("status", "pending"),
    head("submissions").eq("kind", "question").eq("status", "new").or("payload->>cleared.is.null,payload->>cleared.neq.true"), // same count as the inbox
    head("submissions").eq("kind", "feedback").in("status", ["new", "read"]),
    head("feedback").is("seen_at", null),
    head("programme_groups").eq("status", "ready"),
    head("programme_comments").eq("status", "pending"),
    head("programme_reports").eq("status", "open"),
    head("programme_submissions").eq("ai_status", "waiting_gary"),
  ]);
  const [orders, redownloads, questions, results, feedback, groups, comments, reports, unsure] = counts.map((c) => c.count ?? 0);
  const programmeInbox = comments + reports + unsure;

  const todos: Todo[] = [
    { href: "/admin/orders", label: "Orders to approve", count: orders },
    { href: "/admin/programme-groups", label: "陪你读书 groups to confirm", count: groups },
    { href: "/admin/students", label: "Re-download requests", count: redownloads },
    { href: "/admin/inbox", label: "New questions", count: questions },
    { href: "/admin/inbox?tab=feedback", label: "Results to review", count: results },
    { href: "/admin/feedback", label: "New feedback", count: feedback },
    { href: "/admin/programme-inbox", label: "陪你读书 comments, reports and answers", count: programmeInbox },
  ].filter((t) => t.count > 0);

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 md:py-12">
      <h1 className="mb-5 text-2xl font-medium">Admin</h1>

      <section className="mb-8">
        <h2 className="mb-2 text-sm font-semibold text-ink/70">Waiting for you</h2>
        {todos.length ? (
          <ul className="divide-y divide-red-100 overflow-hidden rounded-2xl border border-red-200 bg-white">
            {todos.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="flex min-h-14 items-center gap-3 px-4 py-2.5 hover:bg-red-50">
                  <Badge n={t.count} />
                  <span className="min-w-0 flex-1 text-sm font-medium">{t.label}</span>
                  <span className="text-sm text-clay-700">Open ›</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-ink/10 bg-white px-4 py-4 text-sm text-ink/60">Nothing is waiting for you.</p>
        )}
      </section>

      <div className="grid items-start gap-6 md:grid-cols-2">
        <div className="space-y-6">
          <Group
            title="Shop"
            rows={[
              { href: "/admin/orders", title: "Orders", text: "Approve or reject payments", badge: orders },
              { href: "/admin/products", title: "Products", text: "What is for sale" },
              { href: "/admin/students", title: "Students", text: "Purchases, attempts, re-downloads", badge: redownloads },
              { href: "/admin/resources", title: "Content & Resources", text: "Content hub and free downloads" },
            ]}
          />
          <Group
            title="Messages"
            rows={[
              { href: "/admin/inbox", title: "Inbox", text: "Questions and results from students", badge: questions + results },
              { href: "/admin/feedback", title: "Feedback", text: "What customers are saying", badge: feedback },
              { href: "/admin/project", title: "The Bookshelf 100", text: "Wall of Wins and votes" },
            ]}
          />
          <Group
            title="AI marking"
            rows={[
              { href: "/admin/speaking", title: "Speaking", text: "Usage, scores, failed attempts" },
              { href: "/admin/writing", title: "Essay marking", text: "Topics, scores, reports (beta)" },
              { href: "/admin/survey", title: "Year-end survey", text: "Answers from your story link" },
            ]}
          />
        </div>

        <div className="space-y-6">
          <Group
            title="陪你读书"
            rows={[
              { href: "/admin/programme-groups", title: "Groups", text: "Friend-group receipts", badge: groups },
              { href: "/admin/programme-inbox", title: "Inbox", text: "Comments, reports, answers the AI was unsure about", badge: programmeInbox },
              { href: "/admin/programme-performance", title: "Performance", text: "Completion, streaks, who has gone quiet" },
              { href: "/admin/programme-beta", title: "Beta testers", text: "Who can open it before launch" },
              { href: "/admin/programme-badges", title: "Badges", text: "Names and words on the back" },
            ]}
          />
          <Group
            title="See 陪你读书 (admin only until launch)"
            rows={[
              { href: "/programme", title: "Open the programme", text: "With sample data" },
              { href: "/programme/join", title: "Sales page", text: "Product page and friend-group sign-up" },
              { href: "/programme/content", title: "Content review", text: "Daily tasks and sample answers" },
            ]}
          />
        </div>
      </div>

      <details className="mt-8 text-sm">
        <summary className="cursor-pointer py-2 text-ink/60">System checks (test email, backup AI)</summary>
        <TestEmailButton />
        <TestBackupAiButton />
      </details>
    </div>
  );
}
