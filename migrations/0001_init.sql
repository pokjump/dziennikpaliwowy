CREATE TABLE IF NOT EXISTS vehicles (
    id                      TEXT PRIMARY KEY,
    brand                   TEXT NOT NULL,
    model                   TEXT NOT NULL,
    fuel_type               TEXT NOT NULL CHECK (fuel_type IN ('benzyna', 'diesel', 'lpg')),
    tank_capacity           REAL NOT NULL,
    secondary_fuel_type     TEXT CHECK (secondary_fuel_type IN ('benzyna')),
    secondary_tank_capacity REAL,
    created_at              TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS fuel_entries (
    id                           TEXT PRIMARY KEY,
    vehicle_id                   TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    date                         TEXT NOT NULL,
    odometer                     INTEGER NOT NULL,
    liters                       REAL NOT NULL,
    price_per_liter              REAL NOT NULL,
    total_cost                   REAL NOT NULL,
    consumption                  REAL,
    full_tank                    INTEGER NOT NULL DEFAULT 0,
    fuel_type                    TEXT NOT NULL CHECK (fuel_type IN ('benzyna', 'diesel', 'lpg')),
    lpg_ran_out                  INTEGER NOT NULL DEFAULT 0,
    km_on_benzyna_after_lpg_out  INTEGER,
    created_at                   TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_fuel_entries_vehicle ON fuel_entries(vehicle_id, odometer);

CREATE TABLE IF NOT EXISTS reminders (
    id             TEXT PRIMARY KEY,
    vehicle_id     TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    type           TEXT NOT NULL CHECK (type IN ('przegląd', 'wymiana_oleju', 'ubezpieczenie', 'rejestracja', 'inne')),
    title          TEXT NOT NULL,
    due_date       TEXT NOT NULL DEFAULT '',
    done           INTEGER NOT NULL DEFAULT 0,
    trigger_type   TEXT NOT NULL DEFAULT 'date' CHECK (trigger_type IN ('date', 'mileage')),
    mileage_target INTEGER,
    created_at     TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reminders_vehicle ON reminders(vehicle_id, due_date);

CREATE TABLE IF NOT EXISTS odometer_readings (
    id         TEXT PRIMARY KEY,
    vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    date       TEXT NOT NULL,
    odometer   INTEGER NOT NULL,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_odometer_readings_vehicle ON odometer_readings(vehicle_id, odometer);

CREATE TABLE IF NOT EXISTS favorite_routes (
    id         TEXT PRIMARY KEY,
    vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    points     TEXT NOT NULL,
    created_at TEXT NOT NULL
);
