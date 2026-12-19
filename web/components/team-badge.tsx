import { team, teamVars, type TeamName } from "@/lib/teams";

type Size = "sm" | "md" | "lg";
const cls = (size: Size) => `tile ${size === "lg" ? "tile-lg" : ""}`;

/** A team as its two colours and 3-letter code. No club logos. Decorative: the name is beside it. */
export function TeamBadge({ name, size = "md", dim = false }: { name: TeamName; size?: Size; dim?: boolean }) {
  return (
    <span className={`${cls(size)} ${dim ? "opacity-55" : ""}`} style={teamVars(name)} aria-hidden>
      {team(name).code}
    </span>
  );
}

/** The Model's own tile: ink with a mint strip. */
export function ModelBadge({ size = "md" }: { size?: Size }) {
  return (
    <span className={`${cls(size)} tile-model`} aria-hidden>
      MDL
    </span>
  );
}
