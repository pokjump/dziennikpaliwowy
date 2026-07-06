import { FUEL_LABEL } from "./fuel-colors";
import { fmtDecimal } from "./format";
import type { FuelEntry, Vehicle } from "./types";

const HEADERS = [
  "Data",
  "Stan licznika (km)",
  "Paliwo",
  "Ilość (l)",
  "Cena (zł/l)",
  "Koszt (zł)",
  "Pełny bak",
  "Spalanie (l/100km)",
];

function formatPlDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

function fileBaseName(vehicle: Vehicle): string {
  return `tankowania_${vehicle.brand}_${vehicle.model}`.replace(/[^a-zA-Z0-9_-]+/g, "_");
}

function sortedEntries(entries: FuelEntry[]): FuelEntry[] {
  return [...entries].sort((a, b) => a.odometer - b.odometer);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvField(value: string): string {
  if (/[";\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export function exportEntriesToCsv(vehicle: Vehicle, entries: FuelEntry[]) {
  const rows = sortedEntries(entries).map((e) => [
    formatPlDate(e.date),
    String(e.odometer),
    FUEL_LABEL[e.fuelType],
    fmtDecimal(e.liters),
    fmtDecimal(e.pricePerLiter),
    fmtDecimal(e.totalCost),
    e.fullTank ? "Tak" : "Nie",
    e.consumption != null ? fmtDecimal(e.consumption, 1) : "",
  ]);

  const csv = [HEADERS, ...rows].map((row) => row.map(escapeCsvField).join(";")).join("\r\n");
  const bom = "﻿";
  const blob = new Blob([bom + csv], { type: "text/csv;charset=utf-8;" });
  triggerDownload(blob, `${fileBaseName(vehicle)}.csv`);
}

export async function exportEntriesToExcel(vehicle: Vehicle, entries: FuelEntry[]) {
  const XLSX = await import("xlsx");

  const rows = sortedEntries(entries).map((e) => [
    formatPlDate(e.date),
    e.odometer,
    FUEL_LABEL[e.fuelType],
    e.liters,
    e.pricePerLiter,
    e.totalCost,
    e.fullTank ? "Tak" : "Nie",
    e.consumption ?? "",
  ]);

  const worksheet = XLSX.utils.aoa_to_sheet([HEADERS, ...rows]);
  worksheet["!cols"] = HEADERS.map(() => ({ wch: 18 }));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Tankowania");

  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  triggerDownload(blob, `${fileBaseName(vehicle)}.xlsx`);
}
