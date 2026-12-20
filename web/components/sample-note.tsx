import Link from "next/link";

/** Says plainly that a page runs on sample data, with optional links between sample states. */
export function SampleNote({ children, states }: { children: React.ReactNode; states?: { href: string; label: string; on: boolean }[] }) {
  return (
    <aside aria-label="Sample data" className="mt-10">
      <p className="caption max-w-[56ch]">
        <span className="font-semibold text-ink">Sample data.</span> {children}
      </p>
      {states && (
        <div className="mt-3 flex flex-wrap gap-2">
          {states.map((s) => (
            <Link key={s.href} href={s.href} aria-current={s.on ? "page" : undefined} className="pill">
              {s.label}
            </Link>
          ))}
        </div>
      )}
    </aside>
  );
}
