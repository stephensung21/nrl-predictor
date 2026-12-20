import { Check, X } from "lucide-react";
import { team, teamVars, type TeamName } from "@/lib/teams";

export type RoundTile = {
  id: string;
  /** "Roosters v Titans" */
  name: string;
  tip?: TeamName;
  /** Once the game is decided: whether the tip was right. */
  right?: boolean;
  live?: boolean;
};

/** The round as a row of tiles: the team you tipped in each game, or a dashed gap. Once a game is
 *  over, a tick or a cross sits under its tile; while it's being played, the word Live does. */
export function RoundTiles({ tiles }: { tiles: RoundTile[] }) {
  const tipped = tiles.filter((t) => t.tip).length;
  return (
    <ol className="roundtiles" style={{ "--n": tiles.length } as React.CSSProperties} aria-label={`${tipped} of ${tiles.length} games tipped`}>
      {tiles.map((t, i) => (
        <li key={t.id} title={t.name} style={{ "--i": i } as React.CSSProperties}>
          <span className={`tile ${t.tip ? "" : "blank"}`} style={t.tip ? teamVars(t.tip) : undefined} aria-hidden>
            {t.tip && team(t.tip).code}
          </span>
          {t.right === true && <Check className="mx-auto mt-1 size-4 text-mint-deep" strokeWidth={3} aria-hidden />}
          {t.right === false && <X className="mx-auto mt-1 size-4 text-miss" strokeWidth={3} aria-hidden />}
          {t.live && (
            <span className="mt-1 block text-center text-[0.8125rem] leading-none font-semibold" aria-hidden>
              Live
            </span>
          )}
          <span className="sr-only">
            {t.name}, {t.tip ? `you tipped ${t.tip}` : "not tipped"}
            {t.right == null ? "" : t.right ? ", right" : ", wrong"}
            {t.live ? ", on now" : ""}
          </span>
        </li>
      ))}
    </ol>
  );
}
