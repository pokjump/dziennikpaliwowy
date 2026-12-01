"use client";

import { useEffect } from "react";

export function SessionGuard() {
  useEffect(() => {
    if (window.location.pathname === "/login") return;
    const original = window.fetch;
    window.fetch = async (...args) => {
      const response = await original(...args);
      if (response.status === 401) {
        const url = new URL(args[0] instanceof Request ? args[0].url : String(args[0]), window.location.href);
        if (url.origin === window.location.origin && url.pathname.startsWith("/api/")) {
          const next = window.location.pathname + window.location.search;
          window.location.replace(`/login?next=${encodeURIComponent(next)}`);
        }
      }
      return response;
    };
    return () => {
      window.fetch = original;
    };
  }, []);
  return null;
}
