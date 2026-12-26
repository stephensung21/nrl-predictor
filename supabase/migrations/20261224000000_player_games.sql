-- Game logs on the players page: one row for each game a player took the field in, with his NRL fantasy
-- points split into attack, kicking and base (pipeline/players.py, written through publish.py). No link to
-- matches, which doesn't hold the past seasons. Model data like the rest: anyone (and the analyst) reads;
-- only the service key writes.

create table player_games (
  player_id bigint not null,
  match_id bigint not null,
  season int not null,
  round int not null,
  round_title text,                        -- "Round 5", "Finals Week 1"
  kickoff timestamptz not null,
  team text not null references teams (name),
  opponent text not null references teams (name),
  is_home boolean not null,
  position text not null,                  -- as named that day, or "Interchange"
  minutes int not null,
  attack int not null,
  base int not null,                       -- can be below zero: errors and missed tackles count against it
  kicking int not null,
  fantasy_points int not null,
  primary key (player_id, match_id),       -- a player's games are read together
  check (attack + base + kicking = fantasy_points)
);

alter table player_games enable row level security;
create policy "anyone reads player games" on player_games for select to anon, authenticated, analyst using (true);
revoke all on player_games from anon, authenticated;
grant select on player_games to anon, authenticated, analyst;
