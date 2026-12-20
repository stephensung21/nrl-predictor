"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Plus, Share2 } from "lucide-react";
import {
  createAdminStore,
  INVITE_DAYS,
  inviteStatus,
  type AdminInvite,
  type AdminTipper,
  type MarginInfo,
  type PipelineRun,
} from "@/lib/admin";
import { eligibleForDraw } from "@/lib/rules";
import { sydney } from "@/lib/time";
import { TeamBadge } from "./team-badge";

function useStore() {
  return useMemo(() => createAdminStore(), []);
}

/** A polite announcement for changes that remove the control the visitor was on. */
function Announcer({ text }: { text: string }) {
  return (
    <p aria-live="polite" className="sr-only">
      {text}
    </p>
  );
}

/* ---------- Gate: only the admin gets the page ---------- */

export function AdminGate({ children }: { children: React.ReactNode }) {
  const store = useStore();
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    store.isAdmin().then(setOk);
  }, [store]);
  if (ok === null) return <p className="pt-10 text-muted">Checking…</p>;
  if (!ok) {
    return (
      <section className="pt-10">
        <h1 className="headline">This page is for whoever runs the comp.</h1>
        <Link href="/" className="link link-row mt-3 font-semibold">
          Back to the round
        </Link>
      </section>
    );
  }
  return <>{children}</>;
}

export function Section({ id, title, meta, children }: { id: string; title: string; meta?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id={id} className="title">
          {title}
        </h2>
        {meta && <p className="support">{meta}</p>}
      </div>
      {children}
    </section>
  );
}

/* ---------- Invites ---------- */

function InviteLink({ invite }: { invite: AdminInvite }) {
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");
  const copyRef = useRef<HTMLButtonElement>(null);
  const url = `${window.location.origin}/join/${invite.code}`;
  useEffect(() => copyRef.current?.focus(), []);
  return (
    <div className="panel mt-4 p-5">
      <p className="font-semibold">New invite, good for one person for {INVITE_DAYS} days</p>
      <p className="mt-1 break-all">{url}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          ref={copyRef}
          type="button"
          className="key gap-2"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopy("copied");
            } catch {
              setCopy("failed");
            }
          }}
        >
          {copy === "copied" ? <Check className="size-4" strokeWidth={2.5} aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copy === "copied" ? "Copied" : "Copy link"}
        </button>
        {"share" in navigator && (
          <button
            type="button"
            className="key gap-2"
            onClick={() => navigator.share({ title: "Join the tipping comp", text: "Join our NRL tipping comp", url }).catch(() => {})}
          >
            <Share2 className="size-4" aria-hidden />
            Share
          </button>
        )}
      </div>
      <p aria-live="polite" className={copy === "failed" ? "mt-3 font-semibold text-miss" : "sr-only"}>
        {copy === "failed" ? "Couldn’t copy. Press and hold the link above to copy it." : copy === "copied" ? "Link copied." : ""}
      </p>
    </div>
  );
}

export function Invites() {
  const store = useStore();
  const now = store.now();
  const [list, setList] = useState<AdminInvite[] | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const summary = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    store.invites().then(setList);
  }, [store]);
  if (!list) return <p className="mt-3 text-muted">Loading…</p>;
  const pending = list.filter((i) => inviteStatus(i, now) === "pending");
  const newest = list.find((i) => i.code === fresh);

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          className="key gap-2"
          onClick={async () => {
            setError(null);
            try {
              const inv = await store.createInvite();
              setList(await store.invites());
              setFresh(inv.code);
            } catch {
              setError("Couldn’t make an invite. Try again.");
            }
          }}
        >
          <Plus className="size-4" strokeWidth={2.5} aria-hidden />
          Create invite
        </button>
        <p ref={summary} tabIndex={-1} className="support outline-none">
          One person, {INVITE_DAYS} days. {pending.length === 0 ? "None waiting." : `${pending.length} waiting.`}
        </p>
      </div>
      {error && (
        <p role="alert" className="mt-3 font-semibold text-miss">
          {error}
        </p>
      )}
      {/* Keyed by code, so a second invite starts fresh ("Copy link", not the last one's "Copied"). */}
      {newest && <InviteLink key={newest.code} invite={newest} />}
      <Announcer text={said} />
      <ul className="rows mt-3">
        {list.map((i) => {
          const status = inviteStatus(i, now);
          return (
            <li key={i.code}>
              <span className="w-24 shrink-0 font-semibold">{i.code}</span>
              <span className="support min-w-0 flex-1">
                {status === "pending" && <>Waiting, expires {sydney(i.expiresAt, "day")}</>}
                {status === "used" && <>Used by {i.usedBy}</>}
                {status === "expired" && <>Expired {sydney(i.expiresAt, "day")}</>}
                {status === "cancelled" && <>Cancelled</>}
              </span>
              {status === "pending" && (
                <button
                  type="button"
                  className="link-row shrink-0 px-1 underline"
                  onClick={async () => {
                    await store.cancelInvite(i.code);
                    setList(await store.invites());
                    if (fresh === i.code) setFresh(null);
                    setSaid(`Invite ${i.code} cancelled.`);
                    summary.current?.focus();
                  }}
                >
                  Cancel<span className="sr-only"> invite {i.code}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

/* ---------- Tippers ---------- */

export function Tippers() {
  const store = useStore();
  const [list, setList] = useState<AdminTipper[] | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const keepRef = useRef<HTMLButtonElement>(null);
  const removeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const summary = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    store.tippers().then(setList);
  }, [store]);
  useEffect(() => {
    if (confirming) keepRef.current?.focus();
  }, [confirming]);
  if (!list) return <p className="mt-3 text-muted">Loading…</p>;
  const owing = list.filter((t) => t.missing > 0);

  return (
    <>
      <p ref={summary} tabIndex={-1} className="mt-2 outline-none">
        {owing.length === 0
          ? "Everyone’s tipped every game this round."
          : `${owing.length} still to tip: ${owing.map((t) => `${t.name} (${t.missing})`).join(", ")}.`}
      </p>
      <Announcer text={said} />
      <ul className="mt-2 divide-y divide-rule">
        {list.map((t) => (
          <li key={t.id} className="py-2">
            <div className="flex items-center gap-3">
              {t.favTeam && <TeamBadge name={t.favTeam} size="sm" />}
              <span className="min-w-0 flex-1">
                <span className="font-semibold">{t.isYou ? <mark>{t.name}</mark> : t.name}</span>
                {t.isYou && <span className="caption"> you</span>}
                <span className="caption block">Joined {sydney(t.joined, "day")}</span>
              </span>
              <span className={`shrink-0 text-right text-[0.9375rem] ${t.missing ? "font-semibold" : "text-muted"}`}>
                {t.missing ? `${t.missing} to tip` : "All tipped"}
              </span>
              {!t.isYou && confirming !== t.id && (
                <button
                  ref={(el) => {
                    removeRefs.current[t.id] = el;
                  }}
                  type="button"
                  className="link-row shrink-0 px-1 text-muted underline hover:text-miss"
                  onClick={() => setConfirming(t.id)}
                >
                  Remove<span className="sr-only"> {t.name}</span>
                </button>
              )}
            </div>
            {confirming === t.id && (
              <div className="panel my-2 p-5">
                <p className="font-semibold">Remove {t.name} and all their tips from the comp?</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="key key-miss"
                    onClick={async () => {
                      await store.removeTipper(t.id);
                      setConfirming(null);
                      setList(await store.tippers());
                      setSaid(`${t.name} removed.`);
                      summary.current?.focus();
                    }}
                  >
                    Yes, remove {t.name}
                  </button>
                  <button
                    ref={keepRef}
                    type="button"
                    className="key gap-2"
                    onClick={() => {
                      setConfirming(null);
                      requestAnimationFrame(() => removeRefs.current[t.id]?.focus());
                    }}
                  >
                    Keep {t.name}
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

/* ---------- Margin game ---------- */

function Fixture({ home, away, strong }: { home: string; away: string; strong?: boolean }) {
  return (
    <span className={strong ? "font-semibold" : ""}>
      {home} v {away}
    </span>
  );
}

export function Margin() {
  const store = useStore();
  const [m, setM] = useState<MarginInfo | null | undefined>(undefined);
  useEffect(() => {
    store.margin().then(setM);
  }, [store]);
  if (m === undefined) return <p className="mt-3 text-muted">Loading…</p>;
  if (m === null) return <p className="mt-2">No margin game yet. The pipeline draws one when a round&rsquo;s predictions publish.</p>;
  const { current, previous, next } = m;
  const clear = previous && ![previous.game.home, previous.game.away].some((t) => t === current.game.home || t === current.game.away);
  const { eligible, excluded } = eligibleForDraw(next.games, current.game);

  return (
    <ul className="mt-2 divide-y divide-rule">
      <li className="flex gap-3 py-4">
        <span className="rank w-9">R{current.round}</span>
        <div className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <TeamBadge name={current.game.home} size="sm" />
            <Fixture home={current.game.home} away={current.game.away} strong />
            <TeamBadge name={current.game.away} size="sm" />
          </span>
          <p className="support mt-2">
            {current.how === "drawn" ? "Drawn at random." : "The round’s first game; the random draw starts next round."}
            {previous &&
              (clear
                ? ` Neither team was in Round ${previous.round}’s (${previous.game.home} v ${previous.game.away}).`
                : ` It shares a team with Round ${previous.round}’s (${previous.game.home} v ${previous.game.away}).`)}
          </p>
        </div>
      </li>
      <li className="flex gap-3 py-4">
        <span className="rank w-9">R{next.round}</span>
        <div className="min-w-0 flex-1">
          {next.drawn ? (
            <span className="flex items-center gap-2">
              <TeamBadge name={next.drawn.home} size="sm" />
              <Fixture home={next.drawn.home} away={next.drawn.away} strong />
              <TeamBadge name={next.drawn.away} size="sm" />
            </span>
          ) : (
            <p>Drawn at random when its predictions publish, {sydney(next.drawsAt, "dayDateTime")}.</p>
          )}
          <p className="support mt-2">
            {eligible.length} of {next.games.length} games in the draw.
            {excluded.length > 0 && <> Left out (they include the {current.game.home} or {current.game.away}): {excluded.map((g) => `${g.home} v ${g.away}`).join(", ")}.</>}
          </p>
          <details className="group mt-1">
            <summary className="link link-row">
              <span className="group-open:hidden">Show the {eligible.length} games in the draw</span>
              <span className="hidden group-open:inline">Hide them</span>
            </summary>
            <ul className="mt-1 space-y-1">
              {eligible.map((g) => (
                <li key={g.matchId}>
                  <Fixture home={g.home} away={g.away} />
                </li>
              ))}
            </ul>
          </details>
        </div>
      </li>
    </ul>
  );
}

/* ---------- Pipeline runs ---------- */

const JOB = { results: "Results", predict: "Predictions", refresh: "Refresh", odds: "Odds", backfill: "Backfill" } as const;

/** Worked out from the runs: did each failure get re-run, and what did it cost if not. */
function runSummary(runs: PipelineRun[]) {
  const failed = runs.filter((r) => r.status === "failed");
  if (failed.length === 0) return `All ${runs.length} runs succeeded.`;
  const lines = failed.map((f) => {
    const later = runs.find((r) => r.job === f.job && r.startedAt > f.startedAt && (r.status === "ok" || r.status === "nothing to do"));
    const when = sydney(f.startedAt);
    if (later) return `The ${JOB[f.job].toLowerCase()} run on ${when} failed; the next one, ${sydney(later.startedAt)}, worked.`;
    return f.job === "refresh"
      ? `The refresh on ${when} failed and Round ${f.round} had no refresh after it, so its later games kept the earlier predictions.`
      : `The ${JOB[f.job].toLowerCase()} run on ${when} failed and hasn’t run again since. Run it by hand.`;
  });
  return `${failed.length} of the last ${runs.length} runs failed. ${lines.join(" ")}`;
}

export function Runs() {
  const store = useStore();
  const [runs, setRuns] = useState<PipelineRun[] | null>(null);
  useEffect(() => {
    store.runs().then(setRuns);
  }, [store]);
  if (!runs) return <p className="mt-3 text-muted">Loading…</p>;
  return (
    <>
      <p className="mt-2">{runSummary(runs)}</p>
      <ul className="mt-2 divide-y divide-rule">
        {runs.map((r) => (
          <li key={r.startedAt + r.job} className="py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">
                {JOB[r.job]}
                {r.round != null && `, Round ${r.round}`}
              </span>
              <span
                className={`shrink-0 text-[0.9375rem] ${r.status === "failed" ? "font-semibold text-miss" : r.status === "running" ? "font-semibold" : "text-muted"}`}
              >
                {{ ok: "OK", "nothing to do": "Nothing to do", failed: "Failed", running: "Running" }[r.status]}
              </span>
            </div>
            <p className="support mt-0.5">{r.note}</p>
            <p className="caption mt-0.5 wrap-anywhere">
              {sydney(r.startedAt)}, model {r.modelVersion}, commit {r.commit}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
