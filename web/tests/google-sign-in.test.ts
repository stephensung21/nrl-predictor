// Google returns straight to the site, so its account page names the site and not the Supabase
// project. Supabase then checks the token against the nonce this tab made.

import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { googleSignInUrl, SupabaseAuthStore } from "@/lib/auth";

const FAILED = { next: "/sign-in?link-failed=1" };
const back = (o: Record<string, string>) => new URLSearchParams(o);

describe("Google sign-in", () => {
  const assign = vi.fn();
  const signInWithIdToken = vi.fn();
  let profile: object | null;
  let store: SupabaseAuthStore;

  beforeEach(() => {
    vi.resetAllMocks();
    signInWithIdToken.mockResolvedValue({ error: null });
    profile = { display_name: "Amy", fav_team: "Storm", auto_tip: "home" };
    const kept = new Map<string, string>();
    vi.stubGlobal("window", {
      location: { origin: "https://site.test", assign },
      sessionStorage: {
        getItem: (k: string) => kept.get(k) ?? null,
        setItem: (k: string, v: string) => kept.set(k, v),
        removeItem: (k: string) => kept.delete(k),
      },
    });
    const query = { select: () => query, eq: () => query, maybeSingle: async () => ({ data: profile, error: null }) };
    store = new SupabaseAuthStore({
      auth: { signInWithIdToken, getSession: async () => ({ data: { session: { user: { id: "1" } } } }) },
      from: () => query,
    } as unknown as SupabaseClient);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("asks Google to come back to this site, with only the nonce's hash", async () => {
    const url = new URL(await googleSignInUrl("https://site.test", "abc"));
    expect(url.origin).toBe("https://accounts.google.com");
    expect(url.searchParams.get("redirect_uri")).toBe("https://site.test/auth/callback");
    expect(url.searchParams.get("nonce")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"); // sha256("abc")
  });

  it("signs in with the token and this tab's nonce, then goes back to where it started, once", async () => {
    await store.startSignIn({ provider: "google" }, { intent: "join", returnTo: "/groups/join/ABC" });
    expect(await store.completeSignIn(back({ id_token: "t" }))).toEqual({ next: "/groups/join/ABC" });
    const { nonce, ...rest } = signInWithIdToken.mock.calls[0][0];
    expect(rest).toEqual({ provider: "google", token: "t" });
    expect(assign).toHaveBeenCalledWith(await googleSignInUrl("https://site.test", nonce));
    expect(await store.completeSignIn(back({ id_token: "t" }))).toEqual(FAILED);
  });

  it("sends a sign-in with no profile to join", async () => {
    profile = null;
    await store.startSignIn({ provider: "google" }, { intent: "sign-in", returnTo: "/tipping" });
    expect(await store.completeSignIn(back({ id_token: "t" }))).toEqual({ next: "/join" });
  });

  it("refuses a token this tab didn't ask for, or that Supabase refuses", async () => {
    expect(await store.completeSignIn(back({ id_token: "t" }))).toEqual(FAILED);
    expect(signInWithIdToken).not.toHaveBeenCalled();
    signInWithIdToken.mockResolvedValue({ error: new Error("nonces mismatch") });
    await store.startSignIn({ provider: "google" }, { intent: "join", returnTo: "/join" });
    expect(await store.completeSignIn(back({ id_token: "t" }))).toEqual(FAILED);
  });
});
