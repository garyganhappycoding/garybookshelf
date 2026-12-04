import Link from "@/components/Link";
import { getResourceCategorySummaries } from "@/actions/resources";

export const revalidate = 3600;

export default async function FreeResourcesPage() {
  const categories = await getResourceCategorySummaries("free_resource");

  return (
    <main className="max-w-4xl mx-auto px-5 py-14">
      <h1 className="font-hand text-4xl text-clay-700 mb-2">Free notes</h1>
      <p className="text-ink/60 mb-8">
        Pick a subject. Looking for study tips in video form? <Link href="/content-hub" className="text-clay-700 underline">Study tips videos</Link>
      </p>

      {categories.length === 0 ? (
        <p className="text-ink/50">No resources yet — check back soon.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {categories.map(({ category, count }) => (
            <Link
              key={category}
              href={`/free-resources/${encodeURIComponent(category)}`}
              className="card hover:border-clay-400 transition-colors"
            >
              <h2 className="text-lg font-medium">{category}</h2>
              <p className="text-sm text-ink/60">
                {count} item{count === 1 ? "" : "s"}
              </p>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}