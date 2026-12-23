import { describe, expect, it } from "vitest";
import { MORE_GROUPS, SECTIONS, sectionFor, tabFor } from "@/lib/nav";

describe("the menu", () => {
  it("has every page once", () => {
    const hrefs = [...Object.values(SECTIONS).flat(), ...MORE_GROUPS.flat()].map((l) => l.href);
    expect([...hrefs].sort()).toEqual(
      [
        "/about", "/account", "/dally-m", "/groups", "/last-man-standing", "/model", "/news", "/odds", "/players",
        "/teams", "/tipping", "/tipping/admin", "/tipping/ladder",
      ].sort(),
    );
  });

  it.each([
    ["/", "home"],
    ["/round/2026/10", "home"],
    ["/match/123", "home"],
    ["/tipping", "tips"],
    ["/last-man-standing", "tips"],
    ["/dally-m", "tips"],
    ["/tipping/ladder", "ladder"],
    ["/groups", "ladder"],
    ["/groups/join/abc", "ladder"],
    ["/teams", "footy"],
    ["/players", "footy"],
    ["/news", "footy"],
    ["/tipping/admin", "more"],
    ["/model", "more"],
    ["/sign-in", null],
    ["/join/abc", null],
  ])("puts %s under %s", (path, tab) => expect(tabFor(path)).toBe(tab));

  it("names a section's pages on those pages only", () => {
    expect(sectionFor("/dally-m")?.map((l) => l.label)).toEqual(["Match tips", "Last man standing", "Dally M"]);
    for (const path of ["/", "/model", "/tipping/admin", "/groups/join/abc", "/sign-in"]) expect(sectionFor(path)).toBeNull();
  });
});
