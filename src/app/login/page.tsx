"use client";

import { useState, type FormEvent } from "react";

function safeNext(): string {
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next) return "/";
  const url = new URL(next, window.location.origin);
  return url.origin === window.location.origin ? url.pathname + url.search : "/";
}

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        window.location.replace(safeNext());
        return;
      }
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Nie udało się zalogować.");
    } catch {
      setError("Brak połączenia.");
    }
    setBusy(false);
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <form onSubmit={submit} className="w-full max-w-sm">
        <h1 className="mb-6 text-center text-[28px] font-bold tracking-tight">Dzienniczek Paliwowy</h1>
        <input
          type="password"
          autoComplete="current-password"
          autoFocus
          placeholder="Hasło"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="h-12 w-full rounded-xl bg-white/10 px-4 text-[17px] text-white"
        />
        {error && <p className="mt-3 px-1 text-[13px] text-[#ff453a]">{error}</p>}
        <button
          type="submit"
          disabled={busy || !password}
          className="mt-4 h-12 w-full rounded-xl bg-[#ff9f0a] text-[17px] font-semibold text-black disabled:opacity-40"
        >
          {busy ? "Logowanie…" : "Zaloguj"}
        </button>
      </form>
    </main>
  );
}
