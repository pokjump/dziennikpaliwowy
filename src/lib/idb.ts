import { openDB, DBSchema } from 'idb';

interface OfflineDB extends DBSchema {
    offlineEntries: {
        key: string;
        value: {
            id: string;
            vehicleId: string;
            date: string;
            odometer: number;
            liters: number;
            pricePerLiter: number;
            fullTank: boolean;
            fuelType: "benzyna" | "diesel" | "lpg";
            lpgRanOut?: boolean;
            kmOnBenzynaAfterLpgOut?: number | null;
            timestamp: number;
        };
    };
}

const DB_NAME = 'dzienniczek-paliwowy-offline';
const STORE_NAME = 'offlineEntries';

export async function initOfflineDB() {
    return openDB<OfflineDB>(DB_NAME, 1, {
        upgrade(db) {
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        },
    });
}

type OfflineEntryInput = Omit<OfflineDB['offlineEntries']['value'], 'id' | 'timestamp'>;

export async function saveOfflineEntry(entry: OfflineEntryInput) {
    const db = await initOfflineDB();
    await db.put(STORE_NAME, {
        ...entry,
        id: crypto.randomUUID(),
        timestamp: Date.now()
    });
}

export async function getOfflineEntries() {
    const db = await initOfflineDB();
    return await db.getAll(STORE_NAME);
}

export async function clearOfflineEntry(id: string) {
    const db = await initOfflineDB();
    await db.delete(STORE_NAME, id);
}
