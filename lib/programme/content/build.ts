// Turns one extracted WeekData (see brand/PROGRAMME-CONTENT-SPEC.md) into the day cards, in the same shape as the
// week 1 model Gary reviewed. Only Gary's own text goes into the data; the wording below is instructions only.
import type { Block, Day, L, Week } from "../week-content";
import FILL from "./fill.json";

export type WeekData = {
  n: number; lang: "bi" | "bm"; theme: string; level?: string | null;
  essayTitle: string | null; source?: string | null; essayUrl?: string | null;
  paragraphs: string[];
  points: { code: string; text: string }[];
  openingIdx: number[]; keyPoint: { idx: number; prompt: string | null } | null; closingIdx: number[];
  words: { word: string; zh: string; example: string | null }[];
  goodPhrases: { phrase: string; zh: string }[];
  gaps: string[];
};

const THEME_ZH: Record<string, string> = {
  "Technology": "科技", "Environment": "环境", "Health & Sports": "健康与运动", "School & Education": "学校与教育", "Finance & Consumerism": "金钱与消费",
  "People & Culture": "人与文化", "Teenagers & Society": "青少年与社会", "Travel / Leisure / Home": "旅行、休闲与家", "Review": "评论", "Report": "报告", "Story": "故事",
};

const overlap = (a: string, b: string) => {
  const A = a.split(" "), B = new Set(b.split(" ")), shared = A.filter((x) => B.has(x)).length;
  return shared >= 3 && shared >= Math.min(A.length, B.size) * 0.6;
};
const core = (w: string) => w.replace(/…/g, "").replace(/\s+/g, " ").trim();
const joinIdx = (d: WeekData, idx: number[]) => idx.filter((i) => d.paragraphs[i] !== undefined).map((i) => d.paragraphs[i]);
const T = (zh: string, en: string): L => ({ zh, en });
const TODAY = T("今天做什么", "What to do today");
const CHECKS = T("AI 会检查", "What the AI checks");

/**
 * The words of the week. Gary (30 Nov 2026): the 10 words on Day 1 must come from the essay itself, so that Day 2 (highlight them in the essay) makes sense.
 * They are the essay's own good phrases (its vocabulary table) that really appear in the essay, then any other listed word that appears; at most 10.
 * The example sentence is the sentence of the essay that uses the word. A week whose essay has fewer than 10 such words simply has fewer.
 */
export function essayWords(d: WeekData): WeekData["words"] {
  const parts = [d.essayTitle ?? "", ...d.paragraphs].filter(Boolean);
  const text = parts.join(" ").toLowerCase();
  const sentences = parts.flatMap((p) => p.split(/(?<=[.!?])\s+/)).map((x) => x.trim()).filter(Boolean);
  const out: WeekData["words"] = [];
  const chosen: string[] = [];
  const add = (word: string, zh: string, example: string | null) => {
    const c = core(word).toLowerCase();
    if (c.length <= 2 || !text.includes(c) || out.length >= 10) return;
    if (chosen.some((x) => x.includes(c) || c.includes(x) || overlap(x, c))) return; // skip a phrase that sits inside, or mostly repeats, another chosen one
    chosen.push(c);
    out.push({ word: core(word), zh, example: sentences.find((s) => s.toLowerCase().includes(c)) ?? example });
  };
  for (const g of d.goodPhrases) add(g.phrase, g.zh, null);
  for (const w of d.words) add(w.word, w.zh, w.example);
  // Still short of 10 (the essay's own table has too few): extra words copied from the essay text itself, picked by the AI (fill.json).
  // Their Chinese meaning is AI-written and not yet checked by Gary.
  const extra = (FILL as Record<string, { phrase: string; zh: string }[]>)[`${d.lang === "bi" ? "BI" : "BM"}-${d.n}`] ?? [];
  for (const e of extra) add(e.phrase, e.zh, null);
  return out;
}

/** Words of the list that really appear in the essay (blue), and the essay's own good phrases that appear (red). */
export function highlights(d: WeekData) {
  const text = [d.essayTitle ?? "", ...d.paragraphs].join(" ").toLowerCase();
  const inText = (s: string) => core(s).length > 2 && text.includes(core(s).toLowerCase());
  const blue = d.words.filter((w) => inText(w.word)).map((w) => core(w.word));
  const red = d.goodPhrases.filter((g) => inText(g.phrase) && !blue.some((b) => b.toLowerCase() === core(g.phrase).toLowerCase())).map((g) => core(g.phrase));
  return { blue, red };
}

export function makeWeek(data: WeekData): Week {
  const d: WeekData = { ...data, words: essayWords(data) };
  const lang = d.lang === "bi" ? "BI" : "BM";
  const hasEssay = !!d.essayTitle && d.paragraphs.length > 0;
  const title = d.essayTitle ?? "";
  const essayParas = hasEssay ? [title, ...d.paragraphs] : [];
  const { blue, red } = highlights(d);
  const marks = [...blue.map((p) => ({ phrase: p, color: 1 as const })), ...red.map((p) => ({ phrase: p, color: 2 as const }))];
  const kp = d.keyPoint && d.paragraphs[d.keyPoint.idx] !== undefined ? d.keyPoint : null;
  const opening = joinIdx(d, d.openingIdx), closing = joinIdx(d, d.closingIdx);
  const notReady: Block = { id: "steps", type: "steps", title: TODAY, items: [T("这一周的范文还在准备，今天先休息。", "This week's model essay is still being prepared. Take today off.")] };

  const mon: Day = {
    key: "mon", label: T("第 1 天", "Day 1"), minutes: 10, blocks: [
      { id: "steps", type: "steps", title: TODAY, items: [
        T(`看下面 ${d.words.length} 个词，每个词的中文和例句都读一遍。`, `Read the ${d.words.length} words below, with the Chinese meaning and the example sentence for each.`),
        T(`每个词写一句自己的句子。一共 ${d.words.length} 句。`, `Write one sentence of your own for each word. ${d.words.length} sentences in total.`),
        T("做小测验：看中文，想出英文。", "Do the quick quiz: read the Chinese and recall the word."),
        T("交出去，AI 会给你反馈。", "Submit. The AI gives you feedback."),
      ] },
      { id: "vocab", type: "vocab", title: T(`本周 ${d.words.length} 个词`, `This week's ${d.words.length} words`), rows: d.words.map((w) => ({ word: w.word, zh: w.zh, example: w.example ?? "" })) },
      { id: "quiz", type: "quiz", title: T("小测验：看中文，想出词", "Quick quiz: read the Chinese, recall the word"), rows: d.words.map((w) => ({ zh: w.zh, answer: w.word })) },
      { id: "checks", type: "checks", title: CHECKS, items: [
        T("每个词有没有用对。", "Whether each word is used correctly."),
        T("句子的语法对不对。", "Whether the grammar is correct."),
        T("是不是只抄了例句。", "Whether you only copied the example sentence."),
      ] },
    ],
  };

  const tue: Day = { key: "tue", label: T("第 2 天", "Day 2"), minutes: 10, blocks: !hasEssay ? [notReady] : [
    { id: "steps", type: "steps", title: TODAY, items: [
      T("读下面的范文。", "Read the model essay below."),
      T("点一下文章里的词，它就会变色。再点一下同一个词，颜色就取消。", "Tap a word in the essay and it changes colour. Tap the same word again to remove the colour."),
      T("先选「蓝」，把本周 10 个词在范文里找出来，每个都点一下。这 10 个词都在范文里。", "Pick blue first and find this week's 10 words in the essay: tap each one. All 10 words are in the essay."),
      T("再选「红」，点你觉得好的词和短语。", "Then pick red and tap the other words and phrases that you think are good."),
      T("交出去，对照答案。", "Submit, then compare with the answer."),
    ] },
    { id: "essay", type: "text", interactive: true, title: T("范文（先选颜色，再点你要标的词）", "Model essay (pick a colour, then tap the words to highlight)"), paragraphs: essayParas },
    { id: "answer", type: "text", reveal: true, title: T("答案（交了之后才显示）", "Answer (shown after submitting)"), paragraphs: essayParas, highlight: marks,
      note: T(`蓝色是本周的 ${blue.length} 个词，都在这篇范文里。红色是范文里其他的好词好句，来自你的范文词汇表。`, `Blue = this week's ${blue.length} words, all in this essay. Red = the other good words and phrases from the essay's own vocabulary table.`) },
  ] };

  const qBlock: Block | null = d.points.length
    ? { id: "question", type: "table", title: T("题目", "Question"), head: [T("要点", "Point"), T("题目要求", "What the question asks")], rows: d.points.map((p) => [p.code, p.text]) }
    : null;

  const wed: Day = { key: "wed", label: T("第 3 天", "Day 3"), minutes: 10, blocks: !hasEssay ? [notReady] : [
    { id: "steps", type: "steps", title: TODAY, items: [
      T("看这周的题目。", "Look at this week's question."),
      T(`为「${title}」写开头。`, `Write the opening for "${title}".`),
      T("至少用本周的 2 个词。", "Use at least 2 words from this week's list."),
      T("交出去，看范文。", "Submit, then read the model."),
    ] },
    ...(qBlock ? [qBlock] : []),
    { id: "model", type: "text", reveal: true, title: T("范文开头（交了之后才显示）", "Model opening (shown after submitting)"), paragraphs: opening },
    { id: "checks", type: "checks", title: CHECKS, items: [T("有没有用到本周的 2 个词。", "Whether you used 2 words from this week's list."), T("有没有点出主题。", "Whether the main idea is stated.")] },
  ] };

  const thuOk = hasEssay && kp;
  const thu: Day = { key: "thu", label: T("第 4 天", "Day 4"), minutes: 10, blocks: !thuOk ? [notReady] : [
    { id: "steps", type: "steps", title: TODAY, items: [
      d.lang === "bi"
        ? T("从题目的要点里选一个来写。选一个有复数的要点（例如 reasons、ways），才有更多可以讲。", "Pick ONE point from the question to write about. Choose a point with a plural (for example reasons or ways), so you have more to say.")
        : T(`为「${title}」选一个 isi（主要观点）来写。选一个可以讲出多个例子或后果的观点。`, `Pick ONE main point (isi) for "${title}". Choose one you can say a lot about.`),
      T("写成一段，把这个要点讲开，写法见下面。例子要用你自己的。", "Write one paragraph that elaborates the point, as shown below. Use your own example."),
      T("交出去，看参考。", "Submit, then read the reference."),
    ] },
    ...(qBlock ? [qBlock] : []),
    { id: "model", type: "text", reveal: true, title: T("范文里这个要点的段落（你的范文）", "The paragraph for this point in the model essay (your essay)"), paragraphs: [d.paragraphs[kp!.idx]] },
    ...(() => {
      const para = d.paragraphs[kp!.idx].toLowerCase();
      const rows = d.goodPhrases.filter((g) => para.includes(core(g.phrase).toLowerCase())).map((g) => [core(g.phrase), g.zh]);
      return rows.length ? [{ id: "words", type: "table" as const, reveal: true, title: T("这一段用到的好词（范文词汇表）", "Good phrases used in this paragraph (the essay's vocabulary table)"), head: [T("词", "Word"), T("中文", "Chinese")], rows }] : [];
    })(),
    { id: "checks", type: "checks", title: CHECKS, items: [T("4 步齐不齐。", "Whether all 4 steps are there."), T("例子是不是你自己的。", "Whether the example is your own."), T("有没有用上本周的词。", "Whether you used some of this week's words.")] },
  ] };

  // Some essays have no closing paragraph: the student still writes a conclusion, there is just no model to show afterwards.
  const fri: Day = { key: "fri", label: T("第 5 天", "Day 5"), minutes: 10, response: hasEssay ? { kind: "text" } : undefined, blocks: !hasEssay ? [notReady] : [
    { id: "steps", type: "steps", title: TODAY, items: [
      T(`为「${title}」写结尾。`, `Write the conclusion for "${title}".`),
      T("可以用本周的词。", "You may use words from this week's list."),
      T("交出去，看范文。", "Submit, then read the model."),
    ] },
    ...(closing.length ? [{ id: "model", type: "text" as const, reveal: true, title: T("范文结尾（交了之后才显示）", "Model conclusion (shown after submitting)"), paragraphs: closing }] : []),
    { id: "checks", type: "checks", title: CHECKS, items: [T("有没有总结全文的看法。", "Whether the view of the whole article is summed up."), T("有没有一句话收尾。", "Whether it ends with a closing sentence.")] },
  ] };

  const sat: Day = { key: "sat", label: T("休息日", "Rest day"), minutes: 0, blocks: [{ id: "steps", type: "steps", title: TODAY, items: [T("休息。", "Rest.")] }] };
  const sun: Day = { key: "sun", label: T("周末选做", "Weekend choice"), minutes: 0, blocks: !hasEssay ? [sat.blocks[0]] : [
    { id: "steps", type: "steps", title: TODAY, items: [
      T(`选项 A：写完整的「${title}」。用第 3 到 5 天写好的开头、主体和结尾，再补上其他段落。交给作文 AI 批改。`, `Option A: write the full piece "${title}". Use your opening, body paragraph and conclusion from days 3 to 5, then add the other paragraphs. It goes to the essay-marking AI.`),
      T("选项 B：休息。", "Option B: rest."),
    ] },
    { id: "model", type: "text", reveal: true, title: T("参考：你的范文", "Reference: your model essay"), paragraphs: essayParas },
  ] };

  return {
    n: d.n, lang, theme: T(THEME_ZH[d.theme] ?? d.theme, d.theme), essay: title || "(essay coming soon)", source: d.source ?? d.essayUrl ?? "",
    days: [mon, tue, wed, thu, fri, sat, sun],
  };
}
