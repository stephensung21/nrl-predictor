"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronRight, Minus, Plus, X } from "lucide-react";
import type { GameStatus } from "@/lib/round";
import { teamVars, type TeamName } from "@/lib/teams";
import { DEFAULT_MARGIN } from "@/lib/rules";
import { createTipStore, LockedError } from "@/lib/tip-store";
import { formatTime, LocalTime } from "./local-time";
import { RoundTiles } from "./round-tiles";

export type TipGame = {
  matchId: string;
  home: TeamName;
  away: TeamName;
  kickoff: string;
  venue: string;
  status: GameStatus;
  featured: boolean;
  modelTip: TeamName;
  modelPct: number;
  /** Once final. */
  winners?: TeamName[];
  score?: [number, number];
  /** How the comp tipped, shown only after lockout (tips are hidden before kickoff). */
  tally?: { team: TeamName; count: number }[];
  tippers: number;
  /** What the viewer's auto-tip choice gives this game, if they leave it untipped past lockout. */
  autoTeam?: TeamName;
  /** It kicked off before the viewer joined, so it counts as an away-team tip. */
  autoLate?: boolean;
  /** The team higher on the NRL ladder going into the round (Auto Pick's "NRL ladder"). */
  ladderTip?: TeamName;
};

/** Auto Pick: fills every open game the viewer hasn't tipped, in one go, as the official game's button does. */
const AUTO_PICKS = [
  { value: "model", label: "The Model", by: "the Model", pick: (g: TipGame) => g.modelTip },
  { value: "home", label: "Home teams", by: "home teams", pick: (g: TipGame) => g.home },
  { value: "ladder", label: "NRL ladder", by: "the NRL ladder", pick: (g: TipGame) => g.ladderTip ?? g.home },
] as const;

type Save = "saving" | "saved" | "error" | "locked";

/** A typed margin waits this long for another digit before it saves. */
const MARGIN_PAUSE = 800;

const HINT_KEY = "rlt:showModelHint";

export function TipList({
  season,
  round,
  title,
  games,
  initialTips,
  initialMargin,
}: {
  season: number;
  round: number;
  /** The round's name when it isn't "Round N" ("Grand Final"). */
  title?: string;
  games: TipGame[];
  /** The viewer's tips as the server knows them (sample: made up). */
  initialTips: Record<string, TeamName>;
  initialMargin: number | null;
}) {
  const locked = useMemo(() => new Set(games.filter((g) => g.status !== "upcoming").map((g) => g.matchId)), [games]);
  const store = useMemo(() => createTipStore((id) => locked.has(id)), [locked]);
  const [tips, setTips] = useState(initialTips);
  const [margin, setMargin] = useState<number | null>(initialMargin);
  const [saves, setSaves] = useState<Record<string, Save>>({});
  const [showHint, setShowHint] = useState(true);
  const timers = useRef<Record<string, number>>({});
  // The margin as last saved, to put back if a save fails, and which save is the latest.
  const savedMargin = useRef(initialMargin);
  const marginSave = useRef(0);
  /** The tips Auto Pick just filled in, until something else changes: they can be taken back. */
  const [picked, setPicked] = useState<{ ids: string[]; by: string } | null>(null);
  /** The game tipped last: its note says when that was the lot. */
  const [last, setLast] = useState<string | null>(null);
  const pickedNote = useRef<HTMLParagraphElement>(null);
  const autoGroup = useRef<HTMLDivElement>(null);
  // Days as LocalTime shows its times: Sydney's on the server, the viewer's own once mounted.
  const [zone, setZone] = useState<string | undefined>("Australia/Sydney");
  useEffect(() => setZone(undefined), []);
  const days = useMemo(() => {
    const out: { day: string; games: TipGame[] }[] = [];
    for (const g of games) {
      const day = formatTime(g.kickoff, "longDay", zone);
      if (out.at(-1)?.day === day) out.at(-1)!.games.push(g);
      else out.push({ day, games: [g] });
    }
    return out;
  }, [games, zone]);

  useEffect(() => {
    store.load(season, round).then((saved) => {
      if (!saved) return;
      // Saved tips win for open games; locked games keep what was in at lockout.
      setTips((t) => ({ ...t, ...Object.fromEntries(Object.entries(saved.tips).filter(([id]) => !locked.has(id))) }));
      setMargin(saved.margin);
      savedMargin.current = saved.margin;
    });
    try {
      setShowHint(window.localStorage.getItem(HINT_KEY) !== "0");
    } catch {}
  }, [store, season, round, locked]);

  // "Tip 4 games" links to the first game without a tip. The browser looks for it before the games are on
  // the page (the loading skeleton is), so go there once they are.
  useEffect(() => {
    if (window.location.hash.startsWith("#game-")) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);

  const flash = (key: string, state: Save) => {
    setSaves((s) => ({ ...s, [key]: state }));
    window.clearTimeout(timers.current[key]);
    if (state === "saved") timers.current[key] = window.setTimeout(() => setSaves((s) => ({ ...s, [key]: undefined as never })), 1800);
  };

  async function pick(g: TipGame, t: TeamName) {
    if (locked.has(g.matchId) || tips[g.matchId] === t) return;
    const before = tips[g.matchId];
    setPicked(null);
    setLast(g.matchId);
    setTips((x) => ({ ...x, [g.matchId]: t }));
    flash(g.matchId, "saving");
    try {
      await store.setTip(season, round, g.matchId, t);
      flash(g.matchId, "saved");
    } catch (e) {
      setTips((x) => ({ ...x, [g.matchId]: before as TeamName }));
      flash(g.matchId, e instanceof LockedError ? "locked" : "error");
    }
  }

  async function changeMargin(next: number | null) {
    const call = ++marginSave.current;
    setPicked(null);
    setMargin(next);
    flash("margin", "saving");
    try {
      await store.setMargin(season, round, next);
      savedMargin.current = next;
      if (call === marginSave.current) flash("margin", "saved");
    } catch (e) {
      if (call !== marginSave.current) return;
      // Never leave a margin on show that isn't the one that counts.
      setMargin(savedMargin.current);
      flash("margin", e instanceof LockedError ? "locked" : "error");
    }
  }

  async function autoPick(choose: (g: TipGame) => TeamName, by: string) {
    const picks = Object.fromEntries(untipped.map((g) => [g.matchId, choose(g)])) as Record<string, TeamName>;
    if (!untipped.length) return;
    setTips((x) => ({ ...x, ...picks }));
    flash("autoPick", "saving");
    try {
      await store.setTips(season, round, picks);
      flash("autoPick", "saved");
      setPicked({ ids: Object.keys(picks), by });
      // The keys have gone: keep the keyboard where they were.
      requestAnimationFrame(() => pickedNote.current?.focus());
    } catch (e) {
      setTips((x) => Object.fromEntries(Object.entries(x).filter(([id]) => !(id in picks))));
      flash("autoPick", e instanceof LockedError ? "locked" : "error");
    }
  }

  async function undoAutoPick(ids: string[]) {
    const before = tips;
    setPicked(null);
    setTips((x) => Object.fromEntries(Object.entries(x).filter(([id]) => !ids.includes(id))));
    flash("autoPick", "saving");
    try {
      await store.clearTips(season, round, ids);
      // A margin lives on its game's tip, so it went too.
      if (games.some((g) => g.featured && ids.includes(g.matchId))) {
        setMargin(null);
        savedMargin.current = null;
      }
      setSaves((s) => ({ ...s, autoPick: undefined as never }));
      requestAnimationFrame(() => autoGroup.current?.querySelector("button")?.focus());
    } catch (e) {
      setTips(before);
      flash("autoPick", e instanceof LockedError ? "locked" : "error");
    }
  }

  function toggleHint() {
    setShowHint((v) => {
      try {
        window.localStorage.setItem(HINT_KEY, v ? "0" : "1");
      } catch {}
      return !v;
    });
  }

  const open = games.filter((g) => !locked.has(g.matchId));
  const untipped = open.filter((g) => !tips[g.matchId]);
  const tipped = games.filter((g) => tips[g.matchId]).length;
  const nextLock = open[0];
  const total = games.length;
  const allIn = open.length > 0 && untipped.length === 0;
  const featured = games.find((g) => g.featured);

  return (
    <>
      <div className="pt-4">
        <h1 className="headline">{title ?? `Round ${round}`} tips</h1>
        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-ink-2">
          <span className="font-semibold text-ink">
            {tipped} of {games.length} tipped
          </span>
          {nextLock && (
            <span>
              Next lockout <LocalTime iso={nextLock.kickoff} />
            </span>
          )}
        </p>
      </div>

      {/* The controls come first; on a wide screen they stay in view beside the games. */}
      <div className="split">
        <div className="lg:sticky lg:top-28 lg:col-start-2 lg:row-start-1">
          <div className="panel mt-4 px-4 py-2 lg:px-5 lg:py-3">
            <div className="flex min-h-[52px] items-center justify-between gap-3 font-semibold">
              <span id="hint-label">Show the Model&rsquo;s pick</span>
              <button type="button" role="switch" aria-checked={showHint} aria-labelledby="hint-label" onClick={toggleHint} className="switch">
                <span />
              </button>
            </div>
            {picked ? (
              <div className="border-t border-rule pt-3 pb-2">
                <p ref={pickedNote} tabIndex={-1} className="flex flex-wrap items-baseline justify-between gap-x-3 outline-none">
                  <span>
                    {picked.ids.length} {picked.ids.length === 1 ? "game" : "games"} tipped with {picked.by}
                  </span>
                  <SaveNote save={saves.autoPick} />
                </p>
                <div className="mt-2 flex">
                  <button type="button" onClick={() => undoAutoPick(picked.ids)} className="key key-small grow">
                    Undo
                  </button>
                </div>
              </div>
            ) : (
              (untipped.length > 0 || saves.autoPick) && (
                <div className="border-t border-rule pt-3 pb-2">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                    {untipped.length > 0 && (
                      <span id="auto-pick-label">
                        Tip the {untipped.length} untipped {untipped.length === 1 ? "game" : "games"} with
                      </span>
                    )}
                    <SaveNote save={saves.autoPick} />
                  </p>
                  {untipped.length > 0 && (
                    <div ref={autoGroup} role="group" aria-labelledby="auto-pick-label" className="mt-2 flex flex-wrap gap-2">
                      {AUTO_PICKS.map((o) => (
                        <button key={o.value} type="button" onClick={() => autoPick(o.pick, o.by)} className="key key-small grow">
                          {o.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}
          </div>
          <Link href="/tipping/ladder#points" className="link link-row mt-1">
            How the points work
          </Link>
        </div>
        <div className="lg:col-start-1 lg:row-start-1">
          {days.map(({ day, games }) => (
            <section key={day} aria-label={day} className="mt-10">
              <h2 className="title-s">{day}</h2>
              <ul className="xl:grid xl:grid-cols-2 xl:gap-x-10">
                {games.map((g) => (
                  <TipRow
                    key={g.matchId}
                    game={g}
                    tip={tips[g.matchId]}
                    save={saves[g.matchId]}
                    locked={locked.has(g.matchId)}
                    showHint={showHint}
                    allIn={allIn && last === g.matchId ? total : undefined}
                    onPick={(t) => pick(g, t)}
                  >
                    {g.featured && (
                      <MarginInput
                        game={g}
                        tip={tips[g.matchId]}
                        margin={margin}
                        locked={locked.has(g.matchId)}
                        save={saves.margin}
                        onChange={changeMargin}
                      />
                    )}
                  </TipRow>
                ))}
              </ul>
            </section>
          ))}
          {allIn && (
            <section aria-labelledby="all-in" className="allin mt-10">
              <h2 id="all-in" className="title-s">
                All {games.length} tipped
              </h2>
              <div className="mt-3">
                <RoundTiles
                  tiles={games.map((g) => ({
                    id: g.matchId,
                    name: `${g.home} v ${g.away}`,
                    tip: tips[g.matchId] ?? (locked.has(g.matchId) ? g.autoTeam : undefined),
                    right: g.status === "final" ? g.winners!.includes(tips[g.matchId] ?? g.autoTeam!) : undefined,
                    live: g.status === "live",
                  }))}
                />
              </div>
              <p className="support mt-3">
                {featured && !locked.has(featured.matchId) && `${tips[featured.matchId]} by ${margin ?? DEFAULT_MARGIN} in the margin game. `}
                You can change any of them until it kicks off.
              </p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

/** `allIn`: the round's games, once every one is tipped: the last tip's note says so, where your thumb is. */
function SaveNote({ save, allIn }: { save?: Save; allIn?: number }) {
  const text = { saving: "Saving…", saved: allIn ? `Saved, all ${allIn} in` : "Saved", error: "Couldn’t save. Try again.", locked: "Locked at kickoff" };
  const tone = save === "error" || save === "locked" ? "text-miss" : save === "saved" ? "text-mint-deep" : "text-muted";
  return (
    <span aria-live="polite" className={`shrink-0 text-[0.9375rem] font-semibold ${tone}`}>
      {save && (
        <span className="inline-flex items-center gap-1">
          {save === "saved" && <Check className="size-4" strokeWidth={3} aria-hidden />}
          {text[save]}
        </span>
      )}
    </span>
  );
}

function TipRow({
  game: g,
  tip,
  save,
  locked,
  showHint,
  allIn,
  onPick,
  children,
}: {
  game: TipGame;
  tip?: TeamName;
  save?: Save;
  locked: boolean;
  showHint: boolean;
  allIn?: number;
  onPick: (t: TeamName) => void;
  children?: React.ReactNode;
}) {
  const final = g.status === "final";
  // A forgotten game is scored on its auto-tip, so that's what was right or wrong.
  const counted = tip ?? (locked ? g.autoTeam : undefined);
  const right = final && counted ? g.winners!.includes(counted) : undefined;
  const tally = g.tally?.filter((x) => x.count > 0) ?? [];

  return (
    <li id={`game-${g.matchId}`} className="mt-2 scroll-mt-4 pb-2 lg:scroll-mt-28">
      <div className="flex items-center justify-between gap-3 text-[0.9375rem] text-ink-2">
        <Link href={`/match/${g.matchId}`} aria-label={`${g.home} v ${g.away}: match page`} className="flex min-h-11 min-w-0 items-center gap-2 hover:underline">
          {g.status === "live" ? (
            <span className="tile tile-live">Live</span>
          ) : (
            <span className="shrink-0 font-semibold text-ink">
              {!locked ? <LocalTime iso={g.kickoff} format="time" /> : final ? "Full time" : g.status === "postponed" ? "Postponed" : "Locked"}
            </span>
          )}
          <span className="truncate">{g.venue}</span>
          <ChevronRight className="-ml-1 size-4 shrink-0" aria-hidden />
        </Link>
        {right === undefined ? (
          <SaveNote save={save} allIn={allIn} />
        ) : (
          <span className={`flex shrink-0 items-center gap-1 font-semibold ${right ? "text-mint-deep" : "text-miss"}`}>
            {right ? <Check className="size-4" strokeWidth={3} aria-hidden /> : <X className="size-4" strokeWidth={3} aria-hidden />}
            {right ? "Right" : "Wrong"}
          </span>
        )}
      </div>
      {g.featured && <p className="text-[0.9375rem] font-semibold">Margin game</p>}

      <div role="group" aria-label={`${g.home} v ${g.away}`} className="duel mt-1 mb-3">
        {([g.home, g.away] as const).map((t, i) => {
          const chosen = tip === t;
          const won = final && g.winners!.includes(t);
          return (
            <button key={t} type="button" aria-pressed={chosen} disabled={locked} onClick={() => onPick(t)} className="side" style={teamVars(t)}>
              <span className="stub">
                {chosen && (right === false ? <X className="size-4" strokeWidth={3.5} aria-hidden /> : <Check className="size-4" strokeWidth={3.5} aria-hidden />)}
              </span>
              <span className="min-w-0 flex-1">
                {t}
                {final && (
                  <span className={`mt-0.5 block text-[1.44rem] leading-none ${won && !chosen ? "text-ink" : ""}`}>
                    {g.score![i]}
                    {won && <span className="sr-only"> (won)</span>}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {showHint && (
        <p className={`support ${g.modelTip === g.away ? "text-right" : ""}`}>
          The Model: {g.modelTip} {g.modelPct}%
        </p>
      )}
      {tally.length > 0 && (
        <p className="support">
          {tally.map((x) => `${x.count} on ${x.team}`).join(", ")}, out of {g.tippers}.
        </p>
      )}
      {locked && !tip && g.autoTeam && (
        <p className="support">
          {g.autoLate ? "Before you joined. Counts as: " : "Not tipped. Auto-tip: "}
          <span className="font-semibold text-ink">{g.autoTeam}</span>
        </p>
      )}

      {children}
    </li>
  );
}

/** "Roosters won by 14. You were 4 off." A wrong-team margin counts against you. */
function marginResult(g: TipGame, tip: TeamName, margin: number) {
  const [h, a] = g.score!;
  const actual = h - a;
  const predicted = tip === g.home ? margin : -margin;
  const winner = actual === 0 ? null : actual > 0 ? g.home : g.away;
  const off = Math.abs(predicted - actual);
  return `${winner ? `${winner} won by ${Math.abs(actual)}` : "A draw"}. ${off === 0 ? "Spot on." : `You were ${off} off.`}`;
}

function MarginInput({
  game,
  tip,
  margin,
  locked,
  save,
  onChange,
}: {
  game: TipGame;
  tip?: TeamName;
  margin: number | null;
  locked: boolean;
  save?: Save;
  onChange: (m: number | null) => void;
}) {
  const value = margin ?? DEFAULT_MARGIN;
  // What's being typed, which may be empty or half a number; null when it's just showing the margin.
  const [typed, setTyped] = useState<string | null>(null);
  const pause = useRef(0);
  useEffect(() => () => window.clearTimeout(pause.current), []);
  const commit = (text: string) => {
    window.clearTimeout(pause.current);
    const n = Number(text);
    if (!text || n < 1) return;
    setTyped(null);
    if (n !== margin) onChange(n);
  };
  const type = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 2);
    setTyped(digits);
    window.clearTimeout(pause.current);
    pause.current = window.setTimeout(() => commit(digits), MARGIN_PAUSE);
  };
  const step = (d: number) => onChange(Math.min(99, Math.max(1, value + d)));
  const disabled = locked || !tip;

  return (
    <div className="margin mt-3 px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="margin" className="font-semibold">
          {tip ? (
            <>
              {tip} by<span className="sr-only"> how many points</span>
            </>
          ) : (
            "Winning margin"
          )}
        </label>
        <div className="flex items-center gap-2">
          <button type="button" className="step" disabled={disabled || value <= 1} onClick={() => step(-1)} aria-label="One point less">
            <Minus className="size-5" aria-hidden />
          </button>
          <input
            id="margin"
            type="number"
            inputMode="numeric"
            min={1}
            max={99}
            disabled={disabled}
            value={typed ?? value}
            // Select what's there, so typing replaces it, on a second tap too.
            onFocus={(e) => e.target.select()}
            onClick={(e) => e.currentTarget.select()}
            onChange={(e) => type(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            onBlur={() => {
              // Left empty, it goes back to the margin that's saved.
              if (typed != null) commit(typed);
              setTyped(null);
            }}
            className="field w-[60px] text-center text-[1.44rem] font-semibold"
          />
          <button type="button" className="step" disabled={disabled || value >= 99} onClick={() => step(1)} aria-label="One point more">
            <Plus className="size-5" aria-hidden />
          </button>
        </div>
      </div>
      <p className="support mt-1 flex items-baseline justify-between gap-3">
        <span>
          {game.status === "final" && tip
            ? marginResult(game, tip, value)
            : !tip
            ? "Pick a team first."
            : margin == null
              ? `Leave it and ${DEFAULT_MARGIN} applies. Closest margin breaks ladder ties.`
              : "Closest margin breaks ladder ties."}
        </span>
        <SaveNote save={save} />
      </p>
    </div>
  );
}
