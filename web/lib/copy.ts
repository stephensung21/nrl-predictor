// Template copy for the four places the site is allowed to talk trash
// (PRODUCT.md): the ladder, the round recap, the home tipping strip,
// and empty and error states. Picks are deterministic per round, so a page
// doesn't change its jokes on every refresh.

const pick = <T,>(options: T[], seed: number) => options[Math.abs(seed) % options.length];

/** Tipping strip: your record against the Model this season. */
export function vsModelLine(diff: number, seed: number): string {
  if (diff > 0)
    return pick([
      `+${diff} on the Model. Don't get comfortable.`,
      `+${diff} on the Model. It's taking notes.`,
    ], seed);
  if (diff === 0)
    return pick(["Dead level with the Model.", "Level with the Model. It's not worried."], seed);
  const n = -diff;
  return pick([
    `${n} behind the Model. It doesn't even watch the games.`,
    `${n} behind the Model. It's a spreadsheet, mate.`,
    `${n} behind the Model. It hasn't missed a tipping deadline yet.`,
  ], seed);
}

const names = (list: string[]) => (list.length < 2 ? list[0] : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);

/** Recap headline: who won the round among the tippers. Level on points is a shared round. */
export function roundWinnerLine(winners: string[], score: number, games: number): string {
  const how = score === games ? `Perfect, ${games} from ${games}.` : `${score} from ${games}.`;
  return winners.length === 1 ? `${winners[0]} won the round. ${how}` : `${names(winners)} shared the round. ${how}`;
}

/** The season's, once it's over: the same, over the ladder's top place. */
export function seasonWinnerLine(winners: string[], season: number, points: number): string {
  return `${names(winners)} ${winners.length === 1 ? "won" : "shared"} ${season} on ${points} points.`;
}

/** The Model's round. */
export function modelRoundLine(modelScore: number, games: number, lowest: { name: string; score: number }): string {
  if (lowest.score < modelScore) return `Model went ${modelScore}/${games}. ${lowest.name} went ${lowest.score}.`;
  return `Model went ${modelScore}/${games}. Nobody did worse. Small mercies.`;
}

/** When nobody tipped the lot. A perfect round is in the headline already. */
export const noPerfectLine = (seed: number) => pick(["Perfect round: nobody. Again.", "Perfect round: nobody. As usual."], seed);

/** A dig at the round's lowest scorer. The subline already gives their score, so
 *  this doesn't repeat it, and the auto-tip jab only runs when it's true. */
export function roastLine(name: string, score: number, homeTeamScore: number, seed: number): string {
  if (homeTeamScore > score) return `The home-team auto-tip would've beaten ${name}.`;
  return pick([
    `Character-building stuff, ${name}.`,
    `Bold choices from ${name}. Plenty of them wrong.`,
    `${name} will be back. Unfortunately.`,
  ], seed);
}

export const emptyCopy = {
  offseason: {
    title: "No footy.",
    body: "The Model is resting. It's earned it, unlike some of you. Predictions are back for the trials in February.",
  },
  pending: {
    title: "Predictions land Tuesday.",
    body: "Team lists come out about 4pm Sydney time and the Model has its say by about 5:15pm. Plenty of time to overthink it.",
  },
  error: {
    title: "Couldn't load the page.",
    body: "Probably the scraper having a lie-down. Try again in a minute.",
  },
};
