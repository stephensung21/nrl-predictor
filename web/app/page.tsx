import { GameRow, WeatherCredit } from "@/components/game-row";
import {
  EmptyState,
  FeaturedGame,
  ModelRecordStrip,
  RecapPanel,
  RoundHeading,
} from "@/components/home-sections";
import { SampleBar, type SampleState } from "@/components/sample-bar";
import { ladderBefore } from "@/lib/ladder";
import { buildRound, type RoundView as Round } from "@/lib/round";
import type { RoundComp } from "@/lib/comp";
import { Dashboard } from "@/components/dashboard";
import { todos } from "@/lib/dashboard";
import { dashboardComps } from "@/lib/dashboard-data";
import { choiceOf, sampleGroups } from "@/lib/groups-server";
import { liveHome, viewerRoundComp, type LiveHome } from "@/lib/source";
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
    return (
      <main>
        {/* The sample's off-season looks back at its latest replayed round. */}
        <EmptyState kind={state} lastRound={state === "offseason" ? { season: round10.season, round: round10.round } : undefined} />
        <ModelRecordStrip record={modelRecord} />
        <SampleBar state={state} signedIn={signedIn} />
      </main>
    );
  }

  if (signedIn) return <SampleDashboard state={state} group={params.group} />;
  const view = buildRound({ data: round10, now: new Date(SAMPLE_NOW[state]), tips: [], tippers, ladderBefore: ladderBefore(round10.round) });
  return (
    <main>
      <RoundView view={view} nextRound={NEXT_ROUND} />
      <ModelRecordStrip record={modelRecord} />
      <SampleBar state={state} signedIn={false} />
    </main>
  );
}

/** The round as anyone sees it: the Model's calls on every game, then the results. */
function RoundView({ view, nextRound, recap }: { view: Round; nextRound?: typeof NEXT_ROUND; recap?: string | null }) {
  const over = view.phase === "recap";
  const games = over ? view.games : view.games.filter((g) => !g.featured);
  return (
    <>
      {!over && <RoundHeading view={view} />}
      <div className="split">
        <div className="lg:col-start-2 lg:row-start-1">
          {over ? <RecapPanel view={view} signedIn={false} tipsBy={() => []} nextRound={nextRound} /> : <FeaturedGame game={view.featured} />}
          {over && recap && <p className="mt-4 max-w-[56ch] text-ink-2">{recap}</p>}
        </div>
        <div>
          <h2 className="title mt-10">{over ? "Results" : "Other games"}</h2>
          <ul className="gamegrid mt-2 max-lg:divide-y max-lg:divide-rule">
            {games.map((g) => (
              <GameRow key={g.match.id} game={g} />
            ))}
          </ul>
          <WeatherCredit games={games} />
        </div>
      </div>
    </>
  );
}

/** The dashboard from the database: the round as the viewer's group sees it, and their other comps. */
async function LiveDashboard({ live, comp }: { live: Extract<LiveHome, { kind: "round" }>; comp: RoundComp }) {
  const now = new Date();
  const view = buildRound({ data: live.round, now, tips: comp.tips, tippers: comp.tippers, ladderBefore: comp.ladderBefore, youId: comp.youId });
  const { lms, dallyM } = await dashboardComps();
  const items = todos({ view, now, yourMargin: comp.yourMargin, lms: lms?.todo ?? null, dallyM: dallyM?.todo ?? null });
  return (
    <main>
      <Dashboard view={view} items={items} youId={comp.youId} lms={lms} dallyM={dallyM} groups={comp.groups} />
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
      <Dashboard view={view} items={items} youId={YOU_ID} lms={lms} dallyM={dallyM} groups={choiceOf(g)} />
      <ModelRecordStrip record={modelRecord} />
      <SampleBar state={state} signedIn />
    </main>
  );
}

/** The home page from the database for anyone without a dashboard: signed out, not in the comp, or the off-season. */
function LiveHomePage({ live }: { live: LiveHome }) {
  if (live.kind === "offseason") {
    return (
      <main>
        <EmptyState kind="offseason" lastRound={live.lastRound ?? undefined} />
        {live.record && <ModelRecordStrip record={live.record} />}
      </main>
    );
  }
  const view = buildRound({ data: live.round, now: new Date(), tips: [], tippers: [], ladderBefore: [] });
  return (
    <main>
      <RoundView view={view} recap={live.recap} />
      {live.record && <ModelRecordStrip record={live.record} />}
    </main>
  );
}
