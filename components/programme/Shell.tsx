import BackLink from "@/components/BackLink";
import Link from "@/components/Link";
import ProgrammeNav from "@/components/programme/ProgrammeNav";
import { programmeOpen } from "@/lib/programme/gate";

const STEPS = ["州属和年级", "现在的成绩", "起点作文"];

type Props = {
  active?: "calendar" | "today" | "abilities" | "badges" | "settings" | "join";
  admin?: boolean; wide?: boolean;
  back?: { href: string; label: string }; // always top left, named after where it goes
  step?: 1 | 2 | 3; // first-time setup: shows "第 n 步" and hides the tabs, so a new student has one thing to do
  children: React.ReactNode;
};

// Every programme page sits in this frame: the page, and the bottom bar. Joining and first-time setup have no tabs.
export default function Shell({ active, admin = false, wide = false, back, step, children }: Props) {
  const bare = active === "join" || !!step;
  return (
    <div>
      {!bare && <ProgrammeNav active={active} />}
      <div className="min-w-0">
        <div className={`${wide ? "max-w-6xl" : "max-w-3xl"} mx-auto px-5 pt-4 md:px-8 md:pt-8 ${bare ? "pb-12" : "pb-40 md:pb-28"}`}>
          {admin && (
            <details className="mb-3 text-xs text-clay-700">
              <summary className="cursor-pointer py-1">管理员预览 · {programmeOpen() ? "这里已打开开关（学生看得到）" : "学生要等你打开开关才看得到"}</summary>
              <p className="flex flex-wrap gap-x-4 rounded-xl border border-clay-400 bg-clay-400/10 px-3">
                <span className="py-2">看新学生的流程：</span>
                <Link href="/programme/join?new=1" className="py-2 underline">加入</Link>
                <Link href="/programme/start?new=1" className="py-2 underline">第 1 步</Link>
                <Link href="/programme/results?kind=baseline&new=1" className="py-2 underline">第 2 步</Link>
                <Link href="/programme/pretest?new=1" className="py-2 underline">第 3 步</Link>
              </p>
            </details>
          )}
          {bare && <p className="mb-2"><Link href="/" className="inline-block py-1.5 text-sm text-clay-700">← 回到网站</Link></p>}
          {back && <BackLink href={back.href} label={back.label} />}
          {step && (
            <div className="mb-4">
              <p className="mb-1.5 text-sm font-medium text-clay-700">开始之前 · 第 {step} 步，共 3 步：{STEPS[step - 1]}</p>
              <div className="flex gap-1.5" aria-hidden>{STEPS.map((s, i) => <span key={s} className={`h-1.5 flex-1 rounded-full ${i < step ? "bg-clay-600" : "bg-ink/10"}`} />)}</div>
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
