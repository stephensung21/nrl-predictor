-- The scoring, made to stay quick as a season fills up (docs/PLAN_PERF.md, Phase 4). The rules and
-- every result are unchanged: only how `effective_tips` works out the auto-tips is.
--
-- Before this it called auto_tip() for each tipper and game they didn't tip, and the "ladder" choice
-- recomputed the whole NRL ladder every time. What the crowd and the ladder say about a game is the
-- same for every tipper who missed it, so now each is worked out once a game, then given to them.
-- auto_tip() stays, for the Tips page's one tipper; both are checked to agree in
-- web/tests/scoring-speed.test.ts.

-- Tips are read by game (a round's tips, the crowd's count); the primary key starts with the tipper.
create index tips_match on tips (match_id);

create or replace view effective_tips with (security_invoker = true) as
select p.id as user_id, m.id as match_id, m.season, m.round,
       case when t.team is not null then t.team
            when l.late then m.away_team
            when p.auto_tip = 'crowd' and crowd.away > crowd.home then m.away_team
            when p.auto_tip = 'ladder' and coalesce((nrl.standing ->> m.away_team)::int, 0)
                                       > coalesce((nrl.standing ->> m.home_team)::int, 0) then m.away_team
            else m.home_team end as team,
       t.team is null as is_auto,
       t.margin,
       t.team is null and l.late as is_late
from matches m
-- As auto_tip(): the Model's tips don't count. Nor does the tipper's own, but they have none here.
cross join lateral (
  select count(*) filter (where c.team = m.home_team) as home, count(*) filter (where c.team = m.away_team) as away
  from tips c join profiles cp on cp.id = c.user_id
  where c.match_id = m.id and not cp.is_model
) crowd
-- Each team's place going into the round, as one number: points first, then points difference (never
-- near 50,000). It depends only on the round, so Postgres can reuse it for the round's other games.
cross join lateral (
  select jsonb_object_agg(n.team, n.pts * 100000 + n.diff) as standing from nrl_ladder_before(m.season, m.round) n
) nrl
cross join profiles p
left join tips t on t.user_id = p.id and t.match_id = m.id
cross join lateral (select not p.is_model and m.kickoff < p.created_at as late) l
where m.kickoff <= now() and m.status <> 'postponed';
