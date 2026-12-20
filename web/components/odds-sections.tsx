import Link from "next/link";
import type { ReactNode } from "react";
import { Check, X } from "lucide-react";
import { SERIES, STAKE_SHARE, valueUnderdog } from "@/lib/odds";
import { team, type TeamName } from "@/lib/teams";
import type { Edge, OddsGame } from "@/lib/types";
import { LocalTime } from "./local-time";
import { TeamBadge } from "./team-badge";

/** Gaps this big between the Model and the opening price get called out. */
export const BIG_GAP = 10;

const pct = (p: number) => Math.round(p * 100);

/** "MAN 64%": the team a home-win chance backs, and its chance. */
function backs(g: OddsGame, homeProb: number) {
  const home = homeProb >= 0.5;
  return { team: home ? g.home : g.away, pct: pct(home ? homeProb : 1 - homeProb) };
}

/** "MAN −1.5": the handicap on whichever team is giving start. */
function lineText(g: OddsGame, homeLine: number) {
  if (homeLine === 0) return "Level";
  const fav = homeLine < 0 ? g.home : g.away;
  return `${team(fav).code} −${Math.abs(homeLine)}`;
}

/** Points between the Model and the opening price, on the Model's side. */
export function gapOf(g: OddsGame) {
  return g.openHomeProb == null ? null : Math.abs(pct(g.modelHomeProb) - pct(g.openHomeProb));
}

/**
 * One bar, home end on the left. Each estimate sits toward the
 * team it backs (further left = more likely a home win), so a disagreement is a
 * distance and the market's move from opening to closing is an arrow.
 */
function MarketTrack({ g, graded }: { g: OddsGame; graded: boolean }) {
  const at = (homeProb: number) => `${(1 - homeProb) * 100}%`;
  const open = g.openHomeProb;
  const close = graded ? g.closeHomeProb : null;
  const [x0, x1] = open != null && close != null ? [(1 - open) * 100, (1 - close) * 100] : [0, 0];
  const moved = Math.abs(x1 - x0) >= 1;
  const label = [
    `Model ${backs(g, g.modelHomeProb).team} ${backs(g, g.modelHomeProb).pct}%`,
    open != null && `opening price ${backs(g, open).team} ${backs(g, open).pct}%`,
    close != null && `closing ${backs(g, close).team} ${backs(g, close).pct}%`,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <div role="img" aria-label={label} className="relative mt-3 h-9">
      {/* The Model's lane, above the bar, so it never covers a price. */}
      <span
        className="absolute top-0.5 size-3 -translate-x-1/2 rotate-45 rounded-[2px]"
        style={{ left: at(g.modelHomeProb), backgroundColor: SERIES.model.colour }}
      />
      <span className="absolute top-3 h-2.5 w-px -translate-x-1/2" style={{ left: at(g.modelHomeProb), backgroundColor: SERIES.model.colour }} />
      {/* The bar, with a halfway line; the prices sit on it. */}
      <div className="absolute inset-x-0 bottom-1.5 h-3 rounded-full bg-paper-3" />
      <div className="absolute bottom-0 left-1/2 h-6 w-0.5 -translate-x-1/2 rounded-full bg-muted" />
      {/* The market's move, opening to closing, with an arrowhead at the closing end. */}
      {moved && (
        <>
          <div
            className="absolute bottom-[11px] h-0.5"
            style={{ left: `${Math.min(x0, x1)}%`, width: `${Math.abs(x1 - x0)}%`, backgroundColor: SERIES.market.colour }}
          />
          <span
            className="absolute bottom-[7px] size-0 -translate-x-1/2 border-y-[5px] border-y-transparent"
            style={{
              left: `calc(${x1}% ${x1 > x0 ? "-" : "+"} 10px)`,
              [x1 > x0 ? "borderLeft" : "borderRight"]: `7px solid ${SERIES.market.colour}`,
            }}
          />
        </>
      )}
      {close != null && (
        <span
          className="absolute bottom-[5px] size-3.5 -translate-x-1/2 rounded-full bg-paper"
          style={{ left: at(close), boxShadow: `inset 0 0 0 2px ${SERIES.market.colour}` }}
        />
      )}
      {open != null && (
        <span
          className="absolute bottom-[5px] size-3.5 -translate-x-1/2 rounded-full ring-2 ring-paper"
          style={{ left: at(open), backgroundColor: SERIES.market.colour }}
        />
      )}
    </div>
  );
}

export function TrackKey({ graded }: { graded: boolean }) {
  return (
    <>
      <ul className="support flex flex-wrap gap-x-4 gap-y-1">
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rotate-45 rounded-[2px]" style={{ backgroundColor: SERIES.model.colour }} aria-hidden />
          The Model
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded-full" style={{ backgroundColor: SERIES.market.colour }} aria-hidden />
          Opening price
        </li>
        {graded && (
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded-full" style={{ boxShadow: `inset 0 0 0 2px ${SERIES.market.colour}` }} aria-hidden />
            Closing price
          </li>
        )}
      </ul>
      <p className="caption mt-1">
        Each sits toward the team it backs{graded && <>, and the arrow is the market&rsquo;s move</>}.
      </p>
    </>
  );
}

/** Winners tipped by the Model, the bookies' favourite and Elo, each with its line from the charts. */
export function RightTips({ figures, games }: { figures: [keyof typeof SERIES, number][]; games: number }) {
  return (
    <dl className="trio mt-6 items-end md:max-w-[34rem]">
      {figures.map(([k, n]) => (
        <div key={k}>
          <dt>
            <span className="mb-1.5 block h-1 w-6 rounded-full" style={{ backgroundColor: SERIES[k].colour }} aria-hidden />
            {SERIES[k].label}
          </dt>
          <dd>
            {n}
            <span className="caption mt-1 block font-medium tracking-normal">
              of {games}, {Math.round((n / games) * 100)}%
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** One estimate: who it backs and by how much, and once the game's graded, whether that team won. */
function Figure({
  label, g, homeProb, pending, correct,
}: { label: string; g: OddsGame; homeProb: number | null; pending?: string; correct?: boolean }) {
  const b = homeProb != null ? backs(g, homeProb) : null;
  return (
    <div className="min-w-0">
      <dt className="caption">{label}</dt>
      {b ? (
        <dd className="mt-0.5 leading-tight">
          <span className="block text-[1.2rem] font-semibold">{b.pct}%</span>
          <span className="flex items-center gap-1 text-[0.9375rem] text-ink-2">
            {team(b.team).code}
            {correct === true && <Check className="size-4 text-mint-deep" strokeWidth={3} aria-label="backed the winner" />}
            {correct === false && <X className="size-4 text-miss" strokeWidth={3} aria-label="backed the loser" />}
          </span>
        </dd>
      ) : (
        <dd className="mt-1 text-[0.9375rem] leading-tight text-muted">{pending ?? "No price"}</dd>
      )}
    </div>
  );
}

/** The game, linked to its page, with its kickoff or its score underneath. */
function GameLink({ matchId, home, away, children }: { matchId: string; home: TeamName; away: TeamName; children: ReactNode }) {
  return (
    <Link href={`/match/${matchId}`} className="group flex min-h-11 items-center gap-3">
      <TeamBadge name={home} size="sm" />
      <span className="min-w-0 flex-1 text-center leading-tight">
        <span className="block font-semibold group-hover:underline">
          {home} v {away}
        </span>
        <span className="support">{children}</span>
      </span>
      <TeamBadge name={away} size="sm" />
    </Link>
  );
}

export function OddsGameRow({ g, graded }: { g: OddsGame; graded: boolean }) {
  const gap = gapOf(g);
  const split = g.openHomeProb != null && g.modelHomeProb >= 0.5 !== g.openHomeProb >= 0.5;
  const winner: TeamName | null = graded ? (g.homeScore === g.awayScore ? null : g.homeScore > g.awayScore ? g.home : g.away) : null;
  const right = (p: number | null) => (winner && p != null ? backs(g, p).team === winner : undefined);
  const model = backs(g, g.modelHomeProb);

  return (
    <li className="py-5">
      <GameLink matchId={g.matchId} home={g.home} away={g.away}>
        {graded ? `Full time, ${g.homeScore} to ${g.awayScore}` : <LocalTime iso={g.kickoff} />}
      </GameLink>

      <MarketTrack g={g} graded={graded} />

      <dl className="mt-3 grid grid-cols-4 gap-2">
        <Figure label="Model" g={g} homeProb={g.modelHomeProb} correct={right(g.modelHomeProb)} />
        <Figure label="Opening" g={g} homeProb={g.openHomeProb} correct={right(g.openHomeProb)} />
        <Figure label="Closing" g={g} homeProb={graded ? g.closeHomeProb : null} pending={graded ? "No price" : "At kickoff"} />
        <div className="min-w-0">
          <dt className="caption">Gap</dt>
          {gap != null ? (
            <dd className="mt-0.5 leading-tight">
              <span className={`block text-[1.2rem] font-semibold ${gap >= BIG_GAP ? "" : "text-muted"}`}>{gap}%</span>
              {split && <span className="text-[0.9375rem] text-ink-2">Split</span>}
            </dd>
          ) : (
            <dd className="mt-1 text-[0.9375rem] text-muted">None</dd>
          )}
        </div>
      </dl>

      <dl className="support mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-muted">Margin</dt>
        <dd>
          {[
            g.modelMargin != null && `Model ${team(model.team).code} by ${Math.max(1, Math.round(Math.abs(g.modelMargin)))}`,
            g.openLine != null && `line ${lineText(g, g.openLine)}`,
            graded && g.closeLine != null && g.closeLine !== g.openLine && `closed ${lineText(g, g.closeLine)}`,
          ]
            .filter(Boolean)
            .join(", ") || "Not priced"}
        </dd>
        <dt className="text-muted">Total</dt>
        <dd>
          {[
            g.modelTotal != null && `Model ${Math.round(g.modelTotal)}`,
            g.openTotal != null && `bookies ${g.openTotal}`,
            graded && g.closeTotal != null && g.closeTotal !== g.openTotal && `closed ${g.closeTotal}`,
            graded && `actual ${g.homeScore + g.awayScore}`,
          ]
            .filter(Boolean)
            .join(", ") || "Not priced"}
        </dd>
      </dl>
    </li>
  );
}

/* ---------- Coming games: fair odds against Betr's price (live only) ---------- */

const odds = (x: number) => x.toFixed(2);
const signedPct = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(Math.round(x * 100))}%`;

/** One side of a coming game: the Model's fair odds, Betr's price, and the edge between them. */
function EdgeSide({ e, side }: { e: Edge; side: "home" | "away" }) {
  const name = side === "home" ? e.home : e.away;
  const fair = side === "home" ? e.fairHome : e.fairAway;
  const price = side === "home" ? e.homeOdds : e.awayOdds;
  const edge = side === "home" ? e.homeEdge : e.awayEdge;
  const bet = e.bet?.side === side;
  return (
    <div className="min-w-0">
      <p className="font-semibold">
        {name}
        {/* Blank on the other side, so the two sides' figures stay level. */}
        {e.bet && <span className="caption block min-h-[1.3em] font-medium text-ink">{bet && "Paper bet"}</span>}
      </p>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
        <dt className="support">Fair</dt>
        <dd className="text-right">{odds(fair)}</dd>
        <dt className="support">Betr</dt>
        <dd className="text-right">{price == null ? "No price" : odds(price)}</dd>
        <dt className="support">Edge</dt>
        <dd className={`text-right ${bet ? "font-semibold" : ""}`}>{edge == null ? "None" : signedPct(edge)}</dd>
      </dl>
    </div>
  );
}

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;

const Tag = ({ children }: { children: ReactNode }) => (
  <span className="mr-2 inline-block rounded-tile bg-paper-3 px-2 py-0.5 text-[0.875rem] font-semibold">{children}</span>
);

/** `rank`: this game's paper bet among the coming bets, biggest edge first (lib/odds.ts rankedBets). */
export function EdgeRow({ e, rank }: { e: Edge; rank?: { n: number; of: number } }) {
  const dog = valueUnderdog(e);
  const best = rank?.n === 1;
  return (
    <li className="py-5">
      <GameLink matchId={e.matchId} home={e.home} away={e.away}>
        <LocalTime iso={e.kickoff} />
      </GameLink>
      {e.priceAt == null ? (
        // Unpriced: just the fair odds, rather than a grid of gaps.
        <p className="mt-3">
          Fair odds {team(e.home).code} {odds(e.fairHome)}, {team(e.away).code} {odds(e.fairAway)}.{" "}
          <span className="text-muted">No Betr price yet.</span>
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-8">
          <EdgeSide e={e} side="home" />
          <EdgeSide e={e} side="away" />
        </div>
      )}
      {e.priceAt != null && (
        <p className="mt-3">
          {best && <Tag>Best bet</Tag>}
          {dog ? (
            <>
              <Tag>Value underdog</Tag>
              Tip <span className="font-semibold">{dog.tip.team}</span> ({pct(dog.tip.prob)}%), but back{" "}
              <span className="font-semibold">{dog.team}</span> at {odds(dog.price)}: the Model gives them {pct(dog.prob)}%, a fair price of{" "}
              {odds(dog.fair)}, so {signedPct(dog.edge)} edge.
            </>
          ) : e.bet ? (
            <>
              Paper bet: <span className="font-semibold">{e.bet.team}</span> at{" "}
              {odds((e.bet.side === "home" ? e.homeOdds : e.awayOdds)!)}, {signedPct(e.bet.edge)} edge.
            </>
          ) : (
            <span className="text-muted">No paper bet: neither side is 2% better than the price.</span>
          )}
          {e.bet && rank && (
            <span className="support mt-1 block">
              {best ? "Biggest edge" : `${ordinal(rank.n)} biggest edge`} of {rank.of} bets. Stake: {STAKE_SHARE * 100}% of your bankroll.
            </span>
          )}
        </p>
      )}
    </li>
  );
}
