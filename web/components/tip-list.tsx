"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Minus, Plus, X } from "lucide-react";
import type { GameStatus } from "@/lib/round";
import { teamVars, type TeamName } from "@/lib/teams";
import { DEFAULT_MARGIN } from "@/lib/rules";
import { createTipStore, LockedError } from "@/lib/tip-store";
import { formatTime, LocalTime } from "./local-time";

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
  /** The team higher on the NRL ladder going into the round (Auto Pick's "Ladder"). */
  ladderTip?: TeamName;
};

/** Auto Pick: fills every open game the viewer hasn't tipped, in one go, as the official game's button does. */
const AUTO_PICKS = [
  { value: "model", label: "The Model", pick: (g: TipGame) => g.modelTip },
  { value: "home", label: "Home teams", pick: (g: TipGame) => g.home },
  { value: "ladder", label: "Ladder", pick: (g: TipGame) => g.ladderTip ?? g.home },
] as const;

type Save = "saving" | "saved" | "error" | "locked";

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
    });
    try {
      setShowHint(window.localStorage.getItem(HINT_KEY) !== "0");
    } catch {}
  }, [store, season, round, locked]);

  const flash = (key: string, state: Save) => {
    setSaves((s) => ({ ...s, [key]: state }));
    window.clearTimeout(timers.current[key]);
    if (state === "saved") timers.current[key] = window.setTimeout(() => setSaves((s) => ({ ...s, [key]: undefined as never })), 1800);
  };

  async function pick(g: TipGame, t: TeamName) {
    if (locked.has(g.matchId) || tips[g.matchId] === t) return;
    const before = tips[g.matchId];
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
    setMargin(next);
    flash("margin", "saving");
    try {
      await store.setMargin(season, round, next);
      flash("margin", "saved");
    } catch {
      flash("margin", "error");
    }
  }

  async function autoPick(choose: (g: TipGame) => TeamName) {
    const picks = Object.fromEntries(untipped.map((g) => [g.matchId, choose(g)])) as Record<string, TeamName>;
    if (!untipped.length) return;
    setTips((x) => ({ ...x, ...picks }));
    flash("autoPick", "saving");
    try {
      await store.setTips(season, round, picks);
      flash("autoPick", "saved");
    } catch (e) {
      setTips((x) => Object.fromEntries(Object.entries(x).filter(([id]) => !(id in picks))));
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
            {(untipped.length > 0 || saves.autoPick) && (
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
                  <div role="group" aria-labelledby="auto-pick-label" className="mt-2 flex flex-wrap gap-2">
                    {AUTO_PICKS.map((o) => (
                      <button key={o.value} type="button" onClick={() => autoPick(o.pick)} className="key key-small grow">
                        {o.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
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
        </div>
      </div>
    </>
  );
}

function SaveNote({ save }: { save?: Save }) {
  const text = { saving: "Saving…", saved: "Saved", error: "Couldn’t save. Tap again.", locked: "Locked at kickoff" };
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
  onPick,
  children,
}: {
  game: TipGame;
  tip?: TeamName;
  save?: Save;
  locked: boolean;
  showHint: boolean;
  onPick: (t: TeamName) => void;
  children?: React.ReactNode;
}) {
  const final = g.status === "final";
  const right = final && tip ? g.winners!.includes(tip) : undefined;
  const tally = g.tally?.filter((x) => x.count > 0) ?? [];

  return (
    <li className="mt-4 pb-2">
      <div className="flex min-h-[30px] items-center justify-between gap-3 text-[0.9375rem] text-ink-2">
        <span className="flex min-w-0 items-center gap-2">
          {g.status === "live" ? (
            <span className="tile tile-live">Live</span>
          ) : (
            <span className="shrink-0 font-semibold text-ink">
              {!locked ? <LocalTime iso={g.kickoff} format="time" /> : final ? "Full time" : g.status === "postponed" ? "Postponed" : "Locked"}
            </span>
          )}
          <span className="truncate">{g.venue}</span>
        </span>
        {right === undefined ? (
          <SaveNote save={save} />
        ) : (
          <span className={`flex shrink-0 items-center gap-1 font-semibold ${right ? "text-mint-deep" : "text-miss"}`}>
            {right ? <Check className="size-4" strokeWidth={3} aria-hidden /> : <X className="size-4" strokeWidth={3} aria-hidden />}
            {right ? "Right" : "Wrong"}
          </span>
        )}
      </div>
      {g.featured && <p className="text-[0.9375rem] font-semibold">Margin game</p>}

      <div role="group" aria-label={`${g.home} v ${g.away}`} className="duel mt-2 mb-3">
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
            value={value}
            onChange={(e) => {
              const n = Number(e.target.value);
              if (Number.isInteger(n) && n >= 1 && n <= 99) onChange(n);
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
