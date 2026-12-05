"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { BUY_REASONS, FORMS, GRADES, SKIP_REASONS, SURVEY_ID } from "@/lib/survey";

export type SurveyAnswers = {
  form: string; gradeBefore: string; gradeNow: string; bought: boolean; rating: number;
  reasons: string[]; improve: string; message: string; canQuote: boolean;
  website?: string; // honeypot: people never see this field, only bots fill it
};

const text = (v: unknown) => String(v ?? "").trim().slice(0, 1000) || null;

// One answer per account (Gary, 5 Dec 2026). The account is stored only so nobody can answer twice; no name or email is shown with the answers.
export async function submitSurvey(a: SurveyAnswers): Promise<{ ok: boolean; error?: string }> {
  if (a.website) return { ok: true };
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  if (!user) return { ok: false, error: "请先登入，再填这个表。" };
  const rating = Number(a.rating);
  const allowed = a.bought ? BUY_REASONS : SKIP_REASONS;
  if (!FORMS.includes(a.form) || !GRADES.includes(a.gradeBefore) || !GRADES.includes(a.gradeNow) || !Number.isInteger(rating) || rating < 1 || rating > 10) {
    return { ok: false, error: "有一题还没选好，请按返回检查一下。" };
  }
  const { error } = await createAdminClient().from("survey_responses").insert({
    survey: SURVEY_ID,
    user_id: user.id,
    form: a.form,
    grade_before: a.gradeBefore,
    grade_now: a.gradeNow,
    bought: !!a.bought,
    rating,
    reasons: (Array.isArray(a.reasons) ? a.reasons : []).filter((r) => allowed.includes(r)),
    improve: a.bought ? text(a.improve) : null,
    message: text(a.message),
    can_quote: !!a.canQuote,
  });
  if (error?.code === "23505") return { ok: true }; // this account has already answered: keep the first answer
  if (error) {
    console.error("survey insert failed", error.message);
    return { ok: false, error: "送不出去，请再按一次。" };
  }
  return { ok: true };
}
