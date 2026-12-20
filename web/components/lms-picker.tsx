"use client";

// Last man standing's pick for the open round (app/last-man-standing/page.tsx): the round's games as
// pairs of team buttons, a tap saves. Teams already used this game can't be picked; a game that has
// kicked off can't be picked, and once the picked game has kicked off the pick is locked in. Saved to
// the viewer's PickStore (this browser for the sample, the database live).

import Link from "next/link";
import { Check } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { LocalTime } from "@/components/local-time";
import { createPickStore, type SavedPick } from "@/lib/lms-store";
import { teamVars, type TeamName } from "@/lib/teams";
import { LockedError } from "@/lib/tip-store";
import { clockFrom } from "@/lib/time";

export type PickGame = { id: string; kickoff: string; home: TeamName; away: TeamName };

type Status = "loading" | "idle" | "saving" | "saved" | "error" | "locked";

export function LmsPicker({
  season, round, now, games, used, note,
}: { season: number; round: number; now: string; games: PickGame[]; used: TeamName[]; note?: string }) {
  const clock = useMemo(() => clockFrom(now), [now]);
  const kickoff = useMemo(() => new Map(games.map((g) => [g.id, Date.parse(g.kickoff)])), [games]);
  const started = (id: string) => clock() >= (kickoff.get(id) ?? 0);
  const store = useMemo(() => createPickStore((id) => clock() >= (kickoff.get(id) ?? 0)), [clock, kickoff]);
  const [pick, setPick] = useState<SavedPick | null>(null);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    let live = true;
    store
      .load(season, round)
      .then((p) => {
        if (!live) return;
        setPick(p);
        setStatus("idle");
      })
      .catch(() => live && setStatus("idle"));
    return () => {
      live = false;
    };
  }, [store, season, round]);

  const lockedIn = pick != null && started(pick.matchId);
  const usedSet = new Set(used);

  async function choose(matchId: string, team: TeamName) {
    const before = pick;
    setPick({ matchId, team });
    setStatus("saving");
    try {
      await store.save(season, round, { matchId, team });
      setStatus("saved");
    } catch (e) {
      setPick(before);
      setStatus(e instanceof LockedError ? "locked" : "error");
    }
  }

  const nextLock = games.filter((g) => !started(g.id)).map((g) => g.kickoff).sort()[0];
  const problem = status === "error" ? "Couldn’t save. Try again." : status === "locked" ? "That game has kicked off." : null;

  return (
    <section aria-labelledby="your-pick" className="mt-6" aria-busy={status === "loading"}>
      {pick == null ? (
        // No pick yet, so it's the next thing to do. While it loads, the sheet only holds its place.
        <div className={`sheet ${status === "loading" ? "invisible" : ""}`}>
          <div className="sheet-in">
            <h2 id="your-pick">Pick for Round {round}</h2>
            <p className="mt-2 max-w-[45ch]">
              Tap the team you&rsquo;re sure will win.
              {nextLock && (
                <>
                  {" "}The next game locks <LocalTime iso={nextLock} />.
                </>
              )}
            </p>
          </div>
        </div>
      ) : (
        <>
          <h2 id="your-pick" className="title">
            Round {round}: {pick.team}
          </h2>
          <p className="mt-2">{lockedIn ? "Your pick’s locked in." : "That’s your pick. You can change it until its game kicks off."}</p>
        </>
      )}
      {note && <p className="support mt-3">{note}</p>}
      <p role="status" className="mt-2 min-h-6 font-semibold">
        {problem ? (
          <span className="text-miss">{problem}</span>
        ) : status === "saving" ? (
          "Saving…"
        ) : status === "saved" ? (
          <span className="flex items-center gap-1 text-mint-deep">
            <Check className="size-4" strokeWidth={3} aria-hidden />
            Saved
          </span>
        ) : null}
      </p>
      <ul className="mt-4 grid gap-x-10 gap-y-6 xl:grid-cols-2">
        {games.map((g) => {
          const off = started(g.id) || lockedIn;
          return (
            <li key={g.id}>
              <p className="support">
                <LocalTime iso={g.kickoff} />
              </p>
              <div role="group" aria-label={`${g.home} v ${g.away}`} className="duel mt-2">
                {([g.home, g.away] as const).map((t) => {
                  const chosen = pick?.team === t && pick.matchId === g.id;
                  const spent = usedSet.has(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={chosen}
                      disabled={off || spent || status === "loading"}
                      onClick={() => status !== "saving" && void choose(g.id, t)}
                      className="side"
                      style={teamVars(t)}
                    >
                      <span className="stub" aria-hidden>
                        {chosen && <Check className="size-4" strokeWidth={3.5} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        {t}
                        {spent && <span className="caption block">Used this game</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The tipping page's reminder: shown while the viewer is still in and hasn't picked for the open round. */
export function LmsNudge({ season, round }: { season: number; round: number }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let live = true;
    createPickStore(() => false)
      .load(season, round)
      .then((p) => live && setShow(p == null))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [season, round]);
  if (!show) return null;
  return (
    <p>
      <Link href="/last-man-standing" className="link">
        You&rsquo;re still in last man standing
      </Link>
      . Pick a team for Round {round}.
    </p>
  );
}
