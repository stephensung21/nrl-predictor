import Link from "next/link";

export type SampleState = "recap" | "open" | "live" | "pending" | "offseason" | "error";

const WEEK: { state: SampleState; label: string }[] = [
  { state: "recap", label: "Recap, Mon noon" },
  { state: "open", label: "Tipping open, Tue 7:30pm" },
  { state: "live", label: "In progress, Sat 6:20pm" },
];

const OTHER: { state: SampleState; label: string }[] = [
  { state: "pending", label: "Predictions pending" },
  { state: "offseason", label: "Off-season" },
  { state: "error", label: "Load error" },
];

const href = (state: SampleState, signedIn: boolean) => `/?state=${state}${signedIn ? "" : "&as=guest"}`;

/** Development aid until the pipeline publishes real rounds. Says plainly
 *  that everything above it is sample data. */
export function SampleBar({ state, signedIn }: { state: SampleState; signedIn: boolean }) {
  return (
    <aside aria-label="Sample data" className="mt-10">
      <p className="caption max-w-[56ch]">
        <span className="font-semibold text-ink">Sample data.</span> The real 2026 Round 10 replay: Tuesday predictions and
        the actual results. Tippers, tips and the ladder are made up.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {[...WEEK, ...OTHER].map((w) => (
          <Link key={w.state} href={href(w.state, signedIn)} className="pill" aria-current={state === w.state ? "page" : undefined}>
            {w.label}
          </Link>
        ))}
        <Link href={href(state, !signedIn)} className="pill">
          {signedIn ? "View signed out" : "View signed in"}
        </Link>
      </div>
    </aside>
  );
}
