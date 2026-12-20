import { GameRow, WeatherCredit } from "@/components/game-row";
import {
  EmptyState,
  FeaturedGame,
  ModelRecordStrip,
  RecapPanel,
  RoundHeading,
} from "@/components/home-sections";
import { JoinSheet } from "@/components/join-sheet";
import { LoadError } from "@/components/load-error";
import { SampleBar, type SampleState } from "@/components/sample-bar";
import { groupLadder, ladder as buildLadder, ladderBefore, seasonAt } from "@/lib/ladder";
import { buildRound, type RoundView as Round } from "@/lib/round";
import type { RoundComp } from "@/lib/comp";
import type { Tip } from "@/lib/types";
import { Dashboard, SeasonWrap } from "@/components/dashboard";
import { todos } from "@/lib/dashboard";
import { dashboardComps } from "@/lib/dashboard-data";
import { choiceOf, sampleGroups } from "@/lib/groups-server";
import { finalLadder, liveHome, viewerRoundComp, viewerStatus, type LiveHome } from "@/lib/source";
import {
  margins,
  MODEL_ID,
  modelRecord,
  NEXT_ROUND,
  round10,
  SAMPLE_NOW,
  tippers,
  tips,
  YOU_ID,
  YOUR_EARLY_TIP_COUNT,
} from "@/lib/sample";

const STATES: SampleState[] = ["recap", "open", "live", "pending", "offseason", "error"];


export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const live = await liveHome(new Date());
  if (live) {
    const comp = live.kind === "round" ? await viewerRoundComp(live.round) : null;
    // A signed-in tipper in a comp season gets their week at a glance; anyone else the round.
    if (live.kind === "round" && comp) return <LiveDashboard live={live} comp={comp} />;
    return <LiveHomePage live={live} />;
  }
  const state: SampleState = STATES.includes(params.state as SampleState) ? (params.state as SampleState) : "open";
  const signedIn = params.as !== "guest";

  if (state === "pending" || state === "offseason" || state === "error") {
    // The sample's off-season looks back at its latest replayed round, with the ladder as it stood then.
    const off = state === "offseason";
    const groups = off && signedIn ? await sampleGroups(params.group) : null;
    const season = seasonAt("recap");
    return (
      <main>
        {state === "error" ? <LoadError /> : <EmptyState kind={state} lastRound={off ? { season: round10.season, round: round10.round } : undefined} />}
        {groups && <SeasonWrap season={round10.season} ladder={groups.memberIds ? groupLadder(season, groups.memberIds) : buildLadder(season)} youId={YOU_ID} />}
        {state !== "error" && !signedIn && <JoinBelow />}
        <ModelRecordStrip record={modelRecord} />
        <SampleBar state={state} signedIn={signedIn} />
      </main>
    );
  }

  if (signedIn) return <SampleDashboard state={state} group={params.group} />;
  const view = buildRound({ data: round10, now: new Date(SAMPLE_NOW[state]), tips: [], tippers, ladderBefore: ladderBefore(round10.round) });
  return (
    <main>
      <RoundView view={view} nextRound={NEXT_ROUND} join="out" />
      <ModelRecordStrip record={modelRecord} />
      <SampleBar state={state} signedIn={false} />
    </main>
  );
}

/** The way into the comp, under a message that comes first. */
function JoinBelow({ signedIn }: { signedIn?: boolean }) {
  return (
    <div className="mt-10 max-w-[34rem]">
      <JoinSheet signedIn={signedIn} />
    </div>
  );
}

/** The round as anyone sees it: what the comp is and how to join it, the Model's calls on every game, then the
 *  results. `join` is null for someone who's already in (or when there's no comp to join). */
function RoundView({ view, nextRound, recap, join }: { view: Round; nextRound?: typeof NEXT_ROUND; recap?: string | null; join: "out" | "new" | null }) {
  const over = view.phase === "recap";
  const games = over ? view.games : view.games.filter((g) => !g.featured);
  return (
    <>
      <RoundHeading view={view} title={over ? `${view.title} wrap` : undefined} />
      {/* The sheet and the margin game sit side by side on a wide screen, with the games across the page below. */}
      <div className={join ? "split split-even" : "max-w-[34rem]"}>
        {join && (
          <div>
            <JoinSheet signedIn={join === "new"} />
          </div>
        )}
        <div>
          {over ? (
            <RecapPanel view={view} signedIn={false} tipsBy={() => []} nextRound={nextRound} heading={false} />
          ) : (
            <FeaturedGame game={view.featured} />
          )}
          {over && recap && <p className="mt-4 max-w-[56ch] text-ink-2">{recap}</p>}
        </div>
      </div>
      <h2 className="title mt-10">{over ? "Results" : "Other games"}</h2>
      <ul className="gamegrid mt-2 max-lg:divide-y max-lg:divide-rule">
        {games.map((g) => (
          <GameRow key={g.match.id} game={g} />
        ))}
      </ul>
      <WeatherCredit games={games} />
    </>
  );
}

/** Each tipper's tips in the round's order. */
const tipsIn = (view: Round, all: Tip[]) => (id: string) => view.games.map((g) => all.find((t) => t.tipperId === id && t.matchId === g.match.id)?.team);

/** The dashboard from the database: the round as the viewer's group sees it, and their other comps. */
async function LiveDashboard({ live, comp }: { live: Extract<LiveHome, { kind: "round" }>; comp: RoundComp }) {
  const now = new Date();
  const view = buildRound({ data: live.round, now, tips: comp.tips, tippers: comp.tippers, ladderBefore: comp.ladderBefore, youId: comp.youId });
  const { lms, dallyM } = await dashboardComps();
  const items = todos({ view, now, yourMargin: comp.yourMargin, lms: lms?.todo ?? null, dallyM: dallyM?.todo ?? null });
  return (
    <main>
      <Dashboard view={view} items={items} youId={comp.youId} tipsBy={tipsIn(view, comp.tips)} recap={live.recap} lms={lms} dallyM={dallyM} groups={comp.groups} />
      {live.record && <ModelRecordStrip record={live.record} />}
    </main>
  );
}

/** The sample's dashboard: the sample week as Sully sees it, kept to a sample group when one is chosen. */
async function SampleDashboard({ state, group }: { state: "open" | "live" | "recap"; group?: string }) {
  const now = new Date(SAMPLE_NOW[state]);
  const g = await sampleGroups(group);
  const inGroup = (id: string) => !g.memberIds || g.memberIds.has(id) || id === MODEL_ID;
  const view = buildRound({
    data: round10,
    now,
    tips: tips.filter((t) => inGroup(t.tipperId)),
    tippers: tippers.filter((t) => inGroup(t.id)),
    ladderBefore: ladderBefore(round10.round).filter((r) => inGroup(r.tipperId)),
    youId: YOU_ID,
    yourTipLimit: state === "open" ? YOUR_EARLY_TIP_COUNT : undefined,
  });
  const yourMargin = view.featured.yourTip ? margins.find((m) => m.tipperId === YOU_ID)?.margin : undefined;
  const { lms, dallyM } = await dashboardComps(group);
  const items = todos({ view, now, yourMargin, lms: lms?.todo ?? null, dallyM: dallyM?.todo ?? null });
  return (
    <main>
      <Dashboard view={view} items={items} youId={YOU_ID} tipsBy={tipsIn(view, tips)} lms={lms} dallyM={dallyM} groups={choiceOf(g)} />
      <ModelRecordStrip record={modelRecord} />
      <SampleBar state={state} signedIn />
    </main>
  );
}

/** The home page from the database for anyone without a dashboard: signed out, not in the comp, or the off-season. */
async function LiveHomePage({ live }: { live: LiveHome }) {
  const viewer = await viewerStatus();
  const join = viewer === "out" || viewer === "new" ? viewer : null;
  if (live.kind === "offseason") {
    const final = viewer === "in" ? await finalLadder() : null;
    return (
      <main>
        <EmptyState kind="offseason" lastRound={live.lastRound ?? undefined} />
        {final && <SeasonWrap {...final} />}
        {join && <JoinBelow signedIn={join === "new"} />}
        {live.record && <ModelRecordStrip record={live.record} />}
      </main>
    );
  }
  const view = buildRound({ data: live.round, now: new Date(), tips: [], tippers: [], ladderBefore: [] });
  return (
    <main>
      <RoundView view={view} recap={live.recap} join={join} />
      {live.record && <ModelRecordStrip record={live.record} />}
    </main>
  );
}
