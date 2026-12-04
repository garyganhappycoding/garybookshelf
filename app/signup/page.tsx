import { signup } from "@/actions/auth";
import Link from "@/components/Link";
import GoogleButton from "@/components/GoogleButton";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="max-w-sm mx-auto px-5 py-20">
      <h1 className="text-2xl font-medium mb-6">Create an account</h1>
      <GoogleButton next={params.next} />
      <p className="text-xs text-ink/40 text-center my-4">or sign up with email · 或用邮箱注册</p>
      <form action={signup} className="space-y-4">
        <input type="hidden" name="next" value={params.next ?? ""} />
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input name="email" type="email" required className="w-full border border-ink/15 rounded-lg px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Password</label>
          <input name="password" type="password" required minLength={6} className="w-full border border-ink/15 rounded-lg px-3 py-2" />
        </div>
        {params.error && (
          <p className="text-sm text-red-600">{params.error}</p>
        )}
        <button type="submit" className="btn-primary w-full">Sign up</button>
      </form>
      <p className="text-sm text-ink/60 mt-4">
        Already have an account?{" "}
        <Link prefetch={false}  href={params.next ? `/login?next=${encodeURIComponent(params.next)}` : "/login"} className="text-clay-600 font-medium">Log in</Link>
      </p>
    </div>
  );
}