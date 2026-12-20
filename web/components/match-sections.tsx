import Link from "next/link";
import type { ReactNode } from "react";
import { Check, ChevronLeft, Cloud, CloudRain, House, Wind, X } from "lucide-react";
import { driverView, type DriverRow } from "@/lib/drivers";
import { lineColours, type MatchElo } from "@/lib/elo";
import { oddsMove } from "@/lib/odds-history";
import { ordinal, roundName, type Game } from "@/lib/round";
import type { TeamTips, Verdict, Voice } from "@/lib/match";
import type { Preview } from "@/lib/source";
import type { Drivers, ListedPlayer, Match, MatchDetail, OddsHistory } from "@/lib/types";
import { weatherFlag, weatherParts } from "@/lib/weather";
import { team, type TeamName } from "@/lib/teams";
import { EloMatchChart } from "./elo-charts";
import { LocalTime } from "./local-time";
import { OddsChart } from "./odds-chart";
import { PitchBar } from "./pitch-bar";
import { Scoreboard } from "./scoreboard";
import { ModelBadge, TeamBadge } from "./team-badge";

/* ---------- Heading: back link, the line on the game, the score ---------- */

/** Keeps team names whole ("Sea Eagles", "Wests Tigers") when a sentence wraps. */
function Unbroken({ text, teams }: { text: string; teams: TeamName[] }) {
  const parts = text.split(new RegExp(`(${teams.join("|")})`));
  return parts.map((p, i) => (teams.includes(p as TeamName) ? <span key={i} className="whitespace-nowrap">{p}</span> : p));
}

export function MatchHeading({ game, verdict, voices }: { game: Game; verdict: Verdict; voices: Voice[] }) {
  const { match, prediction } = game;
  const teams = [match.home, match.away];
  const isFinal = game.status === "final";
  const market = voices.find((v) => v.id === "market");
  const call = `The Model ${isFinal ? "said" : "says"} ${team(game.modelTip).name} by ${game.callMargin}`;
  const line = (
    <>
      <Unbroken text={verdict.lead} teams={teams} />{" "}
      {verdict.dissent && <span className="text-muted"><Unbroken text={verdict.dissent} teams={teams} /></span>}
    </>
  );

  return (
    <div className="pt-2">
      <Link href={`/round/${match.season}/${match.round}`} className="link link-row -ml-1 gap-1">
        <ChevronLeft className="size-5" aria-hidden />
        {roundName(match.round, match.roundTitle)}
      </Link>

      <h1 className="headline mt-1">
        {!isFinal ? line : game.winners!.length === 2 ? "Draw" : `${game.winners![0]} won`}
      </h1>
      <p className="support mt-2 flex min-h-[30px] flex-wrap items-center gap-x-2">
        {game.status === "live" ? (
          <span className="tile tile-live">Live</span>
        ) : (
          <span className="font-semibold text-ink">
            {game.status === "upcoming" ? <LocalTime iso={match.kickoff} /> : game.status === "postponed" ? "Postponed" : "Full time"}
          </span>
        )}
        {match.venue}
      </p>

      <div className="mt-5">
        <Scoreboard game={game} />
      </div>
      <p className="mt-5">
        {isFinal && <span className="font-semibold">{line} </span>}
        {isFinal ? `${call}, ${prediction.homePred} to ${prediction.awayPred}.` : `${call}.`}
        {/* Say the bookies' number outright: "18 points apart" reads like a score margin. */}
        {!isFinal && verdict.gap != null && market && (
          <> The bookies give the {team(game.modelTip).name} {Math.round((game.modelTip === match.home ? market.homeProb : 1 - market.homeProb) * 100)}%.</>
        )}
      </p>
    </div>
  );
}

/* ---------- Weather (live data only) ---------- */

/** The game's weather: the latest forecast before kickoff, what it was afterwards. Open-Meteo is CC BY 4.0, so it's credited here. */
export function WeatherLine({ match }: { match: Match }) {
  const w = match.weather;
  if (!w) return null;
  const flag = weatherFlag(w);
  const Icon = w.roofed ? House : flag?.kind === "rain" ? CloudRain : flag?.kind === "wind" ? Wind : Cloud;
  return (
    <div className="mt-4 flex gap-3">
      <Icon className="mt-0.5 size-5 shrink-0 text-muted" aria-hidden />
      <div>
        <p className="support">
          <span className="font-semibold text-ink">{w.kind === "forecast" ? "Forecast" : "On the day"}:</span> {weatherParts(w).join(". ")}.
        </p>
        <p className="caption">
          {w.kind === "forecast" && !w.roofed && (
            <>
              As of <LocalTime iso={w.fetchedAt} />, from{" "}
            </>
          )}
          <a href="https://open-meteo.com/" className="link link-row whitespace-nowrap">
            Open-Meteo
          </a>
        </p>
      </div>
    </div>
  );
}

/* ---------- The voices, one win chance bar each ---------- */

/** A tick or a cross once the game is graded. */
function Graded({ correct }: { correct?: boolean }) {
  if (correct == null) return null;
  return correct ? (
    <Check className="size-4 shrink-0 text-mint-deep" strokeWidth={3} aria-label="Right" />
  ) : (
    <X className="size-4 shrink-0 text-miss" strokeWidth={3} aria-label="Wrong" />
  );
}

export function VoiceList({ game, voices }: { game: Game; voices: Voice[] }) {
  const { home, away } = game.match;
  const noOdds = !voices.some((v) => v.id === "market");
  return (
    <section aria-labelledby="chances" className="mt-10">
      <h2 id="chances" className="title">
        Win chances
      </h2>
      <ul className="mt-2 divide-y divide-rule">
        {voices.map((v) => {
          const model = v.id === "model";
          return (
            <li key={v.id} className="py-3">
              <div className="flex min-h-[30px] items-center justify-between gap-3">
                <span className={`flex items-center gap-2 ${model ? "font-semibold" : ""}`}>
                  {model && <ModelBadge size="sm" />}
                  {v.label}
                  <Graded correct={v.correct} />
                </span>
                <span className="flex items-baseline gap-2">
                  <span className="caption">{team(v.backs).code}</span>
                  <span className={model ? "figure" : "font-semibold"}>{Math.round(v.prob * 100)}%</span>
                </span>
              </div>
              <div className="mt-1">
                <PitchBar
                  home={home}
                  away={away}
                  homeProb={v.homeProb}
                  size={model ? "lg" : "sm"}
                  label={`${v.label}: ${v.backs} ${Math.round(v.prob * 100)}% to win`}
                />
              </div>
            </li>
          );
        })}
      </ul>
      {noOdds && <p className="caption mt-1">No odds yet, so the Model is running without them.</p>}
    </section>
  );
}

/* ---------- Your tip, then everyone's once it's locked ---------- */

/** Still to tip: the page's pear sheet. Once it's tipped, your tip and a way back to change it. */
export function TipSheet({ game }: { game: Game }) {
  if (game.status !== "upcoming") return null;
  if (!game.yourTip)
    return (
      <section aria-labelledby="tip" className="sheet mt-8">
        <div className="sheet-in">
          <h2 id="tip">Who wins?</h2>
          <p className="mt-2 mb-5">
            Locks at kickoff, <LocalTime iso={game.match.kickoff} />.
          </p>
          <Link href="/tipping" className="key key-press">
            Tip this game
          </Link>
        </div>
      </section>
    );
  return (
    <div className="mt-6 flex items-center justify-between gap-3">
      <p className="flex min-w-0 items-center gap-3">
        <TeamBadge name={game.yourTip} size="sm" />
        <span>
          Your tip: <span className="font-semibold">{game.yourTip}</span>
        </span>
      </p>
      <Link href="/tipping" className="key">
        Change tip
      </Link>
    </div>
  );
}

export function TipLine({ game, sides }: { game: Game; sides: TeamTips[] | null }) {
  if (game.status === "upcoming" || (!game.yourTip && !sides)) return null;
  const graded = game.yourCorrect;
  const all = sides?.reduce((n, s) => n + s.tippers.length, 0) ?? 0;
  return (
    <section aria-labelledby="comp-tips" className="mt-10">
      <h2 id="comp-tips" className="title">
        {sides ? "How the comp tipped" : "Your tip"}
      </h2>
      <p className="mt-2 flex flex-wrap items-center gap-x-2">
        {game.yourTip ? `You tipped the ${game.yourTip}.` : "You didn’t tip this one."}
        {graded != null && (
          <span className={`flex items-center gap-1 font-semibold ${graded ? "text-mint-deep" : "text-miss"}`}>
            {graded ? <Check className="size-4" strokeWidth={3} aria-hidden /> : <X className="size-4" strokeWidth={3} aria-hidden />}
            {graded ? "Right" : "Wrong"}
          </span>
        )}
      </p>
      {sides && (
        <ul className="rows mt-2">
          {sides.map((s) => (
            <li key={s.team} className="py-2">
              <TeamBadge name={s.team} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="sr-only">{s.team}: </span>
                {s.tippers.length === 0 && <span className="text-muted">Nobody</span>}
                {s.tippers.map((t, i) => (
                  <span key={i}>
                    {i > 0 && ", "}
                    {t.you ? <mark>{t.name}</mark> : t.name}
                  </span>
                ))}
              </span>
              <span className="figure">
                {s.tippers.length}
                <span className="caption"> of {all}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------- What drove the prediction ---------- */

const points = (n: number) => Math.abs(n).toFixed(1);

/** The prediction split into its parts, in points of margin: each bar grows from the halfway line
 * towards the side it favours, home to the left and away to the right, as on the win chance bars. */
export function DriversSection({ game, drivers }: { game: Game; drivers: Drivers }) {
  const { home, away } = game.match;
  const view = driverView(drivers, home, away);
  const colours = lineColours([home, away]);
  const all = [...(view.base ? [view.base] : []), ...view.rows];
  const scale = Math.max(...all.map((r) => Math.abs(r.points)), 1);
  const leads = team(view.total >= 0 ? home : away).name;
  const final = game.status === "final";

  const Row = ({ r, quiet }: { r: DriverRow; quiet?: boolean }) => {
    const width = `${(Math.abs(r.points) / scale) * 50}%`;
    return (
      <li className="py-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className={quiet ? "text-muted" : ""}>{r.label}</span>
          <span className="flex shrink-0 items-baseline gap-2">
            <span className="caption">{r.favours ? team(r.favours).code : "Even"}</span>
            <span className="font-semibold">+{points(r.points)}</span>
          </span>
        </div>
        <div className="relative mt-2 h-2.5 rounded-full bg-paper-3" aria-hidden>
          {r.favours && (
            <div
              className={`absolute inset-y-0 ${r.points > 0 ? "right-1/2 rounded-l-full" : "left-1/2 rounded-r-full"}`}
              style={{ width, backgroundColor: colours[r.favours], opacity: quiet ? 0.5 : 1 }}
            />
          )}
          <div className="absolute inset-y-[-3px] left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-ink ring-[1.5px] ring-paper" />
        </div>
        {r.players && (
          <p className="caption mt-2">
            Out:{" "}
            {r.players.map((t, i) => (
              <span key={t.team}>
                {i > 0 && "; "}
                {t.names.join(", ")} ({team(t.team).code})
              </span>
            ))}
          </p>
        )}
      </li>
    );
  };

  return (
    <section aria-labelledby="drivers" className="mt-10">
      <h2 id="drivers" className="title">
        What drove this
      </h2>
      <p className="support mt-2 max-w-[56ch]">
        The Model&rsquo;s margin, in points, split into what {final ? "pushed" : "pushes"} it each way.
        {drivers.variant === "no_odds" && " It had no odds for this game, so the bookies’ price isn’t in it."}
      </p>
      <TeamPair home={home} away={away} />
      <ul className="mt-2 divide-y divide-rule">
        {view.base && <Row r={view.base} quiet />}
        {view.rows.map((r) => (
          <Row key={r.group} r={r} />
        ))}
        <li className="flex min-h-14 items-center justify-between gap-3 font-semibold">
          <span className="flex items-center gap-2">
            <ModelBadge size="sm" />
            The Model&rsquo;s margin
          </span>
          <span>
            {leads} by {points(view.total)}
          </span>
        </li>
      </ul>
      <p className="caption">Rounded{view.trimmed ? ", and parts under 0.1 points left out" : ""}.</p>
    </section>
  );
}

/** Home on the left, away on the right: the heads of a two-sided list. */
function TeamPair({ home, away }: { home: TeamName; away: TeamName }) {
  return (
    <div className="mt-4 flex justify-between gap-3 text-[0.9375rem] font-semibold">
      <span className="flex items-center gap-2">
        <TeamBadge name={home} size="sm" />
        {home}
      </span>
      <span className="flex items-center gap-2 text-right">
        {away}
        <TeamBadge name={away} size="sm" />
      </span>
    </div>
  );
}

/* ---------- Claude's preview (live data only) ---------- */

export function PreviewSection({ preview }: { preview: Preview }) {
  return (
    <section aria-labelledby="preview" className="mt-10">
      <h2 id="preview" className="title">
        Preview
      </h2>
      <div className="mt-3 max-w-[56ch] space-y-3">
        {preview.body.split(/\n\s*\n/).map((para, i) => (
          <p key={i}>{para.trim()}</p>
        ))}
      </div>
      <p className="caption mt-3">
        Written by Claude from the Model&rsquo;s numbers, <LocalTime iso={preview.writtenAt} />.
        {preview.stale && " The prediction has changed since, so the numbers above are the current ones."}
      </p>
    </section>
  );
}

/* ---------- Views (links, so they work without JavaScript) ---------- */

export type MatchTab = "teams" | "odds" | "elo" | "h2h";

export const matchTab = (t?: string): MatchTab => (t === "odds" || t === "elo" || t === "h2h" ? t : "teams");

export function MatchTabs({ id, tab, query }: { id: string; tab: MatchTab; query: string }) {
  const tabs: [MatchTab, string][] = [
    ["teams", "Team lists"],
    ["odds", "Odds"],
    ["elo", "Elo"],
    ["h2h", "Head to head"],
  ];
  return (
    <nav aria-label="Match sections" className="mt-10 flex flex-wrap gap-x-1.5 gap-y-2">
      {tabs.map(([t, label]) => (
        <Link
          key={t}
          href={`/match/${id}?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), tab: t })}`}
          scroll={false}
          aria-current={tab === t ? "page" : undefined}
          className="pill px-3 text-[0.9375rem]"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

/* ---------- Team lists: home left, away right, row by row ---------- */

/** The starting side is 1 to 13; the bench follows. */
const STARTERS = 13;

export function TeamLists({ game, detail, before }: { game: Game; detail: MatchDetail; before: boolean }) {
  const { home, away } = detail.lists;
  // Before kickoff only Tuesday's list is known; afterwards, the 17 who played.
  const [h, a] = before ? [home.tuesday, away.tuesday] : [home.players, away.players];
  const rows = Array.from({ length: Math.max(h.length, a.length) }, (_, i) => [h[i], a[i]] as const);
  // A swap is one change: count the larger of ins and outs for each team.
  const changes = [home, away].reduce((n, t) => n + Math.max(t.out.length, t.players.filter((p) => p.isIn).length), 0);

  const Cell = ({ p, side }: { p?: ListedPlayer; side: "home" | "away" }) => (
    <span className={`flex min-w-0 items-baseline gap-2 ${side === "away" ? "flex-row-reverse text-right" : ""}`}>
      <span className="caption w-5 shrink-0">{p?.n}</span>
      <span className={`min-w-0 leading-snug break-words ${p?.isIn ? "font-semibold" : ""}`}>
        {/* The tag sits inline so it stays with the last word when a long name wraps. */}
        {p?.isIn && side === "away" && <span className="text-mint-deep">In </span>}
        {p?.name}
        {p?.isIn && side === "home" && <span className="text-mint-deep"> In</span>}
      </span>
    </span>
  );

  return (
    <section aria-label="Team lists" className="mt-4">
      <p className="support">
        {before
          ? "As named on Tuesday. Changes show here after kickoff."
          : `Who played. ${changes === 0 ? "No changes since Tuesday." : `${changes} change${changes === 1 ? "" : "s"} since Tuesday.`}`}
        {!before &&
          ([[game.match.home, h], [game.match.away, a]] as const)
            .filter(([, list]) => list.length < 17)
            .map(([name, list]) => ` The stats are missing ${17 - list.length} ${name} player${17 - list.length === 1 ? "" : "s"}.`)}
      </p>
      <TeamPair home={game.match.home} away={game.match.away} />
      <ol className="mt-2 text-[0.9375rem]">
        {rows.map(([hp, ap], i) => (
          <li key={i} className={`grid grid-cols-2 gap-x-4 border-t py-2 ${i === STARTERS ? "border-ink" : "border-rule"}`}>
            <Cell p={hp} side="home" />
            <Cell p={ap} side="away" />
          </li>
        ))}
      </ol>
      {rows.length > STARTERS && <p className="caption mt-2">The bench is below the dark line.</p>}
      {!before && (home.out.length > 0 || away.out.length > 0) && (
        <div className="support mt-3 grid grid-cols-2 gap-4">
          {(["home", "away"] as const).map((side) => (
            <p key={side} className={side === "away" ? "text-right" : ""}>
              {detail.lists[side].out.length > 0 && (
                <>
                  <span className="font-semibold text-ink">Out: </span>
                  {detail.lists[side].out.join(", ")}
                </>
              )}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}

/* ---------- Head to head ---------- */

export function HeadToHead({ game, detail }: { game: Game; detail: MatchDetail }) {
  const { home, away } = game.match;
  const meetings = detail.headToHead;
  if (meetings.length === 0) return <p className="mt-4">These two haven&rsquo;t met since 2020.</p>;
  const wins = (t: string) => meetings.filter((m) => (m.homeScore > m.awayScore ? m.home : m.awayScore > m.homeScore ? m.away : null) === t).length;
  const [hw, aw] = [wins(home), wins(away)];
  const drawn = meetings.length - hw - aw;

  return (
    <section aria-label="Head to head" className="mt-4">
      <p className="title-s leading-tight font-semibold tracking-[-0.03em]">
        {home} {hw}, {away} {aw}
      </p>
      <p className="support mt-1">
        Their last {meetings.length === 1 ? "game" : `${meetings.length} games`}
        {drawn > 0 && `, ${drawn} drawn`}.
      </p>
      <ul className="rows mt-2">
        {meetings.map((m) => {
          const homeWon = m.homeScore > m.awayScore;
          const awayWon = m.awayScore > m.homeScore;
          return (
            <li key={m.matchId} className="py-2">
              <span className="min-w-0 flex-1">
                <span className="block text-[0.9375rem]">
                  {m.roundTitle}, {m.season}
                </span>
                <span className="caption block truncate">{m.venue}</span>
              </span>
              <span className="sr-only">
                {m.home} {m.homeScore}, {m.away} {m.awayScore}
              </span>
              <span className="flex shrink-0 items-center gap-2" aria-hidden>
                <TeamBadge name={m.home} size="sm" />
                <span className={`w-7 text-right text-[1.2rem] leading-none ${homeWon ? "font-semibold" : "text-muted"}`}>{m.homeScore}</span>
                <span className="h-[3px] w-2 rounded-full bg-muted" />
                <span className={`w-7 text-[1.2rem] leading-none ${awayWon ? "font-semibold" : "text-muted"}`}>{m.awayScore}</span>
                <TeamBadge name={m.away} size="sm" />
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------- Odds: how the price moved before kickoff ---------- */

const handicap = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0");

export function OddsSection({ game, history }: { game: Game; history: OddsHistory | null }) {
  const { home, away } = game.match;
  const before = game.status === "upcoming";
  if (!history) {
    return (
      <p className="mt-4">
        {before ? "No prices yet. Betr usually opens the market early in the week." : "No prices were recorded for this game."}
      </p>
    );
  }
  const m = oddsMove(history, home, away);
  const name = team(m.team).name;
  const one = history.points.length === 1;
  const sheet = history.source === "sheet";
  const now = before ? "now" : sheet ? "at the close" : "at kickoff";
  const moved = m.move === 0 ? "no change" : `${Math.abs(m.move)} point${Math.abs(m.move) === 1 ? "" : "s"} ${m.move > 0 ? "their way" : "against them"}`;

  return (
    <section aria-label="Odds" className="mt-4">
      <p className="text-[1.2rem] leading-snug font-semibold">
        {one ? (
          <>
            {history.bookmaker} {sheet ? "opened" : before ? "has" : "had"} the {name} at {m.last}%
            {sheet && !before ? "; the closing price isn’t reliable for this game." : "."}
          </>
        ) : (
          <>
            {history.bookmaker} opened the {name} at {m.first}% and had them at {m.last}% {now}: {moved}.
          </>
        )}
      </p>
      {m.lastLine != null && (
        <p className="mt-2">
          Line: {name} <span className="font-semibold">{handicap(m.lastLine)}</span>
          {!one && m.firstLine != null && m.firstLine !== m.lastLine && <>, from {handicap(m.firstLine)} at opening</>}.
        </p>
      )}
      {!one && <OddsChart history={history} team={m.team} isHome={m.team === home} />}
      <p className="caption mt-3">
        Head-to-head prices with the bookie&rsquo;s margin taken out.{" "}
        {sheet
          ? "From the aussportsbetting.com odds sheet: its opening and closing prices only."
          : `Every ${history.bookmaker} price the pipeline saw, through The Odds API.`}
      </p>
    </section>
  );
}

/* ---------- Elo: both teams going in ---------- */

/** "Round 12", or "the Grand Final" / "the Finals Week 1" reads as "the …" for a final. */
const intoRound = (round: number, title?: string) => {
  const name = roundName(round, title);
  return /^Round /.test(name) ? name : `the ${name}`;
};

const signed = (n: number) => `${Math.round(n) > 0 ? "+" : Math.round(n) < 0 ? "−" : ""}${Math.abs(Math.round(n))}`;

export function EloSection({ game, elo }: { game: Game; elo?: MatchElo }) {
  if (!elo) return <p className="mt-4">No Elo ratings for this game yet.</p>;
  const { home, away } = elo;
  const colours = lineColours([home.team, away.team]);
  const gap = Math.round(home.rating) - Math.round(away.rating);
  const backs = elo.homeProb >= 0.5 ? home.team : away.team;
  const chance = Math.round((elo.homeProb >= 0.5 ? elo.homeProb : 1 - elo.homeProb) * 100);
  // The sample's ratings stop before its current round, so a game can be final without an "after".
  const graded = game.status === "final";

  const Side = ({ s, align }: { s: MatchElo["home"]; align: "left" | "right" }) => (
    <div className={align === "right" ? "text-right" : ""}>
      <p className="text-[2.1rem] leading-none font-semibold tracking-[-0.03em]">{Math.round(s.rating)}</p>
      <p className="caption mt-1">
        {ordinal(s.rank)} of {elo.teamCount}
      </p>
      {graded && s.after && (
        <p className="support mt-1">
          After: <span className="font-semibold text-ink">{Math.round(s.after.rating)}</span> ({signed(s.after.change)})
        </p>
      )}
    </div>
  );

  const rows: [string, ReactNode][] = [
    ["Rating gap", gap === 0 ? "Level" : `${team(gap > 0 ? home.team : away.team).name} by ${Math.abs(gap)}`],
    ["Home ground", elo.homeAdvantage === 0 ? "Neutral venue, so none" : `${team(home.team).name} +${elo.homeAdvantage}`],
    ["Elo’s chance", `${team(backs).name} ${chance}%`],
  ];

  return (
    <section aria-label="Elo" className="mt-4">
      <p className="support">
        Ratings going into {intoRound(game.match.round, game.match.roundTitle)}
        {elo.labels.length === 1 ? ", where every team starts the season" : ""}.
      </p>
      <TeamPair home={home.team} away={away.team} />
      <div className="mt-3 grid grid-cols-2 gap-4">
        <Side s={home} align="left" />
        <Side s={away} align="right" />
      </div>

      <dl className="mt-4 divide-y divide-rule border-t border-rule">
        {rows.map(([k, v]) => (
          <div key={k} className="flex min-h-12 items-center justify-between gap-3">
            <dt className="text-ink-2">{k}</dt>
            <dd className="text-right font-semibold">{v}</dd>
          </div>
        ))}
      </dl>

      {elo.labels.length > 1 && (
        <>
          <h3 className="title-s mt-8">{elo.season} so far</h3>
          <EloMatchChart
            season={elo.season}
            labels={elo.labels}
            home={{ team: home.team, path: home.path, colour: colours[home.team] }}
            away={{ team: away.team, path: away.path, colour: colours[away.team] }}
          />
        </>
      )}

      <h3 className="title-s mt-8">Last five games</h3>
      <div className="mt-3 grid gap-6 sm:grid-cols-2">
        {[home, away].map((s) => (
          <div key={s.team}>
            <p className="flex items-center gap-2 pb-2 font-semibold">
              <TeamBadge name={s.team} size="sm" />
              {s.team}
            </p>
            <ol className="divide-y divide-rule border-t border-rule">
              {s.form.map((f) => (
                <li key={`${f.season}-${f.label}`} className="flex min-h-11 items-center gap-2 text-[0.9375rem]">
                  <span className="w-9 shrink-0 font-semibold">{signed(f.change)}</span>
                  <span className="min-w-0 flex-1">{f.text}</span>
                  <span className="caption shrink-0">
                    {f.label === "Finals" ? "Finals" : f.label.replace("Round ", "R")}
                    {f.season !== elo.season && ` ${f.season}`}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>

      <Link href={`/teams?season=${elo.season}&team=${encodeURIComponent(home.team)}#team`} className="link link-row mt-4">
        All Elo ratings
      </Link>
    </section>
  );
}
