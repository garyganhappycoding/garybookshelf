"use server";
import { revalidatePath } from "next/cache";
import { requireProgramme } from "@/lib/programme/gate";
import { classKey, getProfile, saveProfile } from "@/lib/programme/profile";
import { build, questionFor, resolveDay } from "@/lib/programme/dayflow";
import { scoreEssay } from "@/lib/programme/essayscore";
import { createAdminClient } from "@/lib/supabase/admin";
import { awardAfterSubmit, type Won } from "@/lib/programme/badges";
import { myHistoryRows } from "@/lib/programme/profile";
import { addDays, buildCalendar, facts, key, parse, programmeEnd, realHistory } from "@/lib/programme/calendar";
import { opened, type Lang } from "@/lib/programme/content";
import { postComment, report, submitAnswer } from "@/lib/programme/daily";
import { awardAbility, taskForDay, type Points } from "@/lib/programme/abilities";

export type Result = { error?: string; ok?: boolean; status?: string; badge?: Won; badges?: Won[]; gain?: Points };

const DAY = /^\d{4}-\d{2}-\d{2}$/;

// "Today" is the sample date for the admin preview and the real Malaysia date for students (see gate.ts).
async function who() {
  const a = await requireProgramme();
  const p = await getProfile(a.userId);
  return { id: a.userId, today: a.today, state: p.state, cls: classKey(p), nickname: p.nickname || "同学" + a.userId.replace(/\D/g, "").slice(0, 4).padEnd(4, "0") };
}
const lang = (v: unknown): Lang | null => (v === "BM" || v === "BI" ? v : null);

export async function answerAction(_: Result, form: FormData): Promise<Result> {
  const a = await requireProgramme();
  const p = await getProfile(a.userId);
  const day = String(form.get("day")), l = lang(form.get("lang"));
  if (!DAY.test(day) || !l) return { error: "资料不对。" };
  if (!a.isAdmin && !opened(day, a.today)) return { error: "这一天还没开放。" };
  const found = resolveDay(buildCalendar(p.state), day, l, p.exams, programmeEnd(p.exams, p.form), p.form);
  if (!found || "exam" in found || "ended" in found) return { error: "这一天没有任务。" };
  const built = build(found.week, found.day, form, p.instructionLang);
  if ("error" in built) return { error: built.error };
  // The weekly essay test: marked by the essay marker; the score is kept for the progress chart (the test does not count toward the streak).
  let scored: Awaited<ReturnType<typeof scoreEssay>> = null;
  if (built.test) {
    scored = await scoreEssay(l, questionFor(found.week), built.answer);
    if (scored) built.directFeedback = `${p.instructionLang === "zh" ? "估计分数" : "Estimated score"}: ${scored.label} (${scored.score}%)\n${scored.summary}\n${p.instructionLang === "zh" ? "要保持" : "Keep doing"}: ${scored.strength}`;
  }
  const r = await submitAnswer(a.userId, day, l, built.answer, built.aiTask, day < a.today,
    { details: built.details, quizCorrect: built.quizCorrect, quizTotal: built.quizTotal, directFeedback: built.directFeedback, appendFeedback: built.appendFeedback, noFeedback: built.noFeedback });
  if (r.error) return { error: r.error };
  if (scored) {
    await createAdminClient().from("programme_essay_tests").upsert({ user_id: a.userId, lang: l, kind: "weekly", period: found.week.n, question: questionFor(found.week), essay: built.answer, score: scored.score, label: scored.label, result: scored.result, model: scored.model, created_at: new Date().toISOString() }, { onConflict: "user_id,lang,kind,period" });
  }
  // Ability points (vocab, sentences, elaborating, brainstorm): earned once per finished task, late or not, English and Malay alike.
  const task = taskForDay(found.day.key, !!built.test);
  const gain = task ? await awardAbility(a.userId, l, task, task === "essay" ? `weekly-${found.week.n}` : day) : null;
  // A day handed in on time counts toward the streak; the streak can win a badge (variable timing).
  let badges: Result["badges"];
  if (!a.isAdmin && day === a.today) {
    const cal = buildCalendar(p.state), tomorrow = key(addDays(parse(a.today), 1));
    const streak = facts(cal, tomorrow, realHistory(cal, tomorrow, await myHistoryRows(a.userId))).streak;
    const won = await awardAfterSubmit(a.userId, { cal, exams: p.exams, end: programmeEnd(p.exams, p.form), form: p.form, streak, weekN: found.week.n });
    if (won.length) badges = won;
  }
  revalidatePath("/programme/today");
  revalidatePath("/programme/badges");
  return { ok: true, status: r.status, badges, badge: badges?.[0], gain: gain ?? undefined };
}

/** The student picks whether the instructions are shown in English or Chinese. */
export async function setInstructionLangAction(value: "en" | "zh"): Promise<Result> {
  const a = await requireProgramme();
  const r = await saveProfile(a.userId, { instructionLang: value });
  revalidatePath("/programme/today");
  return r.error ? { error: r.error } : { ok: true };
}

export async function commentAction(_: Result, form: FormData): Promise<Result> {
  const u = await who();
  const day = String(form.get("day")), l = lang(form.get("lang"));
  if (!DAY.test(day) || !l || !opened(day, u.today)) return { error: "资料不对。" };
  const r = await postComment(u.id, u.cls, day, l, u.nickname, String(form.get("body") ?? ""));
  if (r.error) return { error: r.error };
  revalidatePath("/programme/today");
  return { ok: true, status: r.status };
}

export async function reportAction(_: Result, form: FormData): Promise<Result> {
  const u = await who();
  const kind = form.get("kind") === "ai_feedback" ? "ai_feedback" : "comment";
  const r = await report(u.id, kind, String(form.get("target")), String(form.get("note") ?? ""));
  if (r.error) return { error: r.error };
  return { ok: true };
}
