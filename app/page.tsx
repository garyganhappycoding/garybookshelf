import Link from "@/components/Link";
import TypingWord from "@/components/TypingWord";
import ReplyCard from "@/components/ReplyCard";
import BetaBanner from "@/components/BetaBanner";
import TaskCards from "@/components/TaskCards";
import { WRITING_OPEN } from "@/lib/writing/config";

// Homepage: one headline with one main button, then "What do you want to do?" (one card per job), then a short FAQ.
export const revalidate = 3600;

const FAQ = [
  ["Who is Gary?", "I'm Gary, the person behind @gary_bookshelf (52k+ followers). I got 4.00 flat in matriculation and I share the study systems that worked for me."],
  ["Is it free?", "Yes to start. You get 2 free Speaking attempts every day, plus free resources. Notes and extra attempts are paid, from RM2.50."],
  ["How do I pay?", "Touch 'n Go. Upload your receipt and I approve it by hand, usually within a day. Your notes and attempts then appear in My orders. See the 8 steps at /how-to-buy."],
  ["Where do I find what I bought?", "Log in and tap “My orders” at the top right of any page. After I approve your payment, your download button or Speaking attempts are there. I also email you when it is approved."],
  ["Can I share my PDFs?", "Please don't. Each Sains Komputer PDF is made just for you, locked with your own password and carries your email on every page."],
  ["Will you answer my question?", "Yes. Ask on the question page with a free account. My answer appears under “Gary's replies” after you log in, and you can reply to me there."],
];

export default function HomePage() {
  return (
    <div>
      <BetaBanner />
      {/* HERO: one headline, one main button */}
      <section className="max-w-3xl mx-auto px-5 pt-10 pb-10 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/dolphin-icon.png" alt="" className="w-20 h-20 rounded-full mx-auto mb-5 border-4 border-clay-600/80 bg-white" />
        <h1 className="text-3xl sm:text-5xl font-semibold text-ink leading-tight">
          Hi! I&apos;m Gary
          <span className="block mt-1">Learn how to</span>
          {/* its own line with a fixed height, so the page does not jump while the words type */}
          <span className="block h-[1.5em]">
            <TypingWord words={["study smarter", "speak better English", "write better essays", "score for SPM"]} className="font-hand text-clay-700 text-[1.1em] whitespace-nowrap" />
          </span>
        </h1>
        <p className="text-ink/60 mt-3 max-w-lg mx-auto">Study systems from a 4.00-flat student, plus an AI that marks your SPM speaking and tells you what to fix.</p>
        <div className="mt-6 flex flex-col items-center gap-3">
          <Link href="/speaking" className="btn-primary !px-8 !py-3 text-base">Try Speaking free</Link>
          <Link href="/start" className="py-1 text-sm text-ink/60 underline">New here? See how it works</Link>
        </div>
      </section>

      {/* WHAT DO YOU WANT TO DO? */}
      <section className="max-w-3xl mx-auto px-5 pb-14">
        <h2 className="text-lg font-semibold mb-3">What do you want to do?</h2>
        <TaskCards essayOpen={WRITING_OPEN} />
        <div className="mt-8 text-center space-y-2">
          <p className="text-sm text-ink/70">
            Did your grades improve, or did you start studying on your own?{" "}
            <Link href="/feedback" className="text-clay-700 font-medium underline">Tell me your result</Link>
          </p>
          <p><ReplyCard compact /></p>
        </div>
      </section>

      {/* FAQ */}
      <section id="about" className="max-w-2xl mx-auto px-5 pb-4 scroll-mt-20">
        <h2 className="text-2xl font-semibold text-center mb-6">Questions</h2>
        <div className="divide-y divide-ink/10 border-y border-ink/10">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-4">
              <summary className="flex cursor-pointer items-center justify-between gap-4 font-medium list-none">
                {q}
                <span className="text-ink/40 group-open:rotate-180 transition">⌄</span>
              </summary>
              <p className="mt-2 text-sm text-ink/70 leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
