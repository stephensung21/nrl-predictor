"use client";

import { RuleStrip } from "./art/diagrams";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Lock, Mail } from "lucide-react";
import {
  AUTO_TIP_OPTIONS,
  createAuthStore,
  nameProblem,
  sampleEmailLink,
  EMAIL_SIGN_IN,
  type Intent,
  type Invite,
  type JoinWith,
  type Profile,
  type Session,
} from "@/lib/auth";
import { CLEAR_GROUP_COOKIE, createGroupStore, groupCookie } from "@/lib/groups";
import { LATE_JOIN_MAX_POINTS, type AutoTip } from "@/lib/rules";
import { TEAMS, type TeamName } from "@/lib/teams";
import { PageSheet } from "./page-message";
import { TeamBadge } from "./team-badge";

/** Moves focus to an element when it appears, so swapping a panel never drops focus to the page. */
function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => ref.current?.focus(), []);
  return ref;
}

/* ---------- Sign in: Google or an email link ---------- */

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  );
}

function EmailSent({ email, intent, returnTo, onBack }: { email: string; intent: Intent; returnTo: string; onBack: () => void }) {
  const heading = useFocusOnMount<HTMLParagraphElement>();
  return (
    <div className="mt-5">
      <p ref={heading} tabIndex={-1} className="title-s flex items-center gap-2 font-semibold outline-none">
        <Mail className="size-6" aria-hidden />
        Check your email
      </p>
      <p className="mt-2">
        We sent a sign-in link to <span className="font-semibold wrap-anywhere">{email.trim()}</span>. Tap it on this phone and you&rsquo;re
        in. No password, ever.
      </p>
      <Link href={sampleEmailLink(email, intent, returnTo)} className="key mt-5 w-full">
        Sample only: open the link
      </Link>
      <button type="button" className="link-row mt-2 underline" onClick={onBack}>
        Use a different email
      </button>
    </div>
  );
}

export function SignInPanel({ intent, returnTo }: { intent: Intent; returnTo: string }) {
  const store = useMemo(() => createAuthStore(), []);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const [cameBack, setCameBack] = useState(false);
  useEffect(() => {
    if (cameBack) emailRef.current?.focus();
  }, [cameBack]);

  if (sent) {
    return (
      <EmailSent
        email={email}
        intent={intent}
        returnTo={returnTo}
        onBack={() => {
          setSent(false);
          setCameBack(true);
        }}
      />
    );
  }

  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={() => store.startSignIn({ provider: "google" }, { intent, returnTo }).catch((e) => setError(e.message))}
        className="key key-press w-full gap-3"
      >
        <GoogleMark />
        Continue with Google
      </button>
      {EMAIL_SIGN_IN && (
      <>
      <p className="my-4 text-center">or</p>
      <form
        // The page's own message, not the browser's bubble, says what's wrong with the address.
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          try {
            await store.startSignIn({ provider: "email", email }, { intent, returnTo });
            setSent(true);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
            emailRef.current?.focus();
          }
        }}
      >
        <label htmlFor="email" className="font-semibold">
          Email
        </label>
        <input
          ref={emailRef}
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="field mt-2 w-full px-3"
          aria-invalid={!!error}
          aria-describedby={error ? "auth-error" : undefined}
        />
        <button type="submit" className="key mt-3 w-full">
          Email me a link
        </button>
      </form>
      </>
      )}
      {error && (
        <p id="auth-error" role="alert" className="mt-3 font-semibold">
          {error}
        </p>
      )}
    </div>
  );
}

/* ---------- Profile fields: name, favourite team, auto-tip ---------- */

const TEAM_NAMES = (Object.keys(TEAMS) as TeamName[]).sort();

function TeamPicker({ value, onChange }: { value?: TeamName; onChange: (t: TeamName) => void }) {
  // One of 17, so native radios: screen readers announce the choice and its position, and arrow keys move between teams.
  return (
    <fieldset className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
      <legend className="title-s font-semibold">Favourite team</legend>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {TEAM_NAMES.map((t) => {
          const on = value === t;
          return (
            <label
              key={t}
              className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-stock px-1 text-[0.875rem] leading-none font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${
                on ? "bg-ink text-paper" : "bg-card ring-1 ring-rule ring-inset hover:bg-paper-2 active:bg-paper-3"
              }`}
            >
              <input type="radio" name="favTeam" value={t} checked={on} onChange={() => onChange(t)} className="sr-only" />
              <TeamBadge name={t} size="md" />
              <span className="text-center">{t}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function AutoTipPicker({ value, onChange, mode }: { value?: AutoTip; onChange: (a: AutoTip) => void; mode: "open" | "joining-mid-season" | "locked" }) {
  const locked = mode === "locked";
  const note = {
    open: "You can change this until the first game of the season kicks off.",
    "joining-mid-season": `The season's under way, so pick one now: it stays for the rest of the season. Games played before you join count as away-team tips, up to ${LATE_JOIN_MAX_POINTS} points a round.`,
    locked: "Locked for this season: it can only change before the first game of the season.",
  }[mode];
  return (
    <fieldset disabled={locked}>
      <legend className="title-s font-semibold">If you forget to tip a game</legend>
      <p className="support mt-2">{note}</p>
      <div className="mt-2">
        {AUTO_TIP_OPTIONS.map((o) => {
          const on = value === o.value;
          return (
            <label
              key={o.value}
              className={`choice ${locked ? "cursor-not-allowed" : ""} ${!on && locked ? "text-muted" : ""}`}
            >
              <input
                type="radio"
                name="autoTip"
                value={o.value}
                checked={on}
                onChange={() => onChange(o.value)}
              />
              <span>
                <span className="block font-semibold">{o.label}</span>
                <span className={`text-[0.9375rem] ${locked && !on ? "" : "text-ink-2"}`}>{o.explain}</span>
              </span>
              {locked && on && <Lock className="ml-auto size-5 shrink-0 text-ink-2" aria-label="Locked" />}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function ProfileFields({
  draft,
  setDraft,
  autoTipMode,
}: {
  draft: Partial<Profile>;
  setDraft: (p: Partial<Profile>) => void;
  autoTipMode: "open" | "joining-mid-season" | "locked";
}) {
  const problem = draft.name != null && draft.name !== "" ? nameProblem(draft.name) : null;
  return (
    <div className="grid gap-8 *:min-w-0 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-16">
      <div>
        <label htmlFor="name" className="title-s font-semibold">
          Your name on the ladder
        </label>
        <input
          id="name"
          autoComplete="nickname"
          value={draft.name ?? ""}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          placeholder="e.g. Sully"
          maxLength={24}
          className="field mt-3 w-full px-3"
          aria-invalid={!!problem}
          aria-describedby="name-help"
        />
        <p id="name-help" className={`mt-2 text-[0.9375rem] ${problem ? "font-semibold text-miss" : "text-ink-2"}`}>
          {problem ?? "What everyone sees on the ladder and in the recap."}
        </p>
      </div>
      <TeamPicker value={draft.favTeam} onChange={(t) => setDraft({ ...draft, favTeam: t })} />
      <AutoTipPicker value={draft.autoTip} onChange={(a) => setDraft({ ...draft, autoTip: a })} mode={autoTipMode} />
    </div>
  );
}

const complete = (d: Partial<Profile>): d is Profile => !!d.name && !nameProblem(d.name) && !!d.favTeam && !!d.autoTip;

/* ---------- Join: sign in → three answers (with a group's link, or an old invite) ---------- */

/** A group the joining page was opened for, as check_group() describes it. */
export type JoiningGroup = { code: string; name: string; members: number };

function JoinForm({ session, join }: { session: Session; join: JoinWith }) {
  const store = useMemo(() => createAuthStore(), []);
  const router = useRouter();
  const [draft, setDraft] = useState<Partial<Profile>>({ autoTip: "home" });
  const [error, setError] = useState<string | null>(null);
  const [underWay, setUnderWay] = useState(false);
  useEffect(() => {
    store.autoTipLocked().then(setUnderWay);
  }, [store]);
  const heading = useFocusOnMount<HTMLParagraphElement>();
  return (
    <form
      className="mt-7"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        if (!complete(draft)) return setError("Fill in all three to join: a name, a team and an auto-tip.");
        try {
          await store.saveProfile(draft, join);
          // With no choice saved, pages show the group joined most recently: this one (lib/groups.ts).
          if (join.group) document.cookie = CLEAR_GROUP_COOKIE;
          router.push("/tipping");
        } catch (err) {
          setError(err instanceof Error ? err.message : "Couldn’t save. Try again.");
        }
      }}
    >
      <p ref={heading} tabIndex={-1} className="mb-6 flex items-start gap-2 outline-none">
        <Check className="mt-1 size-4 shrink-0 text-mint-deep" strokeWidth={3} aria-hidden />
        <span>
          Signed in as <span className="font-semibold wrap-anywhere">{session.email}</span>.{" "}
          <button
            type="button"
            className="link"
            onClick={async () => {
              // Wrong account: sign out and come back here to pick another.
              await store.signOut();
              window.location.reload();
            }}
          >
            Not you?
          </button>{" "}
          Three quick things:
        </span>
      </p>
      <ProfileFields
        draft={draft}
        setDraft={(d) => {
          setDraft(d);
          setError(null); // an answer changed, so the old message may no longer be true
        }}
        autoTipMode={underWay ? "joining-mid-season" : "open"}
      />
      {error && (
        <p role="alert" className="mt-4 font-semibold text-miss">
          {error}
        </p>
      )}
      <button type="submit" className="key key-press mt-6 w-full lg:w-auto">
        Join the comp
      </button>
    </form>
  );
}

/** Someone already in the comp, joining a group from its link: one button. */
function JoinGroupButton({ group }: { group: JoiningGroup }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        className="key key-press"
        onClick={async () => {
          setError(null);
          try {
            const id = await createGroupStore().join(group.code);
            document.cookie = groupCookie(id);
            router.push("/tipping/ladder");
          } catch (err) {
            setError(err instanceof Error ? err.message : "Couldn’t join. Try again.");
          }
        }}
      >
        Join {group.name}
      </button>
      {error && (
        <p role="alert" className="mt-3 font-semibold">
          {error}
        </p>
      )}
    </>
  );
}

/**
 * Joining the comp: everyone can, straight into the global comp. Opened from a group's link it joins
 * that group too; from an old single-use invite it uses the invite up (and a used one is no barrier).
 */
export function JoinFlow({ invite: inviteCode, group }: { invite?: string; group?: JoiningGroup }) {
  const store = useMemo(() => createAuthStore(), []);
  const [invite, setInvite] = useState<Invite | null | undefined>(inviteCode ? undefined : null);
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [hasProfile, setHasProfile] = useState(false);

  useEffect(() => {
    if (inviteCode) store.checkInvite(inviteCode).then(setInvite);
    store.session().then(setSession);
    store.profile().then((p) => setHasProfile(!!p));
  }, [store, inviteCode]);

  if (invite === undefined || session === undefined) return <p className="pt-10 text-muted">Checking&hellip;</p>;
  const validInvite = invite?.status === "valid" ? invite : null;
  const returnTo = group ? `/groups/join/${encodeURIComponent(group.code)}` : inviteCode ? `/join/${encodeURIComponent(inviteCode)}` : "/join";

  if (session && hasProfile) {
    return group ? (
      <PageSheet title={`Join ${group.name}.`}>
        <p className="mt-2 mb-5 max-w-[45ch]">{tippersIn(group.members)}. Your tips count there as they are: nothing to tip twice.</p>
        <JoinGroupButton group={group} />
      </PageSheet>
    ) : (
      <PageSheet title="You’re already in.">
        <Link href="/tipping" className="key key-press mt-5">
          Go to your tips
        </Link>
      </PageSheet>
    );
  }

  const title = group
    ? `Join ${group.name}.`
    : validInvite
      ? `${validInvite.invitedBy}’s invited you to the comp.`
      : "Join the comp.";
  const pitch = `${group ? `${tippersIn(group.members)}. ` : ""}Tip every NRL game and see if you can beat the Model.`;
  return (
    <>
      {!session ? (
        <PageSheet title={title}>
          <p className="mt-2 max-w-[45ch]">{pitch}</p>
          <SignInPanel intent="join" returnTo={returnTo} />
          <p className="mt-5 text-[0.9375rem]">No passwords. We keep your email, what you pick here, and your tips.</p>
        </PageSheet>
      ) : (
        <section className="pt-4">
          <h1 className="headline">{title}</h1>
          <p className="mt-3 max-w-[45ch]">{pitch}</p>
          <JoinForm session={session} join={{ ...(validInvite ? { invite: validInvite.code } : {}), ...(group ? { group: group.code } : {}) }} />
        </section>
      )}
      <RuleStrip
        label="How joining works"
        steps={[
          { icon: "whistle", title: "Sign in", note: "Google, no password" },
          { icon: "lineup", title: "Three answers", note: "Name, team, auto-tip" },
          { icon: "ball", title: "Tip", note: group ? `On the global ladder and ${group.name}’s` : "On the global ladder; start a group any time" },
        ]}
      />
    </>
  );
}

const tippersIn = (n: number) => (n === 1 ? "1 tipper so far" : `${n} tippers so far`);

/* ---------- The way back in from Google or an email link ---------- */

export function AuthCallback() {
  const store = useMemo(() => createAuthStore(), []);
  const router = useRouter();
  const params = useSearchParams();
  // Once only: React runs effects twice in development, and a sign-in code works once.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    // An email link answers in the query, Google after the # (which never reaches a server).
    const answer = new URLSearchParams([...params, ...new URLSearchParams(window.location.hash.slice(1))]);
    store.completeSignIn(answer).then(({ next }) => router.replace(next));
  }, [store, params, router]);
  return <p className="pt-10 text-muted">Signing you in…</p>;
}

/* ---------- Returning friends ---------- */

export function SignInPage() {
  const params = useSearchParams();
  const noAccount = params.get("no-account") === "1";
  const linkFailed = params.get("link-failed") === "1";
  const heading = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (noAccount || linkFailed) heading.current?.focus();
  }, [noAccount, linkFailed]);

  return (
    <>
      <PageSheet title="Sign in">
        {linkFailed && (
          <div className="mt-4">
            <p ref={heading} tabIndex={-1} className="font-semibold outline-none">
              That sign-in didn&rsquo;t work.
            </p>
            <p>The link may have expired or been opened in a different browser. Try again below.</p>
          </div>
        )}
        {noAccount && (
          <div className="mt-4">
            <p ref={heading} tabIndex={-1} className="font-semibold outline-none">
              No account for that one.
            </p>
            <p>Try the address you joined with, or join the comp now: it&rsquo;s open to everyone.</p>
          </div>
        )}
        {!linkFailed && !noAccount && (
          <p className="mt-2">Welcome back. {EMAIL_SIGN_IN ? "Same email or Google account" : "The same Google account"} you joined with.</p>
        )}
        <SignInPanel intent="sign-in" returnTo="/tipping" />
      </PageSheet>
      <p className="mt-8 max-w-[34rem] lg:mx-auto">
        New here?{" "}
        <Link href="/join" className="link link-row font-semibold">
          Join the comp
        </Link>
        : it&rsquo;s open to everyone.
      </p>
    </>
  );
}

/* ---------- Account ---------- */

export function AccountPanel() {
  const store = useMemo(() => createAuthStore(), []);
  const router = useRouter();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [draft, setDraft] = useState<Partial<Profile>>({});
  const [hasProfile, setHasProfile] = useState(false);
  const [saved, setSaved] = useState<"idle" | "saved" | "error">("idle");
  const [confirming, setConfirming] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [autoTipLocked, setAutoTipLocked] = useState(true);
  const keepRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const goneRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    store.session().then(setSession);
    store.autoTipLocked().then(setAutoTipLocked);
    store.profile().then((p) => {
      if (p) {
        setDraft(p);
        setHasProfile(true);
      }
    });
  }, [store]);
  useEffect(() => {
    if (confirming) keepRef.current?.focus();
  }, [confirming]);
  useEffect(() => {
    if (deleted) goneRef.current?.focus();
  }, [deleted]);

  if (deleted) {
    return (
      <section className="pt-10">
        <h1 ref={goneRef} tabIndex={-1} className="headline outline-none">
          Gone.
        </h1>
        <p className="mt-3 max-w-[45ch]">Your account and every tip are deleted. Thanks for playing.</p>
        <Link href="/" className="link link-row mt-3 font-semibold">
          Back to the round
        </Link>
      </section>
    );
  }
  if (session === undefined) return <p className="pt-10 text-muted">Loading…</p>;
  if (!session) {
    return (
      <PageSheet title="You’re not signed in.">
        <Link href="/sign-in" className="key key-press mt-5">
          Sign in
        </Link>
      </PageSheet>
    );
  }
  if (!hasProfile) {
    return (
      <PageSheet title="Signed in, but not in the comp.">
        <p className="mt-2 mb-5">Three quick things and you&rsquo;re in.</p>
        <Link href="/join" className="key key-press">
          Join the comp
        </Link>
      </PageSheet>
    );
  }

  return (
    <section className="pt-4">
      <h1 className="headline flex items-center gap-3">
        {draft.favTeam && <TeamBadge name={draft.favTeam} size="lg" />}
        Your account
      </h1>
      <p className="support mt-2 wrap-anywhere">
        Signed in with {session.provider === "google" ? "Google" : "an email link"} as {session.email}
      </p>

      <form
        className="mt-8"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await store.saveProfile(draft as Profile);
            setSaved("saved");
          } catch {
            setSaved("error");
          }
        }}
      >
        <ProfileFields
          draft={draft}
          setDraft={(d) => {
            setDraft(d);
            setSaved("idle");
          }}
          autoTipMode={autoTipLocked ? "locked" : "open"}
        />
        <div className="mt-6 flex items-center gap-4">
          <button type="submit" className="key">
            Save changes
          </button>
          <span aria-live="polite" className={`font-semibold ${saved === "error" ? "text-miss" : "text-mint-deep"}`}>
            {saved === "saved" && (
              <span className="inline-flex items-center gap-1">
                <Check className="size-4" strokeWidth={3} aria-hidden />
                Saved
              </span>
            )}
            {saved === "error" && "Couldn’t save. Check your name and try again."}
          </span>
        </div>
      </form>

      <button
        type="button"
        className="key mt-10"
        onClick={async () => {
          await store.signOut();
          router.push("/");
        }}
      >
        Sign out
      </button>

      <h2 className="title-s mt-10">Delete your account</h2>
      <p className="mt-2 max-w-[56ch]">
        Removes your account, your name from the ladder and every tip you&rsquo;ve made. It can&rsquo;t be undone.
      </p>
      {confirming ? (
        <div className="panel mt-4 p-5">
          <p className="font-semibold">Delete everything for {draft.name}?</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              className="key key-miss"
              onClick={async () => {
                await store.deleteAccount();
                setDeleted(true);
              }}
            >
              Yes, delete it all
            </button>
            <button
              ref={keepRef}
              type="button"
              className="key"
              onClick={() => {
                setConfirming(false);
                requestAnimationFrame(() => deleteRef.current?.focus());
              }}
            >
              Keep my account
            </button>
          </div>
        </div>
      ) : (
        <button ref={deleteRef} type="button" className="link-row mt-1 font-semibold text-miss underline" onClick={() => setConfirming(true)}>
          Delete my account
        </button>
      )}
    </section>
  );
}
