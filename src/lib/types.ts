export type FuelType = "benzyna" | "diesel" | "lpg";

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  fuelType: FuelType;
  tankCapacity: number;
  secondaryFuelType: "benzyna" | null;
  secondaryTankCapacity: number | null;
  createdAt: string;
}

export interface FuelEntry {
  id: string;
  vehicleId: string;
  date: string;
  odometer: number;
  liters: number;
  pricePerLiter: number;
  totalCost: number;
  consumption: number | null;
  fullTank: boolean;
  fuelType: FuelType;
  createdAt: string;
}

export interface Coords {
  lat: number;
  lng: number;
}

export interface Trip {
  id: string;
  vehicleId: string;
  date: string;
  startAddress: string;
  endAddress: string;
  startCoords: Coords;
  endCoords: Coords;
  waypoints: { address: string; coords: Coords }[];
  distanceKm: number;
  durationMin: number;
  estimatedFuelCost: number | null;
  routeGeometry: string;
  createdAt: string;
}

export interface Database {
  vehicles: Vehicle[];
  fuelEntries: FuelEntry[];
  trips: Trip[];
}
