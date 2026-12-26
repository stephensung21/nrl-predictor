import type { Metadata } from "next";
import Link from "next/link";
import { GameLog } from "@/components/game-log";
import { PageMessage } from "@/components/page-message";
import { PlayerPhoto } from "@/components/player-photo";
import { PlayerSearch, QuerySelect } from "@/components/player-pickers";
import { SampleNote } from "@/components/sample-note";
import {
  formatFantasy, formatImpact, MIN_GAMES, POSITION_CODE, POSITIONS, powerRankings, statGroups,
  type PlayerGame, type PlayerSeason, type Position,
} from "@/lib/players";
import { tippers, YOU_ID } from "@/lib/sample";
import { playersSource } from "@/lib/source";
import { tippingLive } from "@/lib/supabase";
import { serverClient } from "@/lib/supabase-server";
import type { TeamName } from "@/lib/teams";

export const metadata: Metadata = { title: "Players · Full Credit" };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

/** The signed-in tipper's favourite team (the sample's "you" on sample data), to tint its players. */
async function favouriteTeam(live: boolean): Promise<TeamName | undefined> {
  if (!live) return tippers.find((t) => t.id === YOU_ID)?.favTeam;
  if (!tippingLive) return undefined;
  const sb = await serverClient();
  const { data: auth } = (await sb?.auth.getUser()) ?? { data: { user: null } };
  if (!sb || !auth.user) return undefined;
  const { data } = await sb.from("profiles").select("fav_team").eq("id", auth.user.id).maybeSingle();
  return (data?.fav_team ?? undefined) as TeamName | undefined;
}

export default async function PlayersPage({ searchParams }: Props) {
  const q = await searchParams;
  const src = await playersSource();
  if (src.missing) {
    return <PageMessage art="team-sheet" title="Player stats are on their way." body="The players page's data hasn't been published yet." />;
  }
  if (!src.seasons.length) {
    return <PageMessage art="empty-pitch" title="No player stats yet." body="They appear once the first games of the season are played." />;
  }
  const season = src.seasons.includes(Number(q.season)) ? Number(q.season) : src.seasons[0];
  // The viewer's team (a Supabase round trip) alongside the players (cached), not after them.
  const [players, fav] = await Promise.all([src.season(season), favouriteTeam(src.live)]);
  const tab = q.tab === "stats" ? "stats" : "rankings";
  const position = (POSITIONS as readonly string[]).includes(q.pos ?? "") ? (q.pos as Position) : null;
  const query: Record<string, string> = { season: String(season), tab, ...(position ? { pos: position } : {}) };
  const ranked = powerRankings(players, null);
  const picked = players.find((p) => p.id === Number(q.player)) ?? ranked[0]?.player ?? players[0];
  const games = tab === "stats" && picked ? await src.games(picked.id) : [];

  return (
    <main>
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 pt-4">
        <div>
          <h1 className="headline">Players</h1>
          <p className="support mt-1">
            {season} season, {players.length} players
          </p>
        </div>
        <QuerySelect
          label="Season"
          param="season"
          value={String(season)}
          options={src.seasons.map((s) => ({ value: String(s), label: String(s) }))}
          query={query}
        />
      </div>

      <nav aria-label="Players views" className="mt-4 flex gap-2">
        {(
          [
            ["rankings", "Power rankings"],
            ["stats", "Player stats"],
          ] as const
        ).map(([t, label]) => (
          <Link key={t} href={`/players?${new URLSearchParams({ ...query, tab: t })}`} aria-current={tab === t ? "page" : undefined} className="pill">
            {label}
          </Link>
        ))}
      </nav>

      {players.length === 0 ? (
        <p className="mt-6">No games yet in {season}.</p>
      ) : tab === "rankings" ? (
        <Rankings players={players} position={position} season={season} query={query} fav={fav} />
      ) : (
        picked && <Stats player={picked} players={players} games={games} query={query} />
      )}

      {!src.live && (
        <SampleNote>
          Real 2025 and 2026 seasons for the {players.length} players with the most minutes. Ratings come from every
          game; the Model&rsquo;s impact is its own.
        </SampleNote>
      )}
    </main>
  );
}

function Rankings({
  players, position, season, query, fav,
}: { players: PlayerSeason[]; position: Position | null; season: number; query: Record<string, string>; fav?: TeamName }) {
  const rows = powerRankings(players, position);
  return (
    <section aria-labelledby="rankings" className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 id="rankings" className="title">
          Power rankings
        </h2>
        <QuerySelect
          label="Position"
          param="pos"
          value={position ?? ""}
          options={[{ value: "", label: "All players" }, ...POSITIONS.map((p) => ({ value: p, label: p }))]}
          query={{ ...query, tab: "rankings" }}
          hideLabel
        />
      </div>

      <div className="split">
        <div>
          {rows.length === 0 ? (
            <p className="mt-6">
              Nobody at {position ?? "any position"} has played {MIN_GAMES} games yet.
            </p>
          ) : (
            <table className="ladder mt-4">
              <caption className="sr-only">
                Power rankings, {position ?? "all players"}, {season}
              </caption>
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr-only">Rank</span>
                  </th>
                  <th scope="col">Player</th>
                  <th scope="col">Impact</th>
                  <th scope="col">Rating</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ rank, tied, player }) => (
                  <tr key={player.id}>
                    <td className="rank">
                      {tied ? "=" : ""}
                      {rank}
                    </td>
                    <th scope="row">
                      <Link
                        href={`/players?${new URLSearchParams({ ...query, tab: "stats", player: String(player.id) })}`}
                        className="flex min-h-11 items-center gap-3 hover:underline"
                      >
                        <PlayerPhoto src={player.image} team={player.team} />
                        <span className="min-w-0">
                          {player.name}
                          <span className="caption block font-medium">
                            {player.position}, {player.team}
                          </span>
                          {player.team === fav && <span className="caption block font-medium text-mint-deep">Your team</span>}
                        </span>
                      </Link>
                    </th>
                    <td>{player.impact == null ? "" : formatImpact(player.impact)}</td>
                    <td className="figure">{formatFantasy(player.fantasyRating!)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div>
          <h3 className="title-s mt-8">What the numbers mean</h3>
          <p className="mt-2 max-w-[56ch]">
            <span className="font-semibold">Rating</span> is NRL fantasy points a game over the {season} season, pulled a little towards the
            average at his position so a few big games can&rsquo;t top the list.
          </p>
          <p className="mt-2 max-w-[56ch]">
            <span className="font-semibold">Impact</span> is the Model&rsquo;s view: the points of margin his team gains with him on the field,
            which mostly reflects how good his team is.
          </p>
          <p className="mt-2 max-w-[56ch]">It takes at least {MIN_GAMES} games to be ranked.</p>
        </div>
      </div>
    </section>
  );
}

function Stats({
  player, players, games, query,
}: { player: PlayerSeason; players: PlayerSeason[]; games: PlayerGame[]; query: Record<string, string> }) {
  const options = [...players]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => ({ id: p.id, label: `${p.name} (${p.team})` }));
  const ranked = powerRankings(players, null).find((r) => r.player.id === player.id);
  const posRank = player.position !== "Interchange" ? powerRankings(players, player.position).find((r) => r.player.id === player.id) : undefined;
  return (
    <section aria-labelledby="player-name" className="mt-6">
      <div className="max-w-[34rem]">
        <PlayerSearch players={options} query={query} />
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-x-16">
      <div className="mt-8 flex items-center gap-4">
        <PlayerPhoto src={player.image} team={player.team} size="lg" />
        <div className="min-w-0">
          <h2 id="player-name" className="title">
            {player.name}
          </h2>
          <p className="mt-1">
            {player.position}, {player.team}
          </p>
          <p className="support">
            {player.games} game{player.games === 1 ? "" : "s"}, {Math.round(player.stats.minutes / Math.max(1, player.games))} minutes a game
          </p>
        </div>
      </div>

      <dl className="trio mt-6 items-end">
        <Figure label="Rating" value={player.fantasyRating == null ? "None" : formatFantasy(player.fantasyRating)} />
        <Figure
          label={posRank ? `${POSITION_CODE[player.position]} rank` : "Overall rank"}
          value={posRank ? `${posRank.tied ? "=" : ""}${posRank.rank}` : ranked ? `${ranked.tied ? "=" : ""}${ranked.rank}` : "None"}
        />
        <Figure label="Impact" value={player.impact == null ? "None" : formatImpact(player.impact)} />
      </dl>
      </div>

      <GameLog key={`${player.id}-${player.season}`} games={games} season={player.season} position={player.position} />

      <div className="lg:columns-3 lg:gap-x-16">

      {statGroups(player).map((g) => (
        <section key={g.title} aria-labelledby={`stats-${g.title}`} className="break-inside-avoid pt-8">
          <h3 id={`stats-${g.title}`} className="title-s">
            {g.title}
          </h3>
          <dl className="mt-1 divide-y divide-rule">
            {g.lines.map((l) => (
              <div key={l.label} className="flex min-h-12 items-center gap-3">
                <dt className="flex-1">{l.label}</dt>
                <dd className="flex items-baseline gap-3">
                  {l.perGame && <span className="caption">{l.perGame} a game</span>}
                  <span className="min-w-14 text-right text-[1.2rem] font-semibold">{l.value}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      </div>
    </section>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
