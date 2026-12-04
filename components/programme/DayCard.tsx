"use client";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import type { Block, Response } from "@/lib/programme/week-content";
import { answerAction, reportAction, setInstructionLangAction, type Result } from "@/app/programme/today/actions";
import Link from "@/components/Link";
import BlockView from "./BlockView";
import FlashQuiz from "./FlashQuiz";
import HighlightEssay from "./HighlightEssay";
import { ABILITIES } from "@/lib/programme/ability-labels";

export type CardData = {
  label: { zh: string; en: string }; minutes: number; blocks: Block[]; response: Response;
  week: { n: number; theme: { zh: string; en: string }; essay: string };
};
type Props = {
  day: string; lang: "BM" | "BI"; ilang: "en" | "zh"; card: CardData;
  submitted: boolean; submissionId: string | null; feedback: string | null; aiStatus: string | null; answerText: string | null;
  marks: { k: string; w: string; c: 1 | 2 }[] | null;
  // Content review (admin): the same card the student gets, but nothing is sent or saved; the language button is a link.
  preview?: { langHref: string };
};
const init: Result = {};

function Report({ id, ilang }: { id: string; ilang: "en" | "zh" }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(reportAction, init);
  if (state.ok) return <p className="text-xs text-ink/60">{ilang === "en" ? "Gary has been told." : "已经告诉 Gary 了。"}</p>;
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="text-xs text-ink/50 underline">{ilang === "en" ? "Feedback not good? Tell Gary" : "觉得 AI 的反馈不好？告诉 Gary"}</button>;
  return (
    <form action={action} className="mt-2 space-y-2">
      <input type="hidden" name="kind" value="ai_feedback" /><input type="hidden" name="target" value={id} />
      <textarea name="note" rows={2} aria-label="note" className="w-full rounded-lg border border-ink/20 bg-white p-2 text-base md:text-sm" />
      <button disabled={pending} className="btn-secondary text-xs">{ilang === "en" ? "Send to Gary" : "送出给 Gary"}</button>
    </form>
  );
}

/** A reading block on its own card. */
function Panel({ b, ilang }: { b: Block; ilang: "en" | "zh" }) {
  return <section className="card"><p className="font-medium mb-2">{b.title[ilang]}</p><BlockView b={b} lang={ilang} /></section>;
}

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="py-4 first:pt-0 last:pb-0"><h2 className="mb-2 font-medium">{title}</h2>{children}</div>;
}

/**
 * The task sheet: one card, the same order every writing day: what to do, the question and its analysis, how to write it, words to use.
 * It is always open and stays there after hand-in, so the instructions never disappear.
 */
function Sheet({ steps, blocks, ilang }: { steps?: Block; blocks: Block[]; ilang: "en" | "zh" }) {
  const T = (zh: string, en: string) => (ilang === "zh" ? zh : en);
  const image = blocks.find((b) => b.id === "qimage"), question = blocks.find((b) => b.id === "question");
  const others = blocks.filter((b) => b !== image && b !== question);
  if (!steps && !blocks.length) return null;
  return (
    <section className="card divide-y divide-ink/10">
      {steps && <Part title={steps.title[ilang]}><BlockView b={steps} lang={ilang} /></Part>}
      {(image || question) && (
        <Part title={T("题目", "Question")}>
          {image && <BlockView b={image} lang={ilang} />}
          {question && (
            <>
              <p className={`mb-2 text-sm text-ink/60 ${image ? "mt-4" : ""}`}>{T("题目分析", "Question analysis")}</p>
              <BlockView b={question} lang={ilang} flat />
            </>
          )}
        </Part>
      )}
      {others.map((b) => <Part key={b.id} title={b.title[ilang]}><BlockView b={b} lang={ilang} flat /></Part>)}
    </section>
  );
}

export default function DayCard({ day, lang, ilang, card, submitted: wasSubmitted, submissionId, feedback, aiStatus, answerText, marks, preview }: Props) {
  const [res, action, pending] = useActionState(answerAction, init);
  const [switching, startSwitch] = useTransition();
  const [step, setStep] = useState(0);            // phone only: day 1 is three steps
  const result = useRef<HTMLDivElement>(null);
  const submitted = wasSubmitted || !!res.ok;
  // right after hand-in, bring the student to their answer, feedback and the model answer
  useEffect(() => { if (res.ok) result.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [res.ok]);
  const T = (zh: string, en: string) => (ilang === "zh" ? zh : en);
  const r = card.response;
  const sendable = r.kind !== "none" && !submitted;

  const steps = card.blocks.find((b) => b.id === "steps");
  const vocab = card.blocks.find((b) => b.type === "vocab");
  const quiz = card.blocks.find((b) => b.type === "quiz");
  const essay = card.blocks.find((b) => b.type === "text" && b.interactive);
  const checks = card.blocks.find((b) => b.type === "checks");
  const rest = card.blocks.filter((b) => b !== steps && b !== vocab && b !== quiz && b !== essay && b !== checks);
  const modelBlocks = rest.filter((b) => b.reveal), readBlocks = rest.filter((b) => !b.reveal);
  const show = (on: boolean) => `${on ? "" : "hidden"} md:block`; // visible on phone only when `on`, always on laptop
  const day1 = r.kind === "sentences" && !submitted;
  const taSize = "text-base md:text-sm"; // 16 px on a phone, so the browser does not zoom in
  const answerLabel = r.kind === "text" && r.optional ? T("我的作文（选做）", "My essay (optional)") : T("我的答案", "My answer");

  // After hand-in, always in this order: my answer, feedback, model answer. Nothing is hidden behind tabs.
  const mineBox = (
    <section className="card">
      <p className="font-medium mb-2">{T("我的答案", "My answer")}</p>
      {answerText && r.kind !== "highlight" && <p className="whitespace-pre-wrap text-sm">{answerText}</p>}
      {r.kind === "highlight" && essay && essay.type === "text" && <HighlightEssay paragraphs={essay.paragraphs} lang={ilang} initial={marks ?? []} readOnly />}
    </section>
  );
  const fbBox = r.kind === "highlight" ? null : ( // highlighting is not graded: the model answer below is the feedback
    <section className="card">
      <p className="font-medium mb-2">{T("反馈", "Feedback")}</p>
      {feedback ? (
        <div className="rounded-lg bg-sage-400/20 p-3 text-sm whitespace-pre-wrap">{feedback}</div>
      ) : aiStatus === "waiting_gary" ? (
        <p className="rounded-lg bg-yellow-100 p-3 text-sm">{T("AI 对这份答案没有把握，Gary 会亲自来看，请稍等。", "The AI is not sure about this answer. Gary will look at it himself.")}</p>
      ) : aiStatus === "failed" ? (
        <p className="rounded-lg bg-ink/5 p-3 text-sm">{T("AI 现在忙，没能给反馈。你的答案已经保存，也算完成了今天。", "The AI is busy and could not give feedback. Your answer is saved and today counts as done.")}</p>
      ) : (
        <p className="text-sm text-ink/60">{T("答案已交。重新整理页面就能看到反馈。", "Handed in. Reload the page to see the feedback.")}</p>
      )}
      {submissionId && feedback && <div className="mt-2"><Report id={submissionId} ilang={ilang} /></div>}
    </section>
  );
  const modelBox = submitted && modelBlocks.length > 0 && (
    <section className="card divide-y divide-ink/10 border-sage-500/40">
      <p className="pb-3 text-lg font-medium">{T("范文答案", "Model answer")}</p>
      {modelBlocks.map((b) => <Part key={b.id} title={b.title[ilang]}><BlockView b={b} lang={ilang} flat /></Part>)}
    </section>
  );
  const results = submitted && <div ref={result} className="scroll-mt-4 space-y-4">{mineBox}{fbBox}{modelBox}</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{card.label[ilang]}{card.minutes ? <span className="font-normal text-ink/60"> · {T("预计", "about")} {card.minutes} {T("分钟", "min")}</span> : null}</p>
          <p className="text-xs text-ink/60">{T(`第 ${card.week.n} 周`, `Week ${card.week.n}`)} · {card.week.theme[ilang]}</p>
        </div>
        {preview ? (
          <Link href={preview.langHref} scroll={false} className="flex min-h-10 shrink-0 items-center rounded-full border border-ink/15 bg-white px-3 text-xs">{ilang === "zh" ? "English" : "中文"}</Link>
        ) : (
          <button type="button" disabled={switching} onClick={() => startSwitch(async () => { await setInstructionLangAction(ilang === "zh" ? "en" : "zh"); })}
            aria-label={T("把说明换成英文", "Show instructions in Chinese")} className="min-h-10 shrink-0 rounded-full border border-ink/15 bg-white px-3 text-xs">
            {ilang === "zh" ? "English" : "中文"}
          </button>
        )}
      </div>

      {res.gain && (
        <div className="rounded-2xl border border-sage-500/40 bg-sage-400/15 p-4 text-sm">
          <p className="font-medium">{T("能力 +", "Ability points: ")}</p>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            {ABILITIES.filter((x) => res.gain![x.key] > 0).map((x) => <span key={x.key}>{x[ilang === "zh" ? "zh" : "en"]} <b>+{res.gain![x.key]}</b></span>)}
            <a href="/programme/abilities" className="underline text-ink/60">{T("看我的能力", "See my abilities")}</a>
          </p>
        </div>
      )}
      {res.badge && (
        <a href="/programme/badges" className="block rounded-2xl border border-clay-400 bg-clay-400/15 p-4 text-center">
          <p className="text-2xl" aria-hidden>🏅</p>
          <p className="font-medium">{T("你拿到徽章：", "You won: ")}{(res.badges ?? [res.badge]).map((b) => (b.n ? `${b.title.replace("n", String(b.n))}` : b.title)).join("、")}</p>
          <p className="text-sm text-ink/70">{T("点这里看它背面 Gary 写给你的话", "Tap to read the note Gary wrote on its back")}</p>
        </a>
      )}
      <form action={preview ? undefined : action} onSubmit={preview ? (e) => e.preventDefault() : undefined} className="space-y-4">
        <input type="hidden" name="day" value={day} /><input type="hidden" name="lang" value={lang} />
        {day1 && (
          <div className="md:hidden grid grid-cols-3 rounded-full border border-ink/10 bg-white p-1 text-sm" role="tablist">
            {[T("1 看词", "1 Words"), T("2 翻牌", "2 Cards"), T("3 造句", "3 Sentences")].map((l, i) => (
              <button key={i} type="button" role="tab" aria-selected={step === i} onClick={() => setStep(i)} className={`min-h-11 rounded-full ${step === i ? "bg-clay-600 font-semibold text-white" : "text-ink/60"}`}>{l}</button>
            ))}
          </div>
        )}
        {r.kind !== "text" && steps && <Panel b={steps} ilang={ilang} />}

        {vocab && <div className={day1 ? show(step === 0) : ""}><Panel b={vocab} ilang={ilang} /></div>}
        {r.kind === "sentences" && (
          <div className="grid gap-4 lg:grid-cols-2 items-start">
            {quiz && quiz.type === "quiz" && (
              <section className={`card ${day1 ? show(step === 1) : ""}`}>
                <p className="font-medium mb-3">{quiz.title[ilang]}</p>
                {submitted ? <BlockView b={quiz} lang={ilang} /> : <FlashQuiz rows={quiz.rows} lang={ilang} name="qk" />}
              </section>
            )}
            {!submitted && (
              <section className={`card space-y-2 ${show(step === 2)}`}>
                <p className="font-medium">{T("你的句子（每个词写一句）", "Your sentences (one for each word)")}</p>
                {r.words.map((w, i) => (
                  <label key={i} className="block text-sm">
                    <span className="text-ink/60">{i + 1}. {w.word}</span>
                    <input name={`s${i}`} autoComplete="off" className={`mt-1 w-full rounded-lg border border-ink/20 bg-white px-3 py-2.5 md:py-1.5 ${taSize}`} />
                  </label>
                ))}
              </section>
            )}
          </div>
        )}

        {essay && essay.type === "text" && !submitted && (
          <section className="card"><p className="font-medium mb-3">{essay.title[ilang]}</p><HighlightEssay paragraphs={essay.paragraphs} lang={ilang} name="hl" /></section>
        )}

        {r.kind === "text" ? (
          <div className={`grid gap-4 items-start ${readBlocks.length && !submitted ? "lg:grid-cols-5" : ""}`}>
            <div className={submitted ? "" : "lg:col-span-3"}><Sheet steps={steps} blocks={readBlocks} ilang={ilang} /></div>
            {!submitted && (
              <section className="card lg:col-span-2 lg:sticky lg:top-4">
                <p className="font-medium mb-2">{answerLabel}</p>
                <textarea name="answer" rows={r.optional ? 14 : 9} aria-label="answer" className={`w-full rounded-lg border border-ink/20 bg-white p-3 ${taSize} min-h-[11rem]`} />
                {checks && checks.type === "checks" && (
                  <details className="mt-2 text-sm text-ink/70"><summary className="cursor-pointer py-2">{checks.title[ilang]}</summary><BlockView b={checks} lang={ilang} /></details>
                )}
              </section>
            )}
          </div>
        ) : (
          <>
            {readBlocks.map((b) => <Panel key={b.id} b={b} ilang={ilang} />)}
            {checks && r.kind !== "highlight" && !submitted && <Panel b={checks} ilang={ilang} />}
          </>
        )}

        {results}

        {sendable && (
          <>
            {/* The hand-in bar sits above the tab bar on a phone, where a thumb reaches it; on a laptop it is an ordinary button. */}
            <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] z-30 border-t border-ink/10 bg-paper/95 px-4 py-3 backdrop-blur md:static md:z-auto md:border-0 md:bg-transparent md:p-0">
              {res.error && <p role="alert" className="mb-2 text-sm text-red-700">{res.error}</p>}
              {day1 && step < 2 ? (
                <button type="button" onClick={() => { setStep(step + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="btn-primary w-full min-h-12 md:hidden">
                  {step === 0 ? T("下一步：翻牌", "Next: flash cards") : T("下一步：造句", "Next: sentences")}
                </button>
              ) : null}
              <button type={preview ? "button" : "submit"} disabled={pending} className={`btn-primary w-full min-h-12 disabled:opacity-50 md:w-auto md:min-h-0 ${day1 && step < 2 ? "hidden md:inline-block" : ""}`}>
                {pending ? T("交上去中，AI 在看…", "Submitting, the AI is reading…") : T("交上去", "Hand in")}
              </button>
            </div>
          </>
        )}
        {r.kind === "none" && <p className="text-sm text-ink/60">{T("今天没有要交的东西。", "Nothing to hand in today.")}</p>}
      </form>
    </div>
  );
}
