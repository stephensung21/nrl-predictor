// Hot and Cold on the ladder (formFor): form over the last three finished rounds. And the viewer's
// own figures at the top of it (standingFigures).

import { describe, expect, it } from "vitest";
import { formFor, standingFigures } from "../lib/comp-stats";
import type { LadderEntry } from "../lib/scoring";

function entry(id: string, perRound: number[], opts: { model?: boolean; partialLast?: boolean } = {}): LadderEntry {
  return {
    tipper: { id, name: id, ...(opts.model ? { isModel: true } : {}) },
    points: perRound.reduce((a, b) => a + b, 0),
    marginScore: 0,
    position: opts.model ? null : 1,
    tied: false,
    movement: null,
    rounds: perRound.map((correct, i) => ({
      round: i + 1, correct, games: 8, bonus: 0, autoTips: 0, marginScore: 0,
      partial: !!opts.partialLast && i === perRound.length - 1,
    })),
  };
}

const asObject = (m: Map<string, string>) => Object.fromEntries(m);

describe("formFor", () => {
  it("hot and cold from the last three finished rounds", () => {
    const form = formFor([entry("B", [8, 8, 4, 4, 4]), entry("C", [8, 8, 1, 1, 1]), entry("A", [0, 0, 8, 8, 8])]);
    expect(asObject(form)).toEqual({ A: "hot", C: "cold" });
  });

  it("no call-out before three finished rounds", () => {
    const form = formFor([
      entry("A", [8, 8, 8], { partialLast: true }),
      entry("B", [4, 4, 4], { partialLast: true }),
      entry("C", [1, 1, 1], { partialLast: true }),
    ]);
    expect(form.size).toBe(0);
  });

  it("a tie means no call-out", () => {
    const form = formFor([entry("A", [5, 5, 5]), entry("B", [5, 5, 5]), entry("C", [1, 1, 1])]);
    expect(asObject(form)).toEqual({ C: "cold" });
  });

  it("the Model is never hot or cold", () => {
    const form = formFor([
      entry("M", [8, 8, 8], { model: true }), entry("A", [6, 6, 6]), entry("B", [4, 4, 4]), entry("C", [2, 2, 2]),
    ]);
    expect(asObject(form)).toEqual({ A: "hot", C: "cold" });
  });

  it("fewer than three tippers: none", () => {
    expect(formFor([entry("A", [8, 8, 8]), entry("B", [1, 1, 1])]).size).toBe(0);
  });
});

describe("standingFigures", () => {
  const at = (e: LadderEntry, position: number, tied = false): LadderEntry => ({ ...e, position, tied });
  const model = entry("M", [8], { model: true });
  const line = (entries: LadderEntry[], you: string) => standingFigures(entries, you).map((f) => `${f.label} ${f.value}`);

  it("behind: off the lead and behind the Model", () => {
    expect(line([model, at(entry("A", [6]), 1), at(entry("B", [4]), 2)], "B")).toEqual(["You’re 2nd", "Off the lead 2", "Behind the Model 4"]);
  });

  it("in front: clear of the next tipper", () => {
    expect(line([at(entry("A", [8]), 1), model, at(entry("B", [5]), 2)], "A")).toEqual(["You’re 1st", "Points clear 3", "Level with the Model 0"]);
  });

  it("level on points but second on margin is still off the lead, by none", () => {
    expect(line([at(entry("A", [6]), 1), at(entry("B", [6]), 2)], "B")).toEqual(["You’re 2nd", "Off the lead 0"]);
  });

  it("equal first, ahead of the Model", () => {
    const m = entry("M", [3], { model: true });
    expect(line([at(entry("A", [6]), 1, true), at(entry("B", [6]), 1, true), m], "B")).toEqual(["You’re equal 1st", "Points clear 0", "Ahead of the Model 3"]);
  });

  it("alone, or not on this ladder", () => {
    expect(line([at(entry("A", [6]), 1)], "A")).toEqual(["You’re 1st"]);
    expect(line([at(entry("A", [6]), 1)], "Z")).toEqual([]);
  });
});
