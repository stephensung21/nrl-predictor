import { Spot } from "./art/spot";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { emptyCopy, modelRoundLine, noPerfectLine, roastLine, roundWinnerLine } from "@/lib/copy";
import { ordinal, type Game, type RoundView } from "@/lib/round";
import type { ModelRecord } from "@/lib/types";
import { team } from "@/lib/teams";
import { LocalTime } from "./local-time";
import { PitchBar } from "./pitch-bar";
import { Scoreboard } from "./scoreboard";
import { ModelBadge } from "./team-badge";

/* ---------- Round heading ---------- */

export type RoundLink = { href: string; round: number; title?: string };

export function StepLink({ to, dir }: { to?: RoundLink; dir: "prev" | "next" }) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  if (!to) return <span className="grid size-11 place-items-center text-muted opacity-40" aria-hidden><Icon className="size-5" /></span>;
  return (
    <Link href={to.href} aria-label={to.title ?? `Round ${to.round}`} className="pill size-11 justify-center p-0">
      <Icon className="size-5" aria-hidden />
    </Link>
  );
}

export function RoundHeading({ view, title, prev, next }: { view: RoundView; title?: string; prev?: RoundLink; next?: RoundLink }) {
  const stepper = prev !== undefined || next !== undefined;
  return (
    <div className="flex items-start justify-between gap-3 pt-4">
      <div className="min-w-0">
        <h1 className="headline">{title ?? view.title}</h1>
        <p className="mt-1 text-balance text-ink-2">
          <LocalTime iso={view.firstKickoff} format="day" />
          {/* A one-game round (the Grand Final) has one date. */}
          {view.games.length > 1 && (
            <>
              {" "}to <LocalTime iso={view.lastKickoff} format="day" />
            </>
          )}
          , {view.games.length} game{view.games.length === 1 ? "" : "s"}
        </p>
      </div>
      {stepper && (
        <nav aria-label="Rounds" className="flex gap-2">
          <StepLink to={prev} dir="prev" />
          <StepLink to={next} dir="next" />
        </nav>
      )}
    </div>
  );
}

/* ---------- Featured (margin) game ---------- */

/** The round's margin game, large. Shown to visitors who aren't signed in, so there's no tip on it. */
export function FeaturedGame({ game }: { game: Game }) {
  const { match, prediction } = game;
  const final = game.status === "final";
  const upcoming = game.status === "upcoming";
  const tip = team(game.modelTip);
  const homePct = Math.round(prediction.homeWinProb * 100);
  const when = { live: "Live now", awaiting: "Full time", final: "Full time", postponed: "Postponed" };

  return (
    <section aria-label="Margin game" className="mt-6">
      <Link href={`/match/${match.id}`} className="panel block px-5 pt-5 pb-5 hover:bg-paper-2 active:bg-paper-3">
        <p className="support">
          <span className="font-semibold text-ink">Margin game</span>{" "}
          {upcoming ? <LocalTime iso={match.kickoff} /> : when[game.status as keyof typeof when]}, {match.venue}
        </p>
        <h2 className="title mt-2">
          {final ? (game.winners!.length === 2 ? "Draw" : `${game.winners![0]} won`) : `${tip.name} by ${game.callMargin}`}
        </h2>
        {!upcoming && (
          <p className="support mt-1 flex items-center gap-1">
            {final && (game.modelCorrect ? <Check className="size-4 text-mint-deep" strokeWidth={3} aria-label="Right:" /> : <X className="size-4 text-miss" strokeWidth={3} aria-label="Wrong:" />)}
            The Model {final ? "said" : "says"} {tip.name} by {game.callMargin}
          </p>
        )}
        <p className="support mt-1">Tippers pick the margin in this one, as well as the winner.</p>

        <div className="mt-5">
          <Scoreboard game={game} />
        </div>

        <div className="mt-5">
          <PitchBar
            home={match.home}
            away={match.away}
            homeProb={prediction.homeWinProb}
            size="lg"
            label={`Model: ${match.home} ${homePct}% to win, ${match.away} ${100 - homePct}%`}
          />
          <div className="mt-1 flex items-baseline justify-between" aria-hidden>
            <span className={`font-semibold ${homePct >= 50 ? "" : "text-muted"}`}>{homePct}%</span>
            <span className="caption">win chance</span>
            <span className={`font-semibold ${homePct < 50 ? "" : "text-muted"}`}>{100 - homePct}%</span>
          </div>
        </div>
      </Link>
    </section>
  );
}

/* ---------- The Model's season record ---------- */

export function ModelRecordStrip({ record }: { record: ModelRecord }) {
  const pct = (n: number) => `${Math.round((n / record.games) * 100)}%`;
  return (
    <section aria-labelledby="record" className="inkband mt-10">
      <h2 id="record" className="title">
        The Model&rsquo;s record
      </h2>
      <p className="mt-2">
        {record.correct} of {record.games} tips right in the {record.label}. The bookies&rsquo; favourite got {record.favouriteCorrect}.
      </p>
      <dl className="trio mt-5 mb-3">
        <div>
          <dt>The Model</dt>
          <dd>{pct(record.correct)}</dd>
        </div>
        <div>
          <dt>Bookies&rsquo; favourite</dt>
          <dd>{pct(record.favouriteCorrect)}</dd>
        </div>
        <div>
          <dt>Margin miss, points a game</dt>
          <dd>{record.marginError.toFixed(1)}</dd>
        </div>
      </dl>
      <Link href="/model" className="link link-row">
        The Model&rsquo;s season so far
      </Link>
    </section>
  );
}

/* ---------- Recap ---------- */

/** A tipper's round, one mark a game: filled for right, a ring for wrong. */
function Lamps({ results, chase }: { results: boolean[]; chase: boolean }) {
  return (
    <span className={`flex gap-[3px] ${chase ? "lamp-chase" : ""}`} aria-hidden>
      {results.map((r, i) => (
        <span
          key={i}
          style={{ ["--i" as string]: i }}
          className={`size-[11px] rounded-full ${r ? "bg-mint-deep" : "ring-[1.5px] ring-muted ring-inset"}`}
        />
      ))}
    </span>
  );
}

export function RecapPanel({
  view,
  signedIn,
  youId,
  tipsBy,
  nextRound,
  heading = true,
  limit,
  children,
}: {
  view: RoundView;
  signedIn: boolean;
  /** The signed-in tipper, highlighted in the round's scores. */
  youId?: string;
  tipsBy: (tipperId: string) => (string | undefined)[];
  nextRound?: { round: number; predictionsDue: string };
  /** The round page draws its own heading with round steppers. */
  heading?: boolean;
  /** Show only this many of the round's scores (you and the Model always show), with a link to the rest. */
  limit?: number;
  /** Your own round, under your score. */
  children?: React.ReactNode;
}) {
  const n = view.games.length;
  const modelScore = view.games.filter((g) => g.modelCorrect).length;
  const scores = view.ladder
    .map((s) => ({ s, score: s.roundCorrect }))
    .sort((a, b) => b.score - a.score || a.s.position - b.s.position);
  const humans = scores.filter((x) => !x.s.tipper.isModel);
  const lowest = humans.at(-1)!;
  const best = humans[0].score;
  const winners = humans.filter((x) => x.score === best).map((x) => x.s.tipper.name);
  const you = humans.find((x) => x.s.tipper.id === youId);
  const shown = limit == null ? scores : scores.filter((x) => x === you || x.s.tipper.isModel || humans.indexOf(x) < limit);
  // What tipping every home team would have scored, so the roast never lies.
  const homeTeamScore = view.games.filter((g) => g.winners?.includes(g.match.home)).length;
  /** This round's placing among the tippers (the Model isn't ranked); "=" marks a tie. */
  const tied = (score: number) => humans.filter((x) => x.score === score).length > 1;
  const place = (score: number) => ordinal(1 + humans.filter((x) => x.score > score).length);

  return (
    <section aria-label={`${view.title} recap`}>
      {heading && (
        <div className="pt-4">
          <h1 className="headline">{view.title} wrap</h1>
          <p className="mt-1 text-ink-2">All {n} games graded</p>
        </div>
      )}

      <div className={heading ? "mt-6" : "mt-6 lg:mt-0"}>
        {signedIn ? (
          <>
            {/* A field of one has nobody to beat or to roast. */}
            <h2 className="title">{humans.length > 1 ? roundWinnerLine(winners, best, n) : `${winners[0]} got ${best} of ${n}.`}</h2>
            <p className="mt-2">
              {modelRoundLine(modelScore, n, { name: lowest.s.tipper.name, score: lowest.score })}
              {best < n && ` ${noPerfectLine(view.round)}`}
            </p>
            {humans.length > 1 && <p className="support mt-1">{roastLine(lowest.s.tipper.name, lowest.score, homeTeamScore, view.round)}</p>}
            {children && (
              <div className="mt-6">
                {you && (
                  <p className="mb-3 font-semibold">
                    You got {you.score} of {n}
                    {humans.length > 1 && `, ${tied(you.score) ? "equal " : ""}${place(you.score)} for the round`}.
                  </p>
                )}
                {children}
              </div>
            )}
          </>
        ) : (
          <p className="title-s leading-[1.15] font-semibold tracking-[-0.03em]">
            The Model went {modelScore}/{n}.
          </p>
        )}
      </div>

      {signedIn && (
        <ol className="rows mt-3">
          {shown.map(({ s, score }) => {
            const you = s.tipper.id === youId;
            const results = view.games.map((g, i) => {
              const t = tipsBy(s.tipper.id)[i];
              return !!t && g.winners!.includes(t as never);
            });
            return (
              <li key={s.tipper.id}>
                <span className="w-[46px] shrink-0">{s.tipper.isModel ? <ModelBadge size="sm" /> : <span className="rank">{`${tied(score) ? "=" : ""}${place(score)}`}</span>}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {s.tipper.isModel ? "The Model" : you ? <mark>{s.tipper.name}</mark> : s.tipper.name}
                  {you && <span className="caption"> you</span>}
                </span>
                <Lamps results={results} chase={score === n} />
                <span className="figure w-12 text-right">
                  {score}
                  <span className="caption">/{n}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {shown.length < scores.length && (
        <Link href={`/round/${view.season}/${view.round}`} className="link link-row">
          All {humans.length} scores
        </Link>
      )}

      {nextRound && (
        <p className="support mt-4">
          Round {nextRound.round} predictions land <LocalTime iso={nextRound.predictionsDue} format="day" />, about{" "}
          <LocalTime iso={nextRound.predictionsDue} format="time" />.
        </p>
      )}
    </section>
  );
}

/* ---------- Empty and error states ---------- */

/** `lastRound`: in the off-season, the finished season's last round, to look back from. */
export function EmptyState({ kind, lastRound }: { kind: "pending" | "offseason"; lastRound?: { season: number; round: number } }) {
  const c = emptyCopy[kind];
  return (
    <section className="pt-10">
      <Spot name={kind === "pending" ? "team-sheet" : "empty-pitch"} className="mb-6" />
      <h1 className="headline">{c.title}</h1>
      <p className="mt-3 max-w-[45ch] text-ink-2">{c.body}</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        {lastRound && (
          <Link href={`/round/${lastRound.season}/${lastRound.round}`} className="key">
            Look back at {lastRound.season}&rsquo;s rounds
          </Link>
        )}
        <Link href="/teams" className="link link-row">
          {lastRound ? "Or the Elo ratings" : "Look at the Elo ratings instead"}
        </Link>
      </div>
    </section>
  );
}
