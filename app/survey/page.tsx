import SurveyForm from "@/components/SurveyForm";

export const metadata = { title: "年终检查 · Gary's Bookshelf", robots: { index: false, follow: false } };

// The page behind the link sticker on Instagram stories. Static (no data read here), no login, no name.
export default function SurveyPage() {
  return (
    <div className="mx-auto max-w-md px-5 py-8">
      <div className="mb-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/dolphin-icon.png" alt="" className="mx-auto mb-2 h-16 w-16 rounded-full" />
        <h1 className="font-hand text-4xl text-clay-700">年终检查</h1>
        <p className="mt-1 text-sm text-ink/70">帮我看看哪里可以改。大部分只要按一按，不用登入，不用写名字。</p>
      </div>
      <SurveyForm />
    </div>
  );
}
