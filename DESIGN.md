---
name: Full Credit
description: A footy tipping comp cut from paper. Keys you press, and clubs that light up when you tip them.
colors:
  pear: "oklch(87% 0.175 96)"
  pear-night: "oklch(84% 0.155 96)"
  link-blue: "oklch(50% 0.17 250)"
  link-blue-night: "oklch(78% 0.11 250)"
  mint: "oklch(82% 0.15 152)"
  mint-night: "oklch(78% 0.13 152)"
  mint-deep: "oklch(48% 0.12 155)"
  mint-deep-night: "oklch(80% 0.13 155)"
  coral: "oklch(70% 0.2 22)"
  coral-night: "oklch(74% 0.15 22)"
  miss: "oklch(52% 0.19 27)"
  miss-night: "oklch(76% 0.14 27)"
  sugar: "oklch(89% 0.035 236)"
  sugar-night: "oklch(31% 0.045 236)"
  hill: "oklch(91.5% 0.045 135)"
  hill-night: "oklch(28% 0.04 135)"
  heat: "oklch(82% 0.15 152)"
  heat-night: "oklch(46% 0.09 152)"
  paper: "oklch(97% 0.012 95)"
  paper-night: "oklch(18.5% 0.014 255)"
  paper-2: "oklch(94.5% 0.018 95)"
  paper-2-night: "oklch(23% 0.014 255)"
  paper-3: "oklch(91% 0.022 95)"
  paper-3-night: "oklch(28% 0.014 255)"
  card: "oklch(98.8% 0.007 95)"
  card-night: "oklch(27% 0.014 255)"
  card-edge: "oklch(83% 0.04 88)"
  card-edge-night: "oklch(43% 0.035 88)"
  fringe: "oklch(99.2% 0.006 95)"
  fringe-night: "oklch(90% 0.012 95)"
  rule: "oklch(87% 0.016 95)"
  rule-night: "oklch(36% 0.014 255)"
  ink: "oklch(20% 0.014 255)"
  ink-night: "oklch(95% 0.012 95)"
  ink-2: "oklch(29% 0.014 255)"
  ink-2-night: "oklch(86% 0.012 95)"
  muted: "oklch(47% 0.014 255)"
  muted-night: "oklch(73% 0.014 95)"
  press: "oklch(20% 0.014 255)"
  press-edge: "oklch(47% 0.014 255)"
  press-text: "oklch(97% 0.012 95)"
  band: "oklch(20% 0.014 255)"
  band-night: "oklch(25% 0.014 255)"
  band-text: "oklch(97% 0.012 95)"
typography:
  display:
    fontFamily: "Chillax, ui-rounded, ui-sans-serif, sans-serif"
    fontSize: "2.3rem"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Chillax, ui-rounded, ui-sans-serif, sans-serif"
    fontSize: "2.074rem"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Chillax, ui-rounded, ui-sans-serif, sans-serif"
    fontSize: "1.728rem"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  figure:
    fontFamily: "Chillax, ui-rounded, ui-sans-serif, sans-serif"
    fontSize: "2.1rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Chillax, ui-rounded, ui-sans-serif, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.45
  label:
    fontFamily: "Chillax, ui-rounded, ui-sans-serif, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.3
rounded:
  tile: "8px"
  input: "14px"
  stock: "16px"
  card: "24px"
  pill: "999px"
spacing:
  3xs: "2px"
  2xs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  2xl: "64px"
components:
  key-press:
    backgroundColor: "{colors.press}"
    textColor: "{colors.press-text}"
    rounded: "{rounded.stock}"
    padding: "0 20px"
    height: "54px"
  key-card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.stock}"
    padding: "0 20px"
    height: "46px"
  team-key:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.stock}"
    padding: "0 12px"
    height: "64px"
  pill:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  pill-current:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
  tab-current:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.stock}"
    height: "54px"
  tile:
    rounded: "{rounded.tile}"
    width: "46px"
    height: "30px"
  sheet:
    backgroundColor: "{colors.pear}"
    textColor: "{colors.press}"
    padding: "32px 24px 28px"
  panel:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.card}"
    padding: "8px 16px 16px"
  field:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.input}"
    height: "48px"
---

# Design System: Full Credit

The direction is Hum, chosen by the owner on 19 December 2026 from three working mockups. The reference pages are `design/directions/hum/`: Home and Tips, each in light and dark. Colour values here were read from that folder's `tokens.css`. Every page in `web/` is built from these rules: tokens and shared classes are in `web/app/globals.css`. The site has two layouts, one for phones and tablets and one for laptops and up (see Layout). The mockups show only the first.

## Overview

**Creative North Star: "The Kitchen Table Comp"**

Picture the comp before websites: a sheet of paper on the kitchen table, scissors, a pack of coloured card, and everyone's tips stuck on it. Full Credit is that sheet. Paper has grain and torn edges. Buttons are thick card that goes down when you press it. One bright yellow sheet says what you still have to do.

It is cheerful and it is for grown-ups. The type is round, but the numbers are big, the words are plain and nothing bounces for fun. Clubs bring most of the colour, so the page itself stays cream and ink until somebody tips.

Light is the default and is designed first. Dark is the same table at night: blue-black paper, pale ink, the same yellow sheet. It is a full theme, not an inversion.

**Key Characteristics:**
- One pear-yellow sheet a page, holding the thing to do next.
- Card keys with a solid edge that press down.
- A team's key takes its club's two colours when it is tipped.
- Torn edges on full-width paper, round corners on everything else.
- One typeface in two weights.

## Colors

Cream and blue-black do the quiet work. Three accents each have one job and never blend. Club colours are the loudest thing on the page. Every colour below has a day and a night value, and the night one carries the `-night` suffix above.

### Primary
- **Pear** (`pear`): the sheet with the next job on it, and the highlighter band behind your own name in a list. Text on it is always Press Ink, in both themes.

### Secondary
- **Biro Blue** (`link-blue`): text links and the focus ring. Nothing else.

### Tertiary
- **Mint** (`mint`): the logo's square, and the cut edge of the Model's tile.
- **Deep Mint** (`mint-deep`): good news in words, such as "In" and "Saved", a switch that is on, and right tips, always with a tick or a word.
- **Miss Red** (`miss`): wrong tips, errors, and "out" in last man standing, always with a cross or a word.
- **Coral** (`coral`): a game being played now: a coral tile with Press Ink on it, reading "Live". It is too light for text.
- **Sugar Paper** (`sugar`): the panel holding the margin.
- **Pale Hill** (`hill`): the full-width link to another page at the end of a list.
- **Round Green** (`heat`): the fill of a score in the round-by-round grid, stronger for a better round. The score is always written in the cell.

### Neutral
- **Cream Paper** (`paper`, `paper-2`, `paper-3`): the page, then its hover and pressed steps. At night the steps get lighter, not darker.
- **Card Stock** (`card`) and **Cut Edge** (`card-edge`): keys, panels, pills and the bars at the top and bottom, and the edge under a key.
- **Torn Fibre** (`fringe`): the pale core showing along a torn sheet.
- **Pencil Rule** (`rule`): one-pixel dividers and outlines.
- **Blue-black Ink** (`ink`), **Second Ink** (`ink-2`), **Faded Ink** (`muted`): main text, supporting text, captions and ranks. Ink is also the fill of the current tab and the chosen pill.
- **Press Ink** (`press`, `press-edge`, `press-text`): the main key on the pear sheet. The same in both themes, because pear barely changes.
- **Torn Band** (`band`, `band-text`): the full-width strip for the Model's record.

### Club colours
Each club has a main colour, a second colour and a text colour (white or near-black, whichever reads better). They come from `web/lib/teams.ts` and are the same in both themes. Several clubs share a navy, so the second colour and the name must always show too.

### Named Rules
**The One Pear Rule.** One pear sheet a page, for the next thing to do. A page with nothing to do has no pear sheet.

**The Club Colour Rule.** A large fill of club colour means "this team is tipped". Before that, a club shows only as a small stub or tile.

**The Never Colour Alone Rule.** Right, wrong, live, tipped, in and out each carry a word or a symbol as well as a colour.

**The Pear Ring Rule.** The blue focus ring can't be seen on pear or on the dark band. On pear the ring is Press Ink, and on the band it is Band Text.

## Typography

**Display and Body Font:** Chillax (with ui-rounded, then the system sans)

Chillax is free from Fontshare, and its licence allows hosting it on the site but not putting the files in a public repo. `web/scripts/fonts.mjs` fetches them before each build. They must not be subset or converted.

**Character:** One round, open face for everything, set in a near-black ink so it reads as printed and not as a toy. Two weights: 600 for heads, names and figures, 500 for the rest.

### Hierarchy
- **Display** (600, 2.3rem, 1.02): the line on the pear sheet, such as "4 games left to tip".
- **Headline** (600, 2.074rem, 1.05): the page title. One a page. 2.6rem from 64rem.
- **Title** (600, 1.728rem, 1.05): section heads. On a page of many groups, such as the days on Tips, a step down to 1.44rem.
- **Figure** (600, 2.1rem, 1.1): the numbers people came for. The label goes above, a step smaller.
- **Body** (500, 1rem, 1.45): everything read, up to 65 characters a line. Supporting lines are 0.9375rem.
- **Label** (500, 0.875rem, 1.3): captions, units and notes. Tab names and club codes are 0.8125rem, the smallest text on the site.

### Named Rules
**The Sentence Case Rule.** Heads, buttons, tabs and labels are all in sentence case. Capitals are for three-letter club codes only, and letters are never spaced out.

**The Lined-up Figures Rule.** Numbers in a column use tabular figures and sit on the right.

## Layout

The same pages in two layouts, switching at 64rem (1024px). A wide grid scrolls inside its own box, and the page never scrolls sideways at any width down to 320px.

**Phones and tablets.** One column, 34rem wide and centred, with a 16px gutter. Teams and Model vs market use up to 60rem on a tablet, because their tables and games need it.

**Laptops and up.** The column is 76rem with a 32px gutter, and stops growing there. A page has a main column and a 25rem side column, 64px apart (`split`), or two equal ones (`split-even`). The main column holds what people came to do or read; the side holds what they check beside it:

| Page | Main | Side |
|---|---|---|
| Home | the to-do sheet, your tips, this round's games | ladder, last man standing, Dally M |
| Home, signed out (equal) | the way into the comp | the margin game; the other games run across both below |
| Tips | the games | the Model's pick switch and Auto Pick, which stay in view |
| Ladder | the table, then the rounds grid across both | bragging rights |
| Round | the games | how everyone went |
| Match | the call, your tip, team lists and the other tabs | win chances, who tipped whom, what drove it |
| Last man standing | the picks | this game, games won |
| Dally M (equal) | your votes, the last round's votes | the leaderboard |
| The Model (equal) | round by round | best calls, worst misses |
| Players | the rankings, or one player's game log with his season's stats across both below | what the numbers mean |

Teams, Model vs market, News, Groups, Admin and a player's stats use the full width in two or three columns. How the Model works has each heading in a left column beside its text. Sign in and join keep the pear sheet at 34rem in the middle.

Home leads with what people opened it for. Before the round that is the pear sheet with what's left to tip. Once every tip is in and the round has started, it is how many they have right, with the to-dos below. After the round it is who won, then their own score, everyone's, and only then the to-dos. In the off-season it is who won the comp.

Games go two abreast in a main column only from 80rem, where the team names fit. Sheets stay inside a column and never run the full 76rem. On a phone the side column follows the main one, except where it has to come first (the Auto Pick panel, a match's win chances).

Spacing uses the 4px scale above. Sections sit 40px apart with no line between them. Rows inside a list are at least 56px tall and split by a Pencil Rule. Everything you can tap is at least 44 by 44px, and the team keys are 64px tall.

At 48rem the bottom tab bar moves under the header and its icons sit beside their names. At 64rem the name and the tabs share one bar.

A page opens with its title (under its section's row of names, if it has one) and one line of facts, then the next thing to do, then the rest in order of how often people check it. The full-width band comes last, before the footer.

## Elevation & Depth

Depth is physical: things are either cut card or a torn sheet, lit from the top left. A card key has a solid edge below it and no blur. A torn sheet has a soft shadow falling down and to the right. Everything else lies flat on the paper and is marked with a one-pixel rule.

Paper, card, pear and a tipped team's colour all carry a fine grain, made in CSS from noise and never from a picture.

### Shadow Vocabulary
- **Key edge** (`box-shadow: inset 0 0 0 1px` rule, `0 5px 0 0` card edge): under every key. 7px on hover, 1px when pressed.
- **Tipped key edge** (`box-shadow: 0 6px 0 0` second club colour, `0 6px 0 1px` second ink): the fine outline keeps a white or black club edge visible in both themes.
- **Paper lift** (`filter`, three stacked drop shadows): torn sheets only.

### Named Rules
**The Press Rule.** Only things you can press have a thick edge. A panel, a tile or a row never does.

**The No Glow Rule.** At night, depth comes from lighter card. Shadows get darker and nothing glows.

## Shapes

Everything is round except paper that has been torn. Panels are 24px, keys 16px, fields 14px, tiles 8px, and pills and headshots fully round.

Torn edges are for paper that runs the width of the column or the page: the header's bottom edge, the top and bottom of the pear sheet, and the Model's band. The tear is a fixed jagged line made once from seeded noise (`design/directions/build.mjs`), so it looks the same on every visit. The pear sheet shows its pale core along the tear.

### Named Rules
**The Torn or Round Rule.** An edge is torn or it is round. Square corners appear only where a torn sheet meets its own sides.

## Components

### Buttons
Thick card that goes down when you press it.
- **Press key** (54px, Press Ink on pear): the one main action, on the pear sheet. Its label says what happens: "Tip 4 games".
- **Card key** (46px, or 44px in a row of three): every other button. One that deletes something has its label in Miss Red.
- **Hover and press:** up 2px with a 7px edge, then down 4px with a 1px edge, over 120ms. No scaling.
- **Focus:** a 2px ring, 2px clear of the key, shown at once.
- **Disabled:** flat, with no edge and no press: Faded Ink on the pressed step of paper.

### Team key (signature)
Two keys side by side, home on the left and away on the right, mirrored around the middle. Untipped, each is plain card with the club's two colours on a small stub at its outer edge. Tipped, the key fills with the club's main colour, its edge becomes the second colour, and the stub becomes a round tick. Only one of the two can be tipped. The state is a pressed button for screen readers. Nothing else on the site may look like this.

After lockout the pair lies flat, because it can no longer be pressed: no thick edge, a one-pixel rule, and the tipped team keeps its colours with a strip of the second one inside. Once the game is over the scores sit under the names, the tick becomes a cross if the tip was wrong, and the line above says "Right" or "Wrong". A forgotten game says how its auto-tip went.

The line above a pair, with the time and the ground, is a link to the game's own page.

### Tiles
A club's three-letter code on its main colour, with a strip of its second colour along the bottom. Used where a logo would go, since the site has none. The Model has its own tile, MDL: ink with a mint strip. On the pear sheet the round shows as a row of tiles, one a game, with a dashed outline for each game still to tip. A tick or a cross sits under each tile once its game is over, and the word Live while it is being played. Tiles on pear have a thin Press Edge outline, since several clubs have a gold second colour.

### Pills
Fully round, 44px tall, for choosing a view: which group, which filter. The chosen one is ink with paper text. Pills change what you see. Keys do something.

### Panels
Card with a one-pixel rule and 24px corners, for a set of controls that belong together, such as the Model's pick switch and Auto Pick. Lists and figures sit straight on the paper. A panel never goes inside a panel.

### Lists
Plain rows on paper, split by a Pencil Rule: rank, tile or headshot, name, then the figure on the right. Your own row has your name on a pear highlighter band and the word "you". The Model's row has no rank.

### Ladder
The one full table: place, tipper, margin, gap and points, with points last and biggest. The Model is a line of ink across it, placed by its points, so you can see who is above and who is below. On phones narrower than 360px the club tiles go, to leave room for names.

### Scores by round
A grid of rounded cells, each with its score written in it. The fill is one green (`heat`), stronger for a better round, and an ink strip along the bottom marks the best of the tippers. A round still being played has no fill, only an outline, because two from two isn't a perfect round. Names stay put while the rounds scroll, and the grid opens at the latest round.

### Inputs / Fields
- **Text and number:** card fill, a one-pixel Faded Ink outline, 14px corners, at least 48px tall, text at 16px or more.
- **Stepper:** the number with a 44px minus and plus either side, on Sugar Paper. Tapping the number selects it. It can be empty while someone types, and saves when they pause or leave it. If a save fails, the number that counts comes back.
- **Switch:** 56 by 30px in a 44px target. Faded Ink when off, Deep Mint when on.
- **Choice:** a list of radio rows, each a name with a line under it. The whole row can be tapped.
- **Error:** a Miss Red outline with the reason in words under the field.

### Navigation
Five tabs with an icon and a name, the same on every screen: Home, Tips, Ladder, Footy, More. The current tab is a solid ink key. Card-coloured and fixed to the bottom on a phone, and a row under the header from 48rem. From 64rem the tabs are names only, beside the logo in one torn bar that stays at the top. Icons are Lucide, 22px, drawn in the text colour; Footy's ball is our own in the same line, as Lucide has none.

Three tabs hold more than one page: Tips (Match tips, Last man standing, Dally M), Ladder (Ladder, Groups) and Footy (Teams, Players, News). Those pages are named in a row above the title, on a Pencil Rule, with a 3px ink line under the current one. They are underlined names and not pills, because a page's own pills (whose results, which view) often sit just below its title. `web/lib/nav.ts` says what goes where.

More opens a card menu of plain links in two groups, the Model and you, split by a Pencil Rule, with a one-pixel rule and 24px corners, above the tab bar on a phone and below the row on a wide screen. While it is open its tab is a pressed step of paper, not ink, so only one tab ever reads as current.

### Notices
A short ink bar above the tab bar for something that just happened. A saved tip says "Saved" beside its own game instead, in Deep Mint, and the last one adds "all 7 in". Auto Pick says what it filled in and offers Undo.

### Messages
A page that is only a message, such as "Sign in to tip.", is the pear sheet when there is something to do. When there is nothing to do, it is a headline on the paper under a small line drawing of posts, a ball or a team sheet. A page that fails to load is one of these, with a "Try again" key that asks for the page again.

### Scoreboard
The top of a match page: the two clubs' tiles at either side with their names below, and the score between them, labelled as the Model's until the game is played. The same shape holds the margin game on the signed-out home page.

### Charts
Lines on paper with faint rules and no frame. The Model is blue, the bookies' favourite green and Elo orange (`#3987e5`, `#199e70`, `#d95926`), which were checked for colour blindness on both papers; a club's line takes its own colour. Each line ends in a dot with its name and value, a chart of two or more has a key, pointing or the arrow keys show the figures, and "Show as table" gives the same numbers in a table.

### Win chance bar
A rounded bar filled from each end in the two clubs' colours, with the underdog's side faded and an ink mark at halfway. The figure is always written beside or below it.

### Motion
Keys press, switches slide and colours change, all within 220ms. The logo's kick may play once. Nothing moves with "reduce motion" on. Two other moments play once: a perfect round, when the row of marks beside the name fills in, and the last tip going in, when the round's tiles drop onto the paper one after another.

## Do's and Don'ts

### Do:
- **Do** put the next thing to do on the pear sheet, as one line, one sentence and one key.
- **Do** set every colour from a token with a day and a night value, and check text at 4.5:1 in both.
- **Do** show a club by name or code with both of its colours.
- **Do** say what a key will do: "Tip 4 games", "Vote", "Pick".
- **Do** keep team keys 64px tall and everything else you can tap at least 44px.
- **Do** give pear and the band their own focus ring.

### Don't:
- **Don't** put two pear sheets on a page, or use pear for text.
- **Don't** fill a large area with a club's colour unless that team is tipped.
- **Don't** use capitals or spaced letters for labels.
- **Don't** put a thick edge on something that can't be pressed.
- **Don't** put a card inside a card.
- **Don't** bring back the old look: dark green, lime and condensed capitals.
- **Don't** blend two accents in a gradient, or use pure white paper or pure black at night.
- **Don't** use club logos, emoji or drawn characters.
