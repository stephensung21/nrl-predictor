import type { Tipper } from "@/lib/types";
import { ModelBadge, TeamBadge } from "./team-badge";

export type StandingRow = { tipper: Tipper; points: number; /** Null or 0 for the Model, which isn't ranked. */ position: number | null };

/** The ladder in a few lines: the top places, then you and the Model where your points put you. */
export function StandingRows({ rows, youId, top }: { rows: StandingRow[]; youId?: string; top: number }) {
  const field = rows.filter((r) => !r.tipper.isModel);
  const leaders = field.slice(0, top);
  const shown = rows.filter((r) => r.tipper.isModel || r.tipper.id === youId || leaders.includes(r)).sort((a, b) => b.points - a.points);
  return (
    <ol className="rows mt-1">
      {shown.map(({ tipper, points, position }) => {
        const you = tipper.id === youId;
        return (
          <li key={tipper.id}>
            <span className="rank">{tipper.isModel ? "" : position}</span>
            {tipper.isModel ? (
              <ModelBadge size="sm" />
            ) : tipper.favTeam ? (
              <TeamBadge name={tipper.favTeam} size="sm" />
            ) : (
              <span className="w-[46px] shrink-0" />
            )}
            <span className="min-w-0 flex-1 truncate font-semibold">
              {tipper.isModel ? "The Model" : you ? <mark>{tipper.name}</mark> : tipper.name}
              {you && <span className="caption"> you</span>}
            </span>
            <span className="figure">{points}</span>
          </li>
        );
      })}
    </ol>
  );
}
