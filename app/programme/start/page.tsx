import { redirect } from "next/navigation";
import Shell from "@/components/programme/Shell";
import StartView from "@/components/programme/StartView";
import { requireProgramme } from "@/lib/programme/gate";
import { getProfile } from "@/lib/programme/profile";

export const dynamic = "force-dynamic";
export const metadata = { title: "开始 · 陪你读书", robots: { index: false, follow: false } };

export default async function StartPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const a = await requireProgramme({ allowNoBaseline: true });
  const p = await getProfile(a.userId);
  const preview = a.isAdmin && (await searchParams).new === "1"; // admin: look at what a new student sees
  if (p.setupDone && !preview) redirect("/programme");
  return (
    <Shell admin={a.isAdmin} step={1}>
      <StartView state={p.state} form={p.form} />
    </Shell>
  );
}
