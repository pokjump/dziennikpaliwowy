export function parseNum(s: string | number | undefined | null): number {
  if (typeof s === "number") return s;
  const v = parseFloat(String(s || "").replace(/\s/g, "").replace(",", "."));
  return isNaN(v) ? 0 : v;
}

export function fmtN(v: number | null | undefined): string {
  return (v == null ? 0 : v).toLocaleString("pl-PL");
}

export function fmtPln(v: number): string {
  return v.toFixed(2).replace(".", ",") + " zł";
}

export function fmtDecimal(v: number, digits = 2): string {
  return v.toFixed(digits).replace(".", ",");
}

export function fmtDate(d: string): string {
  return new Date(d + "T12:00").toLocaleDateString("pl-PL", { day: "numeric", month: "short", year: "numeric" });
}

export function fmtDur(min: number): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}

export function todayIso(): string {
  return new Date().toISOString().split("T")[0];
}
