"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { RotateCw } from "lucide-react";
import { emptyCopy } from "@/lib/copy";
import { Spot } from "./art/spot";

/** A page that couldn't load, with a key that loads it again. `reset` clears the error boundary it's shown by. */
export function LoadError({ reset }: { reset?: () => void }) {
  const router = useRouter();
  const retry = () =>
    startTransition(() => {
      // Ask the server for the page again, then show it: clearing the error alone shows the same failed page.
      router.refresh();
      reset?.();
    });
  return (
    <section className="pt-10" role="alert">
      <Spot name="knock-on" className="mb-6" />
      <h1 className="headline">{emptyCopy.error.title}</h1>
      <p className="mt-3 max-w-[45ch] text-ink-2">{emptyCopy.error.body}</p>
      <button type="button" onClick={retry} className="key mt-6 gap-2">
        <RotateCw className="size-5" aria-hidden />
        Try again
      </button>
    </section>
  );
}
