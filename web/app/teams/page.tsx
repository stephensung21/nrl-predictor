import type { Metadata } from "next";
import { RuleStrip } from "@/components/art/diagrams";
import Link from "next/link";
import { ArrowDown, ArrowUp, Flame, Snowflake } from "lucide-react";
import { EloSeasonChart, EloTeamChart, SeasonPicker } from "@/components/elo-charts";
import { TableView } from "@/components/charts";
import { FormLamps } from "@/components/form-lamps";
import { SampleNote } from "@/components/sample-note";
import { TeamBadge } from "@/components/team-badge";
import { chanceForGap, CURRENT_ROUND, FORM_FROM_ROUND, formReady, HOME_ADVANTAGE, hotAndCold, lineColours, tableOf, type EloRow } from "@/lib/elo";
import { tippers, YOU_ID } from "@/lib/sample";
import { eloSource } from "@/lib/source";
import { TEAMS, type TeamName } from "@/lib/teams";

export const metadata: Metadata = { title: "Teams · Full Credit" };

/** The ratings table and its charts need more room than one column on a wide screen (DESIGN.md, Layout). */
const WIDE = "md:relative md:left-1/2 md:w-[min(60rem,calc(100vw-4rem))] md:-translate-x-1/2 lg:static lg:w-auto lg:translate-x-0";

type Props = { searchParams: Promise<Record<string, string | undefined>> };

const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(Math.round(n))}`;

/** One decimal with its sign; a figure that rounds to nothing is "0.0", never "−0.0". */
function signed1(n: number) {
  const r = Math.round(n * 10) / 10;
  return r === 0 ? "0.0" : `${r > 0 ? "+" : "−"}${Math.abs(r).toFixed(1)}`;
}

const recordText = ({ won, lost, drawn }: EloRow["record"]) => `Won ${won}, lost ${lost}${drawn ? `, drew ${drawn}` : ""}`;

export default async function TeamsPage({ searchParams }: Props) {
  const q = await searchParams;
  const src = await eloSource();
  const season = src.seasons.includes(Number(q.season)) ? Number(q.season) : src.latest;
  const s = (await src.season(season))!;
  // The viewer's favourite team comes with sign-in (step 10); until then only the sample has one.
  const yours = src.live ? undefined : tippers.find((t) => t.id === YOU_ID)?.favTeam;
  const rows = tableOf(s);
  const pickedTeam = q.team && q.team in TEAMS ? (q.team as TeamName) : (yours ?? rows[0].team);
  // The latest season counts as current until its finals: after the Grand Final it's a finished season.
  const current = season === src.latest && s.lastRound !== "F";
  const lastLabel = s.lastRound === "F" ? "the Grand Final" : `Round ${s.lastRound.slice(1)}`;
  const gap100 = Math.round(chanceForGap(100) * 100);
  const initial = [...new Set([yours, rows[0].team, q.team ? pickedTeam : undefined].filter(Boolean) as TeamName[])].slice(-3);
  const byRank = rows.map((r) => r.team);
  const tv = await src.teamView(pickedTeam);
  const withFinals = s.rounds.includes("F");
  const form = formReady(s) ? hotAndCold(rows) : null;
  const teamHref = (t: TeamName) => `/teams?season=${season}&team=${encodeURIComponent(t)}#team`;

  return (
    <main className={WIDE}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 pt-4">
        <div>
          <h1 className="headline">Teams</h1>
          <p className="support mt-1">
            {current ? `Elo ratings after ${lastLabel}, ${season}` : `${season}, final Elo ratings after ${lastLabel}`}
          </p>
        </div>
        <SeasonPicker seasons={src.seasons} value={season} team={pickedTeam} />
      </div>

      <section aria-labelledby="ratings" className="mt-6">
        <h2 id="ratings" className="sr-only">
          Ratings
        </h2>
        <table className="ladder ladder-wide">
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Rank</span>
              </th>
              <th scope="col">Team</th>
              <th scope="col" className="wide">
                Last five
              </th>
              <th scope="col" className="wide">
                Close games won
              </th>
              <th scope="col" className="wide">
                Points diff
              </th>
              <th scope="col" className="wide">
                Start
              </th>
              <th scope="col">{current ? "Week" : "Season"}</th>
              <th scope="col">
                <span aria-hidden>v Elo</span>
                <span className="sr-only">Wins against Elo&rsquo;s expectation</span>
              </th>
              <th scope="col">Elo</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const picked = r.team === pickedTeam;
              // A finished season shows its whole-season move; only two teams play the last round.
              // Both from the printed (rounded) numbers, so the column always equals what's shown.
              const change = current ? r.change : Math.round(r.rating) - Math.round(r.start);
              const bye = current && r.bye;
              const close = r.record.closeWon + r.record.closeLost;
              return (
                <tr key={r.team}>
                  <td className="rank">{r.rank}</td>
                  <th scope="row">
                    <Link href={teamHref(r.team)} scroll={false} className="flex min-h-11 items-center gap-3 hover:underline" aria-current={picked ? "true" : undefined}>
                      <TeamBadge name={r.team} size="sm" />
                      <span className="min-w-0">
                        {r.team}
                        <span className="caption block font-medium">{recordText(r.record)}</span>
                        {r.team === yours && <span className="caption block font-medium text-mint-deep">Your team</span>}
                      </span>
                    </Link>
                  </th>
                  <td className="wide">
                    <FormLamps games={r.record.form} />
                  </td>
                  <td className="wide">{close ? `${r.record.closeWon} of ${close}` : "None"}</td>
                  <td className="wide">{signed(r.pointsDiff)}</td>
                  <td className="wide">{Math.round(r.start)}</td>
                  <td>
                    {bye ? (
                      "Bye"
                    ) : change == null || Math.round(change) === 0 ? (
                      <>
                        0<span className="sr-only">, no change</span>
                      </>
                    ) : (
                      <span className="inline-flex items-center justify-end gap-0.5">
                        {change > 0 ? <ArrowUp className="size-3" strokeWidth={2.5} aria-hidden /> : <ArrowDown className="size-3" strokeWidth={2.5} aria-hidden />}
                        {Math.abs(Math.round(change))}
                        <span className="sr-only">{change > 0 ? " up" : " down"}</span>
                      </span>
                    )}
                  </td>
                  <td>
                    <span title={`${r.record.won + r.record.drawn / 2} wins; Elo expected ${r.expectedWins.toFixed(1)}`}>{signed1(r.vsElo)}</span>
                  </td>
                  <td className="figure">{Math.round(r.rating)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="caption mt-3 max-w-[56ch]">
          {current ? "Week is the change in the latest round." : "Season is the change from the start of the season."} v Elo is wins above what
          Elo expected, going by each team&rsquo;s chance in every game (a draw counts half).
          {withFinals && " Records include finals."}
          <span className="hidden md:inline">
            {" "}
            Last five runs oldest first, filled for a win. Close games were decided by 6 points or fewer. Start is the rating going into{" "}
            {season}.
          </span>
        </p>
      </section>

      <div className="mt-10 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] md:items-start md:gap-x-10 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-x-16">
        <section aria-labelledby="season-chart">
          <h2 id="season-chart" className="title">
            {season} round by round
          </h2>
          <EloSeasonChart key={`${season}-${pickedTeam}`} season={season} rounds={s.rounds} ratings={s.ratings} initial={initial} order={byRank} />
        </section>

        <section aria-labelledby="hot-cold" className="mt-10 md:mt-0">
          <h2 id="hot-cold" className="title">
            Hot and cold
          </h2>
          {form ? (
            <>
              <p className="support mt-2">Elo gained or lost over each team&rsquo;s last five games{withFinals ? ", finals included" : ""}.</p>
              <FormList title="Hot" icon={Flame} rows={form.hot} href={teamHref} empty="No team has gained over its last five." />
              <FormList title="Cold" icon={Snowflake} rows={form.cold} href={teamHref} empty="No team has lost ground over its last five." />
            </>
          ) : (
            <p className="support mt-2">Starts after Round {FORM_FROM_ROUND}, once every team has a few games behind it.</p>
          )}
        </section>
      </div>

      <section id="team" aria-labelledby="team-view" className="mt-10 scroll-mt-20 md:max-w-[34rem] lg:grid lg:max-w-none lg:scroll-mt-28 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-x-16 lg:[&>:is(h2,p)]:col-span-2">
        <h2 id="team-view" className="title flex items-center gap-3">
          <TeamBadge name={pickedTeam} size="md" />
          {tv.points.length ? `${pickedTeam} since ${tv.points[0].season}` : pickedTeam}
        </h2>
        {!tv.points.length && <p className="mt-2">No games rated yet.</p>}
        {tv.points.length > 0 && (
          <>
            <p className="support mt-2">Game by game, with the biggest rises and falls numbered. Tap a team in the table to switch.</p>
            <EloTeamChart name={pickedTeam} points={tv.points} swings={tv.swings} colour={lineColours([pickedTeam])[pickedTeam]} />
            <ol className="rows mt-2 lg:row-span-2">
              {tv.swings.map((i, k) => {
                const p = tv.points[i];
                return (
                  <li key={i}>
                    <span className="rank">{k + 1}</span>
                    <span className="min-w-0 flex-1">
                      {p.text.replace("–", " to ")}
                      <span className="caption block">
                        {p.label}, {p.season}
                      </span>
                    </span>
                    <span className="figure">{signed(p.change)}</span>
                  </li>
                );
              })}
            </ol>
            <TableView
              table={{
                columns: ["Season", "Round", "Game", "Change", "Rating"],
                rows: tv.points.map((p) => [p.season, p.label, p.text.replace("–", " to "), signed(p.change), Math.round(p.rating)]),
              }}
            />
          </>
        )}
      </section>

      <RuleStrip
        label="How Elo works"
        steps={[
          { icon: "ratings", title: "Results move ratings", note: "Beating a strong team earns more" },
          { icon: "dial", title: `100 points is about ${gap100}%`, note: "Chance of winning, before home advantage" },
          { icon: "posts", title: `Home is worth ${HOME_ADVANTAGE} points`, note: "Added for a team at its own ground" },
          { icon: "calendar", title: "Back toward 1500", note: "Every rating drifts over the off-season" },
        ]}
      />

      {!src.live && (
        <SampleNote>
          Real results since 2009, rated with the project&rsquo;s own Elo settings. Round {CURRENT_ROUND} of {src.latest} is the
          sample&rsquo;s current round, so {src.latest} runs to Round {CURRENT_ROUND - 1}.
        </SampleNote>
      )}
    </main>
  );
}

/** Hot or cold: the team, its last five as lamps and its rating change over them. */
function FormList({
  title, icon: Icon, rows, href, empty,
}: { title: string; icon: typeof Flame; rows: EloRow[]; href: (t: TeamName) => string; empty: string }) {
  return (
    <>
      <h3 className="title-s mt-5 flex items-center gap-2">
        <Icon className={`size-5 ${title === "Hot" ? "text-mint-deep" : "text-miss"}`} strokeWidth={2.5} aria-hidden />
        {title}
      </h3>
      {rows.length ? (
        <ol className="rows mt-1">
          {rows.map((r) => (
            <li key={r.team}>
              <Link href={href(r.team)} scroll={false} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 hover:underline">
                <TeamBadge name={r.team} size="sm" />
                <span className="whitespace-nowrap">{r.team}</span>
              </Link>
              <FormLamps games={r.record.form} />
              <span className="w-10 shrink-0 text-right font-semibold">
                {signed(r.formChange)}
                <span className="sr-only"> in Elo</span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="support mt-2">{empty}</p>
      )}
    </>
  );
}
