import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  DriversSection, EloSection, HeadToHead, MatchHeading, MatchTabs, matchTab, OddsSection, PreviewSection, TeamLists, TipLine,
  TipSheet, VoiceList, WeatherLine,
} from "@/components/match-sections";
import { SampleNote } from "@/components/sample-note";
import { sampleDrivers } from "@/lib/drivers";
import { matchElo } from "@/lib/elo";
import { sampleOddsHistory } from "@/lib/odds-history";
import { CURRENT_ROUND, findSampleMatch, sampleRoundView, tipsOn, verdictFor, voicesFor } from "@/lib/match";
import { buildRound } from "@/lib/round";
import { SAMPLE_NOW, tippers, YOU_ID, YOUR_EARLY_TIP_COUNT } from "@/lib/sample";
import { liveMatch, viewerRoundComp, type LiveMatch } from "@/lib/source";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const live = await liveMatch(id);
  const m = (live === undefined ? findSampleMatch(id)?.round.data : live?.round)?.matches.find((x) => x.id === id);
  return { title: m ? `${m.home} v ${m.away} · Full Credit` : "Match · Full Credit" };
}

export default async function MatchPage({ params, searchParams }: Props) {
  const { id } = await params;
  const query = await searchParams;
  const live = await liveMatch(id);
  if (live === null) notFound();
  if (live) return <LiveMatchPage id={id} live={live} query={query} />;
  const found = findSampleMatch(id);
  if (!found) notFound();

  // The current sample round can be viewed before kickoff or after full time; older rounds are graded.
  const current = found.round.data.round === CURRENT_ROUND;
  const state = current && query.state === "final" ? "final" : current ? "open" : "final";
  const view = sampleRoundView(found.round, state === "open" ? SAMPLE_NOW.open : SAMPLE_NOW.recap);
  const game = view.games.find((g) => g.match.id === id)!;
  if (state === "open") {
    // Before lockout the viewer has only tipped the round's first few games.
    const tipped = view.games.slice(0, YOUR_EARLY_TIP_COUNT).some((g) => g.match.id === id);
    if (!tipped) game.yourTip = undefined;
  }

  const voices = voicesFor(game, found.detail);
  const drivers = sampleDrivers(id);
  // Before kickoff the closing price isn't known yet.
  const sheet = sampleOddsHistory(id);
  const odds = sheet && state === "open" ? { ...sheet, points: sheet.points.slice(0, 1) } : sheet;
  const verdict = verdictFor(voices, game.status === "final");
  const tab = matchTab(query.tab);
  const qs = new URLSearchParams(Object.entries(query).filter((e): e is [string, string] => e[1] != null)).toString();

  return (
    <main>
      <div className="split lg:grid-rows-[auto_1fr]">
        <div>
          <MatchHeading game={game} verdict={verdict} voices={voices} />
          <TipSheet game={game} />
        </div>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <VoiceList game={game} voices={voices} />
          <TipLine game={game} sides={tipsOn(game, found.round.tips, tippers, YOU_ID)} />
          {drivers && <DriversSection game={game} drivers={drivers} />}
        </div>
        <div className="lg:col-start-1">
          <MatchTabs id={id} tab={tab} query={qs} />
          {tab === "teams" ? (
            <TeamLists game={game} detail={found.detail} before={game.status === "upcoming"} />
          ) : tab === "odds" ? (
            <OddsSection game={game} history={odds} />
          ) : tab === "elo" ? (
            <EloSection game={game} elo={matchElo(game.match, found.detail.neutral)} />
          ) : (
            <HeadToHead game={game} detail={found.detail} />
          )}
        </div>
      </div>
      <SampleNote
        states={
          current
            ? [
                { href: `/match/${id}?tab=${tab}`, label: "Before kickoff", on: state === "open" },
                { href: `/match/${id}?state=final&tab=${tab}`, label: "Full time", on: state === "final" },
              ]
            : undefined
        }
      >
        The real 2026 Round {found.round.data.round} replay: Tuesday predictions and what drove them, the bookies&rsquo; opening and
        closing price, Elo, team lists and the result. Your tip is made up.
      </SampleNote>
    </main>
  );
}

/** A game from the database, as it stands now. A signed-in tipper also gets their own tip, and everyone's
 *  once it has kicked off (row-level security hides them until then). */
async function LiveMatchPage({ id, live, query }: { id: string; live: LiveMatch; query: Record<string, string | undefined> }) {
  const comp = await viewerRoundComp(live.round);
  const view = buildRound({ data: live.round, now: new Date(), tips: comp?.tips ?? [], tippers: comp?.tippers ?? [], ladderBefore: [], youId: comp?.youId });
  const game = view.games.find((g) => g.match.id === id)!;
  const voices = voicesFor(game, live.detail);
  const verdict = verdictFor(voices, game.status === "final");
  const tab = matchTab(query.tab);
  const qs = new URLSearchParams(Object.entries(query).filter((e): e is [string, string] => e[1] != null)).toString();
  return (
    <main>
      <div className="split lg:grid-rows-[auto_1fr]">
        <div>
          <MatchHeading game={game} verdict={verdict} voices={voices} />
          <WeatherLine match={game.match} />
          <TipSheet game={game} />
        </div>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <VoiceList game={game} voices={voices} />
          <TipLine game={game} sides={comp && tipsOn(game, comp.tips, comp.tippers, comp.youId)} />
          {live.drivers && <DriversSection game={game} drivers={live.drivers} />}
          {/* A preview is for before the game; once it's final the result says it all. */}
          {live.preview && game.status !== "final" && <PreviewSection preview={live.preview} />}
        </div>
        <div className="lg:col-start-1">
          <MatchTabs id={id} tab={tab} query={qs} />
          {tab === "teams" ? (
            <TeamLists game={game} detail={live.detail} before={game.status === "upcoming"} />
          ) : tab === "odds" ? (
            <OddsSection game={game} history={live.odds} />
          ) : tab === "elo" ? (
            <EloSection game={game} elo={live.elo} />
          ) : (
            <HeadToHead game={game} detail={live.detail} />
          )}
        </div>
      </div>
    </main>
  );
}
