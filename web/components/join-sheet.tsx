import Link from "next/link";

/** What the site is and how to get in, for anyone who followed a mate's link. The page's one pear sheet.
 *  `signedIn`: they have an account but haven't joined the comp. */
export function JoinSheet({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <section aria-labelledby="join" className="sheet mt-6">
      <div className="sheet-in">
        <h2 id="join">Tip against us and the Model</h2>
        <p className="mt-3 mb-5 max-w-[45ch]">
          Full Credit is a tipping comp between mates. Pick a winner in every NRL game, climb the ladder, and try to beat the
          Model, a computer that tips too. Anyone can join.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/join" className="key key-press">
            Join the comp
          </Link>
          {!signedIn && (
            <Link href="/sign-in" className="key min-h-[54px]">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
