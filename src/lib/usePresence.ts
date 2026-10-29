"use client";

import { useEffect, useState } from "react";

export function usePresence(open: boolean, exitMs: number) {
  const [present, setPresent] = useState(open);
  const [exiting, setExiting] = useState(false);

  if (open && (!present || exiting)) {
    setPresent(true);
    setExiting(false);
  }
  if (!open && present && !exiting) setExiting(true);

  useEffect(() => {
    if (!exiting) return;
    const timer = setTimeout(() => {
      setExiting(false);
      setPresent(false);
    }, exitMs);
    return () => clearTimeout(timer);
  }, [exiting, exitMs]);

  return { present, exiting };
}

export function useRetained<T>(value: T, keep: boolean): T {
  const [retained, setRetained] = useState(value);
  if (keep && retained !== value) setRetained(value);
  return keep ? value : retained;
}
