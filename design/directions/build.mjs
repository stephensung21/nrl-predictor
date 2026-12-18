// Builds the three redesign directions: Home and Tips, light theme, phone first.
//   node design/directions/build.mjs
// The content is the sample site's own (2026 Round 10, "tipping open", The boys group), read from the
// running site. Each direction has its own markup and its own stylesheet (<slug>/style.css); this file
// holds only the shared content, the team colours and the three page templates.

import { writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ICONS = join(HERE, "../../web/node_modules/lucide-react/dist/esm/icons");

// ---------------------------------------------------------------- content

const GAMES = [
  { day: "Friday 8 May", time: "6:00pm", at: "Fri 6:00pm", venue: "Polytec Stadium", home: "Roosters", away: "Titans", model: "Roosters", pct: 74, tip: "Roosters", margin: 10 },
  { day: "Friday 8 May", time: "8:00pm", at: "Fri 8:00pm", venue: "Queensland Country Bank Stadium", home: "Cowboys", away: "Eels", model: "Cowboys", pct: 74, tip: "Cowboys" },
  { day: "Saturday 9 May", time: "3:00pm", at: "Sat 3:00pm", venue: "WIN Stadium", home: "Dragons", away: "Knights", model: "Knights", pct: 57, tip: "Knights" },
  { day: "Saturday 9 May", time: "5:30pm", at: "Sat 5:30pm", venue: "Accor Stadium", home: "Rabbitohs", away: "Sharks", model: "Rabbitohs", pct: 55 },
  { day: "Saturday 9 May", time: "7:35pm", at: "Sat 7:35pm", venue: "4 Pines Park", home: "Sea Eagles", away: "Broncos", model: "Sea Eagles", pct: 63 },
  { day: "Sunday 10 May", time: "2:00pm", at: "Sun 2:00pm", venue: "AAMI Park", home: "Storm", away: "Wests Tigers", model: "Storm", pct: 66 },
  { day: "Sunday 10 May", time: "4:05pm", at: "Sun 4:05pm", venue: "GIO Stadium", home: "Raiders", away: "Panthers", model: "Panthers", pct: 75 },
];
const DAYS = [...new Set(GAMES.map((g) => g.day))];
const TIPPED = GAMES.filter((g) => g.tip);
const LEFT = GAMES.length - TIPPED.length;

/** The Model sits where its points put it, unranked, as on the ladder page. */
const LADDER = [
  { name: "The Model", pts: 44, model: true },
  { rank: 1, name: "Mick", team: "Sea Eagles", pts: 42 },
  { rank: 2, name: "Dazza", team: "Panthers", pts: 39 },
  { rank: 3, name: "Sully", team: "Rabbitohs", pts: 37, you: true },
];

const sampleDallyM = readFileSync(join(HERE, "../../web/lib/sample-dally-m.ts"), "utf8");
const { people } = JSON.parse(JSON.parse(/SAMPLE_DALLY_M_RAW: Raw = JSON\.parse\(("(?:[^"\\]|\\.)*")\)/.exec(sampleDallyM)[1]));
const photo = (name) => Object.values(people).find((p) => p.name === name)?.image ?? null;
const DALLY = [
  { rank: 1, name: "Thomas Jenkins", team: "Panthers", votes: 8 },
  { rank: 2, name: "Adam Doueihi", team: "Wests Tigers", votes: 7 },
  { rank: 3, name: "Dylan Edwards", team: "Panthers", votes: 6 },
].map((p) => ({ ...p, img: photo(p.name) }));

const FOOTER = "Tipping comp and predictor for the boys. I’m not responsible if you lose money.";
const SAMPLE = "Sample data: the real 2026 Round 10 games and the Model’s picks. Tippers, tips and the ladder are made up.";
const ROUND_LINK = "Every game this round";

// ---------------------------------------------------------------- teams

const teamsSrc = readFileSync(join(HERE, "../../web/lib/teams.ts"), "utf8");
const TEAMS = {};
for (const m of teamsSrc.matchAll(/\{ name: "([^"]+)", code: "([A-Z]{3})", primary: "(#\w+)", secondary: "(#\w+)"/g))
  TEAMS[m[1]] = { name: m[1], code: m[2], p: m[3], s: m[4] };

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const used = [...new Set([...GAMES.flatMap((g) => [g.home, g.away]), ...LADDER.map((r) => r.team), ...DALLY.map((d) => d.team), "Sharks"].filter(Boolean))];
const cls = (name) => `t-${TEAMS[name].code.toLowerCase()}`;
const teamsCss = `/* Team colours, from web/lib/teams.ts. --on is whichever of white and near-black reads better on the fill. */
:root {
  --t-white: #ffffff; --t-black: #14161a;
${used.map((n) => `  --${cls(n)}: ${TEAMS[n].p}; --${cls(n)}-2: ${TEAMS[n].s};`).join("\n")}
}
${used.map((n) => `.${cls(n)} { --p: var(--${cls(n)}); --s: var(--${cls(n)}-2); --on: var(--t-${ratio(TEAMS[n].p, "#ffffff") >= ratio(TEAMS[n].p, "#14161a") ? "white" : "black"}); }`).join("\n")}
`;

// ---------------------------------------------------------------- parts

const iconNode = {};
for (const n of ["house", "list-checks", "trophy", "medal", "ellipsis", "check", "minus", "plus", "chevron-right"])
  iconNode[n] = (await import(pathToFileURL(join(ICONS, `${n}.js`)))).__iconNode;
const icon = (n, w = 2) =>
  `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconNode[n]
    .map(([tag, a]) => `<${tag} ${Object.entries(a).filter(([k]) => k !== "key").map(([k, v]) => `${k}="${v}"`).join(" ")}/>`)
    .join("")}</svg>`;

/** The Full Credit mark: the ball through the posts, in the direction's own colours. */
const mark = `<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><path class="posts" d="M9 3v26M23 3v26M9 19h14" fill="none" stroke-width="2.4"/><ellipse class="ball" cx="16" cy="10.5" rx="5.2" ry="3.3" transform="rotate(-30 16 10.5)"/></svg>`;
const brand = `<a class="brand" href="home.html" aria-label="Full Credit, home">${mark}<span><b>Full Credit</b><small>to the boys</small></span></a>`;

const NAV = [
  ["Home", "home.html", "house"],
  ["Tips", "tips.html", "list-checks"],
  ["Ladder", "/tipping/ladder", "trophy"],
  ["Dally M", "/dally-m", "medal"],
];
const nav = (on, { icons }) =>
  `<nav class="tabs" aria-label="Main">${NAV.map(([l, h, i]) => `<a href="${h}"${l === on ? ' aria-current="page"' : ""}>${icons ? icon(i) : ""}<span>${l}</span></a>`).join("")}<button type="button" data-elsewhere>${icons ? icon("ellipsis") : ""}<span>More</span></button></nav>`;

const groups = `<nav class="groups" aria-label="Group">${["Global", "The boys", "Work"].map((g) => `<a href="/?group=${g.toLowerCase().replace(" ", "-")}"${g === "The boys" ? ' aria-current="true"' : ""}>${g}</a>`).join("")}</nav>`;

/** A headshot straight from nrl.com, as the site loads them; the team's colours stand in if it fails. */
const face = (p) => `<span class="face ${cls(p.team)}"><span aria-hidden="true">${TEAMS[p.team].code}</span>${p.img ? `<img src="${p.img}" alt="" width="64" height="64" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}</span>`;
const swatch = (name) => `<span class="swatch ${cls(name)}" aria-hidden="true"></span>`;

const page = ({ slug, title, fonts, body }) => `<!DOCTYPE html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title}</title>
<meta name="description" content="A redesign direction for Full Credit, the mates' NRL tipping comp.">
<link rel="stylesheet" href="${fonts}">
<link rel="stylesheet" href="style.css">
</head>
<body class="${slug}">
${body}
<p class="toast" role="status" data-toast></p>
<script src="../mock.js"></script>
</body>
</html>
`;

/** The controls above the games: the count, the Model's hint switch, and Auto Pick. */
const tipControls = (o = {}) => `
<div class="switchrow"><span id="hint-label">Show the Model’s pick</span><button type="button" class="switch" role="switch" aria-checked="true" aria-labelledby="hint-label" data-hint-switch><i></i></button></div>
<div class="autopick" data-autopick>
  <p id="auto-label">Tip the <span data-left>${LEFT}</span> untipped ${LEFT === 1 ? "game" : "games"} with</p>
  <div role="group" aria-labelledby="auto-label">${[["model", "The Model"], ["home", "Home teams"], ["ladder", "Ladder"]].map(([v, l]) => `<button type="button" class="${o.btn ?? "chip"}" data-auto="${v}">${l}</button>`).join("")}</div>
</div>`;

const count = `<p class="count"><b><span data-count>${TIPPED.length}</span> of ${GAMES.length} tipped</b><span>Next lockout ${GAMES[0].at}</span></p>`;
const margin = (g) => `
<div class="margin">
  <label for="margin"><span data-margin-team>${g.tip}</span> by</label>
  <div class="stepper"><button type="button" data-step="-1" aria-label="One point less">${icon("minus")}</button><input id="margin" name="margin" type="number" inputmode="numeric" min="1" max="99" value="${g.margin}" autocomplete="off"><button type="button" data-step="1" aria-label="One point more">${icon("plus")}</button></div>
  <p>Closest margin breaks ladder ties.</p>
</div>`;
const also = `
<ul class="also">
  <li><a href="/dally-m">Dally M votes for Round 9 are open</a>. Give your 3, 2 and 1 before the next round kicks off.</li>
  <li><a href="/last-man-standing">You’re still in last man standing</a>. Pick a team for Round 10.</li>
</ul>`;
const footer = `<footer class="foot"><p>${FOOTER}</p><p class="sample">${SAMPLE}</p></footer>`;

/** A game's group of two team buttons; `side` draws one team in the direction's own way. */
const duel = (g, side) => `<div class="duel" role="group" aria-label="${g.home} v ${g.away}" data-game data-model="${g.model}" data-home="${g.home}"${g.margin ? " data-featured" : ""}>${[g.home, g.away]
  .map((t, i) => `<button type="button" class="side ${cls(t)}" data-team="${t}" aria-pressed="${g.tip === t}">${side(t, i, g)}</button>`)
  .join("")}</div>`;

// ---------------------------------------------------------------- A · Hum

/** A torn edge as a clip-path: seeded noise along the top, the bottom, or both. */
function torn({ top, bottom, seed, depth = 7, n = 46 }) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const line = () => {
    let v = 0.5;
    return Array.from({ length: n + 1 }, () => (v = Math.min(1, Math.max(0, v + (r() - 0.5) * 0.75))));
  };
  const pts = [];
  if (top) line().forEach((v, i) => pts.push(`${((i / n) * 100).toFixed(1)}% ${(v * depth).toFixed(1)}px`));
  else pts.push("0 0", "100% 0");
  if (bottom) line().reverse().forEach((v, i) => pts.push(`${(100 - (i / n) * 100).toFixed(1)}% calc(100% - ${(v * depth).toFixed(1)}px)`));
  else pts.push("100% 100%", "0 100%");
  return `polygon(${pts.join(", ")})`;
}

const hum = {
  slug: "hum",
  fonts: "https://api.fontshare.com/v2/css?f[]=chillax@500,600&display=swap",
  home: () => `
<header class="top"><div class="wrap">${brand}</div></header>
${nav("Home", { icons: true })}
<main class="wrap">
  <div class="roundhead"><h1>Round 10</h1><p>Fri 8 May to Sun 10 May, 7 games</p></div>
  ${groups}
  <section class="sheet" aria-labelledby="todo">
    <div class="sheet-in">
      <h2 id="todo">${LEFT} games left to tip</h2>
      <ol class="tiles" aria-label="${TIPPED.length} of ${GAMES.length} games tipped">${GAMES.map((g) => (g.tip ? `<li class="tile ${cls(g.tip)}" title="${g.home} v ${g.away}">${TEAMS[g.tip].code}</li>` : `<li class="tile blank" title="${g.home} v ${g.away}"><span class="visually-hidden">${g.home} v ${g.away}, not tipped</span></li>`)).join("")}</ol>
      <p>The first one locks Sat 5:30pm. Your margin game is in: Roosters by 10.</p>
      <a class="key key--ink" href="tips.html">Tip ${LEFT} games</a>
    </div>
  </section>
  <ul class="waiting" aria-label="Also to do">
    <li><div><b>Pick for Round 10</b><span>Last man standing: you’re still in</span></div><a class="key" href="/last-man-standing">Pick</a></li>
    <li><div><b>Dally M votes, Round 9</b><span>Closes Thu 7:50pm</span></div><a class="key" href="/dally-m">Vote</a></li>
  </ul>

  <section aria-labelledby="ladder"><div class="head"><h2 id="ladder">Ladder</h2><a href="/tipping/ladder">Full ladder</a></div>
    <ol class="ladder">${LADDER.map((r) => `<li class="${r.you ? "you" : r.model ? "model" : ""}"><span class="rank">${r.rank ?? ""}</span>${r.model ? `<span class="tile mini mdl" aria-hidden="true">MDL</span>` : `<span class="tile mini ${cls(r.team)}" aria-hidden="true">${TEAMS[r.team].code}</span>`}<span class="who">${r.you ? `<mark>${r.name}</mark> <small>you</small>` : r.name}</span><b>${r.pts}</b></li>`).join("")}</ol>
    <p class="note">3rd, 5 points off the lead and 7 behind the Model.</p>
  </section>

  <section aria-labelledby="lms"><div class="head"><h2 id="lms">Last man standing</h2><a href="/last-man-standing">Game 8</a></div>
    <dl class="trio"><div><dt>You’re</dt><dd class="in">In</dd></div><div><dt>Still in</dt><dd>3 of 3</dd></div><div><dt>Games won</dt><dd>3</dd></div></dl>
    <p class="note usedrow">Used this game <span class="tile mini ${cls("Sharks")}"><span class="visually-hidden">Sharks, </span>CRO</span></p>
  </section>

  <section aria-labelledby="dally"><div class="head"><h2 id="dally">Dally M</h2><a href="/dally-m">Leaderboard</a></div>
    <ol class="dally">${DALLY.map((p) => `<li><span class="rank">${p.rank}</span>${face(p)}<span class="who">${p.name}<small>${p.team}</small></span><b>${p.votes}<span class="visually-hidden"> votes</span></b></li>`).join("")}</ol>
  </section>

  <a class="roundlink" href="/round/2026/10"><span>${ROUND_LINK}</span>${icon("chevron-right")}</a>
</main>
<section class="inkband" aria-labelledby="record"><div class="wrap">
  <h2 id="record">The Model’s record</h2>
  <p>143 of 213 tips right in the 2026 test season.</p>
  <dl class="trio"><div><dt>The Model</dt><dd>67%</dd></div><div><dt>Bookies’ favourite</dt><dd>62%</dd></div><div><dt>Margin miss, points a game</dt><dd>15.3</dd></div></dl>
  <a href="/model">The Model’s season so far</a>
</div></section>
<div class="wrap">${footer}</div>`,
  tips: () => `
<header class="top"><div class="wrap">${brand}</div></header>
${nav("Tips", { icons: true })}
<main class="wrap">
  <div class="roundhead"><h1>Round 10 tips</h1>${count}</div>
  <div class="panel">${tipControls({ btn: "key key--small" })}</div>
  ${DAYS.map((d) => `<section class="day" aria-labelledby="${d.slice(0, 3)}"><h2 id="${d.slice(0, 3)}">${d}</h2>${GAMES.filter((g) => g.day === d)
    .map((g) => `<article class="game"><p class="when"><b>${g.time}</b> ${g.venue}<span class="save" role="status" data-save></span></p>${g.margin ? '<p class="flag">Margin game</p>' : ""}${duel(g, (t, i, gm) => `<span class="stub"></span><span class="nm">${t}</span>`)}<p class="hint ${g.model === g.home ? "" : "right"}" data-hint>The Model: ${g.model} ${g.pct}%</p>${g.margin ? margin(g) : ""}</article>`)
    .join("")}</section>`).join("")}
  ${also}
  ${footer}
</main>`,
};

// ---------------------------------------------------------------- B · Piste

const piste = {
  slug: "piste",
  fonts: "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@800&family=Barlow:wght@400;500&display=swap",
  home: () => `
<header class="top"><div class="wrap">${brand}${groups}</div></header>
${nav("Home", { icons: false })}
<main>
  <section class="field" aria-labelledby="todo"><div class="wrap">
    <h1>Round 10</h1>
    <p class="dates">Fri 8 May to Sun 10 May, 7 games</p>
    <h2 id="todo" class="call"><span class="huge">${LEFT}</span><span>games<br>to tip</span></h2>
    <p>The first one locks Sat 5:30pm.</p>
    <a class="btn btn--paper" href="tips.html">Tip ${LEFT} games</a>
  </div></section>
  <div class="wrap">
  <section aria-label="Your tips this round"><div class="head"><h2>Your tips</h2><a href="tips.html">All games</a></div>
    <ol class="card" aria-label="${TIPPED.length} of ${GAMES.length} games tipped">${GAMES.map((g) => (g.tip ? `<li class="${cls(g.tip)}" title="${g.home} v ${g.away}">${TEAMS[g.tip].code}</li>` : `<li class="blank" title="${g.home} v ${g.away}"><span class="visually-hidden">${g.home} v ${g.away}, not tipped</span></li>`)).join("")}</ol>
    <p class="note">Margin game: Roosters by 10.</p>
    <ul class="due" aria-label="Also to do">
      <li><div><b>Pick for Round 10</b><span>Last man standing: you’re still in</span></div><a class="btn" href="/last-man-standing">Pick</a></li>
      <li><div><b>Dally M votes, Round 9</b><span>Closes Thu 7:50pm</span></div><a class="btn" href="/dally-m">Vote</a></li>
    </ul>
  </section>

  <section aria-labelledby="ladder"><div class="head"><h2 id="ladder">Ladder</h2><a href="/tipping/ladder">Full ladder</a></div>
    <ol class="board">${LADDER.map((r) => `<li class="${r.you ? "you" : r.model ? "model" : ""}"><span class="rank">${r.rank ?? ""}</span><span class="who">${r.name}${r.you ? "<small>You, 5 off the lead and 7 behind the Model</small>" : r.team ? `<small>${swatch(r.team)}${r.team}</small>` : "<small>Plays every round, never ranked</small>"}</span><b class="fig">${r.pts}</b></li>`).join("")}</ol>
  </section>

  <section aria-labelledby="lms"><div class="head"><h2 id="lms">Last man standing</h2><a href="/last-man-standing">Game 8</a></div>
    <dl class="figs"><div><dd class="fig">In</dd><dt>You, this game</dt></div><div><dd class="fig">3/3</dd><dt>Still in</dt></div><div><dd class="fig">3</dd><dt>Games won this season</dt></div></dl>
    <p class="note">${swatch("Sharks")}Sharks used this game.</p>
  </section>

  <section aria-labelledby="dally"><div class="head"><h2 id="dally">Dally M</h2><a href="/dally-m">Leaderboard</a></div>
    <ol class="podium">${DALLY.map((p) => `<li>${face(p)}<b class="fig">${p.votes}<span class="visually-hidden"> votes</span></b><span class="who">${p.name}<small>${p.team}</small></span></li>`).join("")}</ol>
  </section>

  <section aria-labelledby="record"><div class="head"><h2 id="record">The Model’s record</h2><a href="/model">Season so far</a></div>
    <dl class="race"><div><dt>The Model</dt><dd><b>143</b>/213</dd><i style="--v:67%"></i></div><div><dt>Bookies’ favourite</dt><dd><b>133</b>/213</dd><i style="--v:62%"></i></div></dl>
    <p class="note">Tips correct in the 2026 test season: 67% against 62%. Margin miss: 15.3 points a game.</p>
  </section>
  <a class="roundlink" href="/round/2026/10"><span>${ROUND_LINK}</span>${icon("chevron-right")}</a>
  ${footer}</div>
</main>`,
  tips: () => `
<header class="top"><div class="wrap">${brand}</div></header>
${nav("Tips", { icons: false })}
<main>
  <div class="wrap"><div class="tipshead"><h1>Round 10 tips</h1>${count}</div>${tipControls({ btn: "btn btn--small" })}</div>
  ${DAYS.map((d) => `<section class="day" aria-labelledby="${d.slice(0, 3)}"><h2 class="wrap" id="${d.slice(0, 3)}">${d}</h2>${GAMES.filter((g) => g.day === d)
    .map((g) => `<article class="game"><p class="when wrap"><b>${g.time}</b><span>${g.venue}${g.margin ? ", margin game" : ""}</span><span class="save" role="status" data-save></span></p>${duel(g, (t, i, gm) => `<span class="nm">${t}</span><span class="hint" ${gm.model === t ? "data-hint" : 'aria-hidden="true"'}>${gm.model === t ? `The Model ${gm.pct}%` : "&nbsp;"}</span>`)}${g.margin ? `<div class="wrap">${margin(g)}</div>` : ""}</article>`)
    .join("")}</section>`).join("")}
  <div class="wrap">${also}${footer}</div>
</main>`,
};

// ---------------------------------------------------------------- C · Newsprint

/** The pen: a loose ring, drawn round the tipped team's name. */
const ring = `<svg class="ring" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M61 3C34 1 7 6 3 18c-4 13 22 19 48 19 27 0 46-7 46-18C97 8 72 2 44 4.500c-7 .7-13 2-18 3.800" vector-effect="non-scaling-stroke"/></svg>`;

const newsprint = {
  slug: "newsprint",
  fonts: "https://fonts.googleapis.com/css2?family=Zilla+Slab:wght@700&family=Spectral:ital,wght@0,400;0,500;1,400&family=Libre+Franklin:wght@500&display=swap",
  home: () => `
<header class="mast"><div class="wrap">${brand}<p class="dateline"><span>Round 10, 7 games</span><span>Fri 8 May to Sun 10 May</span></p></div></header>
${nav("Home", { icons: false })}
<main class="wrap">
  ${groups}
  <section class="lead" aria-labelledby="top">
    <h1 id="top">Four games to tip, five points to make up.</h1>
    <p>Your first untipped game locks Sat 5:30pm. Roosters by 10 is in for the margin game.</p>
    <a class="btn btn--primary" href="tips.html">Tip ${LEFT} games</a>
  </section>
  <ul class="due" aria-label="Also to do">
    <li><div><b>Pick for Round 10</b><span>Last man standing: you’re still in</span></div><a href="/last-man-standing">Pick</a></li>
    <li><div><b>Dally M votes, Round 9</b><span>Closes Thu 7:50pm</span></div><a href="/dally-m">Vote</a></li>
  </ul>

  <div class="columns">
    <section aria-labelledby="ladder"><h2 id="ladder">Ladder</h2>
      <ol class="agate-list">${LADDER.map((r) => `<li class="${r.you ? "you" : r.model ? "model" : ""}"><span class="rank">${r.rank ?? ""}</span><span class="who">${r.name}</span><span class="agate">${r.pts}</span></li>`).join("")}</ol>
      <p class="note">You’re 3rd, 5 points off the lead and 7 behind the Model.</p>
      <a href="/tipping/ladder">Full ladder</a>
    </section>
    <section aria-labelledby="lms"><h2 id="lms">Last man standing</h2>
      <dl class="agate-list"><div><dt>You</dt><dd>In</dd></div><div><dt>Still in</dt><dd class="agate">3 of 3</dd></div><div><dt>Games won</dt><dd class="agate">3</dd></div><div><dt>Used</dt><dd>Sharks</dd></div></dl>
      <a href="/last-man-standing">Game 8</a>
    </section>
  </div>

  <section class="fixtures" aria-labelledby="yours"><div class="head"><h2 id="yours">Your tips</h2><a href="tips.html">All games</a></div>
    <ol>${GAMES.map((g) => `<li>${[g.home, g.away].map((t) => `<span class="fx${g.tip === t ? " on" : ""}">${t}${g.tip === t ? ring + '<span class="visually-hidden">, your tip</span>' : ""}</span>`).join(" <i>v</i> ")}<span class="agate">${g.at}</span></li>`).join("")}</ol>
    <p class="note">${TIPPED.length} of ${GAMES.length} tipped.</p>
  </section>

  <section class="votes" aria-labelledby="dally"><div class="head"><h2 id="dally">Dally M</h2><a href="/dally-m">Leaderboard</a></div>
    <ol>${DALLY.map((p) => `<li>${face(p)}<b>${p.name}</b><span>${p.team}, <span class="agate">${p.votes}</span> votes</span></li>`).join("")}</ol>
  </section>

  <section class="box" aria-labelledby="record"><h2 id="record">The Model’s record</h2>
    <dl><div><dd>67%</dd><dt>The Model, 143 of 213 right</dt></div><div><dd>62%</dd><dt>Bookies’ favourite, 133 of 213</dt></div><div><dd>15.3</dd><dt>Margin miss, points a game</dt></div></dl>
    <p class="note">2026 test season. <a href="/model">The Model’s season so far</a></p>
  </section>
  <a class="roundlink" href="/round/2026/10">${ROUND_LINK}</a>
  ${footer}
</main>`,
  tips: () => `
<header class="mast"><div class="wrap">${brand}<p class="dateline"><span>Round 10, 7 games</span><span>Fri 8 May to Sun 10 May</span></p></div></header>
${nav("Tips", { icons: false })}
<main class="wrap">
  <section class="lead"><h1>Round 10 tips</h1><p>Tap a name to circle your winner. It saves as you go.</p>${count}</section>
  ${tipControls({ btn: "btn btn--small" })}
  ${DAYS.map((d) => `<section class="day" aria-labelledby="${d.slice(0, 3)}"><h2 id="${d.slice(0, 3)}">${d}</h2>${GAMES.filter((g) => g.day === d)
    .map((g) => `<article class="game"><p class="when"><span><span class="agate">${g.time}</span> ${g.venue}</span><span class="save" role="status" data-save></span></p>${duel(g, (t) => `<span class="nm">${t}${ring}</span>${swatch(t)}`)}<p class="hint" data-hint>The Model says ${g.model}, <span class="agate">${g.pct}%</span></p>${g.margin ? `<div class="marginwrap"><p class="flag">Margin game</p>${margin(g)}</div>` : ""}</article>`)
    .join("")}</section>`).join("")}
  ${also}
  ${footer}
</main>`,
};

// ---------------------------------------------------------------- write

writeFileSync(join(HERE, "teams.css"), teamsCss);
writeFileSync(
  join(HERE, "hum/torn.css"),
  `/* Torn paper edges, generated by build.mjs from seeded noise. */
.hum .top { clip-path: ${torn({ bottom: true, seed: 11 })}; }
.hum .sheet::before { clip-path: ${torn({ top: true, bottom: true, seed: 29, depth: 9 })}; }
.hum .sheet-in { clip-path: ${torn({ top: true, bottom: true, seed: 47, depth: 9 })}; }
.hum .inkband { clip-path: ${torn({ top: true, bottom: true, seed: 83, depth: 11 })}; }
`,
);
for (const [d, name] of [[hum, "Hum"], [piste, "Piste"], [newsprint, "Newsprint"]]) {
  writeFileSync(join(HERE, d.slug, "home.html"), page({ slug: d.slug, title: `Full Credit home, ${name} direction`, fonts: d.fonts, body: d.home() }));
  writeFileSync(join(HERE, d.slug, "tips.html"), page({ slug: d.slug, title: `Full Credit Round 10 tips, ${name} direction`, fonts: d.fonts, body: d.tips() }));
}
// Hum was chosen on 19 December 2026, so it also gets its dark theme.
for (const [n, title] of [["home", "Full Credit home, Hum at night"], ["tips", "Full Credit Round 10 tips, Hum at night"]]) {
  writeFileSync(
    join(HERE, `hum/${n}-dark.html`),
    page({ slug: "hum", title, fonts: hum.fonts, body: hum[n]() })
      .replace('<html lang="en-AU">', '<html lang="en-AU" data-theme="dark">')
      .replaceAll('href="home.html"', 'href="home-dark.html"')
      .replaceAll('href="tips.html"', 'href="tips-dark.html"'),
  );
}
console.log(`built 3 directions, ${DALLY.filter((p) => p.img).length} of 3 headshots found`);
