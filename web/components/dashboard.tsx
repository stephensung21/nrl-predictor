// The home dashboard (docs/superpowers/specs/2026-11-25-home-dashboard-design.md): a signed-in tipper's
// week at a glance. The next thing to do is on the page's one pear sheet; the comps follow on the paper.

import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import { seasonWinnerLine, vsModelLine } from "@/lib/copy";
import type { DallyMGlance } from "@/lib/dashboard-data";
import type { LmsGlance, Todo } from "@/lib/dashboard";
import type { GroupChoice } from "@/lib/groups";
import type { RoundView } from "@/lib/round";
import { ordinal } from "@/lib/round";
import { GameRow, WeatherCredit } from "./game-row";
import { GroupSwitcher } from "./group-switcher";
import { RecapPanel, RoundHeading } from "./home-sections";
import { LocalTime } from "./local-time";
import { PlayerPhoto } from "./player-photo";
import { RoundTiles, type RoundTile } from "./round-tiles";
import { ScoreRows } from "./score-rows";
import { StandingRows, type StandingRow } from "./standing-rows";
import { TeamBadge } from "./team-badge";

function Section({ id, title, link, children }: { id: string; title: string; link?: { href: string; label: string }; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-10">
      <div className="flex items-center justify-between gap-4">
        <h2 id={id} className="title">
          {title}
        </h2>
        {link && (
          <Link href={link.href} className="link link-row whitespace-nowrap">
            {link.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** The viewer's round as the tiles show it. */
const tilesOf = (view: RoundView): RoundTile[] =>
  view.games.map((g) => ({
    id: g.match.id,
    name: `${g.match.home} v ${g.match.away}`,
    tip: g.yourTip,
    right: g.status === "final" && g.yourTip ? g.yourCorrect : undefined,
    live: g.status === "live",
  }));

function TodoSheet({ items, view, firstLock }: { items: Todo[]; view: RoundView; firstLock?: string }) {
  const [next, ...waiting] = items.filter((t) => !t.done);
  // With games still to tip, the margin you've set is part of the sheet's own line.
  const marginIn = next?.key === "tips" ? items.find((t) => t.key === "margin" && t.done) : undefined;
  const done = items.filter((t) => t.done && t !== marginIn);
  return (
    <section aria-labelledby="todo" className="mt-6">
      {next ? (
        <div className="sheet">
          <div className="sheet-in">
            <h2 id="todo">{next.title}</h2>
            {next.key === "tips" && (
              <div className="mt-5 mb-4">
                <RoundTiles tiles={tilesOf(view)} />
              </div>
            )}
            <p className="mt-2 mb-5 max-w-[45ch]">
              {next.note && `${next.note}.`}
              {next.closes && (
                <>
                  Closes <LocalTime iso={next.closes} />.
                </>
              )}
              {next.key === "tips" && firstLock && (
                <>
                  {" "}
                  The next one locks <LocalTime iso={firstLock} />.
                </>
              )}
              {marginIn && ` ${marginIn.title}.`}
            </p>
            {next.action && (
              <Link href={next.action.href} className="key key-press">
                {next.action.label}
              </Link>
            )}
          </div>
        </div>
      ) : (
        <h2 id="todo" className="title">
          All done
        </h2>
      )}
      {waiting.length + done.length > 0 && (
        <ul className={next ? "mt-6" : "mt-2"} aria-label={next ? "The rest of your list" : undefined}>
          {waiting.map((t) => (
            <li key={t.key} className="flex items-center justify-between gap-3 py-3">
              <span className="min-w-0">
                <span className="block font-semibold">{t.title}</span>
                {t.note && <span className="support block">{t.note}</span>}
                {t.closes && (
                  <span className="support block">
                    Closes <LocalTime iso={t.closes} />
                  </span>
                )}
              </span>
              {t.action && (
                <Link href={t.action.href} className="key">
                  {t.action.label}
                </Link>
              )}
            </li>
          ))}
          {done.map((t) => (
            <li key={t.key} className="flex items-center gap-2 py-2">
              <Check className="size-5 shrink-0 text-mint-deep" strokeWidth={3} aria-hidden />
              <span>
                {t.title}
                <span className="sr-only">, done</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function LadderGlance({ view, youId }: { view: RoundView; youId: string }) {
  const field = view.ladder.filter((s) => !s.tipper.isModel);
  const you = field.find((s) => s.tipper.id === youId);
  const model = view.ladder.find((s) => s.tipper.isModel);
  const leader = field[0];
  if (!you || !leader) return null;
  const gap = leader.points - you.points;
  return (
    <Section id="ladder" title="Ladder" link={{ href: "/tipping/ladder", label: "Full ladder" }}>
      <StandingRows rows={view.ladder} youId={youId} top={2} />
      <p className="support mt-3">
        {gap === 0 ? "Top of the ladder" : `${ordinal(you.position)}, ${gap} point${gap === 1 ? "" : "s"} off the lead`}.
        {model && ` ${vsModelLine(you.points - model.points, view.round)}`}
      </p>
    </Section>
  );
}

/** How your tips are going. While the round's on, the tally is the page's headline. */
function TipsGlance({ view }: { view: RoundView }) {
  const decided = view.games.filter((g) => g.status === "final");
  const right = decided.filter((g) => g.yourCorrect).length;
  const tipped = view.games.filter((g) => g.yourTip).length;
  const live = view.games.filter((g) => g.status === "live");
  const title = decided.length ? `${right} of ${decided.length} right${decided.length < view.games.length ? " so far" : ""}` : "Your tips";
  return (
    <Section id="your-tips" title={title} link={{ href: "/tipping", label: "Your tips" }}>
      <div className="mt-3">
        <RoundTiles tiles={tilesOf(view)} />
      </div>
      <p className="support mt-3">
        {live.length > 0 && `${live.map((g) => `${g.match.home} v ${g.match.away}`).join(" and ")} ${live.length > 1 ? "are" : "is"} on now. `}
        {tipped} of {view.games.length} tipped.
      </p>
    </Section>
  );
}

function LmsGlanceSection({ lms }: { lms: LmsGlance }) {
  return (
    <Section id="lms" title="Last man standing" link={{ href: "/last-man-standing", label: `Game ${lms.game}` }}>
      <dl className="trio mt-2">
        <div>
          <dt>You&rsquo;re</dt>
          <dd className={lms.alive ? "text-mint-deep" : "text-miss"}>{lms.alive ? "In" : "Out"}</dd>
        </div>
        <div>
          <dt>Still in</dt>
          <dd>
            {lms.stillIn} of {lms.field}
          </dd>
        </div>
        <div>
          <dt>Games won</dt>
          <dd>{lms.wins}</dd>
        </div>
      </dl>
      {lms.used.length > 0 && (
        <div className="support mt-3 flex flex-wrap items-center gap-2">
          <p>Used this game</p>
          <ul className="flex flex-wrap gap-2">
            {lms.used.map((t) => (
              <li key={t} className="flex">
                <TeamBadge name={t} size="sm" />
                <span className="sr-only">{t}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}

function DallyMGlanceSection({ dallyM }: { dallyM: DallyMGlance }) {
  if (!dallyM.top.length) return null;
  return (
    <Section id="dally-m" title="Dally M" link={{ href: "/dally-m", label: "Leaderboard" }}>
      <ol className="rows mt-1">
        {dallyM.top.map((t) => (
          <li key={t.playerId} className="py-2">
            <span className="rank">
              {t.tied ? "=" : ""}
              {t.rank}
            </span>
            <PlayerPhoto src={t.image} team={t.team} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{t.name}</span>
              <span className="caption block">{t.team}</span>
            </span>
            <span className="figure">
              {t.votes}
              <span className="sr-only"> votes</span>
            </span>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function Dashboard({
  view,
  items,
  youId,
  tipsBy,
  recap,
  lms,
  dallyM,
  groups,
}: {
  view: RoundView;
  items: Todo[];
  youId: string;
  /** Each tipper's tips in the round's order, for everyone's scores once it's over. */
  tipsBy: (tipperId: string) => (string | undefined)[];
  /** The round's written recap, if there is one. */
  recap?: string | null;
  lms: LmsGlance | null;
  dallyM: DallyMGlance | null;
  groups?: GroupChoice;
}) {
  const firstLock = view.games.find((g) => g.status === "upcoming" && !g.yourTip)?.match.kickoff;
  // While there are games to tip, the sheet already shows the round's tiles, and it comes first.
  const toTip = items.some((t) => t.key === "tips" && !t.done);
  const over = view.phase === "recap";
  const started = view.phase !== "open";
  const roundPage = { href: `/round/${view.season}/${view.round}`, label: "Round page" };
  const todo = <TodoSheet items={items} view={view} firstLock={firstLock} />;
  return (
    <>
      <RoundHeading view={view} title={over ? `${view.title} wrap` : undefined} />
      {groups && <GroupSwitcher choice={groups} />}
      <div className="split">
        {/* What people opened the page for comes first: what's left to tip, then how it's going, then who won. */}
        <div>
          {over ? (
            <>
              <RecapPanel view={view} signedIn youId={youId} tipsBy={tipsBy} heading={false} limit={6}>
                <RoundTiles tiles={tilesOf(view)} />
              </RecapPanel>
              {recap && <p className="mt-4 max-w-[56ch] text-ink-2">{recap}</p>}
            </>
          ) : toTip ? (
            todo
          ) : (
            started && <TipsGlance view={view} />
          )}
          {started && (
            <div className="lg:hidden">
              <Section id="scores" title={over ? "Results" : "This round"} link={roundPage}>
                <ScoreRows games={view.games} />
              </Section>
            </div>
          )}
          {!toTip && (items.length > 0 || !over) && todo}
          {!toTip && !started && <TipsGlance view={view} />}
          {/* A wide screen has room for the games in full; a phone has their scores, or a link to them at the end. */}
          <div className="hidden lg:block">
            <Section id="games" title={over ? "Results" : "This round"} link={roundPage}>
              <ul className="gamegrid mt-4">
                {view.games.map((g) => (
                  <GameRow key={g.match.id} game={g} />
                ))}
              </ul>
              <WeatherCredit games={view.games} />
            </Section>
          </div>
        </div>
        <div>
          <LadderGlance view={view} youId={youId} />
          {lms && <LmsGlanceSection lms={lms} />}
          {dallyM && <DallyMGlanceSection dallyM={dallyM} />}
        </div>
      </div>
      {!started && (
        <Link href={roundPage.href} className="roundlink mt-10 lg:hidden">
          Every game this round
          <ChevronRight className="size-5 shrink-0" aria-hidden />
        </Link>
      )}
    </>
  );
}

/** Once the season's over: who won the comp, and where you finished. */
export function SeasonWrap({ season, ladder, youId }: { season: number; ladder: StandingRow[]; youId?: string }) {
  const field = ladder.filter((r) => !r.tipper.isModel);
  const first = field.filter((r) => r.position === 1);
  const you = field.find((r) => r.tipper.id === youId);
  if (!first.length) return null;
  return (
    <section aria-labelledby="season-over" className="mt-10 max-w-[34rem]">
      <h2 id="season-over" className="title">
        {seasonWinnerLine(first.map((r) => r.tipper.name), season, first[0].points)}
      </h2>
      {you && you.position !== 1 && (
        <p className="support mt-2">
          You finished {ordinal(you.position!)} of {field.length}.
        </p>
      )}
      <StandingRows rows={ladder} youId={youId} top={3} />
      <Link href="/tipping/ladder" className="link link-row">
        The final ladder
      </Link>
    </section>
  );
}
