"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TabBar, type AppTab } from "@/components/ios/TabBar";
import { Sheet, ActionSheetItem } from "@/components/ios/Sheet";
import { Toast, type ToastState } from "@/components/ios/Toast";
import { AlertDialog, type AlertState } from "@/components/ios/AlertDialog";
import { GarageScreen } from "@/components/screens/GarageScreen";
import { DashboardScreen, type Stats } from "@/components/screens/DashboardScreen";
import { VehicleScreen, type VehicleTab } from "@/components/screens/VehicleScreen";
import { VehicleFormSheet, type VehicleFormValues } from "@/components/sheets/VehicleFormSheet";
import { FuelFormSheet, type FuelFormValues } from "@/components/sheets/FuelFormSheet";
import { TripFormSheet, type TripFormValues } from "@/components/sheets/TripFormSheet";
import { ReminderFormSheet, type ReminderFormValues } from "@/components/sheets/ReminderFormSheet";
import { getOfflineEntries, saveOfflineEntry, clearOfflineEntry } from "@/lib/idb";
import { requestNotificationPermission, showReminderNotification } from "@/lib/sw-register";
import { exportEntriesToCsv, exportEntriesToExcel } from "@/lib/export";
import type { Coords, FavoriteRoute, FuelEntry, FuelPrices, Reminder, Trip, Vehicle } from "@/lib/types";

type SheetState =
  | { type: "vehicleForm"; vehicle: Vehicle | null }
  | { type: "vehicleActions"; vehicle: Vehicle }
  | { type: "exportChoice"; vehicle: Vehicle }
  | { type: "fuelForm"; entry: FuelEntry | null }
  | { type: "tripForm" }
  | { type: "reminderForm" }
  | null;

export function AppShell({
  initialTab = "garage",
  initialVehicleId = null,
}: {
  initialTab?: AppTab;
  initialVehicleId?: string | null;
}) {
  const [tab, setTab] = useState<AppTab>(initialTab);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [entriesByVehicle, setEntriesByVehicle] = useState<Record<string, FuelEntry[]>>({});
  const [tripsByVehicle, setTripsByVehicle] = useState<Record<string, Trip[]>>({});
  const [remindersByVehicle, setRemindersByVehicle] = useState<Record<string, Reminder[]>>({});
  const [favoritesByVehicle, setFavoritesByVehicle] = useState<Record<string, FavoriteRoute[]>>({});
  const [fuelPrices, setFuelPrices] = useState<FuelPrices | null>(null);

  const [pushedVehicleId, setPushedVehicleId] = useState<string | null>(initialVehicleId);
  const [vehicleTab, setVehicleTab] = useState<VehicleTab>("fuel");

  const [stats, setStats] = useState<Stats | null>(null);
  const [dashboardVehicle, setDashboardVehicle] = useState<string>("all");
  const [dashboardYear, setDashboardYear] = useState<number>(new Date().getFullYear());

  const [sheet, setSheet] = useState<SheetState>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [alert, setAlert] = useState<AlertState | null>(null);

  const [isOffline, setIsOffline] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>("default");
  const notifCheckedRef = useRef<Record<string, boolean>>({});
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast({ message, type });
    toastTimeoutRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const fetchVehicles = useCallback(async () => {
    try {
      const res = await fetch("/api/vehicles");
      const data: Vehicle[] = await res.json();
      setVehicles(data);
      const pairs = await Promise.all(
        data.map(async (v) => {
          try {
            const r = await fetch(`/api/fuel-entries?vehicleId=${v.id}`);
            return [v.id, r.ok ? await r.json() : []] as const;
          } catch {
            return [v.id, []] as const;
          }
        })
      );
      setEntriesByVehicle((prev) => ({ ...prev, ...Object.fromEntries(pairs) }));
    } catch {
      showToast("Nie udało się pobrać listy pojazdów.", "error");
    }
  }, [showToast]);

  const fetchVehicleExtras = useCallback(
    async (vehicleId: string) => {
      try {
        const [entriesRes, tripsRes, remindersRes, favRes] = await Promise.all([
          fetch(`/api/fuel-entries?vehicleId=${vehicleId}`),
          fetch(`/api/trips?vehicleId=${vehicleId}`),
          fetch(`/api/reminders?vehicleId=${vehicleId}`),
          fetch(`/api/favorite-routes?vehicleId=${vehicleId}`),
        ]);
        const [entries, trips, reminders, favorites] = await Promise.all([
          entriesRes.json(),
          tripsRes.json(),
          remindersRes.json(),
          favRes.json(),
        ]);
        setEntriesByVehicle((prev) => ({ ...prev, [vehicleId]: entries }));
        setTripsByVehicle((prev) => ({ ...prev, [vehicleId]: trips }));
        setRemindersByVehicle((prev) => ({ ...prev, [vehicleId]: reminders }));
        setFavoritesByVehicle((prev) => ({ ...prev, [vehicleId]: favorites }));
      } catch {
        showToast("Nie udało się pobrać danych pojazdu.", "error");
      }
    },
    [showToast]
  );

  const fetchStats = useCallback(
    async (year: number, vehicleId: string) => {
      try {
        const params = new URLSearchParams({ year: String(year) });
        if (vehicleId !== "all") params.set("vehicleId", vehicleId);
        const res = await fetch(`/api/stats?${params.toString()}`);
        setStats(await res.json());
      } catch {
        showToast("Nie udało się pobrać statystyk.", "error");
      }
    },
    [showToast]
  );

  const fetchFuelPrices = useCallback(async () => {
    try {
      const res = await fetch("/api/fuel-prices");
      setFuelPrices(await res.json());
    } catch {
    }
  }, []);

  const syncOfflineEntries = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.onLine) return;
    try {
      const offlineEntries = await getOfflineEntries();
      if (offlineEntries.length === 0) return;
      let synced = 0;
      for (const entry of offlineEntries) {
        try {
          const res = await fetch("/api/fuel-entries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              vehicleId: entry.vehicleId,
              date: entry.date,
              odometer: entry.odometer,
              liters: entry.liters,
              pricePerLiter: entry.pricePerLiter,
              fullTank: entry.fullTank,
              fuelType: entry.fuelType,
            }),
          });
          if (res.ok) {
            await clearOfflineEntry(entry.id);
            synced++;
          }
        } catch {
        }
      }
      if (synced > 0) {
        showToast(`Zsynchronizowano ${synced} zapisanych offline tankowań!`);
        fetchVehicles();
        setPushedVehicleId((current) => {
          if (current) fetchVehicleExtras(current);
          return current;
        });
      }
    } catch {
    }
  }, [showToast, fetchVehicles, fetchVehicleExtras]);

  useEffect(() => {
    fetchVehicles();
    fetchFuelPrices();
    syncOfflineEntries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (initialVehicleId) fetchVehicleExtras(initialVehicleId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (tab === "dashboard") fetchStats(dashboardYear, dashboardVehicle);
  }, [tab, dashboardYear, dashboardVehicle, fetchStats]);

  useEffect(() => {
    setIsOffline(typeof navigator !== "undefined" && !navigator.onLine);
    const handleOnline = () => {
      setIsOffline(false);
      syncOfflineEntries();
    };
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [syncOfflineEntries]);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    if (!pushedVehicleId) return;
    const reminders = remindersByVehicle[pushedVehicleId];
    if (!reminders || reminders.length === 0) return;
    if (notifCheckedRef.current[pushedVehicleId]) return;
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    notifCheckedRef.current[pushedVehicleId] = true;
    const today = Date.now();
    reminders
      .filter((r) => !r.done && (!r.triggerType || r.triggerType === "date") && r.dueDate)
      .forEach((r) => {
        const daysLeft = Math.ceil((new Date(r.dueDate).getTime() - today) / 86400000);
        if (daysLeft <= 7 && daysLeft >= -30) {
          const label =
            daysLeft < 0 ? `${Math.abs(daysLeft)} dni po terminie!` : daysLeft === 0 ? "Termin mija dziś!" : `Za ${daysLeft} dni`;
          showReminderNotification(r.title, `${label} — ${new Date(r.dueDate).toLocaleDateString("pl-PL")}`, `reminder-date-${r.id}`);
        }
      });
  }, [pushedVehicleId, remindersByVehicle]);

  const openVehicle = (id: string) => {
    setPushedVehicleId(id);
    setVehicleTab("fuel");
    fetchVehicleExtras(id);
  };
  const closeVehicle = () => setPushedVehicleId(null);

  const handleSubmitVehicleForm = async (values: VehicleFormValues) => {
    const editing = sheet && sheet.type === "vehicleForm" ? sheet.vehicle : null;
    try {
      const res = await fetch(editing ? `/api/vehicles/${editing.id}` : "/api/vehicles", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Błąd zapisu pojazdu.", "error");
        return;
      }
      showToast(editing ? "Pojazd zaktualizowany!" : "Pojazd został dodany!");
      setSheet(null);
      fetchVehicles();
    } catch {
      showToast("Błąd połączenia z serwerem.", "error");
    }
  };

  const confirmDeleteVehicle = (vehicle: Vehicle) => {
    setSheet(null);
    setAlert({
      title: "Usunąć pojazd?",
      message: `Czy na pewno chcesz usunąć pojazd ${vehicle.brand} ${vehicle.model}? Wszystkie wpisy zostaną trwale usunięte.`,
      confirmLabel: "Usuń",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/vehicles/${vehicle.id}`, { method: "DELETE" });
          if (!res.ok) {
            showToast("Nie udało się usunąć pojazdu.", "error");
            return;
          }
          showToast("Pojazd został usunięty.");
          if (pushedVehicleId === vehicle.id) setPushedVehicleId(null);
          fetchVehicles();
        } catch {
          showToast("Błąd połączenia z serwerem.", "error");
        } finally {
          setAlert(null);
        }
      },
    });
  };

  const handleSubmitFuelForm = async (values: FuelFormValues) => {
    if (!pushedVehicleId) return;
    const editing = sheet && sheet.type === "fuelForm" ? sheet.entry : null;
    try {
      const res = await fetch(editing ? `/api/fuel-entries/${editing.id}` : "/api/fuel-entries", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? values : { ...values, vehicleId: pushedVehicleId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Błąd zapisu tankowania.", "error");
        return;
      }
      showToast(editing ? "Wpis zaktualizowany!" : "Tankowanie zostało dodane!");
      setSheet(null);

      if (!editing) {
        const reminders = remindersByVehicle[pushedVehicleId] || [];
        const dueByMileage = reminders.filter(
          (r) => r.triggerType === "mileage" && !r.done && r.mileageTarget != null && values.odometer >= r.mileageTarget
        );
        for (const r of dueByMileage) {
          showReminderNotification(
            r.title,
            `Osiągnięto ${r.mileageTarget?.toLocaleString("pl-PL")} km — czas na serwis!`,
            `reminder-mileage-${r.id}`
          );
        }
      }

      fetchVehicleExtras(pushedVehicleId);
      fetchVehicles();
    } catch {
      if (!editing && typeof navigator !== "undefined" && !navigator.onLine) {
        try {
          await saveOfflineEntry({ ...values, vehicleId: pushedVehicleId });
          showToast("Dane zapisane offline. Zostaną zsynchronizowane po połączeniu z siecią.");
          setSheet(null);
        } catch {
          showToast("Błąd zapisu offline.", "error");
        }
      } else {
        showToast("Błąd połączenia z serwerem.", "error");
      }
    }
  };

  const confirmDeleteFuelEntry = (entry: FuelEntry) => {
    setSheet(null);
    setAlert({
      title: "Usunąć wpis?",
      message: "Ten wpis tankowania zostanie trwale usunięty.",
      confirmLabel: "Usuń",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/fuel-entries/${entry.id}`, { method: "DELETE" });
          if (!res.ok) {
            showToast("Nie udało się usunąć wpisu.", "error");
            return;
          }
          showToast("Wpis usunięty.");
          if (pushedVehicleId) fetchVehicleExtras(pushedVehicleId);
          fetchVehicles();
        } catch {
          showToast("Błąd połączenia z serwerem.", "error");
        } finally {
          setAlert(null);
        }
      },
    });
  };

  const handleSubmitTripForm = async (values: TripFormValues) => {
    if (!pushedVehicleId) return;
    try {
      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, vehicleId: pushedVehicleId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Błąd dodawania podróży.", "error");
        return;
      }
      showToast("Podróż została dodana!");
      setSheet(null);
      fetchVehicleExtras(pushedVehicleId);
    } catch {
      showToast("Błąd połączenia z serwerem.", "error");
    }
  };

  const confirmDeleteTrip = (trip: Trip) => {
    setAlert({
      title: "Usunąć podróż?",
      message: "Ta podróż zostanie trwale usunięta.",
      confirmLabel: "Usuń",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/trips/${trip.id}`, { method: "DELETE" });
          if (!res.ok) {
            showToast("Nie udało się usunąć podróży.", "error");
            return;
          }
          showToast("Podróż została usunięta.");
          if (pushedVehicleId) fetchVehicleExtras(pushedVehicleId);
        } catch {
          showToast("Błąd połączenia z serwerem.", "error");
        } finally {
          setAlert(null);
        }
      },
    });
  };

  const handleSaveFavorite = async (name: string, points: { address: string; coords: Coords }[]) => {
    if (!pushedVehicleId) return;
    try {
      const res = await fetch("/api/favorite-routes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicleId: pushedVehicleId, name, points }),
      });
      if (!res.ok) {
        showToast("Nie udało się zapisać trasy.", "error");
        return;
      }
      showToast("Trasa zapisana!");
      fetchVehicleExtras(pushedVehicleId);
    } catch {
      showToast("Błąd połączenia z serwerem.", "error");
    }
  };

  const handleDeleteFavorite = async (id: string) => {
    if (!pushedVehicleId) return;
    try {
      await fetch(`/api/favorite-routes/${id}`, { method: "DELETE" });
      fetchVehicleExtras(pushedVehicleId);
    } catch {
      showToast("Błąd połączenia z serwerem.", "error");
    }
  };

  const handleSubmitReminderForm = async (values: ReminderFormValues) => {
    if (!pushedVehicleId) return;
    try {
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicleId: pushedVehicleId, ...values }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Błąd dodawania przypomnienia.", "error");
        return;
      }
      showToast("Przypomnienie dodane!");
      setSheet(null);
      fetchVehicleExtras(pushedVehicleId);
    } catch {
      showToast("Błąd połączenia z serwerem.", "error");
    }
  };

  const toggleReminder = async (reminder: Reminder) => {
    if (!pushedVehicleId) return;
    try {
      await fetch(`/api/reminders/${reminder.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ done: !reminder.done }),
      });
      fetchVehicleExtras(pushedVehicleId);
    } catch {
      showToast("Błąd.", "error");
    }
  };

  const confirmDeleteReminder = (reminder: Reminder) => {
    setAlert({
      title: "Usunąć przypomnienie?",
      message: `"${reminder.title}" zostanie trwale usunięte.`,
      confirmLabel: "Usuń",
      onConfirm: async () => {
        try {
          await fetch(`/api/reminders/${reminder.id}`, { method: "DELETE" });
          showToast("Przypomnienie usunięte.");
          if (pushedVehicleId) fetchVehicleExtras(pushedVehicleId);
        } catch {
          showToast("Błąd połączenia z serwerem.", "error");
        } finally {
          setAlert(null);
        }
      },
    });
  };

  const handleExport = async (vehicle: Vehicle, format: "csv" | "excel") => {
    const entries = entriesByVehicle[vehicle.id] || [];
    if (entries.length === 0) {
      showToast("Brak wpisów do eksportu.", "error");
      return;
    }
    try {
      if (format === "csv") {
        exportEntriesToCsv(vehicle, entries);
      } else {
        await exportEntriesToExcel(vehicle, entries);
      }
      showToast("Dane zostały wyeksportowane!");
    } catch {
      showToast("Błąd podczas eksportu danych.", "error");
    } finally {
      setSheet(null);
    }
  };

  const handleEnableNotifications = async () => {
    const perm = await requestNotificationPermission();
    setNotifPermission(perm);
    showToast(perm === "granted" ? "Powiadomienia włączone!" : "Nie udało się włączyć powiadomień.", perm === "granted" ? "success" : "error");
  };

  const handleAddForActiveTab = () => {
    if (vehicleTab === "fuel") setSheet({ type: "fuelForm", entry: null });
    else if (vehicleTab === "trips") setSheet({ type: "tripForm" });
    else setSheet({ type: "reminderForm" });
  };

  const pushedVehicle = vehicles.find((v) => v.id === pushedVehicleId) || null;
  const pushedEntries = pushedVehicle ? entriesByVehicle[pushedVehicle.id] || [] : [];
  const latestOdometer = pushedEntries.length > 0 ? Math.max(...pushedEntries.map((e) => e.odometer)) : 0;

  return (
    <div
      className="fixed inset-0 overflow-hidden text-white"
      style={{
        background:
          "radial-gradient(circle at 15% -10%, rgba(255,159,10,0.12), transparent 45%), radial-gradient(circle at 85% 110%, rgba(10,132,255,0.12), transparent 45%), #0a0a0c",
      }}
    >
      <div className="relative mx-auto h-full max-w-[560px]">
        {!pushedVehicle && tab === "garage" && (
          <GarageScreen
            vehicles={vehicles}
            entriesByVehicle={entriesByVehicle}
            onOpenVehicle={openVehicle}
            onAddVehicle={() => setSheet({ type: "vehicleForm", vehicle: null })}
            onOpenActions={(vehicle) => setSheet({ type: "vehicleActions", vehicle })}
          />
        )}
        {!pushedVehicle && tab === "dashboard" && (
          <DashboardScreen
            stats={stats}
            vehicles={vehicles}
            selectedVehicle={dashboardVehicle}
            selectedYear={dashboardYear}
            fuelPrices={fuelPrices}
            onChangeVehicle={setDashboardVehicle}
            onChangeYear={setDashboardYear}
          />
        )}
        {pushedVehicle && (
          <VehicleScreen
            vehicle={pushedVehicle}
            entries={pushedEntries}
            trips={tripsByVehicle[pushedVehicle.id] || []}
            reminders={remindersByVehicle[pushedVehicle.id] || []}
            activeTab={vehicleTab}
            isOffline={isOffline}
            notifPermission={notifPermission}
            onChangeTab={setVehicleTab}
            onBack={closeVehicle}
            onAdd={handleAddForActiveTab}
            onOpenActions={() => setSheet({ type: "vehicleActions", vehicle: pushedVehicle })}
            onEditEntry={(entry) => setSheet({ type: "fuelForm", entry })}
            onDeleteTrip={confirmDeleteTrip}
            onToggleReminder={toggleReminder}
            onDeleteReminder={confirmDeleteReminder}
            onEnableNotifications={handleEnableNotifications}
          />
        )}
      </div>

      {!pushedVehicle && <TabBar tab={tab} onChange={setTab} />}

      <VehicleFormSheet
        open={sheet !== null && sheet.type === "vehicleForm"}
        vehicle={sheet && sheet.type === "vehicleForm" ? sheet.vehicle : null}
        onClose={() => setSheet(null)}
        onSubmit={handleSubmitVehicleForm}
      />

      <Sheet
        open={sheet !== null && sheet.type === "vehicleActions"}
        title={sheet && sheet.type === "vehicleActions" ? `${sheet.vehicle.brand} ${sheet.vehicle.model}` : ""}
        onClose={() => setSheet(null)}
      >
        {sheet && sheet.type === "vehicleActions" && (
          <>
            <ActionSheetItem label="Edytuj pojazd" onClick={() => setSheet({ type: "vehicleForm", vehicle: sheet.vehicle })} />
            <ActionSheetItem
              label="Eksportuj tankowania"
              onClick={() => setSheet({ type: "exportChoice", vehicle: sheet.vehicle })}
              hasBorder
            />
            <ActionSheetItem label="Usuń pojazd" color="#FF453A" onClick={() => confirmDeleteVehicle(sheet.vehicle)} hasBorder />
          </>
        )}
      </Sheet>

      <Sheet open={sheet !== null && sheet.type === "exportChoice"} title="Eksportuj tankowania" onClose={() => setSheet(null)}>
        {sheet && sheet.type === "exportChoice" && (
          <>
            <ActionSheetItem label="Eksportuj jako CSV" onClick={() => handleExport(sheet.vehicle, "csv")} />
            <ActionSheetItem label="Eksportuj jako Excel" onClick={() => handleExport(sheet.vehicle, "excel")} hasBorder />
          </>
        )}
      </Sheet>

      {pushedVehicle && (
        <>
          <FuelFormSheet
            open={sheet !== null && sheet.type === "fuelForm"}
            entry={sheet && sheet.type === "fuelForm" ? sheet.entry : null}
            vehicle={pushedVehicle}
            fuelPrices={fuelPrices}
            isOffline={isOffline}
            onClose={() => setSheet(null)}
            onSubmit={handleSubmitFuelForm}
            onDelete={
              sheet && sheet.type === "fuelForm" && sheet.entry ? () => confirmDeleteFuelEntry(sheet.entry as FuelEntry) : undefined
            }
          />

          <TripFormSheet
            open={sheet !== null && sheet.type === "tripForm"}
            favoriteRoutes={favoritesByVehicle[pushedVehicle.id] || []}
            onClose={() => setSheet(null)}
            onSubmit={handleSubmitTripForm}
            onSaveFavorite={handleSaveFavorite}
            onDeleteFavorite={handleDeleteFavorite}
          />

          <ReminderFormSheet
            open={sheet !== null && sheet.type === "reminderForm"}
            latestOdometer={latestOdometer}
            onClose={() => setSheet(null)}
            onSubmit={handleSubmitReminderForm}
          />
        </>
      )}

      <Toast toast={toast} />
      <AlertDialog alert={alert} onCancel={() => setAlert(null)} />
    </div>
  );
}
