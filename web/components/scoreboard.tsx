import type { Game } from "@/lib/round";
import type { TeamName } from "@/lib/teams";
import { TeamBadge } from "./team-badge";

function Side({ name, away = false }: { name: TeamName; away?: boolean }) {
  return (
    <div className={`flex min-w-0 flex-col gap-2 ${away ? "items-end text-right" : "items-start"}`}>
      <TeamBadge name={name} size="lg" />
      <span className="font-semibold">{name}</span>
    </div>
  );
}

/** Both teams with the score between them: the result once graded, the Model's predicted score before
 *  kickoff, and neither while a game is live or waiting on its result. */
export function Scoreboard({ game }: { game: Game }) {
  const { match, prediction } = game;
  const final = game.status === "final";
  const upcoming = game.status === "upcoming";
  const home = final ? match.homeScore! : prediction.homePred;
  const away = final ? match.awayScore! : prediction.awayPred;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
      <Side name={match.home} />
      {final || upcoming ? (
        <div className="flex flex-col items-center">
          <p
            role="img"
            className="flex items-center gap-2 text-[clamp(1.728rem,9vw,2.3rem)] leading-none font-semibold tracking-[-0.03em] whitespace-nowrap"
            aria-label={`${final ? "Final score" : "The Model's predicted score"}: ${match.home} ${home}, ${match.away} ${away}`}
          >
            <span className={home >= away ? "" : "text-muted"}>{home}</span>
            <span className="h-1 w-3 rounded-full bg-muted" />
            <span className={away >= home ? "" : "text-muted"}>{away}</span>
          </p>
          {upcoming && <span className="caption mt-1 text-center max-[23rem]:w-0 max-[23rem]:min-w-full">The Model&rsquo;s score</span>}
        </div>
      ) : (
        <p className="caption text-center">{game.status === "postponed" ? "Postponed" : "Score not in yet"}</p>
      )}
      <Side name={match.away} away />
    </div>
  );
}
