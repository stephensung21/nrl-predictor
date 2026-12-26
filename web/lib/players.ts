// The players page (/players): each player's season (pipeline/players.py → player_seasons) with its
// fantasy rating and the Model's plus-minus impact (player_ratings), the power rankings built from the
// fantasy rating, and the stat groups the stats tab shows. Stat keys are the database's column names, so rows pass straight through.

import type { TeamName } from "./teams";

export const POSITIONS = ["Fullback", "Winger", "Centre", "Five-Eighth", "Halfback", "Hooker", "Prop", "2nd Row", "Lock"] as const;
export type Position = (typeof POSITIONS)[number];

/** Short codes for the rankings table. */
export const POSITION_CODE: Record<Position | "Interchange", string> = {
  Fullback: "FB", Winger: "WG", Centre: "CE", "Five-Eighth": "5/8", Halfback: "HB", Hooker: "HK", Prop: "PR",
  "2nd Row": "2R", Lock: "LK", Interchange: "INT",
};

export const STAT_KEYS = [
  "minutes", "tries", "points", "goals", "conversions", "conversion_attempts", "penalty_goals", "field_goals",
  "run_metres", "runs", "post_contact_metres", "line_breaks", "line_break_assists", "try_assists", "tackle_breaks",
  "offloads", "kick_return_metres", "kicks", "kick_metres", "forty_twenty", "forced_drop_outs", "bomb_kicks",
  "grubber_kicks", "tackles", "missed_tackles", "ineffective_tackles", "intercepts", "one_on_one_steals", "errors",
  "penalties", "sin_bins", "send_offs", "fantasy_points",
] as const;
export type StatKey = (typeof STAT_KEYS)[number];

export type PlayerSeason = {
  season: number;
  id: number;
  name: string;
  team: TeamName;
  position: Position | "Interchange";
  games: number;
  /** nrl.com's headshot link (loaded from nrl.com; never stored here). */
  image: string | null;
  /** The ranking: season fantasy points a game, shrunk towards his position's average (pipeline/players.py).
   *  Null if he has none. */
  fantasyRating: number | null;
  /** The Model's plus-minus: points of margin he adds over a full game. Mostly his team's strength, so it
   *  is shown beside the ranking, never ranked by. Null if he has none. */
  impact: number | null;
  attack: number | null;
  defence: number | null;
  stats: Record<StatKey, number>;
};

/** Players need this many games in the season to be ranked. */
export const MIN_GAMES = 5;
export const TOP_OVERALL = 25;
export const TOP_POSITION = 15;

/** fantasy_rating's pull towards the position average, in games (pipeline/players.py FANTASY_PRIOR_GAMES). */
export const FANTASY_PRIOR_GAMES = 4;

/** One season's players with any missing fantasy rating filled in as pipeline/players.py computes it:
 *  (points + k × position average) / (games + k), the average over every game at that position. For a
 *  database not yet republished with the column; pass the whole season so the averages are the same. */
export function withFantasyRatings(players: PlayerSeason[]): PlayerSeason[] {
  if (players.every((p) => p.fantasyRating != null)) return players;
  const totals = new Map<string, { points: number; games: number }>();
  for (const p of players) {
    const t = totals.get(p.position) ?? { points: 0, games: 0 };
    totals.set(p.position, { points: t.points + p.stats.fantasy_points, games: t.games + p.games });
  }
  const k = FANTASY_PRIOR_GAMES;
  return players.map((p) => {
    if (p.fantasyRating != null) return p;
    const t = totals.get(p.position)!;
    const avg = t.games ? t.points / t.games : 0;
    return { ...p, fantasyRating: (p.stats.fantasy_points + k * avg) / (p.games + k) };
  });
}

export type Ranked = { rank: number; tied: boolean; player: PlayerSeason };

/** The power rankings: by fantasy rating, overall or at one position. Ranks follow the exact rating
 *  (shown to one decimal, so neighbours can look level); only equal ratings share a rank. */
export function powerRankings(players: PlayerSeason[], position: Position | null): Ranked[] {
  const pool = players
    .filter((p) => p.fantasyRating != null && p.games >= MIN_GAMES && (position == null || p.position === position))
    .sort((a, b) => b.fantasyRating! - a.fantasyRating! || b.games - a.games || a.name.localeCompare(b.name))
    .slice(0, position == null ? TOP_OVERALL : TOP_POSITION);
  return pool.map((player) => {
    const first = pool.findIndex((q) => q.fantasyRating === player.fantasyRating);
    const tied = pool.filter((q) => q.fantasyRating === player.fantasyRating).length > 1;
    return { rank: first + 1, tied, player };
  });
}

export type StatLine = { label: string; value: string; perGame?: string };
export type StatGroup = { title: string; lines: StatLine[] };

const n = (v: number) => Math.round(v).toLocaleString("en-AU");
const per = (v: number, games: number) => (games ? (v / games).toLocaleString("en-AU", { maximumFractionDigits: 1 }) : "0");

/** The stats tab's groups for one player's season. */
export function statGroups(p: PlayerSeason): StatGroup[] {
  const s = p.stats;
  const g = p.games;
  const tackleRate = s.tackles + s.missed_tackles ? Math.round((100 * s.tackles) / (s.tackles + s.missed_tackles)) : null;
  return [
    {
      title: "Scoring",
      lines: [
        { label: "Tries", value: n(s.tries) },
        { label: "Points", value: n(s.points), perGame: per(s.points, g) },
        { label: "Conversions", value: `${n(s.conversions)}/${n(s.conversion_attempts)}` },
        { label: "Penalty goals", value: n(s.penalty_goals) },
        { label: "Field goals", value: n(s.field_goals) },
        { label: "Fantasy points", value: n(s.fantasy_points), perGame: per(s.fantasy_points, g) },
      ],
    },
    {
      title: "Attack",
      lines: [
        { label: "Run metres", value: n(s.run_metres), perGame: per(s.run_metres, g) },
        { label: "Post-contact metres", value: n(s.post_contact_metres), perGame: per(s.post_contact_metres, g) },
        { label: "Line breaks", value: n(s.line_breaks) },
        { label: "Line-break assists", value: n(s.line_break_assists) },
        { label: "Try assists", value: n(s.try_assists) },
        { label: "Tackle breaks", value: n(s.tackle_breaks), perGame: per(s.tackle_breaks, g) },
        { label: "Offloads", value: n(s.offloads) },
      ],
    },
    {
      title: "Kicking",
      lines: [
        { label: "Kick metres", value: n(s.kick_metres), perGame: per(s.kick_metres, g) },
        { label: "Kicks", value: n(s.kicks) },
        { label: "40/20s", value: n(s.forty_twenty) },
        { label: "Forced drop-outs", value: n(s.forced_drop_outs) },
        { label: "Bombs", value: n(s.bomb_kicks) },
        { label: "Grubbers", value: n(s.grubber_kicks) },
      ],
    },
    {
      title: "Defence",
      lines: [
        { label: "Tackles", value: n(s.tackles), perGame: per(s.tackles, g) },
        { label: "Tackle efficiency", value: tackleRate == null ? "–" : `${tackleRate}%` },
        { label: "Missed tackles", value: n(s.missed_tackles) },
        { label: "Intercepts", value: n(s.intercepts) },
        { label: "One-on-one steals", value: n(s.one_on_one_steals) },
      ],
    },
    {
      title: "Discipline",
      lines: [
        { label: "Errors", value: n(s.errors) },
        { label: "Penalties", value: n(s.penalties) },
        { label: "Sin bins", value: n(s.sin_bins) },
        { label: "Send-offs", value: n(s.send_offs) },
      ],
    },
  ];
}

/** One game in a player's log (pipeline/players.py → player_games). Attack, base and kicking add up to points. */
export type PlayerGame = {
  season: number;
  /** "Round 5", "Finals Week 1". */
  title: string;
  opponent: TeamName;
  home: boolean;
  position: Position | "Interchange";
  minutes: number;
  attack: number;
  /** Tackles, run metres and defence, less errors and missed tackles: a bad day goes below zero. */
  base: number;
  kicking: number;
  points: number;
};

export type GameAverages = { games: number } & Record<"minutes" | "attack" | "base" | "kicking" | "points" | "pointsPerMinute", number>;

/** A game log's averages, or null without a game. Points a minute is over all his minutes, not the average of each game's. */
export function gameAverages(log: PlayerGame[]): GameAverages | null {
  if (!log.length) return null;
  const total = (k: "minutes" | "attack" | "base" | "kicking" | "points") => log.reduce((sum, g) => sum + g[k], 0);
  const avg = (k: Parameters<typeof total>[0]) => total(k) / log.length;
  return {
    games: log.length, minutes: avg("minutes"), attack: avg("attack"), base: avg("base"), kicking: avg("kicking"), points: avg("points"),
    pointsPerMinute: total("minutes") ? total("points") / total("minutes") : 0,
  };
}

/** How strongly to shade a game's points, 0 to 1: nothing up to 20, full from 80. The same for every player, so logs compare. */
export const pointsHeat = (points: number) => Math.min(1, Math.max(0, (points - 20) / 60));

/** Whole points with a real minus sign. */
export const formatPoints = (v: number) => (v < 0 ? `−${-v}` : String(v));

/** A fantasy rating as the page shows it: one decimal. */
export const formatFantasy = (r: number) => r.toFixed(1);

/** The Model's impact as the page shows it: signed, two decimals, a real minus sign. */
export const formatImpact = (r: number) => `${r >= 0 ? "+" : "−"}${Math.abs(r).toFixed(2)}`;
