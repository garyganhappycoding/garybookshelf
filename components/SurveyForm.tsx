"use client";

import { useEffect, useState, useTransition } from "react";
import { submitSurvey, type SurveyAnswers } from "@/actions/survey";
import { BUY_REASONS, FORMS, GRADES, SKIP_REASONS } from "@/lib/survey";

const empty = { form: "", gradeBefore: "", gradeNow: "", bought: null as boolean | null, rating: 0, reasons: [] as string[], improve: "", message: "", canQuote: null as boolean | null, website: "" };
type State = typeof empty;
type Step = "form" | "gradeBefore" | "gradeNow" | "bought" | "rating" | "reasons" | "improve" | "message" | "canQuote";

const choice = (on: boolean) =>
  `min-h-14 w-full rounded-2xl border px-4 text-base transition ${on ? "border-clay-600 bg-clay-400/20 font-semibold text-clay-700" : "border-ink/15 bg-white hover:border-clay-400"}`;
const DONE_KEY = "survey-year-end-2026";

// One question per screen. Single choices move on by themselves, so most of the survey is one tap each.
export default function SurveyForm() {
  const [a, setA] = useState<State>(empty);
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [sending, start] = useTransition();

  useEffect(() => {
    try {
      if (localStorage.getItem(DONE_KEY)) setDone(true);
    } catch {
      /* storage blocked: just show the form */
    }
  }, []);

  // buyers also get the "what would you change" question
  const steps: Step[] = ["form", "gradeBefore", "gradeNow", "bought", "rating", "reasons", ...(a.bought ? (["improve"] as Step[]) : []), "message", "canQuote"];
  const step = steps[Math.min(i, steps.length - 1)];
  const next = () => setI((n) => n + 1);
  const pick = (patch: Partial<State>) => {
    setA((s) => ({ ...s, ...patch }));
    next();
  };

  const send = (canQuote: boolean) => {
    setA((s) => ({ ...s, canQuote }));
    setError("");
    start(async () => {
      try {
        const r = await submitSurvey({ ...a, canQuote, bought: !!a.bought } as SurveyAnswers);
        if (!r.ok) return setError(r.error ?? "送不出去，请再按一次。");
        try {
          localStorage.setItem(DONE_KEY, "1");
        } catch {
          /* ignore */
        }
        setDone(true);
      } catch {
        setError("网络有点问题，请再按一次。");
      }
    });
  };

  if (done)
    return (
      <div className="card py-10 text-center">
        <p className="font-hand text-4xl text-clay-700">谢谢你！</p>
        <p className="mt-2 text-ink/70">你的答案收到了，我会看。</p>
        <button type="button" onClick={() => { setA(empty); setI(0); setDone(false); }} className="mt-5 text-sm text-ink/50 underline">
          帮另一个人填一次
        </button>
      </div>
    );

  const list = (items: string[], value: string, key: "form" | "gradeBefore" | "gradeNow") => (
    <div className="grid gap-3">
      {items.map((x) => (
        <button key={x} type="button" onClick={() => pick({ [key]: x })} className={choice(value === x)}>{x}</button>
      ))}
    </div>
  );
  const area = (value: string, key: "improve" | "message", placeholder: string) => (
    <>
      <textarea value={value} onChange={(e) => setA((s) => ({ ...s, [key]: e.target.value }))} maxLength={1000} rows={5} placeholder={placeholder} aria-label={placeholder}
        className="w-full rounded-2xl border border-ink/15 bg-white p-4 text-base" />
      <button type="button" onClick={next} className="btn-primary min-h-14 w-full !text-base">{value.trim() ? "下一题" : "跳过"}</button>
    </>
  );

  const title: Record<Step, string> = {
    form: "你现在读 Form 几？",
    gradeBefore: "认识 Gary 之前，你的成绩大概是？",
    gradeNow: "现在大概是？",
    bought: "你买过 Gary 的 notes 吗？",
    rating: a.bought ? "notes 对你有多有用？" : "你觉得 Gary 的内容有用吗？",
    reasons: a.bought ? "为什么会买？（可以选多个）" : "为什么还没买？（可以选多个）",
    improve: "如果有机会，你要 Gary 改 notes 的什么？",
    message: "今年结束前，有什么想跟 Gary 讲的？",
    canQuote: "可以匿名引用你的话吗？",
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setI((n) => Math.max(0, n - 1))} className={`min-h-11 px-1 text-sm text-ink/60 ${i === 0 ? "invisible" : ""}`}>← 返回</button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuenow={i + 1} aria-valuemin={1} aria-valuemax={steps.length}>
          <div className="h-full bg-clay-600 transition-all" style={{ width: `${((i + 1) / steps.length) * 100}%` }} />
        </div>
        <span className="text-xs tabular-nums text-ink/50">{i + 1}/{steps.length}</span>
      </div>

      <h2 className="text-xl font-medium">{title[step]}</h2>

      {step === "form" && list(FORMS, a.form, "form")}
      {step === "gradeBefore" && list(GRADES, a.gradeBefore, "gradeBefore")}
      {step === "gradeNow" && list(GRADES, a.gradeNow, "gradeNow")}

      {step === "bought" && (
        <div className="grid gap-3">
          {[true, false].map((v) => (
            // switching between bought / not bought clears the reasons, which differ
            <button key={String(v)} type="button" onClick={() => pick({ bought: v, reasons: a.bought === v ? a.reasons : [] })} className={choice(a.bought === v)}>{v ? "买过" : "还没买过"}</button>
          ))}
        </div>
      )}

      {step === "rating" && (
        <div>
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <button key={n} type="button" onClick={() => pick({ rating: n })} className={choice(a.rating === n)}>{n}</button>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-ink/50"><span>1 = 没什么用</span><span>10 = 很有用</span></div>
        </div>
      )}

      {step === "reasons" && (
        <>
          <div className="grid gap-3">
            {(a.bought ? BUY_REASONS : SKIP_REASONS).map((x) => {
              const on = a.reasons.includes(x);
              return (
                <button key={x} type="button" aria-pressed={on} onClick={() => setA((s) => ({ ...s, reasons: on ? s.reasons.filter((r) => r !== x) : [...s.reasons, x] }))} className={choice(on)}>
                  {on ? "✓ " : ""}{x}
                </button>
              );
            })}
          </div>
          <button type="button" onClick={next} disabled={!a.reasons.length} className="btn-primary min-h-14 w-full !text-base disabled:opacity-40">下一题</button>
        </>
      )}

      {step === "improve" && area(a.improve, "improve", "例如：哪里看不懂、哪里太长、还想要什么")}
      {step === "message" && area(a.message, "message", "什么都可以讲（可以不写）")}

      {step === "canQuote" && (
        <div className="grid gap-3">
          <p className="text-sm text-ink/60">不会放你的名字。按下面其中一个就会送出。</p>
          <button type="button" disabled={sending} onClick={() => send(true)} className={choice(a.canQuote === true)}>可以</button>
          <button type="button" disabled={sending} onClick={() => send(false)} className={choice(a.canQuote === false)}>不可以</button>
          {sending && <p className="text-sm text-ink/60">送出中…</p>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        </div>
      )}

      <input type="text" name="website" value={a.website} onChange={(e) => setA((s) => ({ ...s, website: e.target.value }))} tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
    </div>
  );
}
