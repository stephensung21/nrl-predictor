"use client";

// A box that scrolls sideways and opens at its right-hand end, for tables whose newest column is last.
// It takes the keyboard's focus, so the arrow keys can scroll it.

import { useLayoutEffect, useRef } from "react";

export function ScrollToEnd({ labelledBy, className, children }: { labelledBy: string; className?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (box.current) box.current.scrollLeft = box.current.scrollWidth;
  }, []);
  return (
    <div ref={box} role="region" aria-labelledby={labelledBy} tabIndex={0} className={className}>
      {children}
    </div>
  );
}
