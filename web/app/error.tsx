"use client";

import { useEffect } from "react";
import { LoadError } from "@/components/load-error";

/** Any page that fails to load, such as when the database can't be reached. The header and tabs stay. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main>
      <LoadError reset={reset} />
    </main>
  );
}
