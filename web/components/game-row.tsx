import Link from "next/link";
import { Check, CloudRain, RefreshCw, Wind, X } from "lucide-react";
import type { Game } from "@/lib/round";
import { team, type TeamName } from "@/lib/teams";
import { weatherFlag } from "@/lib/weather";
import { LocalTime } from "./local-time";
import { PitchBar } from "./pitch-bar";
import { TeamBadge } from "./team-badge";

/** `score` is the result once graded, the Model's predicted score before kickoff,
 *  and null while a game is live or waiting on its result. */
function TeamLine({ game, name, score, side }: { game: Game; name: TeamName; score: number | null; side: "home" | "away" }) {
  const final = game.status === "final";
  const lead = final ? game.winners!.includes(name) : game.modelTip === name;
  const yours = game.yourTip === name;
  const right = yours && game.yourCorrect === true;
  const wrong = yours && game.yourCorrect === false;
  return (
    <div className="flex min-h-9 items-center gap-3">
      <TeamBadge name={name} size="sm" />
      <span className={`min-w-0 flex-1 truncate ${lead ? "font-semibold" : "text-ink-2"}`}>
        {name}
        <span className="sr-only">{side === "home" ? " (home)" : ""}</span>
      </span>
      {yours && (
        <span className={`flex shrink-0 items-center gap-1 text-[0.875rem] font-semibold ${right ? "text-mint-deep" : wrong ? "text-miss" : ""}`}>
          {right && <Check className="size-4" strokeWidth={3} aria-hidden />}
          {wrong && <X className="size-4" strokeWidth={3} aria-hidden />}
          Your tip{right ? ", right" : wrong ? ", wrong" : ""}
        </span>
      )}
      <span className={`w-8 shrink-0 text-right text-[1.2rem] leading-none ${score != null && lead ? "font-semibold" : "text-muted"}`}>
        {score ?? "–"}
        {score != null && !final && <span className="sr-only"> predicted</span>}
      </span>
    </div>
  );
}

function Status({ game }: { game: Game }) {
  switch (game.status) {
    case "upcoming":
      return (
        <span className="text-ink-2">
          <LocalTime iso={game.match.kickoff} format="weekday" />{" "}
          <span className="font-semibold text-ink">
            <LocalTime iso={game.match.kickoff} format="time" />
          </span>
        </span>
      );
    case "live":
      return <span className="tile tile-live">Live</span>;
    case "awaiting":
      return (
        <span>
          <span className="font-semibold">Full time</span>, <span className="text-ink-2">result soon</span>
        </span>
      );
    case "final":
      return <span className="font-semibold">Full time</span>;
    case "postponed":
      return <span className="font-semibold">Postponed</span>;
  }
}

/** Paper trading's bet against the Model's tip, and once final how it went (1 unit staked). */
function ValueUnderdog({ dog }: { dog: NonNullable<Game["valueUnderdog"]> }) {
  const edge = Math.round(dog.edge * 100);
  return (
    <p>
      <span className="font-semibold text-ink">Value underdog:</span> back {team(dog.team).code} at {dog.odds.toFixed(2)}
      {dog.price === "opening" ? " opening" : ""}. The Model gives them {Math.round(dog.prob * 100)}%, +{edge}% edge
      {dog.won != null && (
        <span className={`font-semibold ${dog.won ? "text-mint-deep" : ""}`}>{dog.won ? `, won +${(dog.odds - 1).toFixed(2)}` : ", lost"}</span>
      )}
      .
    </p>
  );
}

export function GameRow({ game }: { game: Game }) {
  const { match, prediction } = game;
  const final = game.status === "final";
  const tip = team(game.modelTip);
  const pct = Math.round(game.modelProb * 100);
  const upcoming = game.status === "upcoming";
  const shown = (actual: number | undefined, predicted: number) => (final ? actual! : upcoming ? predicted : null);
  const weather = weatherFlag(match.weather);
  const WeatherIcon = weather?.kind === "wind" ? Wind : CloudRain;
  return (
    <li>
      <Link href={`/match/${match.id}`} className="-mx-3 block rounded-stock px-3 py-4 hover:bg-paper-2 active:bg-paper-3">
        <div className="flex min-h-[30px] items-center justify-between gap-3 text-[0.9375rem]">
          <Status game={game} />
          <span className="flex items-center gap-1 text-right text-ink-2">
            {final && (game.modelCorrect ? <Check className="size-4 text-mint-deep" strokeWidth={3} aria-label="Right:" /> : <X className="size-4 text-miss" strokeWidth={3} aria-label="Wrong:" />)}
            {upcoming ? `The Model: ${tip.code} ${pct}%` : `The Model ${final ? "said" : "says"} ${tip.code} by ${game.callMargin}`}
          </span>
        </div>
        <div className="mt-1">
          <TeamLine game={game} name={match.home} side="home" score={shown(match.homeScore, prediction.homePred)} />
          <TeamLine game={game} name={match.away} side="away" score={shown(match.awayScore, prediction.awayPred)} />
        </div>
        <div className="mt-2">
          <PitchBar home={match.home} away={match.away} homeProb={prediction.homeWinProb} label={`Model: ${tip.name} ${pct}% to win`} />
        </div>
        {(game.valueUnderdog || prediction.updated || prediction.model === "no odds" || weather) && (
          <div className="caption mt-2 space-y-1">
            {game.valueUnderdog && <ValueUnderdog dog={game.valueUnderdog} />}
            {prediction.updated && !final && (
              <p className="flex items-center gap-1 text-ink">
                <RefreshCw className="size-3.5 shrink-0" aria-hidden />
                Updated: {prediction.updated}
              </p>
            )}
            {prediction.model === "no odds" && <p>No odds yet: model without odds</p>}
            {weather && (
              <p className="flex items-center gap-1">
                <WeatherIcon className="size-3.5 shrink-0" aria-hidden />
                {weather.text}
              </p>
            )}
          </div>
        )}
      </Link>
    </li>
  );
}

/** Open-Meteo's credit (CC BY 4.0), under a list of games when any row shows its weather. */
export function WeatherCredit({ games }: { games: Game[] }) {
  if (!games.some((g) => weatherFlag(g.match.weather))) return null;
  return (
    <p className="caption mt-2">
      Weather:{" "}
      <a href="https://open-meteo.com/" className="link link-row whitespace-nowrap">
        Open-Meteo
      </a>
    </p>
  );
}
