import Link from "@/components/Link";
import ProductCard from "@/components/ProductCard";
import TaskCards from "@/components/TaskCards";
import { WRITING_OPEN } from "@/lib/writing/config";
import { getProductsBySales } from "@/lib/best-sellers";

export const metadata = { title: "Start here · Gary's Bookshelf", description: "What is on Gary's Bookshelf and how to use it, including the Speaking AI." };
export const revalidate = 3600;

const SPEAKING_STEPS = [
  ["Sign up (free)", "You need an account so your results are saved. Your 2 free tries a day come with it."],
  ["Choose a theme and a question", "Tap a theme, then pick a question or tap Random question. Open the ideas bank if you are stuck."],
  ["Plan for 30 seconds, then speak", "Part 2 (cue card) is 1 minute and Part 3 (discussion) is 2 minutes. Cover every bullet or give your opinion with reasons. Do not stop early: very short answers cannot be marked well."],
  ["Read your report", "You get a score out of 24, how well you covered each point, your biggest problem and better words to use."],
  ["Fix one thing and try again", "Take the biggest problem, fix it, and do the same question again. That is how the score goes up."],
];

export default async function StartPage() {
  const products = (await getProductsBySales()).slice(0, 3);

  return (
    <div className="max-w-3xl mx-auto px-5 py-12">
      <p className="text-clay-700 text-sm mb-1">New here?</p>
      <h1 className="font-hand text-5xl text-clay-700 mb-2">Start here</h1>
      <p className="text-ink/70 mb-8 leading-relaxed">
        Hi, I&apos;m Gary. This site helps you learn how to learn: practise with the AI, grab free notes, get my essay notes,
        and tell me how it goes.
      </p>

      <h2 className="text-xl font-medium mb-3">What do you want to do?</h2>
      <div className="mb-12">
        <TaskCards essayOpen={WRITING_OPEN} />
      </div>

      <h2 className="text-xl font-medium mb-1">How to use the Speaking AI</h2>
      <p className="text-sm text-ink/60 mb-4">Made for SPM English speaking practice (Part 2, the individual long turn).</p>
      <ol className="space-y-3 mb-4">
        {SPEAKING_STEPS.map(([t, d], i) => (
          <li key={t} className="card flex gap-4 !py-3">
            <span className="flex-none w-8 h-8 rounded-full bg-clay-600 text-white flex items-center justify-center text-sm font-medium">{i + 1}</span>
            <span>
              <span className="block font-medium">{t}</span>
              <span className="block text-sm text-ink/65">{d}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="text-sm text-ink/70 mb-4">
        Free gives you the score, your biggest problem and word upgrades. A Speaking pack gives the full report, with every problem, phrase upgrades,
        your own sentences rewritten with phrases from my essay notes, and your pace, pauses and fillers.{" "}
        <Link href="/shop#speaking-free-vs-paid" className="text-clay-600 underline">Compare free and paid</Link>
      </p>
      <p className="mb-12">
        <Link href="/speaking" className="btn-primary">Try Speaking free</Link>
      </p>

      <h2 className="text-xl font-medium mb-1">Notes and packs</h2>
      <p className="text-sm text-ink/60 mb-4">The ones students pick most.</p>
      {products.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-ink/50 mb-3">Nothing here yet.</p>
      )}
      <p className="text-sm mb-12">
        <Link href="/shop" className="text-clay-600 underline">Open Shop to see everything</Link>
        <span className="text-ink/50"> · Pay with Touch &apos;n Go, upload your receipt, and Gary approves it.</span>
      </p>

      <h2 className="text-xl font-medium mb-1">Tell me how it went</h2>
      <p className="text-sm text-ink/70">
        I read every message, and it decides what I make next. Ask a question or share your result in{" "}
        <Link href="/hi" className="text-clay-600 underline">Say hi</Link>. After a speaking report you can also just tap the thumbs.
      </p>
    </div>
  );
}
