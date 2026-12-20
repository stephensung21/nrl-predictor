// The round and season headlines (lib/copy.ts): the right name wins, and a tie is shared.

import { describe, expect, it } from "vitest";
import { roundWinnerLine, seasonWinnerLine } from "../lib/copy";

describe("winner lines", () => {
  it("names one winner, and says when the round was perfect", () => {
    expect(roundWinnerLine(["Mick"], 6, 7)).toBe("Mick won the round. 6 from 7.");
    expect(roundWinnerLine(["Mick"], 7, 7)).toBe("Mick won the round. Perfect, 7 from 7.");
  });

  it("shares the round between everyone level on top", () => {
    expect(roundWinnerLine(["Mick", "Dave"], 5, 8)).toBe("Mick and Dave shared the round. 5 from 8.");
    expect(roundWinnerLine(["Mick", "Dave", "Tom"], 5, 8)).toBe("Mick, Dave and Tom shared the round. 5 from 8.");
  });

  it("names the season's winner", () => {
    expect(seasonWinnerLine(["Mick"], 2027, 130)).toBe("Mick won 2027 on 130 points.");
    expect(seasonWinnerLine(["Mick", "Dave"], 2027, 130)).toBe("Mick and Dave shared 2027 on 130 points.");
  });
});
