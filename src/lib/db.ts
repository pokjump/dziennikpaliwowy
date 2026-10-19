import { getCloudflareContext } from "@opennextjs/cloudflare";
import type {
    Database,
    FuelEntry,
    GarageData,
    OdometerReading,
    Reminder,
    Vehicle,
} from "./types";

export async function getD1(): Promise<D1Database> {
    const { env } = await getCloudflareContext({ async: true });
    const db = env.DB;
    if (!db) {
        throw new Error(
            "Brak bindingu D1 'DB'. Uruchom `npm run dev` (binding wstrzykuje initOpenNextCloudflareForDev) " +
            "albo sprawdź sekcję d1_databases w wrangler.jsonc."
        );
    }
    return db;
}

interface VehicleRow {
    id: string;
    brand: string;
    model: string;
    fuel_type: Vehicle["fuelType"];
    tank_capacity: number;
    secondary_fuel_type: "benzyna" | null;
    secondary_tank_capacity: number | null;
    created_at: string;
    unlocked_at: string | null;
    plate_number: string | null;
    parking_email: string | null;
}

interface FuelEntryRow {
    id: string;
    vehicle_id: string;
    date: string;
    odometer: number;
    liters: number;
    price_per_liter: number;
    total_cost: number;
    consumption: number | null;
    full_tank: number;
    fuel_type: FuelEntry["fuelType"];
    lpg_ran_out: number;
    km_on_benzyna_after_lpg_out: number | null;
    created_at: string;
}

interface ReminderRow {
    id: string;
    vehicle_id: string;
    type: Reminder["type"];
    title: string;
    due_date: string;
    done: number;
    trigger_type: NonNullable<Reminder["triggerType"]>;
    mileage_target: number | null;
    created_at: string;
}

interface OdometerReadingRow {
    id: string;
    vehicle_id: string;
    date: string;
    odometer: number;
    created_at: string;
}

function toVehicle(r: VehicleRow): Vehicle {
    return {
        id: r.id,
        brand: r.brand,
        model: r.model,
        fuelType: r.fuel_type,
        tankCapacity: r.tank_capacity,
        secondaryFuelType: r.secondary_fuel_type,
        secondaryTankCapacity: r.secondary_tank_capacity,
        createdAt: r.created_at,
        unlockedAt: r.unlocked_at,
        plateNumber: r.plate_number,
        parkingEmail: r.parking_email,
    };
}

function toFuelEntry(r: FuelEntryRow): FuelEntry {
    return {
        id: r.id,
        vehicleId: r.vehicle_id,
        date: r.date,
        odometer: r.odometer,
        liters: r.liters,
        pricePerLiter: r.price_per_liter,
        totalCost: r.total_cost,
        consumption: r.consumption,
        fullTank: r.full_tank === 1,
        fuelType: r.fuel_type,
        lpgRanOut: r.lpg_ran_out === 1,
        kmOnBenzynaAfterLpgOut: r.km_on_benzyna_after_lpg_out,
        createdAt: r.created_at,
    };
}

function toReminder(r: ReminderRow): Reminder {
    return {
        id: r.id,
        vehicleId: r.vehicle_id,
        type: r.type,
        title: r.title,
        dueDate: r.due_date,
        done: r.done === 1,
        createdAt: r.created_at,
        triggerType: r.trigger_type,
        ...(r.mileage_target !== null && { mileageTarget: r.mileage_target }),
    };
}

function toOdometerReading(r: OdometerReadingRow): OdometerReading {
    return {
        id: r.id,
        vehicleId: r.vehicle_id,
        date: r.date,
        odometer: r.odometer,
        createdAt: r.created_at,
    };
}

export async function readDbAsync(): Promise<Database> {
    const db = await getD1();

    const [vehicles, fuelEntries, reminders, odometerReadings] = await db.batch([
        db.prepare("SELECT * FROM vehicles ORDER BY created_at"),
        db.prepare("SELECT * FROM fuel_entries ORDER BY odometer"),
        db.prepare("SELECT * FROM reminders ORDER BY due_date"),
        db.prepare("SELECT * FROM odometer_readings ORDER BY odometer"),
    ]);

    const rows = <T>(result: D1Result): T[] => result.results as unknown as T[];

    return {
        vehicles: rows<VehicleRow>(vehicles).map(toVehicle),
        fuelEntries: rows<FuelEntryRow>(fuelEntries).map(toFuelEntry),
        reminders: rows<ReminderRow>(reminders).map(toReminder),
        odometerReadings: rows<OdometerReadingRow>(odometerReadings).map(toOdometerReading),
    };
}

function groupByVehicle<T extends { vehicleId: string }>(
    vehicles: Vehicle[],
    items: T[]
): Record<string, T[]> {
    const groups: Record<string, T[]> = Object.fromEntries(vehicles.map((v) => [v.id, []]));
    for (const item of items) groups[item.vehicleId]?.push(item);
    return groups;
}

export async function readGarageAsync(): Promise<GarageData> {
    const { vehicles, fuelEntries, reminders, odometerReadings } = await readDbAsync();

    return {
        vehicles,
        entriesByVehicle: groupByVehicle(vehicles, [...fuelEntries].reverse()),
        remindersByVehicle: groupByVehicle(vehicles, reminders),
        odometerReadingsByVehicle: groupByVehicle(vehicles, [...odometerReadings].reverse()),
    };
}

export async function listVehicles(): Promise<Vehicle[]> {
    const db = await getD1();
    const { results } = await db
        .prepare("SELECT * FROM vehicles ORDER BY created_at")
        .all<VehicleRow>();
    return results.map(toVehicle);
}

export async function getVehicle(id: string): Promise<Vehicle | null> {
    const db = await getD1();
    const row = await db.prepare("SELECT * FROM vehicles WHERE id = ?").bind(id).first<VehicleRow>();
    return row ? toVehicle(row) : null;
}

export async function listFuelEntries(vehicleId: string): Promise<FuelEntry[]> {
    const db = await getD1();
    const { results } = await db
        .prepare("SELECT * FROM fuel_entries WHERE vehicle_id = ? ORDER BY odometer DESC")
        .bind(vehicleId)
        .all<FuelEntryRow>();
    return results.map(toFuelEntry);
}

export async function getFuelEntry(id: string): Promise<FuelEntry | null> {
    const db = await getD1();
    const row = await db
        .prepare("SELECT * FROM fuel_entries WHERE id = ?")
        .bind(id)
        .first<FuelEntryRow>();
    return row ? toFuelEntry(row) : null;
}

export async function listFuelEntriesByFuelType(
    vehicleId: string,
    fuelType: FuelEntry["fuelType"]
): Promise<FuelEntry[]> {
    const db = await getD1();
    const { results } = await db
        .prepare(
            "SELECT * FROM fuel_entries WHERE vehicle_id = ? AND fuel_type = ? ORDER BY odometer"
        )
        .bind(vehicleId, fuelType)
        .all<FuelEntryRow>();
    return results.map(toFuelEntry);
}

export async function listReminders(vehicleId: string): Promise<Reminder[]> {
    const db = await getD1();
    const { results } = await db
        .prepare("SELECT * FROM reminders WHERE vehicle_id = ? ORDER BY due_date")
        .bind(vehicleId)
        .all<ReminderRow>();
    return results.map(toReminder);
}

export async function getReminder(id: string): Promise<Reminder | null> {
    const db = await getD1();
    const row = await db.prepare("SELECT * FROM reminders WHERE id = ?").bind(id).first<ReminderRow>();
    return row ? toReminder(row) : null;
}

export async function listOdometerReadings(vehicleId: string): Promise<OdometerReading[]> {
    const db = await getD1();
    const { results } = await db
        .prepare("SELECT * FROM odometer_readings WHERE vehicle_id = ? ORDER BY odometer DESC")
        .bind(vehicleId)
        .all<OdometerReadingRow>();
    return results.map(toOdometerReading);
}

export async function getLatestOdometer(vehicleId: string): Promise<number> {
    const db = await getD1();
    const row = await db
        .prepare(
            `SELECT MAX(odometer) AS max_odometer FROM (
                 SELECT odometer FROM fuel_entries WHERE vehicle_id = ?1
                 UNION ALL
                 SELECT odometer FROM odometer_readings WHERE vehicle_id = ?1
             )`
        )
        .bind(vehicleId)
        .first<{ max_odometer: number | null }>();
    return row?.max_odometer ?? 0;
}

export async function insertVehicle(v: Vehicle): Promise<void> {
    const db = await getD1();
    await db
        .prepare(
            `INSERT INTO vehicles
                 (id, brand, model, fuel_type, tank_capacity, secondary_fuel_type, secondary_tank_capacity, created_at,
                  plate_number, parking_email)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
            v.id,
            v.brand,
            v.model,
            v.fuelType,
            v.tankCapacity,
            v.secondaryFuelType,
            v.secondaryTankCapacity,
            v.createdAt,
            v.plateNumber,
            v.parkingEmail
        )
        .run();
}

export async function updateVehicle(v: Vehicle): Promise<void> {
    const db = await getD1();
    await db
        .prepare(
            `UPDATE vehicles SET
                 brand = ?, model = ?, fuel_type = ?, tank_capacity = ?,
                 secondary_fuel_type = ?, secondary_tank_capacity = ?,
                 plate_number = ?, parking_email = ?
             WHERE id = ?`
        )
        .bind(
            v.brand,
            v.model,
            v.fuelType,
            v.tankCapacity,
            v.secondaryFuelType,
            v.secondaryTankCapacity,
            v.plateNumber,
            v.parkingEmail,
            v.id
        )
        .run();
}

export async function unlockVehicle(id: string, unlockedAt: string): Promise<boolean> {
    const db = await getD1();
    const result = await db
        .prepare("UPDATE vehicles SET unlocked_at = ? WHERE id = ?")
        .bind(unlockedAt, id)
        .run();
    return result.meta.changes > 0;
}

export async function deleteVehicle(id: string): Promise<boolean> {
    const db = await getD1();
    const [, , , vehicleDelete] = await db.batch([
        db.prepare("DELETE FROM fuel_entries WHERE vehicle_id = ?").bind(id),
        db.prepare("DELETE FROM reminders WHERE vehicle_id = ?").bind(id),
        db.prepare("DELETE FROM odometer_readings WHERE vehicle_id = ?").bind(id),
        db.prepare("DELETE FROM vehicles WHERE id = ?").bind(id),
    ]);
    return vehicleDelete.meta.changes > 0;
}

export async function insertFuelEntry(e: FuelEntry): Promise<void> {
    const db = await getD1();
    await db
        .prepare(
            `INSERT INTO fuel_entries
                 (id, vehicle_id, date, odometer, liters, price_per_liter, total_cost,
                  consumption, full_tank, fuel_type, lpg_ran_out, km_on_benzyna_after_lpg_out, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
            e.id,
            e.vehicleId,
            e.date,
            e.odometer,
            e.liters,
            e.pricePerLiter,
            e.totalCost,
            e.consumption,
            e.fullTank ? 1 : 0,
            e.fuelType,
            e.lpgRanOut ? 1 : 0,
            e.kmOnBenzynaAfterLpgOut ?? null,
            e.createdAt
        )
        .run();
}

export async function updateFuelEntry(e: FuelEntry): Promise<void> {
    const db = await getD1();
    await db
        .prepare(
            `UPDATE fuel_entries SET
                 date = ?, odometer = ?, liters = ?, price_per_liter = ?, total_cost = ?,
                 consumption = ?, full_tank = ?, fuel_type = ?, lpg_ran_out = ?, km_on_benzyna_after_lpg_out = ?
             WHERE id = ?`
        )
        .bind(
            e.date,
            e.odometer,
            e.liters,
            e.pricePerLiter,
            e.totalCost,
            e.consumption,
            e.fullTank ? 1 : 0,
            e.fuelType,
            e.lpgRanOut ? 1 : 0,
            e.kmOnBenzynaAfterLpgOut ?? null,
            e.id
        )
        .run();
}

export async function deleteFuelEntry(id: string): Promise<boolean> {
    const db = await getD1();
    const { meta } = await db.prepare("DELETE FROM fuel_entries WHERE id = ?").bind(id).run();
    return meta.changes > 0;
}

export async function insertReminder(r: Reminder): Promise<void> {
    const db = await getD1();
    await db
        .prepare(
            `INSERT INTO reminders
                 (id, vehicle_id, type, title, due_date, done, trigger_type, mileage_target, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
            r.id,
            r.vehicleId,
            r.type,
            r.title,
            r.dueDate,
            r.done ? 1 : 0,
            r.triggerType ?? "date",
            r.mileageTarget ?? null,
            r.createdAt
        )
        .run();
}

export async function updateReminder(r: Reminder): Promise<void> {
    const db = await getD1();
    await db
        .prepare(
            `UPDATE reminders SET
                 type = ?, title = ?, due_date = ?, done = ?, trigger_type = ?, mileage_target = ?
             WHERE id = ?`
        )
        .bind(
            r.type,
            r.title,
            r.dueDate,
            r.done ? 1 : 0,
            r.triggerType ?? "date",
            r.mileageTarget ?? null,
            r.id
        )
        .run();
}

export async function deleteReminder(id: string): Promise<boolean> {
    const db = await getD1();
    const { meta } = await db.prepare("DELETE FROM reminders WHERE id = ?").bind(id).run();
    return meta.changes > 0;
}

export async function insertOdometerReading(r: OdometerReading): Promise<void> {
    const db = await getD1();
    await db
        .prepare(
            `INSERT INTO odometer_readings (id, vehicle_id, date, odometer, created_at)
             VALUES (?, ?, ?, ?, ?)`
        )
        .bind(r.id, r.vehicleId, r.date, r.odometer, r.createdAt)
        .run();
}
