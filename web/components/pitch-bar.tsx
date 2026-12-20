import { team, type TeamName } from "@/lib/teams";
import { readsOnLight, themed } from "@/lib/theme";

function hexDistance(a: string, b: string) {
  const n = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [n(a), n(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

/** Bar colours for a game. When the two bars would look alike (Cowboys v Eels
 *  are both gold, Sea Eagles v Broncos both maroon), the away team switches to
 *  whichever of its colours is furthest from the home bar. Dark and light mode
 *  are picked separately, from each mode's own bar colours. */
export function barColours(home: TeamName, away: TeamName): [string, string] {
  const [h, a] = [team(home), team(away)];
  const pick = (hb: string, ab: string, alts: string[]): [string, string] => {
    if (hexDistance(hb, ab) >= 90 || !alts.length) return [hb, ab];
    return [hb, [...alts].sort((x, y) => hexDistance(hb, y) - hexDistance(hb, x))[0]];
  };
  const dark = pick(h.bar, a.bar, [a.primary, a.secondary]);
  const light = pick(h.lightBar, a.lightBar, [a.primary, a.secondary].filter((c) => readsOnLight(c, 1.3)));
  return [themed(dark[0], light[0]), themed(dark[1], light[1])];
}

/**
 * Win probability drawn as a pitch: the halfway line marks 50% and each
 * team's colour fills from its own end. A 55% game sits just past halfway; a
 * 90% game is nearly all one colour.
 */
export function PitchBar({
  home,
  away,
  homeProb,
  size = "sm",
  label,
}: {
  home: TeamName;
  away: TeamName;
  homeProb: number;
  size?: "sm" | "lg";
  label: string;
}) {
  const [homeColour, awayColour] = barColours(home, away);
  const homePct = Math.round(homeProb * 1000) / 10;
  const homeTipped = homeProb >= 0.5;
  const lg = size === "lg";
  return (
    <div role="img" aria-label={label} className="relative py-[3px]">
      <div className={`flex overflow-hidden rounded-full bg-paper-3 ${lg ? "h-4" : "h-2.5"}`}>
        <span style={{ width: `${homePct}%`, backgroundColor: homeColour, opacity: homeTipped ? 1 : 0.42 }} />
        <span className="flex-1" style={{ backgroundColor: awayColour, opacity: homeTipped ? 0.42 : 1 }} />
      </div>
      {/* halfway line */}
      <span className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-ink ring-[1.5px] ring-paper" />
    </div>
  );
}
