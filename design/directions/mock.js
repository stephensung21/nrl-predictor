// Makes the Tips mockups work as the real page does: tap to tip, Auto Pick, the Model's hint, the margin.
// Nothing is stored. Pages other than Home and Tips aren't mocked up, so their links only say so.

(() => {
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const games = $$("[data-game]");
  const tipOf = (g) => g.querySelector('[aria-pressed="true"]')?.dataset.team;

  const toast = document.querySelector("[data-toast]");
  let timer;
  const say = (text) => {
    toast.textContent = text;
    toast.classList.add("on");
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove("on"), 2200);
  };

  function refresh() {
    const tipped = games.filter(tipOf).length;
    $$("[data-count]").forEach((n) => (n.textContent = tipped));
    $$("[data-left]").forEach((n) => (n.textContent = games.length - tipped));
    $$("[data-autopick]").forEach((n) => (n.hidden = tipped === games.length));
    const featured = document.querySelector("[data-featured]");
    if (featured) $$("[data-margin-team]").forEach((n) => (n.textContent = tipOf(featured) ?? "Winning margin"));
  }

  function tip(game, name) {
    $$("[data-team]", game).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.team === name)));
    const note = game.closest("article").querySelector("[data-save]");
    note.textContent = "Saved";
    clearTimeout(note.timer);
    note.timer = setTimeout(() => (note.textContent = ""), 1800);
  }

  games.forEach((g) =>
    $$("[data-team]", g).forEach((b) =>
      b.addEventListener("click", () => {
        tip(g, b.dataset.team);
        refresh();
      }),
    ),
  );

  // The mockup has no NRL ladder, so "Ladder" falls back to the home team, as the real button does on a gap.
  $$("[data-auto]").forEach((b) =>
    b.addEventListener("click", () => {
      games.filter((g) => !tipOf(g)).forEach((g) => tip(g, b.dataset.auto === "model" ? g.dataset.model : g.dataset.home));
      refresh();
    }),
  );

  const hint = document.querySelector("[data-hint-switch]");
  hint?.addEventListener("click", () => {
    const on = hint.getAttribute("aria-checked") !== "true";
    hint.setAttribute("aria-checked", String(on));
    $$("[data-hint]").forEach((n) => (n.style.visibility = on ? "" : "hidden"));
  });

  const margin = document.querySelector("#margin");
  $$("[data-step]").forEach((b) =>
    b.addEventListener("click", () => {
      margin.value = Math.min(99, Math.max(1, Number(margin.value) + Number(b.dataset.step)));
    }),
  );

  document.addEventListener("click", (e) => {
    const el = e.target.closest('a[href^="/"], [data-elsewhere]');
    if (!el) return;
    e.preventDefault();
    say("Only Home and Tips are mocked up so far.");
  });
})();
