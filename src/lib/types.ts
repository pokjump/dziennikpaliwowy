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

export interface FavoriteRoute {
  id: string;
  vehicleId: string;
  name: string;
  points: { address: string; coords: Coords }[];
  createdAt: string;
}

export type ReminderType = "przegląd" | "wymiana_oleju" | "ubezpieczenie" | "rejestracja" | "inne";
export type ReminderTrigger = "date" | "mileage";

export interface Reminder {
  id: string;
  vehicleId: string;
  type: ReminderType;
  title: string;
  dueDate: string;
  done: boolean;
  createdAt: string;
  triggerType?: ReminderTrigger;
  mileageTarget?: number;
}

export interface FuelPrices {
  benzyna95: number | null;
  diesel: number | null;
  lpg: number | null;
  lastUpdated?: string;
}

export interface Database {
  vehicles: Vehicle[];
  fuelEntries: FuelEntry[];
  trips: Trip[];
  favoriteRoutes: FavoriteRoute[];
  reminders: Reminder[];
}
