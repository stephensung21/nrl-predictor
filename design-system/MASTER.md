# Accessibility, mobile and stack guide: Full Credit

**`DESIGN.md` is the design system of record and wins every conflict.** This file covers how pages must behave: access, touch, states, loading and the Next.js side. It sets no colours, typefaces or component styles.

Written on 19 December 2026 from `PRODUCT.md`, `DESIGN.md` and the ui-ux-pro-max guideline data (its `ux` set and its `nextjs` set). The palette and typefaces that tool suggests were left out on purpose.

## Who and where

Mates tipping on a phone, mostly on Tuesday or Wednesday night, then checking scores during games. Design at 390px wide first, then check 320px, 768px and 1440px.

## Reading

1. Text is at least 4.5:1 against what is actually behind it, or 3:1 from 24px up. Check both themes, and check tinted rows as well as plain ones.
2. Body text is 16px. Nothing on a redesigned page goes under 13px.
3. Colour never carries meaning alone. Right, wrong, live, in and out each have a word or a symbol too.
4. One `h1` a page, then `h2` for each section. Don't skip levels to get a size.
5. Times show in the viewer's own zone through `LocalTime`. Anything grouped by day has to use the same zone as its times.

## Touch and keyboard

1. Everything you can tap is at least 44 by 44px, with 8px between neighbours. A link inside a sentence is the exception.
2. Hover is a bonus. Nothing may appear only on hover.
3. Every control shows a focus ring at once. Never remove an outline without a replacement.
4. Fixed bars must not cover what has focus. `scroll-padding-block` on `html` handles this, so keep it in step with the height of the tabs.
5. Menus close on Escape, on a tap outside and on navigation. Escape puts focus back on the button that opened them.
6. Tab order follows the order on screen.

## Forms and saving

1. Every field has a visible label. Placeholder text is never the label.
2. Use the right keyboard: `inputMode="numeric"` for margins, `type="email"` for email.
3. Field text is 16px or more, so iPhones don't zoom in.
4. A tip, vote or pick answers straight away, then says "Saving…" and "Saved" beside itself in an `aria-live` region.
5. A failed save puts the old choice back and says what to do next: "Couldn't save. Tap again."
6. A locked control is `disabled` and says why in words nearby.
7. A button that removes something names what it removes, and asks first when it can't be undone.

## Loading, empty and error

1. Each slow route has a `loading.tsx` with the page's own frame in blank blocks, from `components/skeleton.tsx`. No shimmer and no spinner.
2. Late content must not push the page around. Keep room for photos and for lines that appear after a save.
3. Empty and error pages say what happened, then give one way on.

## Tables and charts

1. Keep the main table inside 390px. A wider grid scrolls inside its own `overflow-x-auto` box with the first column fixed. The page itself never scrolls sideways.
2. Figures are tabular and sit on the right.
3. Tables keep `caption`, header `scope` and hidden full wording for shortened figures.
4. Charts follow the `dataviz` skill and need the same numbers as text or a table.

## Motion

Keys press, switches slide and colours change. Nothing else moves apart from the logo's kick and a perfect round's marks. Animate only `transform`, `translate`, `opacity` and the key's edge. Everything stops under `prefers-reduced-motion`.

## Stack: Next.js 15, React 19, Tailwind 4

1. Server Components by default. Add `"use client"` only to the part that needs a tap or the browser, and keep it small.
2. Data loads on the server through `lib/source.ts`, which chooses the database or the sample.
3. Colours come from the tokens in `web/app/globals.css`, and shapes used more than once from its component classes (`key`, `sheet`, `tile`, `panel`, `pill`, `rows`, `trio`). Use Tailwind utilities for spacing and layout.
4. The tokens under "The old design's names" are for pages not redesigned yet. A redesigned page uses none of them. Delete each one when its last use goes.
5. Fonts load through `next/font/local` in `app/layout.tsx`. `scripts/fonts.mjs` fetches the files before a build, because their licence keeps them out of this public repo.
6. Keep Supabase's client out of the shared layout. Load it when it's needed, as the More menu does.
7. Player photos stay plain `img` tags pointing at nrl.com, lazy loaded, with the team's tile as the fallback.

## Before a page counts as done

- 320, 390, 768 and 1440px in both themes, with no sideways scroll.
- Signed in, signed out, not in the comp, empty, live, locked and error, where the page has them.
- Every link, field and action the old page had (`sloplint --kept`).
- `npm test`, `npm run lint` and `npm run build`.
