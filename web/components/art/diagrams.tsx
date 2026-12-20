// Diagrams that replace explaining paragraphs (docs/superpowers/specs/2026-11-24-site-graphics-design.md).
// Every label is real text, so screen readers and search read the same facts; the drawing is aria-hidden.

import { SERIES } from "@/lib/odds";
import { Pictogram, type PictogramName } from "./pictogram";

/** A rule or a how-it-works sequence: its heading, then a picture, a bold line and a short line for each step. */
export function RuleStrip({ steps, label, className = "mt-10" }: { steps: { icon: PictogramName; title: string; note?: string }[]; label: string; className?: string }) {
  return (
    <section className={`@container ${className}`} aria-label={label}>
      <h2 className="title">{label}</h2>
      <ol className="mt-4 grid gap-x-6 gap-y-4 @lg:grid-cols-2 @4xl:grid-cols-(--steps)" style={{ "--steps": `repeat(${steps.length}, minmax(0, 1fr))` } as React.CSSProperties}>
        {steps.map((s) => (
          <li key={s.title} className="flex gap-3">
            <Pictogram name={s.icon} size={32} className="text-ink-2" />
            <span>
              <span className="block leading-snug font-semibold">{s.title}</span>
              {s.note && <span className="support block leading-snug">{s.note}</span>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

type Node = { icon: PictogramName; title: string; note?: string };

const NodeRow = ({ n }: { n: Node }) => (
  <li className="flex flex-col items-start gap-1.5 sm:flex-row sm:gap-3">
    <Pictogram name={n.icon} size={24} className="mt-0.5 text-ink-2" />
    <span>
      <span className="block leading-snug font-semibold">{n.title}</span>
      {n.note && <span className="caption block">{n.note}</span>}
    </span>
  </li>
);

/** The arrow down between a flow's rows. */
const Arrow = () => (
  <svg viewBox="0 0 24 24" className="mx-auto size-6 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 4v15M7 14l5 5 5-5" />
  </svg>
);

/** Inputs feeding a centre, giving outputs: how the Model works, in one picture, top to bottom. */
export function FlowDiagram({ inputs, centre, outputs, label }: { inputs: Node[]; centre: { title: string; note?: string }; outputs: Node[]; label: string }) {
  return (
    <figure aria-label={label} className="flex flex-col gap-4">
      <ul className="grid grid-cols-2 gap-x-4 gap-y-4">
        {inputs.map((n) => (
          <NodeRow key={n.title} n={n} />
        ))}
      </ul>
      <Arrow />
      {/* The Model in its own colours, as on its tile: ink with a mint strip. */}
      <div className="flex items-center justify-center gap-3 rounded-stock bg-ink px-4 pt-4 pb-5 text-paper shadow-[inset_0_-5px_0_var(--color-mint)]">
        <Pictogram name="model" size={32} />
        <span>
          <span className="title-s block leading-none font-semibold">{centre.title}</span>
          {centre.note && <span className="mt-1 block text-[0.875rem]">{centre.note}</span>}
        </span>
      </div>
      <Arrow />
      <ul className={`grid gap-x-4 gap-y-4 ${outputs.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
        {outputs.map((n) => (
          <NodeRow key={n.title} n={n} />
        ))}
      </ul>
    </figure>
  );
}

/** Two to four forecasters' figures as bars in their series colours, longest best. */
export function CompareBars({
  rows,
  caption,
  min = 0,
  max = 100,
  unit = "%",
}: {
  rows: { label: string; value: number; series: "model" | "market" | "elo"; note?: string }[];
  caption: string;
  /** Where the bars start: 50 for win rates, so they grow from a coin toss. */
  min?: number;
  max?: number;
  unit?: string;
}) {
  return (
    <figure>
      <figcaption className="support">{caption}</figcaption>
      <ul className="mt-3 grid gap-3">
        {rows.map((r) => (
          <li key={r.label} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3">
            <span className="leading-tight">{r.label}</span>
            <span className="h-4 rounded-r-[4px] bg-paper-3" aria-hidden>
              <span className="block h-full rounded-r-[4px]" style={{ width: `${Math.max(2, Math.min(100, ((r.value - min) / (max - min)) * 100))}%`, backgroundColor: SERIES[r.series].colour }} />
            </span>
            <span className="figure text-right">
              {r.value}
              {unit}
              {r.note && <span className="sr-only"> {r.note}</span>}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** A list where each point leads with a pictogram: limits, reminders. */
export function IconList({ items }: { items: { icon: PictogramName; title: string; note: string }[] }) {
  return (
    <ul className="divide-y divide-rule">
      {items.map((i) => (
        <li key={i.title} className="flex items-start gap-3 py-4 first:pt-0">
          <Pictogram name={i.icon} size={24} className="mt-0.5 text-ink-2" />
          <span>
            <span className="block leading-snug font-semibold">{i.title}</span>
            <span className="support mt-0.5 block">{i.note}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
