// Client-safe part of the ability system: the four abilities, their labels and the point rules. The server part is abilities.ts.
export type AbilityKey = "vocab" | "sentence" | "elaborate" | "brainstorm";
export type Points = Record<AbilityKey, number>;
export type Task = "day1" | "day2" | "day345" | "essay";

export const ABILITIES: { key: AbilityKey; zh: string; en: string }[] = [
  { key: "vocab", zh: "词汇收集", en: "Vocab collection" },
  { key: "sentence", zh: "造句", en: "Sentence constructing" },
  { key: "elaborate", zh: "展开论述", en: "Elaborating" },
  { key: "brainstorm", zh: "想点子", en: "Brainstorm ideas" },
];

export const RULES: Record<Task, Points> = {
  day1: { vocab: 5, sentence: 3, elaborate: 0, brainstorm: 0 },
  day2: { vocab: 2, sentence: 0, elaborate: 0, brainstorm: 1 },
  day345: { vocab: 2, sentence: 3, elaborate: 5, brainstorm: 2 },
  essay: { vocab: 3, sentence: 3, elaborate: 3, brainstorm: 3 },
};

/** Which task a day card is: Monday = day 1, Tuesday = day 2, Wednesday to Friday = days 3 to 5, Sunday's test = a full essay. */
export function taskForDay(dayKey: string, isTest: boolean): Task | null {
  if (dayKey === "mon") return "day1";
  if (dayKey === "tue") return "day2";
  if (dayKey === "wed" || dayKey === "thu" || dayKey === "fri") return "day345";
  if (dayKey === "sun" && isTest) return "essay";
  return null;
}

