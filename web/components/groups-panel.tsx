"use client";

// The groups page (docs/superpowers/specs/2026-11-24-tipping-groups-design.md): your groups, each
// with its share link and members; the owner's controls; leaving; and starting a new group.

import { RuleStrip } from "./art/diagrams";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { createAuthStore } from "@/lib/auth";
import { createGroupStore, groupCookie, groupNameProblem, joinLink, MAX_GROUPS, type Group } from "@/lib/groups";
import { YOU_ID } from "@/lib/sample";
import { PageSheet } from "./page-message";
import { tippingLive } from "@/lib/supabase";

type State = { kind: "loading" } | { kind: "signed-out" } | { kind: "no-profile" } | { kind: "ready"; you: string; groups: Group[] };

export function GroupsPanel() {
  const auth = useMemo(() => createAuthStore(), []);
  const store = useMemo(() => createGroupStore(), []);
  const [state, setState] = useState<State>({ kind: "loading" });
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const session = await auth.session();
    if (!session) return setState({ kind: "signed-out" });
    if (!(await auth.profile())) return setState({ kind: "no-profile" });
    setState({ kind: "ready", you: tippingLive ? session.userId : YOU_ID, groups: await store.list() });
  }, [auth, store]);

  useEffect(() => {
    load().catch(() => setError("Couldn’t load your groups. Try again."));
  }, [load]);

  /** Runs a change, then reloads; the store's errors are already in the site's words. */
  const act = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t do that. Try again.");
    }
  };

  if (state.kind === "loading") return <p className="pt-10 text-muted">Loading&hellip;</p>;
  if (state.kind === "signed-out" || state.kind === "no-profile") {
    const out = state.kind === "signed-out";
    return (
      <PageSheet title={out ? "Sign in for groups." : "Join the comp first."}>
        <p className="mt-2 mb-5 max-w-[45ch]">
          A group is a ladder of your own mates, alongside the global one. {out ? "Sign in to start one or see yours." : "Three quick things and you’re in."}
        </p>
        <Link href={out ? "/sign-in" : "/join"} className="key key-press">
          {out ? "Sign in" : "Join the comp"}
        </Link>
      </PageSheet>
    );
  }

  const { you, groups } = state;
  return (
    <section className="pt-4">
      <h1 className="headline">Groups</h1>
      <p className="support mt-1">
        {groups.length === 0 ? "Your own ladder, with just your mates" : groups.length === 1 ? "You’re in one group" : `You’re in ${groups.length} groups`}
      </p>
      {error && (
        <p role="alert" className="mt-4 font-semibold text-miss">
          {error}
        </p>
      )}

      {groups.length > 0 && (
        <ul className="lg:grid lg:grid-cols-2 lg:gap-x-16">
          {groups.map((g) => (
            <GroupRow key={g.id} group={g} you={you} act={act} />
          ))}
        </ul>
      )}

      {groups.length < MAX_GROUPS ? (
        <StartGroup first={groups.length === 0} onStart={(name) => act(() => store.create(name))} />
      ) : (
        <p className="support mt-10">You&rsquo;re in {MAX_GROUPS} groups, the most you can be. Leave one to start another.</p>
      )}

      <RuleStrip
        label="How groups work"
        steps={[
          { icon: "people", title: "Start a group", note: "Or join one from a link" },
          { icon: "link", title: "Share its link", note: "Anyone with it can join" },
          { icon: "crown", title: "Your own ladder", note: "Plus last man standing and the Dally M" },
          { icon: "tick", title: "Same tips everywhere", note: "Nothing to tip twice" },
        ]}
      />
    </section>
  );
}

function StartGroup({ first, onStart }: { first: boolean; onStart: (name: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <form
      // With no groups yet, starting one is the page's job, so it's on the pear sheet.
      className={`max-w-[34rem] ${first ? "sheet mt-6" : "mt-12"}`}
      onSubmit={async (e) => {
        e.preventDefault();
        const p = groupNameProblem(name);
        setProblem(p);
        if (p) return;
        await onStart(name);
        setName("");
      }}
    >
      <div className={first ? "sheet-in" : ""}>
        <h2 className={first ? undefined : "title"}>{first ? "Start a group" : "Start another group"}</h2>
        <label htmlFor="group-name" className="mt-4 block font-semibold">
          Its name
        </label>
        <div className="mt-2 flex gap-3">
          <input
            id="group-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setProblem(null);
            }}
            maxLength={30}
            placeholder="e.g. The boys"
            className="field min-w-0 flex-1 px-3"
            aria-invalid={!!problem}
            aria-describedby={problem ? "group-name-problem" : undefined}
          />
          <button type="submit" className={`key ${first ? "key-press" : ""}`}>
            Start it
          </button>
        </div>
        {problem && (
          <p id="group-name-problem" className={`mt-2 font-semibold ${first ? "" : "text-miss"}`}>
            {problem}
          </p>
        )}
      </div>
    </form>
  );
}

function GroupRow({ group, you, act }: { group: Group; you: string; act: (fn: () => Promise<unknown>) => Promise<void> }) {
  const store = useMemo(() => createGroupStore(), []);
  const router = useRouter();
  const owner = group.owner === you;
  const [confirm, setConfirm] = useState<"leave" | "delete" | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(group.name);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const link = joinLink(origin, group.code);
  const members = [...group.members].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <li className="mt-10">
      <h2 className="title">{group.name}</h2>
      <p className="support mt-1">
        {group.members.length} {group.members.length === 1 ? "tipper" : "tippers"}
        {owner ? ", and you run it" : ""}
      </p>

      <button
        type="button"
        className="key mt-4"
        onClick={() => {
          document.cookie = groupCookie(group.id);
          router.push("/tipping/ladder");
        }}
      >
        See its ladder
      </button>

      <label htmlFor={`link-${group.id}`} className="mt-5 block font-semibold">
        Its link: anyone with it can join
      </label>
      <div className="mt-2 flex gap-3">
        <input
          id={`link-${group.id}`}
          readOnly
          value={link}
          className="field min-w-0 flex-1 px-3 text-ellipsis"
          onFocus={(e) => e.currentTarget.select()}
        />
        <button
          type="button"
          className="key gap-2"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {}
          }}
        >
          {copied ? <Check className="size-4 text-mint-deep" strokeWidth={3} aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      <h3 className="mt-5 font-semibold">Who&rsquo;s in</h3>
      <ul className="rows">
        {members.map((m) => (
          <li key={m.id}>
            <span className="min-w-0 flex-1">
              {m.id === you ? <mark className="font-semibold">{m.name}</mark> : m.name}
              <span className="caption">
                {m.id === you ? " you" : ""}
                {m.id === group.owner ? " runs it" : ""}
              </span>
            </span>
            {owner && m.id !== you && (
              <button type="button" className="link-row px-1 text-muted underline hover:text-miss" onClick={() => act(() => store.remove(group.id, m.id))}>
                Remove<span className="sr-only"> {m.name}</span>
              </button>
            )}
          </li>
        ))}
      </ul>

      {owner && renaming && (
        <form
          className="mt-4"
          onSubmit={async (e) => {
            e.preventDefault();
            await act(() => store.rename(group.id, name));
            setRenaming(false);
          }}
        >
          <label htmlFor={`rename-${group.id}`} className="font-semibold">
            New name for {group.name}
          </label>
          <div className="mt-2 flex gap-3">
            <input id={`rename-${group.id}`} value={name} onChange={(e) => setName(e.target.value)} maxLength={30} className="field min-w-0 flex-1 px-3" />
            <button type="submit" className="key">
              Save
            </button>
          </div>
        </form>
      )}

      {confirm ? (
        <div className="panel mt-4 p-5">
          <p className="font-semibold">{confirm === "delete" ? `Delete ${group.name} for everyone in it?` : `Leave ${group.name}?`}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              className="key key-miss"
              onClick={() => act(() => (confirm === "delete" ? store.deleteGroup(group.id) : store.leave(group.id)))}
            >
              {confirm === "delete" ? "Yes, delete it" : "Yes, leave"}
            </button>
            <button type="button" className="key" onClick={() => setConfirm(null)}>
              Keep it
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-x-3 gap-y-2">
          {owner && !renaming && (
            <button type="button" className="key key-small" onClick={() => setRenaming(true)}>
              Rename
            </button>
          )}
          {owner && (
            <button type="button" className="key key-small" onClick={() => act(() => store.resetCode(group.id))}>
              New link
            </button>
          )}
          <button type="button" className="key key-small" onClick={() => setConfirm("leave")}>
            Leave
          </button>
          {owner && (
            <button type="button" className="key key-small" onClick={() => setConfirm("delete")}>
              Delete group
            </button>
          )}
        </div>
      )}
      {owner && <p className="support mt-3">A new link stops the old one working. If you leave, the longest-standing member runs it.</p>}
    </li>
  );
}
