"use client";

import { useState, type ReactNode } from "react";

export function TabPanel({ active, children }: { active: boolean; children: ReactNode }) {
  const [visited, setVisited] = useState(active);
  const [prevActive, setPrevActive] = useState(active);
  const [animateIn, setAnimateIn] = useState(false);

  if (active !== prevActive) {
    setPrevActive(active);
    if (active) {
      setVisited(true);
      setAnimateIn(true);
    }
  }

  if (!visited) return null;
  return (
    <div
      className="absolute inset-0"
      inert={!active}
      aria-hidden={!active}
      style={{
        visibility: active ? "visible" : "hidden",
        animation: active && animateIn ? "tabfade 0.22s ease-out" : "none",
      }}
    >
      {children}
    </div>
  );
}
