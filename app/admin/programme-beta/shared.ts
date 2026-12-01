// Shared by the three beta-tester admin pages (list, feedback, answers).
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function assertAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: p } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (p?.role !== "admin") notFound();
}

/** The testers and a map from their user id to their email. */
export async function loadTesters() {
  const admin = createAdminClient();
  const { data: testers } = await admin.from("programme_beta_testers").select("email, demo_today, added_at").order("added_at");
  const emails = (testers ?? []).map((t) => t.email as string);
  const { data: ids } = emails.length ? await admin.from("profiles").select("id, email").in("email", emails) : { data: [] as { id: string; email: string }[] };
  const who = new Map((ids ?? []).map((i) => [i.id as string, i.email as string]));
  return { admin, testers: testers ?? [], emails, who, userIds: [...who.keys()] };
}

export const TIME_ZH: Record<string, string> = { lt10: "under 10 min", "10to20": "10-20 min", "20to30": "20-30 min", gt30: "over 30 min" };
export const HELPFUL_ZH: Record<string, string> = { yes: "helpful", ok: "so-so", no: "not helpful" };
export const AI_ZH: Record<string, string> = { pending: "等 AI", done: "AI 已回", waiting_gary: "等你回", failed: "AI 失败" };
export const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Kuala_Lumpur", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Groups rows by tester email, keeping the order of the rows (newest first). */
export function byTester<T extends { user_id: string }>(rows: T[], who: Map<string, string>) {
  const m = new Map<string, T[]>();
  for (const r of rows) { const e = who.get(r.user_id) ?? "?"; m.set(e, [...(m.get(e) ?? []), r]); }
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}
