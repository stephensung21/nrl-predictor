"use client";

import { useEffect, useState } from "react";
import { readThemeChoice, saveThemeChoice, type ThemeChoice } from "@/lib/theme";

const OPTIONS: { value: ThemeChoice; label: string; explain: string }[] = [
  { value: "light", label: "Light", explain: "Day game. What you get if you never touch this." },
  { value: "dark", label: "Dark", explain: "Night game, whatever your device says." },
  { value: "device", label: "Follow my device", explain: "Light or dark to match your phone or computer." },
];

/** Light or dark mode, saved in this browser. It applies on the next page load,
 *  so the page never repaints half-way through. Shown signed in or not. */
export function ThemeSetting() {
  const [loaded, setLoaded] = useState<ThemeChoice | null>(null);
  const [choice, setChoice] = useState<ThemeChoice>("light");

  useEffect(() => {
    const c = readThemeChoice();
    setLoaded(c);
    setChoice(c);
  }, []);

  const pending = loaded !== null && choice !== loaded;

  return (
    <section className="mt-10">
      <fieldset>
        <legend className="title-s font-semibold">Appearance</legend>
        <p className="support mt-2">Saved in this browser. Changes apply when you refresh the page.</p>
        <div className="mt-2 lg:grid lg:grid-cols-3 lg:gap-x-10">
          {OPTIONS.map((o) => {
            const on = choice === o.value;
            return (
              <label key={o.value} className="choice lg:border-t-0">
                <input
                  type="radio"
                  name="theme"
                  value={o.value}
                  checked={on}
                  onChange={() => {
                    saveThemeChoice(o.value);
                    setChoice(o.value);
                  }}
                />
                <span>
                  <span className="block font-semibold">{o.label}</span>
                  <span className="support">{o.explain}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <p aria-live="polite" className="mt-2 flex min-h-11 items-center gap-3 font-semibold">
        {pending && (
          <>
            Saved. Refresh to apply.
            <button
              type="button"
              className="link link-row"
              onClick={() => window.location.reload()}
            >
              Refresh now
            </button>
          </>
        )}
      </p>
    </section>
  );
}
