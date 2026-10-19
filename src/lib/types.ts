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
  unlockedAt: string | null;
  plateNumber: string | null;
  parkingEmail: string | null;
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
  lpgRanOut?: boolean;
  kmOnBenzynaAfterLpgOut?: number | null;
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

export interface OdometerReading {
  id: string;
  vehicleId: string;
  date: string;
  odometer: number;
  createdAt: string;
}

export interface FuelPrices {
  benzyna95: number | null;
  diesel: number | null;
  lpg: number | null;
}

export interface FuelStation {
  id: string;
  lat: number;
  lon: number;
  name: string;
  address: string | null;
  services: string[];
  is24h: boolean;
  distanceKm: number;
}

export interface Database {
  vehicles: Vehicle[];
  fuelEntries: FuelEntry[];
  reminders: Reminder[];
  odometerReadings: OdometerReading[];
}

export interface GarageData {
  vehicles: Vehicle[];
  entriesByVehicle: Record<string, FuelEntry[]>;
  remindersByVehicle: Record<string, Reminder[]>;
  odometerReadingsByVehicle: Record<string, OdometerReading[]>;
}
