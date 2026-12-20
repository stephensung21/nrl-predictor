// Loading skeletons for app/**/loading.tsx (docs/PLAN_PERF.md, Phase 1). Next.js shows one the moment a
// link is tapped, while the server renders the page, so a tap always answers at once instead of
// leaving the old page on screen. Each is the page's own frame in placeholder blocks: the heading and
// its line of facts, a panel, ruled rows, blank team keys. Static, with no shimmer: DESIGN.md keeps
// motion for things you press. `data-loading` marks it for web/scripts/perf.mjs.

function Block({ className }: { className: string }) {
  return <span aria-hidden className={`block rounded-tile bg-paper-3 ${className}`} />;
}

function Frame({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <main data-loading aria-busy="true">
      <p role="status" className="sr-only">
        Loading {label}
      </p>
      {children}
    </main>
  );
}

/** The page heading and its meta line (RoundHeading's spacing). */
function Heading({ wide = false }: { wide?: boolean }) {
  return (
    <div className="pt-4 pb-6">
      <Block className={`h-[35px] ${wide ? "w-56" : "w-40"}`} />
      <Block className="mt-2 h-4 w-48" />
    </div>
  );
}

/** The empty pitch: what a win-chance bar is before its fills. */
function Pitch({ lg = false }: { lg?: boolean }) {
  return <span aria-hidden className={`block rounded-full bg-paper-3 ${lg ? "h-4" : "h-2.5"}`} />;
}

/** Ruled rows of two lines; `pitch` adds a win-chance bar to each (game rows). */
function Rows({ count, pitch = false }: { count: number; pitch?: boolean }) {
  return (
    <ul aria-hidden className="divide-y divide-rule">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="py-3.5">
          <Block className={`h-4 ${i % 3 === 1 ? "w-3/5" : i % 3 === 2 ? "w-2/3" : "w-1/2"}`} />
          <Block className="mt-2 h-3 w-1/3" />
          {pitch && (
            <div className="mt-3">
              <Pitch />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** The panel (the margin game's, the match page's). */
function Board({ tall = false }: { tall?: boolean }) {
  return (
    <div aria-hidden className="panel px-5 py-5">
      <Block className="h-[13px] w-2/5" />
      <Block className="mt-3 h-[30px] w-3/5" />
      {tall && <Block className="mt-3 h-4 w-4/5" />}
      <div className="mt-4">
        <Pitch lg />
      </div>
    </div>
  );
}

/** A wide screen's two columns; on a phone, one under the other. */
function Split({ children, side }: { children: React.ReactNode; side: React.ReactNode }) {
  return (
    <div className="split">
      <div>{children}</div>
      <div className="max-lg:hidden">{side}</div>
    </div>
  );
}

/** Any page: a heading and rows. The site-wide fallback (app/loading.tsx). */
export function PageSkeleton() {
  return (
    <Frame label="the page">
      <Heading />
      <Split side={<Rows count={4} />}>
        <Rows count={6} />
      </Split>
    </Frame>
  );
}

/** A round: heading, the margin game's board, the other games (the home and round pages). */
export function RoundSkeleton() {
  return (
    <Frame label="the round">
      <Heading wide />
      <Split side={<Rows count={5} />}>
        <Board />
        <div className="mt-2">
          <Rows count={6} pitch />
        </div>
      </Split>
    </Frame>
  );
}

/** One game: the board, then its panels. */
export function MatchSkeleton() {
  return (
    <Frame label="the game">
      <Heading />
      <Split side={<Rows count={4} pitch />}>
        <Board tall />
        <div className="mt-6">
          <Rows count={4} />
        </div>
      </Split>
    </Frame>
  );
}

/** The tipping page: each game's line and its two tip buttons. */
export function TipsSkeleton() {
  return (
    <Frame label="your tips">
      <Heading wide />
      <div className="split">
        <div className="lg:col-start-2 lg:row-start-1">
          <div aria-hidden className="panel h-[130px]" />
        </div>
        <div className="lg:col-start-1 lg:row-start-1">
          <ul aria-hidden className="mt-10 grid gap-x-10 gap-y-6 xl:grid-cols-2">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i}>
                <Block className="h-4 w-1/2" />
                <div className="duel mt-2">
                  <span className="panel block min-h-16 rounded-stock" />
                  <span className="panel block min-h-16 rounded-stock" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Frame>
  );
}

/** The ladder: heading, your three figures, the table. */
export function LadderSkeleton() {
  return (
    <Frame label="the ladder">
      <Heading />
      <div aria-hidden className="trio max-w-[34rem]">
        {[0, 1, 2].map((i) => (
          <Block key={i} className="h-14" />
        ))}
      </div>
      <Split side={<Rows count={3} />}>
        <div className="mt-8">
          <Rows count={6} />
        </div>
      </Split>
    </Frame>
  );
}

/** A data page: heading, a chart, rows (Elo, Model vs market, the Model). */
export function ChartSkeleton() {
  return (
    <Frame label="the page">
      <Heading wide />
      <div aria-hidden className="panel h-[200px] lg:h-[280px]" />
      <div className="mt-4">
        <Rows count={5} />
      </div>
    </Frame>
  );
}
