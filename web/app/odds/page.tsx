import type { Metadata } from "next";
import Link from "next/link";
import { StepLink } from "@/components/home-sections";
import { LocalTime } from "@/components/local-time";
import { BIG_GAP, EdgeRow, gapOf, OddsGameRow, RightTips, TrackKey } from "@/components/odds-sections";
import { SampleNote } from "@/components/sample-note";
import { Calibration, ProfitChart, TipsVsMarketChart } from "@/components/season-charts";
import { calibration, profitCurve, rankedBets, SERIES, STAKE_SHARE, tipsCorrect, tipsVsMarket, underdogBets, valueUnderdog } from "@/lib/odds";
import { oddsSource, type OddsSource } from "@/lib/source";
import type { Edge } from "@/lib/types";

export const metadata: Metadata = { title: "Model vs market · Full Credit" };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

/** Two or three games abreast, and the charts side by side, on a wide screen (DESIGN.md, Layout). */
const WIDE = "md:relative md:left-1/2 md:w-[min(60rem,calc(100vw-4rem))] md:-translate-x-1/2 lg:static lg:w-auto lg:translate-x-0";

export default async function OddsPage({ searchParams }: Props) {
  const q = await searchParams;
  const tab = q.tab === "season" ? "season" : "round";
  const src = await oddsSource();

  return (
    <main className={WIDE}>
      <div className="pt-4">
        <h1 className="headline">Model vs market</h1>
        <p className="support mt-1 max-w-[56ch]">
          This Model ignores the bookies&rsquo; prices, so it&rsquo;s independent of them. The Round page uses the Model with odds.
        </p>
      </div>

      <nav aria-label="Model vs market" className="mt-4 flex gap-2">
        {(
          [
            ["round", "This round", "/odds"],
            ["season", "Season", "/odds?tab=season"],
          ] as const
        ).map(([t, label, href]) => (
          <Link key={t} href={href} aria-current={tab === t ? "page" : undefined} className="pill">
            {label}
          </Link>
        ))}
      </nav>

      {tab === "round" ? <RoundTab q={q} src={src} /> : <SeasonTab src={src} />}

      <p className="caption mt-10 max-w-[56ch]">
        Odds:{" "}
        <a href="https://www.aussportsbetting.com/data/" className="link">
          aussportsbetting.com
        </a>{" "}
        historical NRL odds{src.live ? " and Betr's live prices from The Odds API" : ""} (
        {src.rounds[0]?.games.find((g) => g.bookmaker)?.bookmaker ?? "BlueBet"} prices), with the bookmaker&rsquo;s margin removed.
      </p>
    </main>
  );
}

function RoundTab({ q, src }: { q: Record<string, string | undefined>; src: OddsSource }) {
  const rounds = src.rounds;
  const coming = src.upcoming.length > 0 && q.round == null ? <ComingGames edges={src.upcoming} /> : null;
  if (!rounds.length) {
    return coming ?? <p className="mt-6">No graded rounds yet this season.</p>;
  }
  const CURRENT = rounds.at(-1)!.round;
  const n = Number(q.round);
  const round = rounds.find((r) => r.round === n) ?? rounds.at(-1)!;
  // The sample's current round is viewed on Tuesday (opening prices only) unless you pick full time;
  // live, every round shown here is finished.
  const current = !src.live && round.round === CURRENT;
  const graded = !current || q.state === "recap";
  const prev = rounds.filter((r) => r.round < round.round).at(-1);
  const next = rounds.find((r) => r.round > round.round);
  const href = (r: number) => `/odds?round=${r}`;
  const name = (r: { round: number; title?: string }) => r.title ?? `Round ${r.round}`;

  const priced = round.games.filter((g) => g.openHomeProb != null);
  const splits = priced.filter((g) => g.modelHomeProb >= 0.5 !== g.openHomeProb! >= 0.5).length;
  const big = priced.filter((g) => (gapOf(g) ?? 0) >= BIG_GAP).length;

  return (
    <>
    {coming}
    <section aria-label={name(round)} className={coming ? "mt-12" : "mt-8"}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="title">{name(round)}</h2>
          <p className="support mt-1">{graded ? "Opening and closing prices, and results" : "Opening prices. Closing prices land at kickoff."}</p>
        </div>
        <nav aria-label="Rounds" className="flex gap-2">
          <StepLink to={prev && { round: prev.round, title: prev.title, href: href(prev.round) }} dir="prev" />
          <StepLink to={next && { round: next.round, title: next.title, href: href(next.round) }} dir="next" />
        </nav>
      </div>

      <p className="mt-4 max-w-[56ch]">
        {splits === 0
          ? "The Model and the opening price back the same team in every game."
          : `The Model and the opening price back different teams in ${splits} of ${priced.length} games.`}{" "}
        {big === 0 ? `None are ${BIG_GAP}% or more apart.` : `${big} ${big === 1 ? "is" : "are"} ${BIG_GAP}% or more apart.`}
      </p>
      <div className="mt-3">
        <TrackKey graded={graded} />
      </div>

      <ul className="mt-3 divide-y divide-rule md:grid md:grid-cols-2 md:gap-x-10 md:divide-y-0 xl:grid-cols-3 xl:gap-x-14 md:[&>li]:border-t md:[&>li]:border-rule">
        {round.games.map((g) => (
          <OddsGameRow key={g.matchId} g={g} graded={graded} />
        ))}
      </ul>

      {current && (
        <SampleNote
          states={[
            { href: `/odds?round=${CURRENT}`, label: "Tuesday", on: !graded },
            { href: `/odds?round=${CURRENT}&state=recap`, label: "After full time", on: graded },
          ]}
        >
          Real 2026 prices and Model numbers. Round {CURRENT} is the sample&rsquo;s current round.
        </SampleNote>
      )}
    </section>
    </>
  );
}

/** Games still to kick off: the Model's fair odds against Betr's latest price, and paper trading's bet. */
function ComingGames({ edges }: { edges: Edge[] }) {
  const rounds = [...new Set(edges.map((e) => e.round))];
  const latest = edges.map((e) => e.priceAt).filter((t): t is string => t != null).sort().at(-1);
  const ranked = rankedBets(edges);
  const bets = ranked.length;
  const dogs = edges.filter((e) => valueUnderdog(e)).length;
  const best = ranked[0];
  return (
    <section aria-labelledby="coming" className="mt-8">
      <h2 id="coming" className="title">
        {rounds.length === 1 ? `Round ${rounds[0]} prices` : "Prices coming up"}
      </h2>
      <p className="support mt-2 max-w-[56ch]">
        Fair odds from the Model with odds (the Round page&rsquo;s Model), against Betr&rsquo;s latest price
        {latest ? (
          <>
            {" "}(<LocalTime iso={latest} />)
          </>
        ) : null}
        . Edge is the Model&rsquo;s chance times the price, minus one.
      </p>
      <p className="mt-4 max-w-[56ch]">
        {latest == null
          ? "Betr hasn’t priced these games yet."
          : bets === 0
            ? "No paper bets: the Model doesn’t rate either side 2% better than Betr’s price in any game."
            : `Paper trading would back ${bets} of ${edges.length} games${dogs ? `, ${dogs} of them a value underdog` : ""}.`}{" "}
        Paper bets are tracked, not placed.
      </p>
      {best?.bet && (
        <p className="mt-2 max-w-[56ch]">
          <span className="font-semibold">Best bet: {best.bet.team}</span> at{" "}
          {(best.bet.side === "home" ? best.homeOdds : best.awayOdds)!.toFixed(2)}, +{Math.round(best.bet.edge * 100)}% edge.{" "}
          <span className="text-ink-2">
            Stake the same {STAKE_SHARE * 100}% of your bankroll on every bet, not more on the best one: bigger edges paid
            only a little more per bet out of sample, and flat stakes rode out the losing runs.
          </span>
        </p>
      )}
      <ul className="mt-3 divide-y divide-rule md:grid md:grid-cols-2 md:gap-x-10 md:divide-y-0 xl:grid-cols-3 xl:gap-x-14 md:[&>li]:border-t md:[&>li]:border-rule">
        {edges.map((e) => (
          <EdgeRow key={e.matchId} e={e} rank={e.bet ? { n: ranked.indexOf(e) + 1, of: bets } : undefined} />
        ))}
      </ul>
    </section>
  );
}

function SeasonTab({ src }: { src: OddsSource }) {
  const tips = tipsCorrect(src.games);
  if (!tips.games) {
    return <p className="mt-6">No graded games yet this season.</p>;
  }
  const vs = tipsVsMarket(src.games);
  const profit = profitCurve(src.bets);
  const dogs = profitCurve(underdogBets(src.bets));
  const cal = { model: calibration("model", src.games), market: calibration("market", src.games) };
  // Label the x-axis at the start of every sixth round, and the finals.
  const starts = vs
    .map((d, i) => ({ i, text: d.round, prev: vs[i - 1]?.round }))
    .filter((d) => d.text !== d.prev)
    .filter((d, k) => k % 6 === 0 || (/final/i.test(d.text) && !/final/i.test(d.prev ?? "")))
    .map((d) => ({ i: d.i, text: /final/i.test(d.text) ? "Finals" : d.text.replace("Round ", "R") }));

  return (
    <section aria-label={`${src.season} season`} className="mt-8">
      <h2 className="title">
        {src.season} {src.live ? "season" : "test season"}
      </h2>
      <p className="support mt-2">
        {tips.games} games (draws left out). The Model never saw any of them while it was being built.
      </p>

      <RightTips figures={[["model", tips.model], ["market", tips.market], ["elo", tips.elo]]} games={tips.games} />

      <div className="md:grid md:grid-cols-2 md:items-start md:gap-x-10 lg:gap-x-16">
        <section aria-labelledby="vs-market" className="mt-10">
          <h3 id="vs-market" className="title-s">
            Correct tips, compared with the bookies&rsquo; favourite
          </h3>
          <p className="support mt-2">
            Above zero: ahead of just tipping the favourite. The lines never stray far, which is the honest answer: the market is
            hard to beat.
          </p>
          <TipsVsMarketChart data={vs} series={[SERIES.model, SERIES.elo].map((s, i) => ({ ...s, key: i ? "elo" : "model" }))} roundStarts={starts} />
        </section>

        <section aria-labelledby="calibration" className="mt-10">
          <h3 id="calibration" className="title-s">
            When it says 70%, do they win 70%?
          </h3>
          <p className="support mt-2">
            Favourites grouped by the chance they were given, {cal.model.map((b) => b.n).join(", ")} games for the Model and{" "}
            {cal.market.map((b) => b.n).join(", ")} for the bookies. On the diagonal is perfectly calibrated.
          </p>
          <Calibration
            bins={cal}
            series={[
              { key: "model", label: SERIES.model.label, colour: SERIES.model.colour },
              { key: "market", label: "Bookies’ opening price", colour: SERIES.market.colour },
            ]}
          />
        </section>
      </div>

      <section aria-labelledby="bets" className="mt-10 md:max-w-[34rem] lg:grid lg:max-w-none lg:grid-cols-2 lg:items-start lg:gap-x-16">
        <div>
        <h3 id="bets" className="title-s">
          If you&rsquo;d bet it
        </h3>
        <p className="support mt-2">
          $10 on a team whenever the Model with odds (the Round page&rsquo;s Model, which paper trading bets on) rated them at
          least 2% better value than the opening price.
        </p>
        <p className="headline mt-4 font-semibold">
          {money(profit.profit)}
        </p>
        <p className="mt-1">
          from {profit.bets} bets (${profit.staked} staked), {profit.won} won.
        </p>
        {dogs.bets > 0 && (
          <p className="mt-1">
            Value underdogs, the teams it backed but tipped to lose: {money(dogs.profit)} from {dogs.bets} bets, {dogs.won} won.
          </p>
        )}
        </div>
        <ProfitChart data={profit.points} series={[{ key: "profit", label: "Running profit", colour: SERIES.model.colour }]} />
      </section>
    </section>
  );
}

/** "+$57.30", "−$4": a running profit. */
function money(x: number) {
  return `${x >= 0 ? "+" : "−"}$${Number.isInteger(x) ? Math.abs(x) : Math.abs(x).toFixed(2)}`;
}
