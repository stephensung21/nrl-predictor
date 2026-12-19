import Link from "next/link";
import { Spot, type SpotName } from "./art/spot";

/** A whole page that's only a message: signed out, not in the comp, the off-season. With something to
 *  do, it's the page's pear sheet; with nothing to do, it lies on the paper under a spot illustration. */
export function PageMessage({
  title,
  body,
  action,
  art,
}: {
  title: string;
  body: string;
  action?: { href: string; label: string };
  art?: SpotName;
}) {
  return (
    <main>
      {action ? (
        <section className="sheet mt-10">
          <div className="sheet-in">
            <h1>{title}</h1>
            <p className="mt-2 mb-5 max-w-[45ch]">{body}</p>
            <Link href={action.href} className="key key-press">
              {action.label}
            </Link>
          </div>
        </section>
      ) : (
        <section className="pt-10">
          {art && <Spot name={art} className="mb-6" />}
          <h1 className="headline">{title}</h1>
          <p className="mt-3 max-w-[45ch] text-ink-2">{body}</p>
        </section>
      )}
    </main>
  );
}
