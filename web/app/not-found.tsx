import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Spot } from "@/components/art/spot";

// Empty and error states are one of the four places the site is allowed some banter (PRODUCT.md).
export const metadata: Metadata = { title: "Not found · Full Credit" };

export default function NotFound() {
  return (
    <main className="pt-10">
      <Spot name="knock-on" className="mb-6" />
      <h1 className="headline">Knocked on.</h1>
      <p className="mt-3 max-w-[45ch] text-ink-2">
        There&rsquo;s nothing at this address. The link might be old, or a game or round that doesn&rsquo;t exist.
      </p>
      <ul className="rows mt-6 font-semibold">
        {[
          ["/", "This round"],
          ["/tipping", "Your tips"],
          ["/tipping/ladder", "The ladder"],
        ].map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="flex min-h-14 flex-1 items-center justify-between hover:underline">
              {label}
              <ChevronRight className="size-5 text-muted" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
