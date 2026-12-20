import { RuleStrip } from "@/components/art/diagrams";
import { GroupSwitcher } from "@/components/group-switcher";
import type { Metadata } from "next";
import Link from "next/link";
import { DallyMBallot } from "@/components/dally-m-ballot";
import { LocalTime } from "@/components/local-time";
import { PageMessage } from "@/components/page-message";
import { PlayerPhoto } from "@/components/player-photo";
import { QuerySelect } from "@/components/player-pickers";
import { SampleNote } from "@/components/sample-note";
import { ballotOf, lastClosed, openRound, rankTallies, VOTE_SLOTS, type RankedTally, type RoundPlayer, type Tally } from "@/lib/dally-m";
import type { DallyMVotes } from "@/lib/dally-m-store";
import { dallyMSource } from "@/lib/source";

export const metadata: Metadata = { title: "Dally M · Full Credit" };
// Each tipper sees their own votes, and everyone's only once a round closes: render per request.
export const dynamic = "force-dynamic";

const TOP_BOARD = 25;
const TOP_ROUND = 10;

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export default async function DallyMPage({ searchParams }: Props) {
  const q = await searchParams;
  const src = await dallyMSource(q.group);
  if (src.missing) return <PageMessage art="team-sheet" title="The Dally M is on its way." body="Its votes and players haven't been set up yet." />;
  if (!src.seasons.length) {
    return <PageMessage art="ballot" title="No Dally M votes yet." body="Voting opens after the first round of the season is played." />;
  }
  const season = src.seasons.includes(Number(q.season)) ? Number(q.season) : src.seasons[0];
  const rounds = await src.rounds(season);
  const open = openRound(rounds);
  const closed = rounds.filter((r) => r.isClosed);
  const shown = closed.find((r) => r.round === Number(q.round)) ?? lastClosed(rounds);
  const [votes, openPlayers] = await Promise.all([src.votes(season, open?.round ?? null), open ? src.players(season, open.round) : Promise.resolve([])]);
  const query: Record<string, string> = { season: String(season) };

  return (
    <main>
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 pt-4">
        <div>
          <h1 className="headline">Dally M</h1>
          <p className="support mt-1">
            <span className="font-semibold text-ink">{votes?.groups?.current?.name ?? "Everyone"}</span>, 3, 2 and 1 for each round&rsquo;s best
          </p>
        </div>
        {src.seasons.length > 1 && (
          <QuerySelect
            path="/dally-m"
            label="Season"
            param="season"
            value={String(season)}
            options={src.seasons.map((s) => ({ value: String(s), label: String(s) }))}
            query={query}
          />
        )}
      </div>
      {votes?.groups && <GroupSwitcher choice={votes.groups} />}
      <div className="split split-even">
        <div>
          <YourVotes season={season} now={src.now} open={open} players={openPlayers} votes={votes} nextRound={(rounds.at(-1)?.round ?? 0) + 1} />

          {shown && votes && (
            <Revealed
              round={shown.round}
              rounds={closed.map((r) => r.round)}
              query={query}
              votes={votes}
              players={await src.players(season, shown.round)}
            />
          )}
        </div>
        <div>
          {votes && <Leaderboard season={season} tallies={votes.leaderboard} all={q.all === "1"} query={query} />}
        </div>
      </div>

      <RuleStrip
        label="How the votes work"
        steps={[
          { icon: "podium", title: "3, 2 and 1 votes", note: "The best players of the whole round" },
          { icon: "hidden", title: "Hidden till next round", note: "Nobody copies anyone" },
          { icon: "crowd", title: "Then everyone’s revealed", note: "And added to the leaderboard" },
        ]}
      />

      {!src.live && (
        <SampleNote>
          The real players from 2026 Rounds 1 to 9; the votes are made up. Your votes save in this browser only.
        </SampleNote>
      )}
    </main>
  );
}

function YourVotes({
  season, now, open, players, votes, nextRound,
}: { season: number; now: string; open?: { round: number; closes: string }; players: RoundPlayer[]; votes: DallyMVotes | null; nextRound: number }) {
  if (!votes) {
    return (
      <section aria-labelledby="your-votes" className="sheet mt-6">
        <div className="sheet-in">
          <h2 id="your-votes">Sign in to vote.</h2>
          <p className="mt-2 mb-5 max-w-[45ch]">The Dally M is for the comp&rsquo;s tippers: sign in to vote and see the leaderboard.</p>
          <Link href="/sign-in" className="key key-press">
            Sign in
          </Link>
        </div>
      </section>
    );
  }
  if (!open) {
    return (
      <section aria-labelledby="your-votes" className="mt-6">
        <h2 id="your-votes" className="title">
          Your votes
        </h2>
        <p className="mt-2">Voting for Round {nextRound} opens once its results are in, usually on Monday.</p>
      </section>
    );
  }
  return (
    <DallyMBallot season={season} round={open.round} closes={open.closes} now={now} players={players}>
      Closes <LocalTime iso={open.closes} />.
      {votes.voters != null && ` ${votes.voters} of ${votes.tippers.length} tippers have voted.`}
    </DallyMBallot>
  );
}

function Revealed({
  round, rounds, query, votes, players,
}: { round: number; rounds: number[]; query: Record<string, string>; votes: DallyMVotes; players: RoundPlayer[] }) {
  const results = rankTallies(votes.results[round] ?? []).slice(0, TOP_ROUND);
  const byId = new Map(players.map((p) => [p.id, p]));
  const tippers = [...votes.tippers].sort((a, b) => Number(b.id === votes.you) - Number(a.id === votes.you) || a.name.localeCompare(b.name));
  return (
    <section aria-labelledby="revealed" className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 id="revealed" className="title">
          Round {round} votes
        </h2>
        {rounds.length > 1 && (
          <QuerySelect
            path="/dally-m"
            label="Round"
            param="round"
            value={String(round)}
            options={[...rounds].reverse().map((r) => ({ value: String(r), label: `Round ${r}` }))}
            query={query}
            hideLabel
          />
        )}
      </div>

      {results.length === 0 ? (
        <p className="mt-3">Nobody voted in Round {round}.</p>
      ) : (
        <>
          <TallyTable tallies={results} caption={`Round ${round} votes`} />
          <h3 className="title-s mt-8">Who voted for whom</h3>
          <ul className="mt-1 divide-y divide-rule">
            {tippers.map((t) => {
              const b = ballotOf(votes.rows, t.id, round);
              const any = VOTE_SLOTS.some((s) => b[s] != null);
              return (
                <li key={t.id} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 py-3">
                  <p className="min-w-0 font-semibold wrap-anywhere">{t.id === votes.you ? <mark>{t.name}</mark> : t.name}</p>
                  {any ? (
                    <ol className="grid gap-1">
                      {VOTE_SLOTS.map((s) => {
                        const p = b[s] == null ? undefined : byId.get(b[s]!);
                        return (
                          <li key={s} className="flex items-baseline gap-2">
                            <span className="w-3 shrink-0 font-semibold">{s}</span>
                            <span className="min-w-0">
                              {p ? p.name : "Nobody"}
                              {p && <span className="caption"> {p.team}</span>}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  ) : (
                    <p className="text-muted">Didn&rsquo;t vote</p>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

function Leaderboard({ season, tallies, all, query }: { season: number; tallies: Tally[]; all: boolean; query: Record<string, string> }) {
  const ranked = rankTallies(tallies);
  const rows = all ? ranked : ranked.slice(0, TOP_BOARD);
  return (
    <section aria-labelledby="leaderboard" className="mt-10">
      <h2 id="leaderboard" className="title">
        {season} leaderboard
      </h2>
      {rows.length === 0 ? (
        <p className="mt-2">No votes revealed yet. The first round&rsquo;s show up when voting closes.</p>
      ) : (
        <>
          <p className="support mt-2">Votes from closed rounds. Level on votes, more 3s, then more 2s, goes higher.</p>
          <TallyTable tallies={rows} caption={`${season} Dally M leaderboard`} />
          {!all && ranked.length > TOP_BOARD && (
            <Link href={`/dally-m?${new URLSearchParams({ ...query, all: "1" })}#leaderboard`} className="key mt-4">
              Show all {ranked.length}
            </Link>
          )}
        </>
      )}
    </section>
  );
}

function TallyTable({ tallies, caption }: { tallies: RankedTally[]; caption: string }) {
  return (
    <table className="ladder mt-3">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">
            <span className="sr-only">Rank</span>
          </th>
          <th scope="col">Player</th>
          <th scope="col">3s</th>
          <th scope="col">Votes</th>
        </tr>
      </thead>
      <tbody>
        {tallies.map((t) => (
          <tr key={t.playerId}>
            <td className="rank">
              {t.tied ? "=" : ""}
              {t.rank}
            </td>
            <th scope="row">
              <span className="flex items-center gap-3">
                <PlayerPhoto src={t.image} team={t.team} />
                <span className="min-w-0">
                  {t.name}
                  <span className="caption block font-medium">{t.team}</span>
                </span>
              </span>
            </th>
            <td>{t.threes}</td>
            <td className="figure">{t.votes}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
