import { RuleStrip } from "@/components/art/diagrams";
import type { Metadata } from "next";
import { Check, X } from "lucide-react";
import { GroupSwitcher } from "@/components/group-switcher";
import { LmsPicker } from "@/components/lms-picker";
import { PageMessage } from "@/components/page-message";
import { ScrollToEnd } from "@/components/scroll-to-end";
import { SampleNote } from "@/components/sample-note";
import { TeamBadge } from "@/components/team-badge";
import { COMP_FIRST_SEASON } from "@/lib/comp";
import { playSeason, yourTurn, type LmsEntry, type LmsGame, type LmsMatch, type LmsSeason, type Turn } from "@/lib/lms";
import type { LmsTipper } from "@/lib/lms-store";
import { lmsSource } from "@/lib/source";

export const metadata: Metadata = { title: "Last man standing · Full Credit" };
// Each tipper sees their own pick, and others' only once their game kicks off: render per request.
export const dynamic = "force-dynamic";

export default async function LastManStandingPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const src = await lmsSource((await searchParams).group);
  if (src.missing) return <PageMessage art="team-sheet" title="Last man standing is on its way." body="Its picks haven't been set up yet." />;
  if (src.season == null) {
    return <PageMessage art="last-one" title="No last man standing yet." body={`The first game starts with Round 1 of ${COMP_FIRST_SEASON}, once the draw is out.`} />;
  }
  if (!src.view) {
    return (
      <PageMessage
        art="whistle"
        title="Sign in to play."
        body="Last man standing is for the comp's tippers: sign in to pick and see who's still in."
        action={{ href: "/sign-in", label: "Sign in" }}
      />
    );
  }
  const { you, tippers, picks, groups, fields } = src.view;
  const season = playSeason(tippers.map((t) => t.id), src.matches, picks, src.seasonOver);
  const shown = yourTurn(season, you);
  // One pick counts in every game you're in: out of this one, you may still be in another.
  const elsewhere =
    shown && !shown.alive
      ? fields.map((f) => yourTurn(playSeason(f, src.matches, picks, src.seasonOver), you)).find((t) => t?.alive && t.round === shown.round)
      : undefined;
  const turn = elsewhere ?? shown;
  const game = season.games.at(-1);
  const names = new Map(tippers.map((t) => [t.id, t.name]));

  return (
    <main>
      <div className="pt-4">
        <h1 className="headline">Last man standing</h1>
        <p className="support mt-1">
          <span className="font-semibold text-ink">{groups.current?.name ?? "Everyone"}</span>, one pick a round, last one left wins
        </p>
      </div>
      <GroupSwitcher choice={groups} />

      <div className="split">
        <div>
          <YourPick season={src.season} now={src.now} turn={turn} matches={src.matches} elsewhere={!!elsewhere} />
        </div>
        <div>
          {game && <ThisGame game={game} names={names} tippers={tippers} you={you} />}
          <Tally season={season} names={names} you={you} />
        </div>
      </div>

      <RuleStrip
        label="The rules"
        steps={[
          { icon: "ball", title: "Pick one team a round", note: "Never the same team twice in a game" },
          { icon: "cross", title: "Lose, draw or miss: out", note: "No pick counts as out" },
          { icon: "draw", title: "Everyone out together?", note: "That round doesn’t count" },
          { icon: "crown", title: "Last one left wins", note: "A new game starts the next round" },
        ]}
      />

      {!src.live && (
        <SampleNote>The real results from 2026 Rounds 1 to 9; the picks are made up. Your pick saves in this browser only.</SampleNote>
      )}
    </main>
  );
}

function YourPick({
  season, now, turn, matches, elsewhere,
}: { season: number; now: string; turn: Turn | null; matches: LmsMatch[]; elsewhere: boolean }) {
  if (turn?.alive) {
    return (
      <LmsPicker
        season={season}
        round={turn.round}
        now={now}
        used={turn.used}
        note={elsewhere ? "You’re out of this game, but still in another of yours: your pick counts there." : undefined}
        games={matches.filter((m) => m.round === turn.round).map((m) => ({ id: m.id, kickoff: m.kickoff, home: m.home, away: m.away }))}
      />
    );
  }
  return (
    <section aria-labelledby="your-pick" className="mt-6">
      <h2 id="your-pick" className="title">
        {turn ? "You’re out" : "Your pick"}
      </h2>
      <p className="mt-2">
        {turn
          ? `That’s it for game ${turn.game}. Everyone’s back in for the next one, the round after this one ends.`
          : "Picks for the next round open once its draw is out."}
      </p>
    </section>
  );
}

const Name = ({ id, names, you }: { id: string; names: Map<string, string>; you: string }) =>
  id === you ? (
    <>
      <mark>{names.get(id)}</mark>
      <span className="caption"> you</span>
    </>
  ) : (
    <>{names.get(id) ?? "?"}</>
  );

function ThisGame({ game, names, tippers, you }: { game: LmsGame; names: Map<string, string>; tippers: LmsTipper[]; you: string }) {
  const going = game.endRound == null;
  // Still in first, then by how long they lasted.
  const lasted = (id: string) => game.rounds.filter((r) => r.entries.some((e) => e.userId === id)).length;
  const rows = [...tippers].sort(
    (a, b) => Number(game.alive.includes(b.id)) - Number(game.alive.includes(a.id)) || lasted(b.id) - lasted(a.id) || a.name.localeCompare(b.name),
  );
  const first = game.rounds[0]?.graded;
  return (
    <section aria-labelledby="this-game" className="mt-10">
      <h2 id="this-game" className="title">
        Game {game.number}
      </h2>
      <p className="mt-2">
        {going
          ? first
            ? `From Round ${game.startRound}. ${game.alive.length} of ${tippers.length} still in.`
            : `Starts Round ${game.startRound}. Everyone’s in.`
          : `${span(game)}. ${winners(game.winners, names)}.`}
      </p>
      {/* Opens at the latest round, like the ladder's grid. */}
      <ScrollToEnd labelledBy="this-game" className="relative mt-3 overflow-x-auto">
        <table className="heat picks">
          <caption className="sr-only">Game {game.number} picks by round</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Tipper</span>
              </th>
              {game.rounds.map((r) => (
                <th key={r.round} scope="col">
                  <span className="sr-only">Round </span>
                  {r.round}
                  {r.void && <span className="sr-only"> (didn&rsquo;t count)</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => {
              const out = going && first && !game.alive.includes(t.id);
              return (
                <tr key={t.id}>
                  <th scope="row">
                    <span className={`block max-w-32 truncate ${out ? "text-muted" : "font-semibold"}`}>
                      {t.id === you ? <mark>{t.name}</mark> : t.name}
                    </span>
                    {going && first && <span className={`caption ${out ? "text-miss" : "text-mint-deep"}`}>{out ? "Out" : "In"}</span>}
                  </th>
                  {game.rounds.map((r) => (
                    <td key={r.round}>
                      <Cell entry={r.entries.find((e) => e.userId === t.id)} void={r.void} />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </ScrollToEnd>
      {game.rounds.some((r) => r.void) && (
        <p className="caption mt-2">
          A round where everyone still in went out doesn&rsquo;t count: they all stay in, and can use those teams again.
        </p>
      )}
    </section>
  );
}

/** A pick: the team's tile, with what came of it underneath. */
function Cell({ entry, void: voided }: { entry?: LmsEntry; void: boolean }) {
  if (!entry) return null;
  const o = entry.outcome;
  if (!entry.team) return <span className="caption">{o === "missed" && !voided ? "No pick" : ""}</span>;
  const out = o === "out" || o === "repeat";
  const said = voided ? "didn’t count" : o === "survived" ? "survived" : o === "out" ? "out" : o === "repeat" ? "out: used already this game" : "to play";
  return (
    <span className="grid justify-items-center gap-1">
      <TeamBadge name={entry.team} size="sm" />
      <span className="sr-only">
        {entry.team}, {said}
      </span>
      {voided ? (
        <span className="caption" aria-hidden>
          Void
        </span>
      ) : o === "survived" ? (
        <Check className="size-4 text-mint-deep" strokeWidth={3} aria-hidden />
      ) : out ? (
        <X className="size-4 text-miss" strokeWidth={3} aria-hidden />
      ) : null}
    </span>
  );
}

const span = (g: LmsGame) => (g.endRound === g.startRound ? `Round ${g.startRound}` : `Rounds ${g.startRound} to ${g.endRound}`);

function winners(ids: string[], names: Map<string, string>) {
  const n = ids.map((id) => names.get(id) ?? "?");
  if (n.length === 0) return "No winner";
  if (n.length === 1) return `Won by ${n[0]}`;
  return `Shared by ${n.slice(0, -1).join(", ")} and ${n.at(-1)}`;
}

function Tally({ season, names, you }: { season: LmsSeason; names: Map<string, string>; you: string }) {
  const done = season.games.filter((g) => g.endRound != null);
  if (!done.length) return null;
  const rows = [...season.tally].sort((a, b) => b.wins - a.wins || (names.get(a.userId) ?? "").localeCompare(names.get(b.userId) ?? ""));
  return (
    <section aria-labelledby="tally" className="mt-10">
      <h2 id="tally" className="title">
        Games won
      </h2>
      <ul className="rows mt-2">
        {rows.map((r) => (
          <li key={r.userId}>
            <span className="min-w-0 flex-1 truncate font-semibold">
              <Name id={r.userId} names={names} you={you} />
            </span>
            <span className={`figure ${r.wins ? "" : "text-muted"}`}>
              {r.wins}
              <span className="sr-only"> won</span>
            </span>
          </li>
        ))}
      </ul>
      <h3 className="title-s mt-6">Finished games</h3>
      <ol className="mt-1 divide-y divide-rule">
        {[...done].reverse().map((g) => (
          <li key={g.number} className="py-3">
            <span className="block font-semibold">{winners(g.winners, names)}</span>
            <span className="support">
              Game {g.number}, {span(g).replace("Round", "round")}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
