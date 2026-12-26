"use client";

import { useState } from "react";
import { formatPoints, gameAverages, pointsHeat, type GameAverages, type PlayerGame, type PlayerSeason } from "@/lib/players";

/** Games shown before "Show all". */
const FIRST = 8;

const one = (v: number) => v.toFixed(1).replace("-", "−");

/** A player's season game by game: his fantasy points split into attack, base and kicking, under his averages for
 *  the season and for every season there is. Nothing without a game that season. */
export function GameLog({ games, season, position }: { games: PlayerGame[]; season: number; position: PlayerSeason["position"] }) {
  const [all, setAll] = useState(false);
  const log = games.filter((g) => g.season === season);
  const now = gameAverages(log);
  if (!now) return null;
  const first = Math.min(...games.map((g) => g.season));
  const last = Math.max(...games.map((g) => g.season));
  const ever = first < last ? gameAverages(games)! : null;
  return (
    <section aria-labelledby="game-log" className="mt-10">
      <h3 id="game-log" className="title">
        Game log
      </h3>
      <p className="support mt-1">{now.pointsPerMinute.toFixed(2)} fantasy points a minute</p>
      <div className="split">
        <div>
          <table className="gamelog mt-4">
            <caption className="sr-only">Fantasy points game by game, {season}, newest first</caption>
            <thead>
              <tr>
                <th scope="col">Game</th>
                <th scope="col">Attack</th>
                <th scope="col">Base</th>
                <th scope="col">Kick</th>
                <th scope="col">Mins</th>
                <th scope="col">Points</th>
              </tr>
            </thead>
            <tbody>
              <Averages label={`${season} average`} of={now} />
              {ever && <Averages label={`${first} to ${last}`} of={ever} />}
              {(all ? log : log.slice(0, FIRST)).map((g, i) => (
                <tr key={i}>
                  <th scope="row">
                    {g.home ? "v" : "at"} {g.opponent}
                    <span className="caption block font-medium">
                      {g.title}
                      {g.position === "Interchange" && position !== "Interchange" && ", off the bench"}
                    </span>
                    <span className="mins" aria-hidden>
                      <span style={{ width: `${Math.min(100, (100 * g.minutes) / 80)}%` }} />
                    </span>
                  </th>
                  <td>{formatPoints(g.attack)}</td>
                  <td>{formatPoints(g.base)}</td>
                  <td>{formatPoints(g.kicking)}</td>
                  <td>{g.minutes}</td>
                  <td
                    style={{
                      backgroundColor: `color-mix(in oklab, var(--color-heat) ${Math.round(100 * pointsHeat(g.points))}%, var(--color-paper-2))`,
                    }}
                  >
                    {formatPoints(g.points)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {log.length > FIRST && (
            <button type="button" className="pill mt-4" aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? `Show the last ${FIRST}` : `Show all ${log.length} games`}
            </button>
          )}
        </div>
        <div>
          <h4 className="title-s mt-8 font-semibold">Where the points come from</h4>
          <p className="mt-2 max-w-[56ch]">
            <span className="font-semibold">Attack</span> is tries, try assists, line breaks, tackle breaks and offloads.
          </p>
          <p className="mt-2 max-w-[56ch]">
            <span className="font-semibold">Base</span> is the work: tackles and run metres, less errors, penalties and missed tackles.
          </p>
          <p className="mt-2 max-w-[56ch]">
            <span className="font-semibold">Kick</span> is kick metres, goals, forced drop-outs and 40/20s.
          </p>
          <p className="mt-2 max-w-[56ch]">The bar is his time on the field. A greener score is a bigger one.</p>
        </div>
      </div>
    </section>
  );
}

function Averages({ label, of }: { label: string; of: GameAverages }) {
  return (
    <tr className="averages">
      <th scope="row">
        {label}
        <span className="caption block font-medium">
          {of.games} game{of.games === 1 ? "" : "s"}
        </span>
      </th>
      <td>{one(of.attack)}</td>
      <td>{one(of.base)}</td>
      <td>{one(of.kicking)}</td>
      <td>{Math.round(of.minutes)}</td>
      <td>{one(of.points)}</td>
    </tr>
  );
}
