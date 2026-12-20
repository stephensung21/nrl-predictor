import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { RightTips } from "@/components/odds-sections";
import { PageMessage } from "@/components/page-message";
import { SampleNote } from "@/components/sample-note";
import { ModelBadge, TeamBadge } from "@/components/team-badge";
import { compSeason, COMP_FIRST_SEASON, readLadder } from "@/lib/comp";
import { compPlace, modelRecord, type CompPlace, type ModelCall, type SeasonRecord } from "@/lib/model-record";
import { MATCH_DETAILS } from "@/lib/sample-archive";
import { liveModelRecord } from "@/lib/source";
import { tippingLive } from "@/lib/supabase";
import { serverClient } from "@/lib/supabase-server";

export const metadata: Metadata = { title: "The Model · Full Credit" };
// Live, the comp line depends on who's signed in.
export const dynamic = "force-dynamic";

export default async function ModelPage() {
  const live = await liveModelRecord();
  if (live === undefined) {
    const r = modelRecord("open");
    return (
      <main>
        <ModelRecordView
          record={r}
          subtitle={`2026 so far, Rounds 1 to ${r.lastRound}`}
          comp={r.comp}
          // Only the sample's replay rounds have match pages; the rest stay plain rows.
          hasPage={(id) => !!MATCH_DETAILS[id]}
        />
        <SampleNote>
          Real 2026 games and the Model&rsquo;s real tips from its test season. Round 10 is the sample&rsquo;s current round.
          Rounds 3 and 5 show the 7 games in their replays, so one game from each is left out. The tippers it&rsquo;s compared
          with are made up.
        </SampleNote>
      </main>
    );
  }
  if (live === null) return <PageMessage art="empty-pitch" title="No games graded yet." body="The Model's record starts once its first predicted game is played." />;
  return (
    <main>
      <ModelRecordView
        record={live.record}
        subtitle={`${live.season}, ${live.record.games} game${live.record.games === 1 ? "" : "s"} graded`}
        comp={await liveCompPlace(live.season)}
        hasPage={() => true}
      />
    </main>
  );
}

/** The Model's place in the comp, for a signed-in tipper in a comp season; null otherwise (the
 * ladder is only for tippers, and seasons before the comp's first have no real tips). */
async function liveCompPlace(season: number): Promise<CompPlace | null> {
  if (!tippingLive || season < COMP_FIRST_SEASON) return null;
  const sb = (await serverClient())!;
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return null;
  const { data: me } = await sb.from("profiles").select("id").eq("id", auth.user.id).maybeSingle();
  if (!me || (await compSeason(sb)) !== season) return null;
  const view = await readLadder(sb, season);
  return view ? compPlace(view.ladder) : null;
}

function ModelRecordView({
  record: r,
  subtitle,
  comp,
  hasPage,
}: {
  record: SeasonRecord;
  subtitle: React.ReactNode;
  comp: CompPlace | null;
  hasPage: (matchId: string) => boolean;
}) {
  const place =
    comp == null
      ? ""
      : comp.behind === 0
        ? comp.level === 0
          ? `ahead of all ${comp.tippers} tippers`
          : `level with the leader`
        : comp.ahead === 0
          ? `behind all ${comp.tippers} tippers`
          : `ahead of ${comp.ahead} of the ${comp.tippers} tippers`;

  return (
    <>
      <div className="pt-4">
        <h1 className="headline flex items-center gap-3">
          <ModelBadge size="lg" />
          The Model
        </h1>
        <p className="support mt-2">{subtitle}</p>
      </div>

      <RightTips figures={[["model", r.model], ["market", r.market], ["elo", r.elo]]} games={r.games} />
      <p className="support mt-3">Winners tipped. Elo rates teams on results alone.</p>

      {comp && (
        <p className="mt-4">
          In the comp it has <span className="font-semibold">{comp.points} points</span>, {place}.{" "}
          <Link href="/tipping/ladder" className="link whitespace-nowrap">
            See the ladder
          </Link>
        </p>
      )}

      <div className="split split-even">
        <div>
          <section aria-labelledby="rounds" className="mt-10">
            <h2 id="rounds" className="title">
              Round by round
            </h2>
            <p className="support mt-2">Each square is one game, in kickoff order. Filled: it tipped the winner.</p>
            <table className="ladder mt-4">
              <caption className="sr-only">The Model&rsquo;s tips by round</caption>
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr-only">Round</span>
                  </th>
                  <th scope="col">Games</th>
                  <th scope="col">v bookies</th>
                  <th scope="col">Right</th>
                </tr>
              </thead>
              <tbody>
                {r.perRound.map((x) => {
                  const diff = x.model - x.market;
                  return (
                    <tr key={x.round}>
                      <td className="rank">{x.label}</td>
                      <td>
                        <span className="flex flex-wrap gap-[3px]" role="img" aria-label={`${x.model} of ${x.games} right`}>
                          {x.results.map((ok, i) => (
                            <span key={i} className={`size-3 rounded-[2px] ${ok ? "bg-ink-2" : "ring-[1.5px] ring-muted ring-inset"}`} />
                          ))}
                        </span>
                      </td>
                      <td>{diff === 0 ? "Level" : `${diff > 0 ? "+" : "−"}${Math.abs(diff)}`}</td>
                      <td className="figure">
                        {x.model}
                        <span className="caption font-medium"> of {x.games}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="caption mt-3">v bookies is tips right compared with just picking the bookies&rsquo; opening favourite.</p>
          </section>
        </div>
        <div>
          <Calls
            title="Best calls"
            note="Right when the bookies had the other team favourite."
            calls={r.best}
            hasPage={hasPage}
            empty="None yet: it hasn't beaten the bookies' favourite on a game this season."
          />
          <Calls title="Worst misses" note="Wrong when it was most sure." calls={r.worst} hasPage={hasPage} empty="It hasn't missed yet." />
        </div>
      </div>

      <section aria-labelledby="tested" className="mt-10">
        <h2 id="tested" className="title">
          How it was tested
        </h2>
        <p className="mt-2 max-w-[56ch]">
          On seasons it never saw while being built: it beat Elo and the opening prices over 2023 to 2025, and matched the bookies&rsquo;
          closing prices over 2026. Level with the market at its sharpest, not ahead of it.
        </p>
        <ul className="rows mt-3 font-semibold">
          {[
            ["/about", "How the Model works, and where it falls down"],
            ["/odds?tab=season", "The Model without odds against the bookies, all of 2026"],
          ].map(([href, label]) => (
            <li key={href}>
              <Link href={href} className="flex min-h-14 flex-1 items-center justify-between gap-3 hover:underline">
                {label}
                <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Row({ href, className, children }: { href?: string; className: string; children: React.ReactNode }) {
  return href ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
}

function Calls({
  title,
  note,
  calls,
  empty,
  hasPage,
}: {
  title: string;
  note: string;
  calls: ModelCall[];
  empty: string;
  hasPage: (matchId: string) => boolean;
}) {
  return (
    <section aria-label={title} className="mt-10">
      <h2 className="title">{title}</h2>
      <p className="support mt-2">{note}</p>
      {calls.length === 0 ? (
        <p className="mt-3">{empty}</p>
      ) : (
        <ul className="mt-2 divide-y divide-rule">
          {calls.map((c) => {
            const linked = hasPage(c.matchId);
            return (
              <li key={c.matchId}>
                <Row href={linked ? `/match/${c.matchId}` : undefined} className={`flex items-center gap-3 py-3 ${linked ? "group" : ""}`}>
                  <TeamBadge name={c.pick} size="sm" />
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className="font-semibold group-hover:underline">
                      {c.pick} over the {c.opponent}
                    </span>
                    <span className="support block">
                      {c.roundName}, {c.result.replace("–", " to ")}
                    </span>
                    {c.marketChance != null && <span className="support block">Bookies gave them {Math.round(c.marketChance * 100)}%</span>}
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="figure block">{Math.round(c.chance * 100)}%</span>
                    <span className="caption">its chance</span>
                  </span>
                </Row>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
