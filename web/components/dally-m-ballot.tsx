"use client";

// The open round's Dally M ballot (app/dally-m/page.tsx): three picks, 3, 2 and 1 votes, each a search
// over the players who took the field that round. Saved to the viewer's VoteStore (this browser for the
// sample, the database live), where it can be changed until voting closes. Until it has votes in it, the
// ballot is the page's pear sheet; after that it lies on the paper as a panel.

import Link from "next/link";
import { Check } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { PlayerPhoto } from "@/components/player-photo";
import { ballotProblem, EMPTY_BALLOT, VOTE_SLOTS, type Ballot, type RoundPlayer, type VoteSlot } from "@/lib/dally-m";
import { createVoteStore } from "@/lib/dally-m-store";
import { LockedError } from "@/lib/tip-store";
import { clockFrom } from "@/lib/time";

type Status = "loading" | "idle" | "saving" | "saved" | "error" | "closed";

const label = (p: RoundPlayer) => `${p.name} (${p.team})`;

export function DallyMBallot({
  season, round, closes, now, players, children,
}: {
  season: number; round: number; closes: string; now: string; players: RoundPlayer[];
  /** The line under the heading: when voting closes and how many have voted. */
  children: React.ReactNode;
}) {
  const store = useMemo(() => {
    const clock = clockFrom(now);
    return createVoteStore(() => clock() >= Date.parse(closes));
  }, [closes, now]);
  const [ballot, setBallot] = useState<Ballot>(EMPTY_BALLOT);
  const [saved, setSaved] = useState<Ballot>(EMPTY_BALLOT);
  const [status, setStatus] = useState<Status>("loading");
  const byId = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const listId = useId();

  useEffect(() => {
    let live = true;
    store
      .load(season, round)
      .then((b) => {
        if (!live) return;
        setBallot(b);
        setSaved(b);
        setStatus("idle");
      })
      .catch(() => live && setStatus("idle"));
    return () => {
      live = false;
    };
  }, [store, season, round]);

  const problem = ballotProblem(ballot);
  const changed = VOTE_SLOTS.some((s) => ballot[s] !== saved[s]);
  const pick = (slot: VoteSlot, id: number | null) => {
    setBallot((b) => ({ ...b, [slot]: id }));
    if (status === "saved" || status === "error") setStatus("idle");
  };

  async function save() {
    if (problem) return;
    setStatus("saving");
    try {
      await store.save(season, round, ballot);
      setSaved(ballot);
      setStatus("saved");
    } catch (e) {
      setStatus(e instanceof LockedError ? "closed" : "error");
    }
  }

  const voted = VOTE_SLOTS.some((s) => saved[s] != null);
  const action = status === "saving" ? "Saving…" : voted ? "Save changes" : "Save votes";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className={`mt-6 ${voted ? "" : "sheet"}`}
      aria-labelledby="your-votes"
      aria-busy={status === "loading"}
    >
      <div className={voted ? "" : "sheet-in"}>
        <h2 id="your-votes" className={voted ? "title" : undefined}>
          {voted ? `Round ${round}: your votes are in` : `Vote for Round ${round}`}
        </h2>
        <p className="mt-2">{children}</p>
        <datalist id={listId}>
          {players.map((p) => (
            <option key={p.id} value={label(p)} />
          ))}
        </datalist>
        <ol className={`mt-4 grid ${voted ? "panel px-4 py-2" : "gap-1"}`}>
          {VOTE_SLOTS.map((slot) => (
            <li key={slot}>
              <Slot slot={slot} player={ballot[slot] == null ? undefined : byId.get(ballot[slot]!)} players={players} listId={listId} onPick={(id) => pick(slot, id)} />
            </li>
          ))}
        </ol>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="submit" disabled={!changed || !!problem || status === "saving" || status === "loading"} className={`key ${voted ? "" : "key-press"}`}>
            {action}
          </button>
          <p role="status" className="min-h-6 font-semibold">
            {problem ? (
              problem
            ) : status === "saved" ? (
              <span className="flex items-center gap-1 text-mint-deep">
                <Check className="size-4" strokeWidth={3} aria-hidden />
                Saved
              </span>
            ) : status === "closed" ? (
              "Voting has closed for this round."
            ) : status === "error" ? (
              "Couldn’t save. Try again."
            ) : null}
          </p>
        </div>
      </div>
    </form>
  );
}

function Slot({
  slot, player, players, listId, onPick,
}: { slot: VoteSlot; player?: RoundPlayer; players: RoundPlayer[]; listId: string; onPick: (id: number | null) => void }) {
  const [text, setText] = useState("");
  const inputId = useId();
  const votes = `${slot} vote${slot === 1 ? "" : "s"}`;
  return (
    <div className="flex min-h-14 items-center gap-3">
      <span aria-hidden className="figure w-5 shrink-0 text-center">
        {slot}
      </span>
      {player ? (
        <>
          <PlayerPhoto src={player.image} team={player.team} />
          <span className="min-w-0 flex-1">
            <span className="block truncate leading-tight font-semibold">{player.name}</span>
            <span className="text-[0.875rem]">{player.team}</span>
          </span>
          <button type="button" onClick={() => onPick(null)} aria-label={`Change your ${votes}: ${player.name}`} className="key key-small">
            Change
          </button>
        </>
      ) : (
        <span className="min-w-0 flex-1">
          <label htmlFor={inputId} className="sr-only">
            Your {votes}
          </label>
          <input
            id={inputId}
            list={listId}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              const hit = players.find((p) => label(p) === e.target.value);
              if (hit) {
                setText("");
                onPick(hit.id);
              }
            }}
            placeholder={`Who gets your ${votes}?`}
            autoComplete="off"
            className="field w-full px-3"
          />
        </span>
      )}
    </div>
  );
}

/** The tipping page's reminder: shown while a round is open and the viewer hasn't voted. */
export function DallyMNudge({ season, round, closes, now }: { season: number; round: number; closes: string; now: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let live = true;
    const clock = clockFrom(now);
    createVoteStore(() => clock() >= Date.parse(closes))
      .load(season, round)
      .then((b) => live && setShow(VOTE_SLOTS.every((s) => b[s] == null)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [season, round, closes, now]);
  if (!show) return null;
  return (
    <p>
      <Link href="/dally-m" className="link">
        Dally M votes for Round {round} are open
      </Link>
      . Give your 3, 2 and 1 before the next round kicks off.
    </p>
  );
}
