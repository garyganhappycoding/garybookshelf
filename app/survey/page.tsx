import Link from "@/components/Link";
import SurveyForm, { SurveyDone } from "@/components/SurveyForm";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { SURVEY_ID } from "@/lib/survey";

export const dynamic = "force-dynamic";
export const metadata = { title: "年终检查 · Gary's Bookshelf", robots: { index: false, follow: false } };

// The page behind the link sticker on Instagram stories. Log in first, one answer per account.
export default async function SurveyPage() {
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  let answered = false;
  if (user) {
    const { count } = await createAdminClient().from("survey_responses").select("id", { count: "exact", head: true }).eq("survey", SURVEY_ID).eq("user_id", user.id);
    answered = !!count;
  }
  return (
    <div className="mx-auto max-w-md px-5 py-8">
      <div className="mb-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/dolphin-icon.png" alt="" className="mx-auto mb-2 h-16 w-16 rounded-full" />
        <h1 className="font-hand text-4xl text-clay-700">年终检查</h1>
        <p className="mt-1 text-sm text-ink/70">帮我看看哪里可以改。大部分只要按一按，每个账号填一次。</p>
      </div>
      {!user ? (
        <div className="card space-y-3 text-center">
          <h2 className="text-lg font-medium">先登入，才可以填</h2>
          <p className="text-sm text-ink/70">这样每个人只填一次。你的名字和邮箱不会跟答案一起显示。</p>
          <Link href="/login?next=%2Fsurvey" className="btn-primary flex min-h-14 items-center justify-center !text-base">登入</Link>
          <Link href="/signup?next=%2Fsurvey" className="btn-secondary flex min-h-14 items-center justify-center !text-base">还没有账号？免费注册</Link>
          <p className="text-xs text-ink/60">从 Instagram 打开时，Google 登入可能用不到：按右上角 ••• 选「在浏览器打开」，或用邮箱登入 / 注册。</p>
        </div>
      ) : answered ? (
        <SurveyDone />
      ) : (
        <SurveyForm />
      )}
    </div>
  );
}
