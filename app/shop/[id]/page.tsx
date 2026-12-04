import { createPublicClient } from "@/lib/supabase/public";
import { notFound } from "next/navigation";
import CheckoutForm from "@/components/CheckoutForm";
import { productFiles } from "@/lib/product-files";
import ProductPrice from "@/components/ProductPrice";
import ProductGallery from "@/components/ProductGallery";
import ProductCard from "@/components/ProductCard";
import Link from "@/components/Link";
import BackLink from "@/components/BackLink";
import { getProductsBySales } from "@/lib/best-sellers";

export async function generateStaticParams() {
  return [];
}

export const revalidate = 3600;

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = createPublicClient();

  const { data: product } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .single();

  if (!product) return notFound();

  // other products, best sellers first. A bundle that includes THIS product's notes (same link) is offered as an upgrade.
  const others = (await getProductsBySales()).filter((p) => p.id !== product.id);
  const upgrade =
    !product.speaking_pack_attempts && product.external_link
      ? others.find((p) => p.speaking_pack_attempts && p.external_link === product.external_link)
      : undefined;
  const alsoBought = others.filter((p) => p.id !== upgrade?.id).slice(0, 3);

  let memberProductTitle: string | null = null;
  if (product.member_discount_product_id) {
    const { data: mp } = await supabase.from("products").select("title").eq("id", product.member_discount_product_id).maybeSingle();
    memberProductTitle = mp?.title ?? null;
  }

  const images: string[] = product.image_urls?.length ? product.image_urls : product.image_url ? [product.image_url] : [];

  return (
    <div className="max-w-3xl mx-auto px-5 py-6 sm:py-10 grid sm:grid-cols-2 gap-8">
      <div className="sm:col-span-2 -mb-8">
        <BackLink href="/shop" label="Shop" />
      </div>
      <div>
        <ProductGallery images={images} title={product.title} />
        {product.category !== "other" && <p className="text-xs text-clay-600 uppercase tracking-wide mb-1 mt-4">{product.category}</p>}
        <h1 className="text-2xl font-medium mb-2 mt-1">{product.title}</h1>
        {/* phones: the payment box is below the description, so one button jumps straight to it */}
        <a href="#pay" className="btn-primary block text-center mb-4 sm:hidden">
          Buy now · 购买 ↓
        </a>
        <p className="text-ink/70 leading-relaxed mb-4 whitespace-pre-line">{product.description}</p>
        <p className="text-sm mb-4">
          <Link href="/which-to-buy" className="text-clay-600 underline">不确定是不是这个？看「我该买哪一个」 · Not sure? See which one to buy</Link>
        </p>
        {product.price_per_file_myr != null ? (
          <div>
            <p className="text-xl font-medium text-clay-700">RM {Number(product.price_per_file_myr).toFixed(2)} per file</p>
            {(() => {
              const free: number[] = product.free_file_indexes ?? [];
              const paid = productFiles(product).filter((_, i) => !free.includes(i)).length;
              return (
                <p className="text-sm text-ink/60 mt-1">
                  Buy only the files you need, or all {paid} files for RM {(Number(product.price_per_file_myr) * paid).toFixed(2)}. Choose on the right.
                  {free.length > 0 && <> Plus {free.length} <strong>free</strong> bonus file{free.length > 1 ? "s" : ""} with every order.</>}
                </p>
              );
            })()}
          </div>
        ) : (
        <ProductPrice
          productId={product.id}
          normalPrice={Number(product.price_myr)}
          memberPrice={product.member_discount_product_id && product.member_price_myr != null ? Number(product.member_price_myr) : null}
          memberProductTitle={memberProductTitle}
        />
        )}
        {product.writing_pack_attempts ? (
          <p className="text-sm text-ink/70 mt-2">✍️ Includes {product.writing_pack_attempts} essay markings, valid for 30 days after your payment is approved.</p>
        ) : null}
      </div>

      <div id="pay" className="scroll-mt-20">
        <CheckoutForm
          productId={product.id}
          amount={Number(product.price_myr)}
          fileOptions={product.price_per_file_myr != null ? productFiles(product).map((f) => f.name.replace(/\.pdf$/i, "")) : undefined}
          pricePerFile={product.price_per_file_myr != null ? Number(product.price_per_file_myr) : null}
          freeIndexes={product.free_file_indexes ?? []}
        />
      </div>

      {upgrade && (
        <Link href={`/shop/${upgrade.id}`} className="card sm:col-span-2 !border-clay-400 hover:bg-cream-50">
          <p className="text-xs uppercase tracking-wide text-clay-700 mb-1">Better value</p>
          <p className="font-medium">
            Get these notes plus {upgrade.speaking_pack_attempts} Speaking AI attempts for RM {Number(upgrade.price_myr).toFixed(2)}
          </p>
          <p className="text-sm text-ink/65">Practise your speaking and see your report with phrases from the same notes. Tap to see the bundle.</p>
        </Link>
      )}

      {alsoBought.length > 0 && (
        <div className="sm:col-span-2 mt-4">
          <h2 className="text-lg font-medium mb-3">Students also bought</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
            {alsoBought.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}