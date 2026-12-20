import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowUp, Flame, Snowflake } from "lucide-react";
import { PageMessage } from "@/components/page-message";
import { SampleNote } from "@/components/sample-note";
import { ScrollToEnd } from "@/components/scroll-to-end";
import { ModelBadge, TeamBadge } from "@/components/team-badge";
import { compSeason, COMP_FIRST_SEASON, readLadder, type LadderView } from "@/lib/comp";
import { formFor, seasonStats, standingFigures, tagsFor } from "@/lib/comp-stats";
import { GroupSwitcher } from "@/components/group-switcher";
import { choiceOf, sampleGroups, viewerGroups, type GroupView } from "@/lib/groups-server";
import { groupLadder, ladder as buildLadder, seasonAt, statGames, type LadderEntry, type SampleState } from "@/lib/ladder";
import { roundName } from "@/lib/round";
import { BONUS_MIN_GAMES, DEFAULT_MARGIN } from "@/lib/rules";
import { YOU_ID } from "@/lib/sample";
import { tippingLive } from "@/lib/supabase";
import { serverClient } from "@/lib/supabase-server";

export const metadata: Metadata = { title: "Ladder · Full Credit" };

const STATES: { state: SampleState; label: string }[] = [
  { state: "recap", label: "Recap, Mon noon" },
  { state: "open", label: "Tipping open, Tue 7:30pm" },
  { state: "live", label: "In progress, Sat 6:20pm" },
];

export default async function LadderPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  if (tippingLive) return <LiveLadder group={params.group} />;
  // Same sample week as the home and tips pages, so the numbers agree everywhere.
  const q = params.state;
  const state: SampleState = q === "recap" || q === "live" ? q : "open";
  const rounds = seasonAt(state);
  const latest = rounds.at(-1)!;
  const groups = await sampleGroups(params.group);
  const ladder = groups.memberIds ? groupLadder(rounds, groups.memberIds) : buildLadder(rounds);
  const view: LadderView = {
    season: 2026,
    ladder,
    tags: tagsFor(ladder),
    stats: seasonStats(ladder, statGames(rounds, groups.memberIds)),
    latest: { round: latest.round, title: roundName(latest.round), partial: !!latest.partial, games: latest.games.length },
  };

  return (
    <main>
      <Ladder view={view} youId={YOU_ID} groups={groups} />
      <SampleNote states={STATES.map((s) => ({ href: `/tipping/ladder?state=${s.state}`, label: s.label, on: s.state === state }))}>
        Real 2026 games, results and the Model&rsquo;s tips for rounds 1 to {latest.round}. The other tippers, their tips, margins
        and forgotten tips are made up.
      </SampleNote>
    </main>
  );
}

/** The live comp's ladder, read as the signed-in tipper (lib/comp.ts). */
async function LiveLadder({ group }: { group?: string }) {
  const sb = (await serverClient())!;
  const { data: auth } = await sb.auth.getUser();
  const user = auth.user;
  if (!user) {
    return (
      <PageMessage
        art="whistle"
        title="Sign in to see the ladder."
        body="Sign in with the Google account you joined with. New here? Joining is open to everyone."
        action={{ href: "/sign-in", label: "Sign in" }}
      />
    );
  }
  const { data: me } = await sb.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (!me) return <PageMessage art="kick" title="Signed in, but not in the comp." body="Three quick things and you’re in." action={{ href: "/join", label: "Join the comp" }} />;
  const season = await compSeason(sb);
  const groups = await viewerGroups(sb, user.id, group);
  const view = season == null ? null : await readLadder(sb, season, groups.current?.id);
  if (!view) {
    return (
      <PageMessage
        art="empty-pitch"
        title="The ladder starts with Round 1."
        body={`Points start counting once the first game of the ${season ?? COMP_FIRST_SEASON} season is decided.`}
      />
    );
  }
  return (
    <main>
      <Ladder view={view} youId={user.id} groups={groups} />
    </main>
  );
}

function Ladder({ view, youId, groups }: { view: LadderView; youId: string; groups: GroupView }) {
  const { ladder, tags, stats, latest } = view;
  const when = latest.partial
    ? `${latest.title} in progress, ${latest.games} game${latest.games === 1 ? "" : "s"} in`
    : `${groups.current ? "after" : "After"} ${latest.title}`;

  return (
    <>
      <div className="pt-4">
        <h1 className="headline">Ladder</h1>
        <p className="support mt-1">
          {groups.current && (
            <>
              <span className="font-semibold text-ink">{groups.current.name}</span>,{" "}
            </>
          )}
          {when}
        </p>
      </div>

      <GroupSwitcher choice={choiceOf(groups)} />

      <Standing ladder={ladder} youId={youId} />
      <div className="split">
        <div>
          <LadderTable ladder={ladder} tags={tags} form={formFor(ladder)} round={latest.round} youId={youId} />
          <Rules />
        </div>
        <div className="lg:col-span-2">
          <RoundGrid ladder={ladder} youId={youId} latest={{ href: `/round/${view.season}/${latest.round}`, title: latest.title }} />
        </div>
        <div className="lg:col-start-2 lg:row-start-1">
          <Stats stats={stats} />
        </div>
      </div>
    </>
  );
}

/** Where you are: your place, then the two gaps people open the ladder to check. */
function Standing({ ladder, youId }: { ladder: LadderEntry[]; youId: string }) {
  const figures = standingFigures(ladder, youId);
  if (!figures.length) return null;
  return (
    <dl className="trio mt-5 max-w-[34rem] items-end">
      {figures.map((f) => (
        <div key={f.label}>
          <dt>{f.label}</dt>
          <dd>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Movement({ n }: { n: number | null }) {
  if (n == null || n === 0) return n === 0 ? <span className="sr-only">, no change</span> : null;
  const Icon = n > 0 ? ArrowUp : ArrowDown;
  return (
    <span className="flex items-center text-[0.8125rem] leading-none text-muted">
      <Icon className="size-3" strokeWidth={2.5} aria-hidden />
      {Math.abs(n)}
      <span className="sr-only">{n > 0 ? " places up" : " places down"}</span>
    </span>
  );
}

function FormTag({ form }: { form: "hot" | "cold" }) {
  const Icon = form === "hot" ? Flame : Snowflake;
  return (
    <span className={`inline-flex items-center gap-1 font-semibold ${form === "hot" ? "text-mint-deep" : "text-miss"}`}>
      <Icon className="size-3.5" strokeWidth={2.5} aria-hidden />
      {form === "hot" ? "Hot" : "Cold"}
      <span className="sr-only">: {form === "hot" ? "best" : "worst"} of the last three rounds</span>
    </span>
  );
}

/** Points behind the leading tipper. Only the Model, which isn't ranked, can be in front. */
function Gap({ behind }: { behind: number }) {
  if (behind === 0)
    return (
      <>
        0<span className="sr-only">, level with the lead</span>
      </>
    );
  return (
    <>
      {behind > 0 ? <>&minus;</> : "+"}
      {Math.abs(behind)}
      <span className="sr-only">{behind > 0 ? " behind the lead" : " ahead of the lead"}</span>
    </>
  );
}

function LadderTable({
  ladder, tags, form, round, youId,
}: { ladder: LadderEntry[]; tags: Map<string, string>; form: Map<string, "hot" | "cold">; round: number; youId: string }) {
  const model = ladder.find((e) => e.tipper.isModel);
  const humans = ladder.filter((e) => !e.tipper.isModel);
  const top = humans[0]?.points ?? 0;
  // The Model's line goes before the first tipper below it; a tipper level with it stays above.
  const below = model ? humans.findIndex((e) => e.points < model.points) : -1;
  const lineAt = below === -1 ? humans.length : below;

  const modelRow = model && (
    <tr key="model" className="modelrow">
      <td>
        <span className="sr-only">Not ranked</span>
      </td>
      <th scope="row">
        <span className="flex items-center gap-3">
          <ModelBadge size="sm" />
          The Model
        </span>
      </th>
      <td>{model.marginScore}</td>
      <td>
        <Gap behind={top - model.points} />
      </td>
      <td className="figure">{model.points}</td>
    </tr>
  );

  return (
    <>
      <table className="ladder mt-6">
        <caption className="sr-only">Tipping ladder, round {round}</caption>
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">Position</span>
            </th>
            <th scope="col">Tipper</th>
            <th scope="col">Margin</th>
            <th scope="col">Gap</th>
            <th scope="col">Points</th>
          </tr>
        </thead>
        <tbody>
          {humans.flatMap((e, i) => {
            const you = e.tipper.id === youId;
            const tag = tags.get(e.tipper.id);
            const f = form.get(e.tipper.id);
            const row = (
              <tr key={e.tipper.id}>
                <td className="font-semibold">
                  {e.tied ? "=" : ""}
                  {e.position}
                  <Movement n={e.movement} />
                </td>
                <th scope="row">
                  <span className="flex items-center gap-3">
                    {e.tipper.favTeam ? <TeamBadge name={e.tipper.favTeam} size="sm" /> : <span className="blank-tile w-[46px] shrink-0" />}
                    <span className="min-w-0">
                      {you ? <mark className="wrap-anywhere">{e.tipper.name}</mark> : <span className="wrap-anywhere">{e.tipper.name}</span>}
                      {you && <span className="caption"> you</span>}
                      {(f || tag) && (
                        <span className="caption mt-0.5 flex flex-wrap gap-x-2 font-medium">
                          {f && <FormTag form={f} />}
                          {tag}
                        </span>
                      )}
                    </span>
                  </span>
                </th>
                <td>{e.marginScore}</td>
                <td>
                  <Gap behind={top - e.points} />
                </td>
                <td className="figure">{e.points}</td>
              </tr>
            );
            return model && i === lineAt ? [modelRow, row] : [row];
          })}
          {lineAt === humans.length && modelRow}
        </tbody>
      </table>
      <p className="caption mt-3">Margin is how far out your margin tips have been, added up. The lowest wins a tie on points.</p>
    </>
  );
}

/** How the points work, as the database scores them (lib/rules.ts). Tips links here. */
function Rules() {
  return (
    <details id="points" className="mt-4">
      <summary className="link link-row">How the points work</summary>
      <ul className="support mt-1 max-w-[56ch] list-disc space-y-2 pl-5">
        <li>One point for every winner you tip. A draw counts for both teams.</li>
        <li>Each game locks at its own kickoff. Forget one and your auto-tip goes in: the home team, the crowd or the NRL ladder, whichever you chose in your account.</li>
        <li>
          Tip every winner in a round of {BONUS_MIN_GAMES} or more games, without an auto-tip, and you get a bonus point.
        </li>
        <li>
          One game a round is the margin game. However far out you are adds to your margin, and the lowest margin wins a tie on points. Leave it
          blank and it&rsquo;s {DEFAULT_MARGIN}.
        </li>
        <li>The Model tips too. It sits on the ladder but isn&rsquo;t ranked.</li>
      </ul>
    </details>
  );
}

/** A round cell's fill: more of the heat colour for a bigger share of the round's games. Nobody gets
 *  fewer than a couple right, so the scale starts there. */
const heat = (pts: number, games: number) => {
  const share = Math.min(1, pts / Math.max(1, games));
  return `color-mix(in oklab, var(--color-heat) ${Math.round(100 * Math.max(0, (share - 0.2) / 0.8))}%, var(--color-paper-2))`;
};

function RoundGrid({ ladder, youId, latest }: { ladder: LadderEntry[]; youId: string; latest: { href: string; title: string } }) {
  const rounds = ladder[0].rounds.map((r) => r.round);
  const humans = ladder.filter((e) => !e.tipper.isModel);
  // A round's best score among the tippers (the Model isn't competing for it).
  const best = Object.fromEntries(rounds.map((r, i) => [r, Math.max(...humans.map((e) => e.rounds[i].correct + e.rounds[i].bonus))]));
  const any = (f: (s: LadderEntry["rounds"][number]) => boolean) => ladder.some((e) => e.rounds.some(f));
  const key = [
    "Right tips each round: the stronger the green, the better the round.",
    "A bar under the score marks the best of the tippers.",
    ...(any((s) => !!s.partial) ? ["An outlined round is still going."] : []),
    ...(any((s) => s.bonus > 0) ? ["+ is a perfect-round bonus."] : []),
    ...(any((s) => s.autoTips > 0) ? ["* means an auto-tip filled a forgotten game."] : []),
  ];

  return (
    <section className="mt-10">
      <div className="flex items-center justify-between gap-4">
        <h2 id="by-round" className="title">
          Round by round
        </h2>
        <Link href={latest.href} className="link link-row text-right">
          {latest.title} scores
        </Link>
      </div>
      <p className="caption mt-2">{key.join(" ")}</p>
      {/* Opens at the latest round; earlier ones are a swipe away. */}
      <ScrollToEnd labelledBy="by-round" className="relative mt-3 overflow-x-auto">
        <table className="heat">
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Tipper</span>
              </th>
              {rounds.map((r) => (
                <th key={r} scope="col">
                  <span className="sr-only">Round </span>
                  {r}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ladder.map((e) => {
              const name = e.tipper.isModel ? "Model" : e.tipper.name;
              return (
                <tr key={e.tipper.id}>
                  <th scope="row">
                    <span className="block max-w-28 truncate">{e.tipper.id === youId ? <mark>{name}</mark> : name}</span>
                  </th>
                  {e.rounds.map((s) => {
                    const pts = s.correct + s.bonus;
                    const detail = [
                      ` of ${s.games}`,
                      ...(s.bonus > 0 ? ["plus a bonus point"] : []),
                      ...(s.autoTips > 0 ? [`${s.autoTips} auto-tip${s.autoTips === 1 ? "" : "s"}`] : []),
                      ...(s.partial ? ["round in progress"] : []),
                    ].join(", ");
                    return (
                      <td
                        key={s.round}
                        title={`${name}, round ${s.round}: ${s.correct}${detail}`}
                        data-best={!s.partial && !e.tipper.isModel && pts === best[s.round] ? "" : undefined}
                        data-partial={s.partial ? "" : undefined}
                        style={s.partial ? undefined : { backgroundColor: heat(pts, s.games) }}
                      >
                        {s.correct}
                        {s.bonus > 0 && "+"}
                        {s.autoTips > 0 && "*"}
                        <span className="sr-only">{detail}</span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </ScrollToEnd>
    </section>
  );
}

function Stats({ stats }: { stats: LadderView["stats"] }) {
  const streak = stats.longestStreak[0];
  const upset = stats.biggestUpset;
  const perfect = stats.perfectRounds;
  const rows: { figure: string; label: string; detail: string }[] = [
    {
      figure: streak && streak.length > 0 ? String(streak.length) : "0",
      label: "Longest streak",
      detail:
        streak && streak.length > 0
          ? `${streak.tipper.name}, ${streak.endedRound == null ? "still going" : `ended in round ${streak.endedRound}`}.`
          : "Nobody yet.",
    },
    {
      figure: upset ? `${Math.round(upset.modelChance * 100)}%` : "0",
      label: "Biggest upset",
      detail: upset
        ? `${upset.tipper.name} tipped ${upset.team} over ${upset.opponent} in round ${upset.round}, when the Model gave them ${Math.round(upset.modelChance * 100)}%.`
        : "Nobody yet.",
    },
    {
      figure: String(perfect.reduce((n, p) => n + p.rounds.length, 0)),
      label: "Perfect rounds",
      detail:
        perfect.length === 0
          ? "Nobody yet."
          : `${perfect.map((p) => `${p.tipper.name} (round${p.rounds.length > 1 ? "s" : ""} ${p.rounds.join(", ")})`).join(", ")}.`,
    },
  ];
  return (
    <section aria-labelledby="season-stats" className="mt-10">
      <h2 id="season-stats" className="title">
        Bragging rights
      </h2>
      <dl className="mt-2 divide-y divide-rule">
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-3">
            <dt className="font-semibold">{r.label}</dt>
            <dd className="figure row-span-2">{r.figure}</dd>
            <dd className="support">{r.detail}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
