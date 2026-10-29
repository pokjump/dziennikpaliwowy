"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TabBar, type AppTab } from "@/components/ios/TabBar";
import { NavStack } from "@/components/ios/NavStack";
import { TabPanel } from "@/components/ios/TabPanel";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { DesktopDashboard } from "@/components/desktop/DesktopDashboard";
import { Sheet, ActionSheetItem } from "@/components/ios/Sheet";
import { GlassIconButton } from "@/components/ios/NavHeader";
import { PlusIcon, RefreshIcon } from "@/components/ios/icons";
import { Toast, type ToastState } from "@/components/ios/Toast";
import { AlertDialog, type AlertState } from "@/components/ios/AlertDialog";
import { GarageScreen } from "@/components/screens/GarageScreen";
import { DashboardScreen, type Stats } from "@/components/screens/DashboardScreen";
import { StationsScreen } from "@/components/screens/StationsScreen";
import { VehicleScreen, type VehicleTab } from "@/components/screens/VehicleScreen";
import { VehicleFormSheet, type VehicleFormValues } from "@/components/sheets/VehicleFormSheet";
import { FuelFormSheet, type FuelFormValues } from "@/components/sheets/FuelFormSheet";
import { ReminderFormSheet, type ReminderFormValues } from "@/components/sheets/ReminderFormSheet";
import { OdometerFormSheet, type OdometerFormValues } from "@/components/sheets/OdometerFormSheet";
import { getOfflineEntries, saveOfflineEntry, clearOfflineEntry } from "@/lib/idb";
import { requestNotificationPermission, showReminderNotification } from "@/lib/sw-register";
import { exportEntriesToCsv, exportEntriesToExcel } from "@/lib/export";
import { isVehicleInactive } from "@/lib/activity";
import type { FuelEntry, FuelPrices, GarageData, Reminder, Vehicle, VehicleSummary } from "@/lib/types";

type SheetState =
  | { type: "vehicleForm"; vehicle: Vehicle | null }
  | { type: "vehicleActions"; vehicle: Vehicle }
  | { type: "exportChoice"; vehicle: Vehicle }
  | { type: "fuelForm"; entry: FuelEntry | null }
  | { type: "reminderForm" }
  | { type: "odometerForm"; vehicle: Vehicle }
  | { type: "quickVehiclePicker"; purpose: "fuel" | "odometer" }
  | null;

export function AppShell({
  initialTab = "garage",
  initialVehicleId = null,
  initialData = null,
}: {
  initialTab?: AppTab;
  initialVehicleId?: string | null;
  initialData?: GarageData | null;
}) {
  const isDesktop = useMediaQuery("(min-width: 900px)");
  const [tab, setTab] = useState<AppTab>(initialTab);
  const [vehicles, setVehicles] = useState<Vehicle[]>(initialData?.vehicles ?? []);
  const [vehiclesLoaded, setVehiclesLoaded] = useState(initialData !== null);
  const [summaries, setSummaries] = useState<Record<string, VehicleSummary>>(initialData?.summaries ?? {});
  const [entriesByVehicle, setEntriesByVehicle] = useState<Record<string, FuelEntry[]>>(initialData?.entriesByVehicle ?? {});
  const [remindersByVehicle, setRemindersByVehicle] = useState<Record<string, Reminder[]>>(initialData?.remindersByVehicle ?? {});
  const [fuelPrices, setFuelPrices] = useState<FuelPrices | null>(null);

  const [pushedVehicleId, setPushedVehicleId] = useState<string | null>(initialVehicleId);
  const [vehicleTab, setVehicleTab] = useState<VehicleTab>("fuel");

  const [stats, setStats] = useState<Stats | null>(null);
  const [dashboardVehicle, setDashboardVehicle] = useState<string>("all");
  const [dashboardYear, setDashboardYear] = useState<number>(new Date().getFullYear());

  const [sheet, setSheet] = useState<SheetState>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [alert, setAlert] = useState<AlertState | null>(null);

  const [now] = useState(() => Date.now());
  const [isOffline, setIsOffline] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>("default");
  const notifCheckedRef = useRef<Record<string, boolean>>({});
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast({ message, type });
    toastTimeoutRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const fetchGarage = useCallback(async (detailVehicleIds: string[] = []): Promise<GarageData> => {
    const query = detailVehicleIds.length > 0 ? `?vehicleIds=${encodeURIComponent(detailVehicleIds.join(","))}` : "";
    const res = await fetch(`/api/garage${query}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: GarageData = await res.json();
    setVehicles(data.vehicles);
    setSummaries(data.summaries);
    setEntriesByVehicle((prev) => ({ ...prev, ...data.entriesByVehicle }));
    setRemindersByVehicle((prev) => ({ ...prev, ...data.remindersByVehicle }));
    setVehiclesLoaded(true);
    return data;
  }, []);

  const fetchVehicles = useCallback(async () => {
    try {
      await fetchGarage();
    } catch {
      showToast("Nie udało się pobrać listy pojazdów.", "error");
    }
  }, [fetchGarage, showToast]);

  const fetchVehicleExtras = useCallback(
    async (vehicleId: string): Promise<GarageData | null> => {
      try {
        return await fetchGarage([vehicleId]);
      } catch {
        showToast("Nie udało się pobrać danych pojazdu.", "error");
        return null;
      }
    },
    [fetchGarage, showToast]
  );

  const fetchStats = useCallback(
    async (year: number, vehicleId: string, allVehicleIds: string) => {
      try {
        const params = new URLSearchParams({ year: String(year) });
        if (vehicleId !== "all") params.set("vehicleId", vehicleId);
        else if (allVehicleIds) params.set("vehicleIds", allVehicleIds);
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
              lpgRanOut: entry.lpgRanOut,
              kmOnBenzynaAfterLpgOut: entry.kmOnBenzynaAfterLpgOut,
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
    if (!initialData) {
      if (initialVehicleId) fetchVehicleExtras(initialVehicleId);
      else fetchVehicles();
    }
    fetchFuelPrices();
    syncOfflineEntries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const inactiveVehicleIds = new Set(
    vehicles.filter((v) => isVehicleInactive(v, summaries[v.id]?.lastActivity ?? null, now)).map((v) => v.id)
  );
  const activeVehicles = vehicles.filter((v) => !inactiveVehicleIds.has(v.id));
  const inUseVehicles = activeVehicles.length > 0 ? activeVehicles : vehicles;
  const inUseVehicleIds = inUseVehicles.map((v) => v.id).join(",");

  useEffect(() => {
    if (tab === "dashboard" || isDesktop) fetchStats(dashboardYear, dashboardVehicle, inUseVehicleIds);
  }, [tab, isDesktop, dashboardYear, dashboardVehicle, inUseVehicleIds, fetchStats]);

  useEffect(() => {
    if (!isDesktop || !inUseVehicleIds) return;
    fetchGarage(inUseVehicleIds.split(",")).catch(() => showToast("Nie udało się pobrać tankowań.", "error"));
  }, [isDesktop, inUseVehicleIds, fetchGarage, showToast]);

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

  const openVehicleFromGarage = (vehicle: Vehicle) => {
    if (!inactiveVehicleIds.has(vehicle.id)) {
      openVehicle(vehicle.id);
      return;
    }
    setAlert({
      title: "Odblokować pojazd?",
      message: `${vehicle.brand} ${vehicle.model} nie ma wpisów od ponad miesiąca.`,
      confirmLabel: "Tak",
      cancelLabel: "Nie",
      destructive: false,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/vehicles/${vehicle.id}/unlock`, { method: "POST" });
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            showToast(data.error || "Nie udało się odblokować pojazdu.", "error");
            return;
          }
          const unlocked: Vehicle = await res.json();
          setVehicles((prev) => prev.map((v) => (v.id === unlocked.id ? unlocked : v)));
          openVehicle(unlocked.id);
        } catch {
          showToast("Błąd połączenia z serwerem.", "error");
        } finally {
          setAlert(null);
        }
      },
    });
  };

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
          else fetchVehicles();
        } catch {
          showToast("Błąd połączenia z serwerem.", "error");
        } finally {
          setAlert(null);
        }
      },
    });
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

  const getLatestOdometer = (vehicleId: string) => summaries[vehicleId]?.latestOdometer ?? 0;

  const handleSubmitOdometerForm = async (values: OdometerFormValues) => {
    if (!sheet || sheet.type !== "odometerForm") return;
    const vehicleId = sheet.vehicle.id;
    try {
      const res = await fetch("/api/odometer-readings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicleId, ...values }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Błąd zapisu przebiegu.", "error");
        return;
      }
      showToast("Przebieg zaktualizowany!");
      setSheet(null);
      fetchVehicleExtras(vehicleId);
    } catch {
      showToast("Błąd połączenia z serwerem.", "error");
    }
  };

  const selectVehicleForQuickAction = (vehicle: Vehicle, purpose: "fuel" | "odometer") => {
    if (purpose === "fuel") {
      openVehicle(vehicle.id);
      setSheet({ type: "fuelForm", entry: null });
    } else {
      setSheet({ type: "odometerForm", vehicle });
    }
  };

  const handleQuickPickVehicle = (vehicle: Vehicle) => {
    if (!sheet || sheet.type !== "quickVehiclePicker") return;
    selectVehicleForQuickAction(vehicle, sheet.purpose);
  };

  const openQuickAction = (purpose: "fuel" | "odometer") => {
    if (inUseVehicles.length === 1) {
      selectVehicleForQuickAction(inUseVehicles[0], purpose);
    } else {
      setSheet({ type: "quickVehiclePicker", purpose });
    }
  };

  const handleExport = async (vehicle: Vehicle, format: "csv" | "excel") => {
    const entries =
      entriesByVehicle[vehicle.id] ?? (await fetchVehicleExtras(vehicle.id))?.entriesByVehicle[vehicle.id] ?? [];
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
    else setSheet({ type: "reminderForm" });
  };

  const pushedVehicle = vehicles.find((v) => v.id === pushedVehicleId) || null;
  const pushedEntries = pushedVehicle ? entriesByVehicle[pushedVehicle.id] || [] : [];
  const latestOdometer = pushedVehicle ? getLatestOdometer(pushedVehicle.id) : 0;

  if (isDesktop) {
    return (
      <div
        className="fixed inset-0 text-white"
        style={{
          background:
            "radial-gradient(circle at 15% -10%, rgba(255,159,10,0.10), transparent 45%), radial-gradient(circle at 85% 110%, rgba(10,132,255,0.10), transparent 45%), #0a0a0c",
        }}
      >
        <DesktopDashboard
          vehicles={inUseVehicles}
          entriesByVehicle={entriesByVehicle}
          stats={stats}
          fuelPrices={fuelPrices}
          selectedVehicle={dashboardVehicle}
          selectedYear={dashboardYear}
          onChangeVehicle={setDashboardVehicle}
          onChangeYear={setDashboardYear}
        />
        <Toast toast={toast} />
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 overflow-hidden text-white"
      style={{
        background:
          "radial-gradient(circle at 15% -10%, rgba(255,159,10,0.12), transparent 45%), radial-gradient(circle at 85% 110%, rgba(10,132,255,0.12), transparent 45%), #0a0a0c",
      }}
    >
      <div className="relative mx-auto h-full max-w-[560px]">
        <NavStack
          onPop={closeVehicle}
          root={
            <>
              <TabPanel active={tab === "garage"}>
                <GarageScreen
                  vehicles={vehicles}
                  loading={!vehiclesLoaded}
                  inactiveVehicleIds={inactiveVehicleIds}
                  summaries={summaries}
                  onOpenVehicle={openVehicleFromGarage}
                  onAddVehicle={() => setSheet({ type: "vehicleForm", vehicle: null })}
                  onOpenActions={(vehicle) => setSheet({ type: "vehicleActions", vehicle })}
                />
              </TabPanel>
              <TabPanel active={tab === "dashboard"}>
                <DashboardScreen
                  stats={stats}
                  vehicles={inUseVehicles}
                  selectedVehicle={dashboardVehicle}
                  selectedYear={dashboardYear}
                  fuelPrices={fuelPrices}
                  onChangeVehicle={setDashboardVehicle}
                  onChangeYear={setDashboardYear}
                />
              </TabPanel>
              <TabPanel active={tab === "stations"}>
                <StationsScreen />
              </TabPanel>

              <div
                className="pointer-events-none absolute inset-x-0 top-0 z-[15]"
                style={{
                  height: "calc(env(safe-area-inset-top) + 10px)",
                  background: "linear-gradient(to bottom, rgba(10,10,12,0.9), rgba(10,10,12,0))",
                }}
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 z-[15] h-[120px]"
                style={{
                  background: "linear-gradient(to top, rgba(10,10,12,0.8) 0%, rgba(10,10,12,0.35) 55%, rgba(10,10,12,0) 100%)",
                  backdropFilter: "blur(6px)",
                  WebkitBackdropFilter: "blur(6px)",
                  maskImage: "linear-gradient(to top, #000 35%, transparent)",
                  WebkitMaskImage: "linear-gradient(to top, #000 35%, transparent)",
                }}
              />

              <div
                className="absolute right-4 z-30 flex flex-col items-center gap-3"
                style={{ bottom: "calc(max(14px, calc(env(safe-area-inset-bottom) - 12px)) + 78px)" }}
              >
                <GlassIconButton onClick={() => openQuickAction("odometer")} size={46}>
                  <RefreshIcon size={19} />
                </GlassIconButton>
                <div
                  onClick={() => openQuickAction("fuel")}
                  className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-[#FF9F0A] shadow-[0_10px_28px_rgba(255,159,10,0.45)] transition-transform active:scale-90"
                >
                  <PlusIcon color="#000" size={22} />
                </div>
              </div>

              <TabBar tab={tab} onChange={setTab} />
            </>
          }
          top={
            pushedVehicle && (
              <VehicleScreen
                vehicle={pushedVehicle}
                entries={pushedEntries}
                reminders={remindersByVehicle[pushedVehicle.id] || []}
                loading={!entriesByVehicle[pushedVehicle.id]}
                latestOdometer={latestOdometer}
                activeTab={vehicleTab}
                isOffline={isOffline}
                notifPermission={notifPermission}
                onChangeTab={setVehicleTab}
                onBack={closeVehicle}
                onAdd={handleAddForActiveTab}
                onOpenActions={() => setSheet({ type: "vehicleActions", vehicle: pushedVehicle })}
                onEditEntry={(entry) => setSheet({ type: "fuelForm", entry })}
                onToggleReminder={toggleReminder}
                onDeleteReminder={confirmDeleteReminder}
                onEnableNotifications={handleEnableNotifications}
              />
            )
          }
        />
      </div>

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
              label="Zaktualizuj przebieg"
              onClick={() => setSheet({ type: "odometerForm", vehicle: sheet.vehicle })}
              hasBorder
            />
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

      <Sheet
        open={sheet !== null && sheet.type === "quickVehiclePicker"}
        title={sheet && sheet.type === "quickVehiclePicker" && sheet.purpose === "odometer" ? "Zaktualizuj przebieg" : "Dodaj tankowanie"}
        onClose={() => setSheet(null)}
      >
        {sheet && sheet.type === "quickVehiclePicker" && (
          inUseVehicles.length > 0 ? (
            inUseVehicles.map((v, i) => (
              <ActionSheetItem key={v.id} label={`${v.brand} ${v.model}`} onClick={() => handleQuickPickVehicle(v)} hasBorder={i > 0} />
            ))
          ) : (
            <div className="py-6 text-center text-[15px] text-white/60">Najpierw dodaj pojazd w Garażu.</div>
          )
        )}
      </Sheet>

      <OdometerFormSheet
        open={sheet !== null && sheet.type === "odometerForm"}
        vehicle={sheet && sheet.type === "odometerForm" ? sheet.vehicle : null}
        currentOdometer={sheet && sheet.type === "odometerForm" ? getLatestOdometer(sheet.vehicle.id) : 0}
        onClose={() => setSheet(null)}
        onSubmit={handleSubmitOdometerForm}
      />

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
