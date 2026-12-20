import Link from "next/link";
import { Check, X } from "lucide-react";
import type { Game } from "@/lib/round";
import { team } from "@/lib/teams";
import { LocalTime } from "./local-time";
import { TeamBadge } from "./team-badge";

/** How the game stands, and under it the team you tipped. */
function Outcome({ game }: { game: Game }) {
  const { status, yourTip, yourCorrect } = game;
  return (
    <span className="ml-auto flex min-w-0 flex-col items-end text-right leading-tight">
      {status === "live" ? (
        <span className="tile tile-live h-6">Live</span>
      ) : status === "final" && yourCorrect != null ? (
        <span className={`flex items-center gap-1 font-semibold ${yourCorrect ? "text-mint-deep" : "text-miss"}`}>
          {yourCorrect ? <Check className="size-4" strokeWidth={3} aria-hidden /> : <X className="size-4" strokeWidth={3} aria-hidden />}
          {yourCorrect ? "Right" : "Wrong"}
        </span>
      ) : (
        <span className="text-[0.9375rem] font-semibold">
          {status === "upcoming" ? <LocalTime iso={game.match.kickoff} /> : status === "postponed" ? "Postponed" : status === "awaiting" ? "Result soon" : "Full time"}
        </span>
      )}
      <span className="caption">{yourTip ? `You: ${team(yourTip).code}` : "Not tipped"}</span>
    </span>
  );
}

/** The round's scores a line a game, for a phone's home page: both teams, the score once it's in, and how your tip went. */
export function ScoreRows({ games }: { games: Game[] }) {
  return (
    <ul className="rows mt-1">
      {games.map((g) => {
        const { match, status } = g;
        const final = status === "final";
        const won = (t: string) => final && g.winners!.some((w) => w === t);
        return (
          <li key={match.id}>
            <Link href={`/match/${match.id}`} className="-mx-3 flex min-h-14 flex-1 items-center gap-2 rounded-stock px-3 hover:bg-paper-2 active:bg-paper-3">
              <span className="sr-only">
                {match.home} {final ? match.homeScore : "v"} {match.away} {final ? match.awayScore : ""}.
              </span>
              <TeamBadge name={match.home} size="sm" />
              <span className="flex w-[5.25rem] items-center justify-center gap-2 text-[1.2rem] leading-none" aria-hidden>
                {final ? (
                  <>
                    <span className={won(match.home) ? "font-semibold" : "text-muted"}>{match.homeScore}</span>
                    <span className="h-[3px] w-2 rounded-full bg-muted" />
                    <span className={won(match.away) ? "font-semibold" : "text-muted"}>{match.awayScore}</span>
                  </>
                ) : (
                  <span className="text-[1rem] text-muted">v</span>
                )}
              </span>
              <TeamBadge name={match.away} size="sm" />
              <Outcome game={g} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
