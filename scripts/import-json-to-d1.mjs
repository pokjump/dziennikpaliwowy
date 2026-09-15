import { readFileSync } from "node:fs";

const source = process.argv[2] ?? "dzienniczek_db.json";
const db = JSON.parse(readFileSync(source, "utf-8"));

const q = (value) => {
    if (value === undefined || value === null || value === "") {
        return value === "" ? "''" : "NULL";
    }
    if (typeof value === "number") return String(value);
    if (typeof value === "boolean") return value ? "1" : "0";
    return `'${String(value).replace(/'/g, "''")}'`;
};

const num = (value) => (value === undefined || value === null ? "NULL" : String(Number(value)));
const bool = (value) => (value === true ? "1" : "0");

const lines = [];
const row = (table, columns, values) =>
    lines.push(`INSERT OR REPLACE INTO ${table} (${columns.join(", ")}) VALUES (${values.join(", ")});`);

for (const v of db.vehicles ?? []) {
    row(
        "vehicles",
        ["id", "brand", "model", "fuel_type", "tank_capacity", "secondary_fuel_type", "secondary_tank_capacity", "created_at"],
        [q(v.id), q(v.brand), q(v.model), q(v.fuelType), num(v.tankCapacity), q(v.secondaryFuelType), num(v.secondaryTankCapacity), q(v.createdAt)]
    );
}

for (const e of db.fuelEntries ?? []) {
    row(
        "fuel_entries",
        [
            "id", "vehicle_id", "date", "odometer", "liters", "price_per_liter", "total_cost",
            "consumption", "full_tank", "fuel_type", "lpg_ran_out", "km_on_benzyna_after_lpg_out", "created_at",
        ],
        [
            q(e.id), q(e.vehicleId), q(e.date), num(e.odometer), num(e.liters), num(e.pricePerLiter), num(e.totalCost),
            num(e.consumption), bool(e.fullTank), q(e.fuelType), bool(e.lpgRanOut), num(e.kmOnBenzynaAfterLpgOut), q(e.createdAt),
        ]
    );
}

for (const r of db.reminders ?? []) {
    row(
        "reminders",
        ["id", "vehicle_id", "type", "title", "due_date", "done", "trigger_type", "mileage_target", "created_at"],
        [
            q(r.id), q(r.vehicleId), q(r.type), q(r.title), q(r.dueDate ?? ""), bool(r.done),
            q(r.triggerType ?? "date"), num(r.mileageTarget), q(r.createdAt),
        ]
    );
}

for (const r of db.odometerReadings ?? []) {
    row(
        "odometer_readings",
        ["id", "vehicle_id", "date", "odometer", "created_at"],
        [q(r.id), q(r.vehicleId), q(r.date), num(r.odometer), q(r.createdAt)]
    );
}

for (const r of db.favoriteRoutes ?? []) {
    row(
        "favorite_routes",
        ["id", "vehicle_id", "name", "points", "created_at"],
        [q(r.id), q(r.vehicleId), q(r.name), q(JSON.stringify(r.points ?? [])), q(r.createdAt)]
    );
}

process.stdout.write(lines.join("\n") + "\n");
process.stderr.write(
    `Wygenerowano ${lines.length} instrukcji INSERT z ${source}\n` +
    `  pojazdy: ${db.vehicles?.length ?? 0}, tankowania: ${db.fuelEntries?.length ?? 0}, ` +
    `przypomnienia: ${db.reminders?.length ?? 0}, odczyty: ${db.odometerReadings?.length ?? 0}, ` +
    `trasy: ${db.favoriteRoutes?.length ?? 0}\n`
);
