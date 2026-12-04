import Image from "next/image";
import Link from "@/components/Link";

type Product = {
  id: string;
  title: string;
  description: string | null;
  price_myr: number;
  image_url: string | null;
  category: string;
};

export default function ProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/shop/${product.id}`} className="card !p-3 sm:!p-5 flex flex-col hover:border-clay-400 transition-colors">
      <div className="aspect-[4/3] rounded-xl bg-cream-100 mb-3 overflow-hidden relative">
        {product.image_url && (
          // next/image serves a small cached WebP from Vercel instead of the full PNG from Supabase
          <Image
            src={product.image_url}
            alt={product.title}
            fill
            sizes="(max-width: 640px) 45vw, 320px"
            className="object-cover"
          />
        )}
      </div>
      <p className="font-medium text-sm sm:text-base leading-snug mb-1 line-clamp-3">{product.title}</p>
      <p className="hidden sm:block text-sm text-ink/60 mb-2 line-clamp-2">{product.description}</p>
      <p className="font-semibold text-clay-700 mt-auto pt-1">RM {product.price_myr.toFixed(2)}</p>
    </Link>
  );
}
