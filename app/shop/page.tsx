import Link from "@/components/Link";
import { createPublicClient } from "@/lib/supabase/public";
import ProductCard from "@/components/ProductCard";
import SpeakingFreeVsPaid from "@/components/SpeakingFreeVsPaid";

export const revalidate = 3600;

export default async function ShopPage() {
  const supabase = createPublicClient();
  const { data: products } = await supabase
    .from("products")
    .select("*")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  const all = products ?? [];
  // a product with a file or link is notes (bundles with attempts included); the rest are plain AI packs
  const hasNotes = (p: any) => Boolean(p.external_link || p.file_path || p.product_files?.length);
  const cheapestFirst = (a: any, b: any) => Number(a.price_myr) - Number(b.price_myr);
  const speaking = all.filter((p) => !hasNotes(p) && p.speaking_pack_attempts).sort(cheapestFirst);
  const essay = all.filter((p) => !hasNotes(p) && !p.speaking_pack_attempts && p.writing_pack_attempts).sort(cheapestFirst);
  const notes = all.filter((p) => !speaking.includes(p) && !essay.includes(p));
  const sections = [
    { id: "notes", title: "Notes", text: "PDF notes you download. Some include AI attempts.", items: notes },
    { id: "speaking", title: "Speaking attempts", text: "More AI speaking practice and the full report.", items: speaking },
    { id: "essay", title: "Essay marking", text: "More essays marked by the AI.", items: essay },
  ].filter((s) => s.items.length > 0);

  return (
    <div className="max-w-5xl mx-auto px-5 py-8 sm:py-12">
      <h1 className="font-hand text-4xl text-clay-700 mb-1">Shop</h1>
      <p className="text-ink/60 text-sm mb-4">Pay with Touch &apos;n Go and upload your receipt. After I approve it, your order is in My orders.</p>
      <div className="flex flex-wrap gap-2 mb-5">
        <Link href="/which-to-buy" className="btn-secondary">🤔 Which one? · 买哪一个</Link>
        <Link href="/how-to-buy" className="btn-secondary">📖 How to buy · 购买步骤</Link>
      </div>

      {process.env.PROGRAMME_OPEN === "true" && (
        <Link href="/programme/join" className="card mb-5 flex items-center gap-4 !p-4 hover:border-clay-400">
          <span aria-hidden className="text-2xl">📅</span>
          <span className="flex-1"><span className="block font-semibold">陪你读书 2027</span><span className="block text-sm text-ink/60">一年 RM200，大约每个上课日 RM1。</span></span>
          <span className="text-sm font-medium text-clay-700">打开 →</span>
        </Link>
      )}

      {sections.length > 0 ? (
        <>
          <nav aria-label="Shop sections" className="flex flex-wrap gap-x-5 border-b border-ink/10 mb-6 text-sm">
            {sections.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="py-2.5 font-medium text-clay-700 hover:underline">
                {s.title}
              </a>
            ))}
          </nav>
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="mb-10 scroll-mt-20">
              <h2 className="text-lg font-semibold">{s.title}</h2>
              <p className="text-sm text-ink/60 mb-3">
                {s.text}
                {s.id === "speaking" && (
                  <>
                    {" "}
                    <a href="#speaking-free-vs-paid" className="text-clay-700 underline">Compare free and paid</a>
                  </>
                )}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                {s.items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          ))}
        </>
      ) : (
        <p className="text-ink/50">Nothing here yet. Check back soon.</p>
      )}

      <SpeakingFreeVsPaid
        packs={all
          .filter((p) => p.speaking_pack_attempts)
          .map((p) => ({
            id: p.id,
            title: p.title,
            price_myr: p.price_myr,
            speaking_pack_attempts: p.speaking_pack_attempts,
            hasNotes: hasNotes(p),
          }))}
      />
    </div>
  );
}
