"use client";

// A player's headshot, loaded straight from nrl.com (only the link is stored: pipeline/players.py).
// No link, or a link that fails, shows his team's badge in the same space instead.

import { useState } from "react";
import { TeamBadge } from "@/components/team-badge";
import { teamVars, type TeamName } from "@/lib/teams";

const SIZE = { sm: "size-11", lg: "size-14" };

export function PlayerPhoto({ src, team, size = "sm" }: { src: string | null; team: TeamName; size?: keyof typeof SIZE }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span className={`inline-flex shrink-0 items-center justify-center ${SIZE[size]}`}>
        <TeamBadge name={team} size="sm" />
      </span>
    );
  }
  return (
    // A plain img, not next/image: the optimiser would download and re-serve nrl.com's photos.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={teamVars(team)}
      // A pale tint of the club's colour in both themes: the photos are cut out, and dark jerseys sink into a dark one.
      className={`shrink-0 rounded-full bg-[color-mix(in_oklab,var(--p)_22%,var(--color-band-ink))] object-cover ${SIZE[size]}`}
    />
  );
}
