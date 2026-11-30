// SERVER-ONLY. 陪你读书 abilities (Gary, 30 Nov 2026). Every subject (English and Malay alike) has four abilities:
//   vocab collection · sentence constructing · elaborating · brainstorm ideas
// A student earns points for each ability every time they complete a task:
//   Day 1 (read the words and make sentences)  vocab +5, sentence +3
//   Day 2 (highlight the essay)                vocab +2, brainstorm +1
//   Day 3, 4, 5 (opening, point, conclusion)   sentence +3, vocab +2, elaborate +5, brainstorm +2
//   a full essay (weekly or monthly test)      +3 to each of the four
// A task earns its points once: handing it in again (or late) never adds twice.
import { createAdminClient } from "@/lib/supabase/admin";

import { RULES, type Points, type Task } from "./ability-labels";
export { ABILITIES, RULES, taskForDay, type AbilityKey, type Points, type Task } from "./ability-labels";

/** Gives the points for one finished task. Returns what was added, or null when this task had already earned its points. */
export async function awardAbility(userId: string, lang: "BI" | "BM", task: Task, ref: string): Promise<Points | null> {
  const pts = RULES[task];
  const { data, error } = await createAdminClient().from("programme_ability_events")
    .upsert({ user_id: userId, lang, task, ref, ...pts }, { onConflict: "user_id,lang,task,ref", ignoreDuplicates: true }).select("id");
  if (error || !data || data.length === 0) return null;
  return pts;
}

const zero = (): Points => ({ vocab: 0, sentence: 0, elaborate: 0, brainstorm: 0 });

export async function abilityTotals(userId: string): Promise<Record<"BI" | "BM", Points>> {
  const { data } = await createAdminClient().from("programme_ability_events").select("lang, vocab, sentence, elaborate, brainstorm").eq("user_id", userId);
  const out = { BI: zero(), BM: zero() };
  for (const r of data ?? []) {
    const t = out[r.lang === "BM" ? "BM" : "BI"];
    t.vocab += r.vocab; t.sentence += r.sentence; t.elaborate += r.elaborate; t.brainstorm += r.brainstorm;
  }
  return out;
}
