// The scoring on a full simulated season (docs/PLAN_PERF.md, Phase 4): `effective_tips` works out
// the auto-tips a game at a time, not a tipper at a time. It must give exactly what auto_tip()
// gives, and stay well ahead of calling it for every tipper and game.

import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { as, freshDatabase, uuid } from "./db";

const SEASON = 2027;
const viewer = uuid(2);

/** The rule spelled out: a tip, the away team for a game before they joined, or auto_tip(). */
const BY_THE_RULE = `
  select p.id as user_id, m.id as match_id,
         case when t.team is not null then t.team
              when not p.is_model and m.kickoff < p.created_at then m.away_team
              else auto_tip(p.id, m.id) end as team,
         t.team is null as is_auto, t.margin,
         t.team is null and not p.is_model and m.kickoff < p.created_at as is_late
  from profiles p cross join matches m
  left join tips t on t.user_id = p.id and t.match_id = m.id
  where m.kickoff <= now() and m.status <> 'postponed' and m.season = ${SEASON}
  order by 2, 1`;
const BY_THE_VIEW = `
  select user_id, match_id, team, is_auto, margin, is_late from effective_tips where season = ${SEASON} order by 2, 1`;

/** 30 tippers (the first is the Model) over 27 rounds of 8 of the 17 or more teams, so some have byes. A third
 * of tips are missed; there are draws, a cancelled and a postponed game, two late joiners and a round still to come. */
async function season(db: PGlite) {
  await db.exec(`
    insert into auth.users (id) select ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid from generate_series(1, 30) i;
    insert into profiles (id, display_name, auto_tip, is_model, created_at)
      select ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid, 'Tipper ' || i,
             (array['home', 'crowd', 'ladder'])[1 + i % 3], i = 1,
             now() - case when i > 28 then interval '100 days' else interval '1 year' end
      from generate_series(1, 30) i;
    create temp table t as select name, (row_number() over (order by name) - 1)::int as i, count(*) over ()::int as n from teams;
    insert into matches (id, season, round, kickoff, home_team, away_team, status, home_score, away_score)
      select r * 100 + g, ${SEASON}, r, now() + ((r - 27) * 7 - 1) * interval '1 day' + g * interval '1 hour', h.name, a.name,
             case when r = 9 and g = 3 then 'cancelled' when r = 12 and g = 5 then 'postponed' else 'final' end,
             (r * 7 + g * 5) % 31, (r * 3 + g * 11) % 29
      from generate_series(1, 27) r, generate_series(0, 7) g, t h, t a
      where h.i = (r + g * 2) % h.n and a.i = (r + g * 2 + 1) % a.n;
    insert into matches (id, season, round, kickoff, home_team, away_team)
      select 2800 + s, ${SEASON}, 28, now() + interval '5 days', h.name, a.name
      from generate_series(0, 7) s, t h, t a where h.i = s * 2 and a.i = s * 2 + 1;
    insert into rounds (season, round, featured_match) select ${SEASON}, r, r * 100 from generate_series(1, 28) r;
    insert into tips (user_id, match_id, team, margin)
      select p.id, m.id, case when hashtext(p.id::text || m.id) % 2 = 0 then m.home_team else m.away_team end,
             case when m.id % 100 = 0 then 8 end
      from profiles p, matches m where abs(hashtext(m.id || p.id::text)) % 3 > 0 and p.created_at < m.kickoff;
    analyze;`);
}

describe("the scoring on a full season", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await freshDatabase();
    await season(db);
  });

  it("gives every tipper the auto-tip the rule gives", async () => {
    await as(db, viewer, async () => {
      const got = (await db.query<{ team: string; is_auto: boolean; is_late: boolean }>(BY_THE_VIEW)).rows;
      expect(got).toHaveLength(30 * (27 * 8 - 1));
      expect(got.some((t) => t.is_late)).toBe(true);
      expect(got).toEqual((await db.query(BY_THE_RULE)).rows);
      // The choices differ here, so agreeing means something.
      const picks = await db.query<{ n: number }>(`
        select count(distinct e.team)::int as n from effective_tips e where e.is_auto and not e.is_late group by e.match_id order by 1 desc limit 1`);
      expect(picks.rows[0].n).toBe(2);
    });
  });

  it("is much quicker than asking for each tipper and game", async () => {
    await as(db, viewer, async () => {
      // The two side by side on the same machine, best of three, so a slow or busy one doesn't matter.
      const best = async (sql: string) => {
        const times: number[] = [];
        for (let i = 0; i < 3; i++) {
          const start = performance.now();
          await db.query(sql);
          times.push(performance.now() - start);
        }
        return Math.min(...times);
      };
      expect(await best(BY_THE_VIEW)).toBeLessThan((await best(BY_THE_RULE)) / 2);
    });
  });
});
