"use client";
import Link from "@/components/Link";
import { useState, useTransition } from "react";
import { STATES } from "@/lib/programme/calendar";
import { saveInstructionLangAction, saveNicknameAction, saveSettingsAction } from "@/app/programme/settings/actions";

// name and icon only: progress, results, starting essays, exam dates
const TILES = [
  ["/programme/progress", "我的进步", "M4 18l5-6 4 3 7-9M15 6h5v5"],
  ["/programme/results", "我的成绩", "M7 3h10v18H7zM10 8h4M10 12h4M10 16h2"],
  ["/programme/pretest", "起点作文", "M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3"],
  ["/programme/settings/exams", "考试日期", "M4 6h16v14H4zM4 10h16M9 3v5M15 3v5M9 15l2 2 4-4"],
] as const;

export default function SettingsView({ state, form, instructionLang, nickname }: { state: string; form: number; instructionLang: "en" | "zh"; nickname: string }) {
  const [nick, setNick] = useState(nickname);
  const [nickMsg, setNickMsg] = useState("");
  const [st, setSt] = useState(state);
  const [fm, setFm] = useState(form);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const [ilang, setIlang] = useState(instructionLang);
  const [switching, startSwitch] = useTransition();
  const save = () => start(async () => { const r = await saveSettingsAction(st, fm); setMsg(r.error ?? "已保存。"); });
  return (
    <div>
      <h1 className="text-2xl font-medium mb-4">我的</h1>
      <nav aria-label="我的" className="mb-6 grid grid-cols-4 gap-2">
        {TILES.map(([href, title, d]) => (
          <Link key={href} href={href} className="flex min-w-0 flex-col items-center gap-2 rounded-2xl border border-ink/10 bg-white px-1 py-3 text-center hover:bg-ink/5">
            <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-full bg-clay-400/20 text-clay-700">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
            </span>
            <span className="text-xs font-medium leading-tight sm:text-sm">{title}</span>
          </Link>
        ))}
      </nav>
      <h2 className="mb-3 text-sm font-semibold text-ink/70">设置</h2>
      <div className="card mb-4 space-y-3">
        <p className="font-medium">说明的语言 · Instructions in</p>
        <div className="flex gap-2">
          {(["zh", "en"] as const).map((l) => (
            <button key={l} type="button" disabled={switching} onClick={() => startSwitch(async () => { await saveInstructionLangAction(l); setIlang(l); })}
              className={ilang === l ? "btn-primary text-sm" : "btn-secondary text-sm"}>{l === "zh" ? "中文" : "English"}</button>
          ))}
        </div>
      </div>
      <div className="card mb-4 space-y-3">
        <label htmlFor="nick" className="font-medium block">我的昵称（印在你的徽章上）</label>
        <div className="flex gap-2">
          <input id="nick" value={nick} onChange={(e) => { setNick(e.target.value); setNickMsg(""); }} maxLength={20} placeholder="自己取一个" className="min-w-0 flex-1 rounded-lg border border-ink/20 bg-white px-3 py-2 text-base" />
          <button type="button" className="btn-primary text-sm" onClick={() => start(async () => { const r = await saveNicknameAction(nick); setNickMsg(r.error ?? "已保存。"); })}>保存</button>
        </div>
        {nickMsg && <p className="text-sm text-ink/70">{nickMsg}</p>}
      </div>
      <div className="card mb-4 space-y-3">
        <label htmlFor="st" className="font-medium block">我的州属</label>
        <select id="st" value={st} onChange={(e) => setSt(e.target.value)} className="rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm">
          {STATES.map((s) => <option key={s.id} value={s.id}>{s.zh}（{s.group} 组）</option>)}
        </select>
        <p className="font-medium">我读</p>
        <div className="flex gap-2">
          {[4, 5].map((n) => <button key={n} type="button" onClick={() => setFm(n)} className={fm === n ? "btn-primary text-sm" : "btn-secondary text-sm"}>Form {n}</button>)}
        </div>
        <p className="text-xs text-ink/60">班级按州属和年级分。换了之后，你会进到新的班级，日历的上课日、假期和每周任务也跟着换。</p>
        <button type="button" onClick={save} disabled={pending} className="btn-primary text-sm disabled:opacity-50">保存</button>
        {msg && <p className="text-sm text-ink/70">{msg}</p>}
      </div>
    </div>
  );
}
