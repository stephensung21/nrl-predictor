import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CompareBars, FlowDiagram, IconList } from "@/components/art/diagrams";
import { Pictogram } from "@/components/art/pictogram";

export const metadata: Metadata = { title: "How the Model works · Full Credit" };

// Every figure on this page comes from the project's reports: reports/final_2026.md (the 2026
// test season, all 213 games) and reports/backtest.md (2023-25). Nothing here is sample data.
const TEST_2026 = [
  { name: "The Model (with odds)", logLoss: 0.6516, brier: 0.2289, accuracy: 0.6714, main: true },
  { name: "The Model without odds", logLoss: 0.6553, brier: 0.2306, accuracy: 0.6291 },
  { name: "Bookies’ closing price", logLoss: 0.653, brier: 0.2286, accuracy: 0.615 },
  { name: "Bookies’ opening price", logLoss: 0.6632, brier: 0.2342, accuracy: 0.6244 },
  { name: "Elo", logLoss: 0.66, brier: 0.2333, accuracy: 0.6244 },
  { name: "Always the home team", logLoss: 0.6903, brier: 0.2486, accuracy: 0.5446 },
];
const BACKTEST = [
  { name: "The Model (with odds)", logLoss: 0.621 },
  { name: "The Model without odds", logLoss: 0.626 },
  { name: "Bookies’ opening price", logLoss: 0.633 },
  { name: "Elo", logLoss: 0.638 },
];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-10 lg:mt-0 lg:grid lg:grid-cols-[18rem_minmax(0,38rem)] lg:gap-x-16 lg:py-10">
      <h2 id={id} className="title">
        {title}
      </h2>
      <div className="mt-3 grid gap-5 lg:mt-0">{children}</div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <main>
      <div className="pt-4">
        <h1 className="headline">
          How the Model works
        </h1>
        <p className="mt-3 max-w-[56ch]">
          It predicts every NRL game from results, team lists and player form, and it&rsquo;s graded against the bookies and Elo
          every week, losses included.
        </p>
      </div>

      <Link
        href="/model"
        className="roundlink mt-6 lg:max-w-[34rem]"
      >
        See how it&rsquo;s going this season
        <ChevronRight className="size-5 shrink-0" aria-hidden />
      </Link>

      <Section id="what" title="What it is">
        <p>
          A machine-learning model that gives every game a win chance, a margin and a total, which together make its predicted
          score. It tips whichever team it gives the better chance, and it&rsquo;s a tipper in the comp too: it tips its last
          prediction before kickoff and never forgets a game.
        </p>
      </Section>

      <Section id="inputs" title="What goes in">
        <FlowDiagram
          label="What goes into the Model and what comes out"
          inputs={[
            { icon: "ratings", title: "Team ratings", note: "Elo and a margin rating, from every result since 2009" },
            { icon: "lineup", title: "Tuesday’s team lists", note: "A rating for every player, the spine, stars out" },
            { icon: "calendar", title: "The situation", note: "Rest, travel, home ground, Origin, a wet ground" },
            { icon: "tag", title: "Opening prices", note: "The bookies’ first line: the main Model only" },
          ]}
          centre={{ title: "The Model", note: "Frozen before the season" }}
          outputs={[
            { icon: "dial", title: "Win chance", note: "Roosters 74%" },
            { icon: "short-bars", title: "Margin and total", note: "So a score: 32 to 18" },
            { icon: "tick", title: "Its tip", note: "Always the team it backs" },
          ]}
        />
      </Section>

      <Section id="versions" title="Two versions">
        <ul className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <li className="flex items-start gap-3">
            <Pictogram name="tag" size={32} className="text-ink-2" />
            <span>
              <span className="block font-semibold">With odds: the main Model</span>
              <span className="support mt-0.5 block">The more accurate one. It tips in the comp and shows on the Round page.</span>
            </span>
          </li>
          <li className="flex items-start gap-3">
            <Pictogram name="hidden" size={32} className="text-ink-2" />
            <span>
              <span className="block font-semibold">Without odds</span>
              <span className="support mt-0.5 block">
                Never sees a price, so it&rsquo;s an independent opinion of the bookies: the one on{" "}
                <Link href="/odds" className="link">
                  Model vs market
                </Link>
                .
              </span>
            </span>
          </li>
        </ul>
      </Section>

      <Section id="tested" title="How it was tested">
        <p>
          Only ever on seasons it never saw while being built: 2023 to 2025, then the whole 2026 season, predicted once with
          everything fixed in advance.
        </p>
        <CompareBars
          caption="Winners tipped in 2026, all 213 games, from a coin toss (50%)"
          min={50}
          max={75}
          rows={[
            { label: "The Model", value: Math.round(TEST_2026[0].accuracy * 100), series: "model" },
            { label: "Bookies’ favourite", value: Math.round(TEST_2026[3].accuracy * 100), series: "market" },
            { label: "Elo", value: Math.round(TEST_2026[4].accuracy * 100), series: "elo" },
          ]}
        />
        <p>
          Its win chances matched the bookies&rsquo; closing prices, the market&rsquo;s sharpest: level with the best, not ahead.
          It&rsquo;s frozen before each season; refitting it every week made no clear difference.
        </p>
      </Section>

      <Section id="limits" title="Where it falls down">
        <IconList
          items={[
            { icon: "cross", title: "It’s wrong about a third of the time.", note: "A 70% favourite still loses three games in ten." },
            {
              icon: "tag",
              title: "The bookies are hard to beat.",
              note: "Over 2026 it matched their closing prices; over 2023 to 2025 the closing prices were slightly better. It hasn’t beaten the market at its sharpest.",
            },
            { icon: "swap", title: "Late changes.", note: "It predicts from Tuesday’s lists and updates through the week, but a change an hour before kickoff can beat the last update." },
            { icon: "rain", title: "Weather.", note: "It isn’t known on Tuesday, so the predicted total doesn’t allow for rain." },
            { icon: "short-bars", title: "Not much data.", note: "About 200 games a season, and a new club like the Perth Bears starts with no history, so its early predictions will be rough." },
            { icon: "question", title: "It only knows the numbers.", note: "Mid-week injuries not on a team list, a coach under pressure or a dead rubber are invisible to it." },
          ]}
        />
      </Section>

      <details className="group mt-10 border-y border-rule">
        <summary className="flex cursor-pointer list-none min-h-14 items-center justify-between font-semibold hover:underline [&::-webkit-details-marker]:hidden">
          The technical details
          <ChevronRight className="size-5 text-muted group-open:rotate-90" aria-hidden />
        </summary>
        <div className="grid gap-4 pb-6 *:min-w-0 lg:ml-[22rem] lg:max-w-[38rem]">
          <p>
            <span className="font-semibold">Models.</span> Each version is an ensemble: the average of a regularised
            linear model and a LightGBM model. There are three targets: home win (a probability), margin and total points. The
            main version adds the opening price, line and total as inputs.
          </p>
          <p>
            <span className="font-semibold">Features.</span> Elo and a team margin rating; player ratings (an adjusted
            plus-minus per player, summed over the named 17, with rookies, missing regulars and star absences); context (rest,
            travel, neutral venue, the Origin period, a wet ground); and, for the main version, the odds. Everything about a game is built only from
            what was known before it.
          </p>
          <p>
            <span className="font-semibold">Freezing.</span> Before each season the models are refitted once on
            every season since 2021 and frozen; during the season only the features update.
          </p>
          <p>
            <span className="font-semibold">2026 test season</span> (all 213 games, run once). Lower log loss and Brier
            score are better.
          </p>
          <table className="w-full text-[0.9375rem]">
            <thead>
              <tr className="caption text-left *:pb-2 *:font-medium">
                <th scope="col">Forecaster</th>
                <th scope="col" className="pl-2 text-right">
                  Log loss
                </th>
                <th scope="col" className="pl-2 text-right">
                  Brier
                </th>
                <th scope="col" className="pl-2 text-right">
                  Right
                </th>
              </tr>
            </thead>
            <tbody>
              {TEST_2026.map((r) => (
                <tr key={r.name} className="border-t border-rule *:py-2.5">
                  <th scope="row" className={`text-left leading-tight ${r.main ? "font-semibold" : "font-medium"}`}>
                    {r.name}
                  </th>
                  <td className="pl-2 text-right">{r.logLoss.toFixed(4)}</td>
                  <td className="pl-2 text-right">{r.brier.toFixed(4)}</td>
                  <td className="pl-2 text-right">{(r.accuracy * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            <span className="font-semibold">2023 to 2025 backtest</span> (each season predicted by models built only on
            the seasons before it), log loss:{" "}
            {BACKTEST.map((b, i) => (
              <span key={b.name}>
                {b.name.replace("The Model", "the Model").replace("Bookies", "bookies")}{" "}
                <span className="font-semibold">{b.logLoss.toFixed(3)}</span>
                {i < BACKTEST.length - 1 ? "; " : "."}
              </span>
            ))}
          </p>
          <p className="caption">Source: the project&rsquo;s reports (final_2026.md and backtest.md).</p>
        </div>
      </details>
    </main>
  );
}
