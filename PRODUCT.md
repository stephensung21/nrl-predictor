# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Tippers:** a circle of mates who follow the NRL, plus anyone they share the link with. Design for the mates first: they know the comp and come back every week. They mostly use a phone: tipping on Tuesday or Wednesday night after team lists come out, and checking results and the ladder through the weekend.
- **The owner** (admin), who also tips. They manage invites and tippers, see each round's margin game and watch the pipeline's runs.
- **Signed-out visitors** can read everything about the Model and the round. Tips, votes, picks, ladders and groups need an account.
- There is no public marketing. The site is kept out of search engines; people arrive by a shared link.

## Product Purpose

**Full Credit** has two parts:

1. **The tipping comp. This is the main part.** Friends tip each NRL round under the official NRL Tipping rules and compete on a ladder, with the Model as a shared opponent. Two side games run beside it: last man standing and a community Dally M.
2. **The Model.** A machine-learning predictor publishes a predicted score, winner, margin and win probability for every game, with its record graded in public against the betting market and Elo.

Success means friends come back every round to tip, look at the ladder and see whether they beat the Model.

## Positioning

The opponent in this comp is a real, tested model, not a pundit. It tips every round from its prediction of record, and its accuracy is published and graded. Beating it means something: on the 2023–25 backtest it beat Elo and the opening market, and on the unseen 2026 season it was level with the closing market.

## Operating Context

- **The NRL week drives the site.** Results on Monday, team lists and the main prediction on Tuesday evening (Sydney time), refreshes Wednesday to Sunday as teams and odds change, and each game locks at its own kickoff.
- **The site has states, not one view:** tipping open, round in progress, round over (recap), predictions pending, off-season, and load error. Each also differs for signed-in and signed-out visitors.
- The Python pipeline publishes to the database. The website reads model data and writes only tipping data. Results and the ladder update at the next scheduled run, not live.
- Times are stored in UTC and shown in the viewer's time zone.

## Capabilities and Constraints

### Pages and what each must do

| Route | Must do |
|---|---|
| `/` | Signed in: to-dos before lockout, ladder position, your tips, last man standing, Dally M. Signed out: the round's predictions. Recap once the round is over. |
| `/round/[season]/[round]` | Every game of a past or coming round: prediction, result, your tips, the round's scores, and steps to the previous and next round. |
| `/match/[id]` | One game: the call, win probability, what drove it, the match preview, weather, your tip and everyone's after kickoff, team lists, head to head, odds history, Elo. |
| `/tipping` | Tip every game, saved on each tap with no submit button. Margin for the margin game. The Model's pick as a hint that can be hidden. Ways to fill all tips at once. |
| `/tipping/ladder` | Ranked tippers with the Model placed among them, round-by-round scores, season stats. |
| `/last-man-standing` | Pick one team a round, the current game's survivors, and the tally of past winners. |
| `/dally-m` | Vote 3, 2 and 1 for a round's best players, the revealed votes of closed rounds, the leaderboard. |
| `/groups`, `/groups/join/[code]` | Start, share, join, leave and run a friend group. |
| `/teams` | Elo ratings with records, wins against expectation, hot and cold, season charts, one team's view. |
| `/players` | Player rankings by fantasy rating with impact, filters, one player's view. |
| `/odds` | Model against market: accuracy through the season, rounds, coming games' prices, paper trading. |
| `/model` | The Model's season record, round by round, and how it did in testing. |
| `/about` | How the Model works. |
| `/news` | r/nrl posts with their flair as a filter. A saved snapshot for now: no live source is connected yet. |
| `/join`, `/join/[code]`, `/sign-in`, `/auth/callback`, `/account` | Sign up, sign in, edit name, favourite team, auto-tip and theme, delete the account. |
| `/tipping/admin` | Admin only: invites, tippers, the margin game, pipeline runs. |

### Rules the interface must respect

- **Tipping:** 1 point per correct tip, lockout per game at kickoff, draws count for both sides, auto-tips (home team, crowd or ladder), a bonus point for a perfect round of 8 or more games, and a margin on one drawn game (default 12) as the ladder tiebreak. Other people's tips are hidden until kickoff. The database enforces all of it.
- **Last man standing:** never the same team twice in a game; a loss, a draw or a missed pick is out; if everyone goes out together the round doesn't count.
- **Dally M:** votes stay hidden until the round closes.
- **Groups:** one global comp anyone can join, with friend groups inside it. A group shows its own ladder, last man standing and Dally M over the same tips. Up to 10 groups each.
- **The Model is a tipper.** It tips its prediction of record, never uses an auto-tip, and is placed on the ladder without being ranked.
- **Predicted scores never contradict the tip.** The winner comes from the win probability.
- **Technical metrics** (log loss, calibration) appear only on the model and market pages. Everywhere else leads with the plain call ("Storm by 8") and the win probability.

### Constraints

- No official NRL or club logos. Teams are shown by name, three-letter code and their two colours. Player headshots load straight from nrl.com and fall back to the team when missing.
- Free hosting plans only.
- `noindex` on every page and a `robots.txt` that blocks crawlers.
- The site stores only email addresses, display names, favourite teams, auto-tip choices, tips, picks, votes and groups. Users can delete their account, which removes their profile, tips, picks and votes. Google names and photos are not kept.
- Pages are fast on a phone: the targets and the work behind them are in [PLAN_PERF.md](docs/PLAN_PERF.md).
- Light and dark themes. Light is the default and is designed first (decided 19 December 2026); dark stays a full theme, chosen in the account settings, where "follow my device" is also an option. Today's site still follows the device by default.

## Brand Commitments

- **Name:** Full Credit, with the line "to the boys". The logo is a goal kick between the posts (`web/components/app-nav.tsx`, `web/app/icon.svg`).
- **Voice:** plain, calm and honest, with a mates' footy-comp voice in four places only: the ladder, the round recap, the home tipping strip and to-dos, and empty and error states. Those lines are generated from results with templates (`web/lib/copy.ts`). Predictions, odds, ratings and about pages stay straight.
- **The opponent** is called plainly "the Model".
- **Footer on every page:** "Tipping comp and predictor for the boys. I'm not responsible if you lose money."
- **Odds** are shown plainly, with no gambling message. Bookmaker names are plain text, with no logos, colours or links.

**Visual direction:** Hum, chosen on 19 December 2026 and recorded in [DESIGN.md](DESIGN.md). The colours, type and components still in `web/` are the old look being replaced, not a system to follow.

## Evidence on Hand

- **Model results:** [reports/backtest.md](reports/backtest.md) (2023–25 backtest: 0.621 log loss for the with-odds ensemble against 0.638 for Elo and 0.633 for the opening market), [reports/final_2026.md](reports/final_2026.md) (the unseen 2026 season), [reports/betting.md](reports/betting.md) and [reports/betting_2026.md](reports/betting_2026.md).
- **Sample data:** real 2026 replay predictions and results with invented tippers (`web/lib/sample*.ts`). The sample bar switches between every state of the NRL week.
- **Never invent** results, records, odds, tippers or ladder standings. Anything that isn't live is labelled as sample data.

## Product Principles

1. **The comp comes first.** Tipping, the ladder and beating the Model are why people open the site. Model detail is one tap away, not in the way.
2. **Honest numbers.** Show the Model's record plainly, losses included, against the market and Elo. Never overstate the edge.
3. **Built for the phone, on a weeknight.** Tipping a whole round should take under a minute with one thumb.
4. **Rules are enforced, not trusted.** Lockout, hidden tips and scoring live in the database, so the comp stays fair among friends.
5. **Banter is placed, not sprinkled.**

## Accessibility & Inclusion

- Text contrast of at least 4.5:1 (3:1 for large text) in both themes, on tinted rows too.
- Colour is never the only signal: right, wrong, live and hot or cold also have a word or a symbol.
- Touch targets of at least 44 by 44px, and a visible focus ring on every control.
- Nothing moves with "reduce motion" on.
- Tables keep captions and header scopes, and compressed figures have a full reading for screen readers.
- Pages work at 390px with no sideways scroll; a wide grid scrolls inside its own container.
