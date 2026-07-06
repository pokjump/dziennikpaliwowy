import type { FuelType } from "./types";

export const FUEL_LABEL: Record<FuelType, string> = {
  benzyna: "Benzyna",
  diesel: "Diesel",
  lpg: "LPG",
};

export const FUEL_BG: Record<FuelType, string> = {
  benzyna: "rgba(255,214,10,0.14)",
  diesel: "rgba(142,142,147,0.18)",
  lpg: "rgba(48,209,88,0.14)",
};

export const FUEL_FG: Record<FuelType, string> = {
  benzyna: "#FFD60A",
  diesel: "#AEAEB2",
  lpg: "#30D158",
};

export function consumptionColors(consumption: number | null): { bg: string; fg: string } {
  if (consumption == null) return { bg: "", fg: "" };
  if (consumption <= 6) return { bg: "rgba(48,209,88,0.14)", fg: "#30D158" };
  if (consumption <= 9) return { bg: "rgba(255,214,10,0.14)", fg: "#FFD60A" };
  return { bg: "rgba(255,69,58,0.14)", fg: "#FF453A" };
}
