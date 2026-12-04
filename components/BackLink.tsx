import Link from "@/components/Link";

// The way back is always in the same place: top left of the page, above the title, and it names where it goes.
export default function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="block w-fit py-1.5 mb-2 text-sm text-clay-700 hover:underline">
      ← {label}
    </Link>
  );
}
