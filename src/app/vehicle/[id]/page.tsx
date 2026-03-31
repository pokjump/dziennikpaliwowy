"use client";

import { useEffect, useState, useCallback, useRef, use } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import Link from "next/link";

import { OcrScanner } from "@/components/ocr-scanner";
import { saveOfflineEntry, getOfflineEntries, clearOfflineEntry } from "@/lib/idb";
import { requestNotificationPermission, showReminderNotification } from "@/lib/sw-register";

const TripMap = dynamic(() => import("@/components/trip-map"), { ssr: false });

type FuelType = "benzyna" | "diesel" | "lpg";

interface Vehicle {
    id: string;
    brand: string;
    model: string;
    fuelType: FuelType;
    tankCapacity: number;
    secondaryFuelType: "benzyna" | null;
}

interface FuelEntry {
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

interface GeoResult {
    displayName: string;
    lat: number;
    lng: number;
}

interface TripPoint {
    address: string;
    selected: GeoResult | null;
    suggestions: GeoResult[];
}

interface Trip {
    id: string;
    vehicleId: string;
    date: string;
    startAddress: string;
    endAddress: string;
    startCoords: { lat: number; lng: number };
    endCoords: { lat: number; lng: number };
    waypoints: { address: string; coords: { lat: number; lng: number } }[];
    distanceKm: number;
    durationMin: number;
    estimatedFuelCost: number | null;
    routeGeometry: string;
    createdAt: string;
}

interface Reminder {
    id: string;
    vehicleId: string;
    type: string;
    title: string;
    dueDate: string;
    done: boolean;
    createdAt: string;
    triggerType?: "date" | "mileage";
    mileageTarget?: number;
}

interface FavoriteRoute {
    id: string;
    vehicleId: string;
    name: string;
    points: { address: string; coords: { lat: number; lng: number } }[];
    createdAt: string;
}

interface FuelPrices {
    benzyna95: number | null;
    diesel: number | null;
    lpg: number | null;
}

const FUEL_LABELS: Record<FuelType, string> = {
    benzyna: "Benzyna",
    diesel: "Diesel",
    lpg: "LPG",
};

const FUEL_BADGE_COLORS: Record<FuelType, string> = {
    benzyna: "bg-amber-500/10 text-amber-400",
    diesel: "bg-slate-500/10 text-slate-400",
    lpg: "bg-green-500/10 text-green-400",
};

export default function VehiclePage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const resolvedParams = use(params);
    const vehicleId = resolvedParams.id;

    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [entries, setEntries] = useState<FuelEntry[]>([]);
    const [trips, setTrips] = useState<Trip[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [isOffline, setIsOffline] = useState(false);
    const [isSyncing, setIsSyncing] = useState(false);

    const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
    const [odometer, setOdometer] = useState("");
    const [liters, setLiters] = useState("");
    const [pricePerLiter, setPricePerLiter] = useState("");
    const [fullTank, setFullTank] = useState(true);
    const [entryFuelType, setEntryFuelType] = useState<FuelType>("benzyna");
    const [formErrors, setFormErrors] = useState<Record<string, string>>({});

    const [tripDate, setTripDate] = useState(new Date().toISOString().split("T")[0]);
    const [tripPoints, setTripPoints] = useState<TripPoint[]>([
        { address: "", selected: null, suggestions: [] },
        { address: "", selected: null, suggestions: [] },
    ]);
    const [routeInfo, setRouteInfo] = useState<{ distanceKm: number; durationMin: number; geometry: string } | null>(null);
    const [calculatingRoute, setCalculatingRoute] = useState(false);
    const [submittingTrip, setSubmittingTrip] = useState(false);
    const [tripFormErrors, setTripFormErrors] = useState<Record<string, string>>({});
    const [expandedTrip, setExpandedTrip] = useState<string | null>(null);
    const [activeSuggestionIndex, setActiveSuggestionIndex] = useState<number | null>(null);

    const [deleteTripDialogOpen, setDeleteTripDialogOpen] = useState(false);
    const [tripToDelete, setTripToDelete] = useState<Trip | null>(null);
    const [deletingTrip, setDeletingTrip] = useState(false);

    const [editEntryDialogOpen, setEditEntryDialogOpen] = useState(false);
    const [entryToEdit, setEntryToEdit] = useState<FuelEntry | null>(null);
    const [editingEntry, setEditingEntry] = useState(false);
    const [editEntryData, setEditEntryData] = useState({ date: "", odometer: "", liters: "", pricePerLiter: "", fullTank: true, fuelType: "benzyna" as FuelType });
    const [deleteEntryDialogOpen, setDeleteEntryDialogOpen] = useState(false);
    const [entryToDelete, setEntryToDelete] = useState<FuelEntry | null>(null);
    const [deletingEntry, setDeletingEntry] = useState(false);

    const [reminders, setReminders] = useState<Reminder[]>([]);
    const [reminderTitle, setReminderTitle] = useState("");
    const [reminderType, setReminderType] = useState("przegląd");
    const [reminderDueDate, setReminderDueDate] = useState("");
    const [reminderTrigger, setReminderTrigger] = useState<"date" | "mileage">("date");
    const [reminderMileage, setReminderMileage] = useState("");
    const [submittingReminder, setSubmittingReminder] = useState(false);

    const [notifPermission, setNotifPermission] = useState<NotificationPermission>("default");
    const notifCheckedRef = useRef(false);

    const [favoriteRoutes, setFavoriteRoutes] = useState<FavoriteRoute[]>([]);
    const [saveFavoriteDialogOpen, setSaveFavoriteDialogOpen] = useState(false);
    const [favoriteName, setFavoriteName] = useState("");

    const [fuelPrices, setFuelPrices] = useState<FuelPrices | null>(null);

    const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const totalCost =
        liters && pricePerLiter
            ? (parseFloat(liters) * parseFloat(pricePerLiter)).toFixed(2)
            : "0.00";

    const isDualFuel = vehicle?.fuelType === "lpg";

    const fetchVehicle = useCallback(async () => {
        try {
            const res = await fetch("/api/vehicles");
            const vehicles: Vehicle[] = await res.json();
            const found = vehicles.find((v) => v.id === vehicleId);
            setVehicle(found || null);
            if (found) setEntryFuelType(found.fuelType);
        } catch {
            toast.error("Nie udało się pobrać danych pojazdu.");
        }
    }, [vehicleId]);

    const fetchEntries = useCallback(async () => {
        try {
            const res = await fetch(`/api/fuel-entries?vehicleId=${vehicleId}`);
            const data = await res.json();
            setEntries(data);
        } catch {
            toast.error("Nie udało się pobrać historii tankowań.");
        } finally {
            setLoading(false);
        }
    }, [vehicleId]);

    const fetchTrips = useCallback(async () => {
        try {
            const res = await fetch(`/api/trips?vehicleId=${vehicleId}`);
            const data = await res.json();
            setTrips(data);
        } catch {
            toast.error("Nie udało się pobrać historii podróży.");
        }
    }, [vehicleId]);

    const fetchReminders = useCallback(async () => {
        try {
            const res = await fetch(`/api/reminders?vehicleId=${vehicleId}`);
            const data = await res.json();
            setReminders(data);
        } catch {  }
    }, [vehicleId]);

    const fetchFavoriteRoutes = useCallback(async () => {
        try {
            const res = await fetch(`/api/favorite-routes?vehicleId=${vehicleId}`);
            const data = await res.json();
            setFavoriteRoutes(data);
        } catch {  }
    }, [vehicleId]);

    const syncOfflineEntries = useCallback(async () => {
        if (!navigator.onLine) return;

        try {
            const offlineEntries = await getOfflineEntries();
            if (offlineEntries.length === 0) return;

            setIsSyncing(true);
            let syncedCount = 0;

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
                        syncedCount++;
                    }
                } catch (e) {
                    console.error("Failed to sync entry", entry, e);
                }
            }

            if (syncedCount > 0) {
                toast.success(`Zsynchronizowano ${syncedCount} zapisanych w trybie offline tankowań!`);
                fetchEntries();
            }
        } catch (error) {
            console.error("Error syncing offline entries", error);
        } finally {
            setIsSyncing(false);
        }
    }, [fetchEntries]);

    useEffect(() => {
        setIsOffline(!navigator.onLine);

        const handleOnline = () => {
            setIsOffline(false);
            syncOfflineEntries();
        };
        const handleOffline = () => setIsOffline(true);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, [syncOfflineEntries]);

    useEffect(() => {
        fetchVehicle();
        fetchEntries();
        fetchTrips();
        fetchReminders();
        fetchFavoriteRoutes();
        fetch("/api/fuel-prices").then(r => r.json()).then(d => setFuelPrices(d)).catch(() => { });
        syncOfflineEntries();
    }, [fetchVehicle, fetchEntries, fetchTrips, fetchReminders, fetchFavoriteRoutes, syncOfflineEntries]);

    useEffect(() => {
        if (typeof window !== "undefined" && "Notification" in window) {
            setNotifPermission(Notification.permission);
        }
    }, []);

    useEffect(() => {
        if (notifCheckedRef.current) return;
        if (reminders.length === 0) return;
        if (typeof window === "undefined" || !("Notification" in window)) return;
        if (Notification.permission !== "granted") return;

        notifCheckedRef.current = true;
        const today = Date.now();

        reminders
            .filter(r => !r.done && (!r.triggerType || r.triggerType === "date") && r.dueDate)
            .forEach(r => {
                const daysLeft = Math.ceil((new Date(r.dueDate).getTime() - today) / 86400000);
                if (daysLeft <= 7 && daysLeft >= -30) {
                    const label = daysLeft < 0
                        ? `${Math.abs(daysLeft)} dni po terminie!`
                        : daysLeft === 0
                            ? "Termin mija dziś!"
                            : `Za ${daysLeft} dni`;
                    showReminderNotification(
                        `🔔 ${r.title}`,
                        `${label} — ${new Date(r.dueDate).toLocaleDateString("pl-PL")}`,
                        `reminder-date-${r.id}`
                    );
                }
            });
    }, [reminders]);

    const validateForm = (): boolean => {
        const errors: Record<string, string> = {};
        if (!date) errors.date = "Data jest wymagana.";
        if (!odometer || parseFloat(odometer) <= 0) errors.odometer = "Stan licznika musi być większy od 0.";
        if (!liters || parseFloat(liters) <= 0) errors.liters = "Ilość litrów musi być większa od 0.";
        if (!pricePerLiter || parseFloat(pricePerLiter) <= 0) errors.pricePerLiter = "Cena za litr musi być większa od 0.";
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validateForm()) return;

        setSubmitting(true);
        try {
            const res = await fetch("/api/fuel-entries", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    vehicleId,
                    date,
                    odometer: parseFloat(odometer),
                    liters: parseFloat(liters),
                    pricePerLiter: parseFloat(pricePerLiter),
                    fullTank,
                    fuelType: entryFuelType,
                }),
            });

            if (!res.ok) {
                const data = await res.json();
                toast.error(data.error || "Błąd podczas dodawania tankowania.");
                return;
            }

            toast.success("Tankowanie zostało dodane!");

            const currentOdometer = parseFloat(odometer);
            const dueByMileage = reminders.filter(
                r => r.triggerType === "mileage" && !r.done && r.mileageTarget !== undefined && currentOdometer >= r.mileageTarget
            );
            for (const r of dueByMileage) {
                toast.warning(`🔔 Przypomnienie: ${r.title} (${r.mileageTarget?.toLocaleString("pl-PL")} km)`);
                showReminderNotification(
                    `🔔 ${r.title}`,
                    `Osiągnięto ${r.mileageTarget?.toLocaleString("pl-PL")} km — czas na serwis!`,
                    `reminder-mileage-${r.id}`
                );
            }

            setOdometer("");
            setLiters("");
            setPricePerLiter("");
            setFullTank(true);
            if (vehicle) setEntryFuelType(vehicle.fuelType);
            setFormErrors({});
            fetchEntries();
        } catch (error) {
            if (!navigator.onLine || (error instanceof TypeError && error.message.includes('fetch'))) {
                try {
                    await saveOfflineEntry({
                        vehicleId,
                        date,
                        odometer: parseFloat(odometer),
                        liters: parseFloat(liters),
                        pricePerLiter: parseFloat(pricePerLiter),
                        fullTank,
                        fuelType: entryFuelType,
                    });
                    toast.success("Dane zapisane offline. Zostaną zsynchronizowane po połączeniu z siecią.");
                    setOdometer("");
                    setLiters("");
                    setPricePerLiter("");
                    setFormErrors({});
                } catch (idbError) {
                    toast.error("Błąd zapisu offline.");
                }
            } else {
                toast.error("Błąd połączenia z serwerem.");
            }
        } finally {
            setSubmitting(false);
        }
    };

    const searchAddress = async (query: string, pointIndex: number) => {
        if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
        if (query.length < 3) {
            updatePoint(pointIndex, { suggestions: [] });
            return;
        }

        searchTimeoutRef.current = setTimeout(async () => {
            try {
                const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
                const data = await res.json();
                updatePoint(pointIndex, { suggestions: data });
                setActiveSuggestionIndex(pointIndex);
            } catch {
            }
        }, 300);
    };

    const updatePoint = (index: number, updates: Partial<TripPoint>) => {
        setTripPoints((prev) => {
            const copy = [...prev];
            copy[index] = { ...copy[index], ...updates };
            return copy;
        });
    };

    const selectAddress = (result: GeoResult, pointIndex: number) => {
        updatePoint(pointIndex, {
            address: result.displayName,
            selected: result,
            suggestions: [],
        });
        setActiveSuggestionIndex(null);
        setRouteInfo(null);
    };

    const addWaypoint = () => {
        setTripPoints((prev) => {
            const copy = [...prev];
            copy.splice(copy.length - 1, 0, { address: "", selected: null, suggestions: [] });
            return copy;
        });
        setRouteInfo(null);
    };

    const removeWaypoint = (index: number) => {
        setTripPoints((prev) => {
            const copy = [...prev];
            copy.splice(index, 1);
            return copy;
        });
        setRouteInfo(null);
    };

    const movePoint = (index: number, direction: 'up' | 'down') => {
        setTripPoints((prev) => {
            const copy = [...prev];
            if (direction === 'up' && index > 0) {
                [copy[index - 1], copy[index]] = [copy[index], copy[index - 1]];
            } else if (direction === 'down' && index < copy.length - 1) {
                [copy[index], copy[index + 1]] = [copy[index + 1], copy[index]];
            }
            return copy;
        });
        setRouteInfo(null);
    };

    const calculateRoute = useCallback(async () => {
        const allSelected = tripPoints.every((p) => p.selected !== null);
        if (!allSelected || tripPoints.length < 2) return;

        setCalculatingRoute(true);
        setRouteInfo(null);
        try {
            const pointsStr = tripPoints
                .map((p) => `${p.selected!.lat},${p.selected!.lng}`)
                .join(";");
            const res = await fetch(`/api/route-calc?points=${pointsStr}`);
            const data = await res.json();
            if (!res.ok) {
                toast.error(data.error || "Nie udało się obliczyć trasy.");
                return;
            }
            setRouteInfo(data);
        } catch {
            toast.error("Błąd połączenia z serwerem.");
        } finally {
            setCalculatingRoute(false);
        }
    }, [tripPoints]);

    useEffect(() => {
        const allSelected = tripPoints.every((p) => p.selected !== null);
        if (allSelected && tripPoints.length >= 2) {
            calculateRoute();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tripPoints.map((p) => p.selected).join(",")]);

    const handleSubmitTrip = async (e: React.FormEvent) => {
        e.preventDefault();
        const errors: Record<string, string> = {};
        if (!tripDate) errors.tripDate = "Data jest wymagana.";
        tripPoints.forEach((p, i) => {
            if (!p.selected) {
                if (i === 0) errors.point0 = "Wybierz adres startowy z sugestii.";
                else if (i === tripPoints.length - 1) errors[`point${i}`] = "Wybierz adres docelowy z sugestii.";
                else errors[`point${i}`] = "Wybierz adres przystanku z sugestii.";
            }
        });
        if (!routeInfo) errors.route = "Oblicz trasę przed dodaniem podróży.";
        setTripFormErrors(errors);
        if (Object.keys(errors).length > 0) return;

        const startPoint = tripPoints[0];
        const endPoint = tripPoints[tripPoints.length - 1];
        const waypointsList = tripPoints.slice(1, -1);

        setSubmittingTrip(true);
        try {
            const res = await fetch("/api/trips", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    vehicleId,
                    date: tripDate,
                    startAddress: startPoint.address,
                    endAddress: endPoint.address,
                    startCoords: { lat: startPoint.selected!.lat, lng: startPoint.selected!.lng },
                    endCoords: { lat: endPoint.selected!.lat, lng: endPoint.selected!.lng },
                    waypoints: waypointsList.map((wp) => ({
                        address: wp.address,
                        coords: { lat: wp.selected!.lat, lng: wp.selected!.lng },
                    })),
                    distanceKm: routeInfo!.distanceKm,
                    durationMin: routeInfo!.durationMin,
                    routeGeometry: routeInfo!.geometry,
                }),
            });

            if (!res.ok) {
                const data = await res.json();
                toast.error(data.error || "Błąd podczas dodawania podróży.");
                return;
            }

            toast.success("Podróż została dodana!");
            setTripPoints([
                { address: "", selected: null, suggestions: [] },
                { address: "", selected: null, suggestions: [] },
            ]);
            setRouteInfo(null);
            setTripFormErrors({});
            fetchTrips();
        } catch {
            toast.error("Błąd połączenia z serwerem.");
        } finally {
            setSubmittingTrip(false);
        }
    };

    const openDeleteTripDialog = (trip: Trip) => {
        setTripToDelete(trip);
        setDeleteTripDialogOpen(true);
    };

    const handleDeleteTrip = async () => {
        if (!tripToDelete) return;
        setDeletingTrip(true);
        try {
            const res = await fetch(`/api/trips/${tripToDelete.id}`, { method: "DELETE" });
            if (!res.ok) {
                toast.error("Nie udało się usunąć podróży.");
                return;
            }
            toast.success("Podróż została usunięta.");
            setDeleteTripDialogOpen(false);
            setTripToDelete(null);
            fetchTrips();
        } catch {
            toast.error("Błąd połączenia z serwerem.");
        } finally {
            setDeletingTrip(false);
        }
    };

    const openEditEntryDialog = (entry: FuelEntry) => {
        setEntryToEdit(entry);
        setEditEntryData({
            date: entry.date,
            odometer: String(entry.odometer),
            liters: String(entry.liters),
            pricePerLiter: String(entry.pricePerLiter),
            fullTank: entry.fullTank,
            fuelType: entry.fuelType,
        });
        setEditEntryDialogOpen(true);
    };

    const handleEditEntry = async () => {
        if (!entryToEdit) return;
        setEditingEntry(true);
        try {
            const res = await fetch(`/api/fuel-entries/${entryToEdit.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(editEntryData),
            });
            if (!res.ok) { toast.error("Nie udało się edytować wpisu."); return; }
            toast.success("Wpis zaktualizowany!");
            setEditEntryDialogOpen(false);
            fetchEntries();
        } catch { toast.error("Błąd połączenia."); }
        finally { setEditingEntry(false); }
    };

    const openDeleteEntryDialog = (entry: FuelEntry) => {
        setEntryToDelete(entry);
        setDeleteEntryDialogOpen(true);
    };

    const handleDeleteEntry = async () => {
        if (!entryToDelete) return;
        setDeletingEntry(true);
        try {
            const res = await fetch(`/api/fuel-entries/${entryToDelete.id}`, { method: "DELETE" });
            if (!res.ok) { toast.error("Nie udało się usunąć wpisu."); return; }
            toast.success("Wpis usunięty.");
            setDeleteEntryDialogOpen(false);
            fetchEntries();
        } catch { toast.error("Błąd połączenia."); }
        finally { setDeletingEntry(false); }
    };

    const handleAddReminder = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!reminderTitle) { toast.error("Tytuł jest wymagany."); return; }
        if (reminderTrigger === "date" && !reminderDueDate) { toast.error("Wybierz datę terminu."); return; }
        if (reminderTrigger === "mileage" && (!reminderMileage || parseFloat(reminderMileage) <= 0)) {
            toast.error("Podaj docelowy przebieg w km."); return;
        }
        setSubmittingReminder(true);
        try {
            const body: Record<string, unknown> = {
                vehicleId,
                type: reminderType,
                title: reminderTitle,
                triggerType: reminderTrigger,
            };
            if (reminderTrigger === "date") {
                body.dueDate = reminderDueDate;
            } else {
                body.mileageTarget = parseFloat(reminderMileage);
            }
            const res = await fetch("/api/reminders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            if (!res.ok) { toast.error("Nie udało się dodać przypomnienia."); return; }
            toast.success("Przypomnienie dodane!");
            setReminderTitle("");
            setReminderDueDate("");
            setReminderMileage("");
            fetchReminders();
        } catch { toast.error("Błąd połączenia."); }
        finally { setSubmittingReminder(false); }
    };

    const handleToggleReminder = async (reminder: Reminder) => {
        try {
            await fetch(`/api/reminders/${reminder.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ done: !reminder.done }),
            });
            fetchReminders();
        } catch { toast.error("Błąd."); }
    };

    const handleDeleteReminder = async (id: string) => {
        try {
            await fetch(`/api/reminders/${id}`, { method: "DELETE" });
            fetchReminders();
        } catch { toast.error("Błąd."); }
    };

    const handleSaveFavoriteRoute = async () => {
        if (!favoriteName.trim()) { toast.error("Nazwa jest wymagana."); return; }
        const allSelected = tripPoints.every(p => p.selected);
        if (!allSelected || tripPoints.length < 2) { toast.error("Wszystkie punkty muszą być wybrane."); return; }
        try {
            const res = await fetch("/api/favorite-routes", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    vehicleId,
                    name: favoriteName,
                    points: tripPoints.map(p => ({ address: p.address, coords: { lat: p.selected!.lat, lng: p.selected!.lng } })),
                }),
            });
            if (!res.ok) { toast.error("Nie udało się zapisać trasy."); return; }
            toast.success("Trasa zapisana!");
            setSaveFavoriteDialogOpen(false);
            setFavoriteName("");
            fetchFavoriteRoutes();
        } catch { toast.error("Błąd."); }
    };

    const loadFavoriteRoute = (route: FavoriteRoute) => {
        setTripPoints(route.points.map(p => ({
            address: p.address,
            selected: { displayName: p.address, lat: p.coords.lat, lng: p.coords.lng },
            suggestions: [],
        })));
        setRouteInfo(null);
        toast.success(`Załadowano trasę: ${route.name}`);
    };

    const handleDeleteFavoriteRoute = async (id: string) => {
        try {
            await fetch(`/api/favorite-routes/${id}`, { method: "DELETE" });
            fetchFavoriteRoutes();
        } catch { toast.error("Błąd."); }
    };

    const autoFillPrice = () => {
        if (!fuelPrices || !vehicle) return;
        const fuelKey = entryFuelType === "benzyna" ? "benzyna95" : entryFuelType === "diesel" ? "diesel" : "lpg";
        const price = fuelPrices[fuelKey];
        if (price) {
            setPricePerLiter(price.toFixed(2));
            toast.success(`Ustawiono średnią cenę: ${price.toFixed(2)} zł/l`);
        }
    };

    const formatDuration = (min: number) => {
        const h = Math.floor(min / 60);
        const m = min % 60;
        return h > 0 ? `${h}h ${m}min` : `${m}min`;
    };

    const getPointLabel = (index: number, total: number): string => {
        if (index === 0) return "Skąd";
        if (index === total - 1) return "Dokąd";
        return `Przystanek ${index}`;
    };

    const getPointIcon = (index: number, total: number): string => {
        if (index === 0) return "🟢";
        if (index === total - 1) return "🔴";
        return "🔵";
    };

    const getReminderColor = (reminder: Reminder) => {
        if (reminder.done) return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
        if (reminder.triggerType === "mileage") {
            const latestOdo = entries.length > 0 ? Math.max(...entries.map(e => e.odometer)) : 0;
            const target = reminder.mileageTarget ?? 0;
            const remaining = target - latestOdo;
            if (remaining <= 0) return "bg-red-500/10 text-red-400 border-red-500/20";
            if (remaining <= 2000) return "bg-amber-500/10 text-amber-400 border-amber-500/20";
            return "bg-blue-500/10 text-blue-400 border-blue-500/20";
        }
        if (!reminder.dueDate) return "bg-blue-500/10 text-blue-400 border-blue-500/20";
        const days = Math.ceil((new Date(reminder.dueDate).getTime() - Date.now()) / 86400000);
        if (days < 0) return "bg-red-500/10 text-red-400 border-red-500/20";
        if (days <= 14) return "bg-amber-500/10 text-amber-400 border-amber-500/20";
        return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    };

    const REMINDER_TYPE_LABELS: Record<string, string> = {
        "przegląd": "🔧 Przegląd",
        "wymiana_oleju": "🛢️ Wymiana oleju",
        "ubezpieczenie": "🛡️ Ubezpieczenie",
        "rejestracja": "📋 Rejestracja",
        "inne": "📝 Inne",
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent" />
            </div>
        );
    }

    if (!vehicle) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-center">
                <span className="text-5xl mb-4">🚫</span>
                <h2 className="text-xl font-semibold">Pojazd nie znaleziony</h2>
                <p className="text-muted-foreground mt-2">Ten pojazd nie istnieje lub został usunięty.</p>
                <Link href="/">
                    <Button variant="outline" className="mt-4">← Wróć do garażu</Button>
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3">
                <Link href="/">
                    <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></svg>
                    </Button>
                </Link>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">{vehicle.brand} {vehicle.model}</h1>
                    <p className="text-sm text-muted-foreground">Tankowania i podróże</p>
                </div>
            </div>

            <Tabs defaultValue="fuel" className="space-y-4">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="fuel" className="gap-1.5">⛽ Tankowania</TabsTrigger>
                    <TabsTrigger value="trips" className="gap-1.5">🗺️ Podróże</TabsTrigger>
                    <TabsTrigger value="reminders" className="gap-1.5">🔔 Przypomnienia</TabsTrigger>
                </TabsList>

                <TabsContent value="fuel" className="space-y-6">
                    <Card className="border-emerald-500/20">
                        <CardHeader className="pb-4">
                            <CardTitle className="text-base flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span>⛽</span> Nowe tankowanie
                                </div>
                                {isOffline && (
                                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500 flex items-center gap-1">
                                        <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse border border-amber-500/50" />
                                        Tryb Offline
                                    </span>
                                )}
                                {isSyncing && (
                                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 flex items-center gap-1">
                                        <svg className="animate-spin w-3 h-3 text-blue-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Synchronizacja...
                                    </span>
                                )}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label htmlFor="date">Data</Label>
                                        <Input id="date" type="date" value={date}
                                            onChange={(e) => { setDate(e.target.value); setFormErrors((p) => ({ ...p, date: "" })); }} />
                                        {formErrors.date && <p className="text-sm text-destructive">{formErrors.date}</p>}
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="odometer">Stan licznika (km)</Label>
                                        <Input id="odometer" type="number" step="1" min="0" placeholder="np. 52340" value={odometer}
                                            onChange={(e) => { setOdometer(e.target.value); setFormErrors((p) => ({ ...p, odometer: "" })); }} />
                                        {formErrors.odometer && <p className="text-sm text-destructive">{formErrors.odometer}</p>}
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="liters">Ilość litrów</Label>
                                        <Input id="liters" type="number" step="0.01" min="0" placeholder="np. 42.50" value={liters}
                                            onChange={(e) => { setLiters(e.target.value); setFormErrors((p) => ({ ...p, liters: "" })); }} />
                                        {formErrors.liters && <p className="text-sm text-destructive">{formErrors.liters}</p>}
                                    </div>
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="pricePerLiter">Cena za litr (zł)</Label>
                                            {fuelPrices && (
                                                <button type="button" onClick={autoFillPrice}
                                                    className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors">
                                                    📊 Średnia: {(() => { const k = entryFuelType === "benzyna" ? "benzyna95" : entryFuelType; return fuelPrices[k as keyof FuelPrices]?.toFixed(2) || "—"; })()} zł
                                                </button>
                                            )}
                                        </div>
                                        <Input id="pricePerLiter" type="number" step="0.01" min="0" placeholder="np. 6.29" value={pricePerLiter}
                                            onChange={(e) => { setPricePerLiter(e.target.value); setFormErrors((p) => ({ ...p, pricePerLiter: "" })); }} />
                                        {formErrors.pricePerLiter && <p className="text-sm text-destructive">{formErrors.pricePerLiter}</p>}
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
                                    <Checkbox id="fullTank" checked={fullTank} onCheckedChange={(checked) => setFullTank(checked)} />
                                    <div>
                                        <Label htmlFor="fullTank" className="cursor-pointer font-medium">Tankowanie do pełna</Label>
                                        <p className="text-xs text-muted-foreground mt-0.5">Zaznacz, jeśli zbiornik został zatankowany do pełna — umożliwi to dokładne obliczenie spalania.</p>
                                    </div>
                                </div>

                                {isDualFuel && (
                                    <div className="space-y-2">
                                        <Label>Rodzaj paliwa (to tankowanie)</Label>
                                        <Select value={entryFuelType} onValueChange={(v) => setEntryFuelType(v as FuelType)}>
                                            <SelectTrigger><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="lpg">🟢 LPG</SelectItem>
                                                <SelectItem value="benzyna">⛽ Benzyna</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                )}

                                <div className="space-y-4">
                                    <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                                        <span className="text-sm text-muted-foreground">Kwota całkowita:</span>
                                        <span className="text-lg font-bold text-emerald-400">{totalCost} zł</span>
                                    </div>

                                    <OcrScanner onScanComplete={(result) => {
                                        if (result.liters) setLiters(result.liters.toString());
                                        if (result.totalCost && result.liters && result.liters > 0) {
                                            const price = result.totalCost / result.liters;
                                            setPricePerLiter(price.toFixed(2));
                                        }
                                        setFormErrors({});
                                    }} />

                                    <Button type="submit" disabled={submitting}
                                        className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 text-white shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all mt-2">
                                        {submitting ? "Dodawanie..." : "Dodaj tankowanie"}
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>

                    <div className="space-y-3">
                        <h2 className="text-lg font-semibold tracking-tight">Historia tankowań</h2>
                        {entries.length === 0 ? (
                            <Card className="border-dashed">
                                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                                    <span className="text-4xl mb-3">📋</span>
                                    <h3 className="font-semibold">Brak wpisów</h3>
                                    <p className="text-sm text-muted-foreground mt-1">Dodaj pierwsze tankowanie, aby zobaczyć historię.</p>
                                </CardContent>
                            </Card>
                        ) : (
                            <Card>
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Data</TableHead>
                                                <TableHead className="text-right">Przebieg</TableHead>
                                                <TableHead className="text-right">Litry</TableHead>
                                                <TableHead className="text-right">Cena/l</TableHead>
                                                <TableHead className="text-right">Koszt</TableHead>
                                                <TableHead className="text-right">L/100km</TableHead>
                                                <TableHead className="text-center">Pełny</TableHead>
                                                {isDualFuel && <TableHead className="text-center">Paliwo</TableHead>}
                                                <TableHead className="text-center w-16"></TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {entries.map((entry) => (
                                                <TableRow key={entry.id}>
                                                    <TableCell className="font-medium whitespace-nowrap">{new Date(entry.date).toLocaleDateString("pl-PL")}</TableCell>
                                                    <TableCell className="text-right tabular-nums">{entry.odometer.toLocaleString("pl-PL")} km</TableCell>
                                                    <TableCell className="text-right tabular-nums">{entry.liters.toFixed(2)} l</TableCell>
                                                    <TableCell className="text-right tabular-nums">{entry.pricePerLiter.toFixed(2)} zł</TableCell>
                                                    <TableCell className="text-right tabular-nums font-medium">{entry.totalCost.toFixed(2)} zł</TableCell>
                                                    <TableCell className="text-right">
                                                        {entry.consumption !== null ? (
                                                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${entry.consumption <= 6 ? "bg-emerald-500/10 text-emerald-400"
                                                                : entry.consumption <= 9 ? "bg-yellow-500/10 text-yellow-400"
                                                                    : "bg-red-500/10 text-red-400"
                                                                }`}>{entry.consumption.toFixed(2)}</span>
                                                        ) : (
                                                            <span className="text-muted-foreground">—</span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-center">
                                                        {entry.fullTank ? (
                                                            <span className="inline-flex items-center rounded-full bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 text-xs font-semibold">✓</span>
                                                        ) : (
                                                            <span className="text-muted-foreground text-xs">✗</span>
                                                        )}
                                                    </TableCell>
                                                    {isDualFuel && (
                                                        <TableCell className="text-center">
                                                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${FUEL_BADGE_COLORS[entry.fuelType] || "bg-muted text-muted-foreground"}`}>
                                                                {FUEL_LABELS[entry.fuelType] || entry.fuelType}
                                                            </span>
                                                        </TableCell>
                                                    )}
                                                    <TableCell className="text-center">
                                                        <div className="flex items-center justify-center gap-1">
                                                            <button type="button" onClick={() => openEditEntryDialog(entry)}
                                                                className="rounded p-1 text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors">
                                                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></svg>
                                                            </button>
                                                            <button type="button" onClick={() => openDeleteEntryDialog(entry)}
                                                                className="rounded p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                                                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
                                                            </button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            </Card>
                        )}
                    </div>
                </TabsContent>

                <TabsContent value="trips" className="space-y-6">
                    <Card className="border-blue-500/20">
                        <CardHeader className="pb-4">
                            <CardTitle className="text-base flex items-center gap-2">
                                <span>🗺️</span> Nowa podróż
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmitTrip} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="tripDate">Data</Label>
                                    <Input id="tripDate" type="date" value={tripDate}
                                        onChange={(e) => setTripDate(e.target.value)} />
                                    {tripFormErrors.tripDate && <p className="text-sm text-destructive">{tripFormErrors.tripDate}</p>}
                                </div>

                                {favoriteRoutes.length > 0 && (
                                    <div className="space-y-2">
                                        <Label className="text-sm">⭐ Ulubione trasy</Label>
                                        <div className="flex flex-wrap gap-2">
                                            {favoriteRoutes.map((route) => (
                                                <div key={route.id} className="group flex items-center gap-1">
                                                    <button type="button" onClick={() => loadFavoriteRoute(route)}
                                                        className="rounded-full px-3 py-1 text-xs bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors">
                                                        {route.name}
                                                    </button>
                                                    <button type="button" onClick={() => handleDeleteFavoriteRoute(route.id)}
                                                        className="rounded-full p-0.5 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all">
                                                        <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="space-y-1">
                                    <Label className="text-sm">Trasa</Label>
                                    <div className="relative rounded-lg border border-border bg-background">
                                        <div className="absolute left-[19px] top-[28px] bottom-[28px] w-[2px] bg-border z-0" />

                                        {tripPoints.map((point, index) => (
                                            <div key={index} className={`relative ${activeSuggestionIndex === index ? "z-20" : "z-10"}`}>
                                                <div className="flex items-center gap-2 px-3 py-2">
                                                    <span className="flex-shrink-0 text-sm w-5 text-center">
                                                        {getPointIcon(index, tripPoints.length)}
                                                    </span>

                                                    <div className="flex-1 relative">
                                                        <Input
                                                            placeholder={getPointLabel(index, tripPoints.length)}
                                                            value={point.address}
                                                            onChange={(e) => {
                                                                updatePoint(index, {
                                                                    address: e.target.value,
                                                                    selected: null,
                                                                });
                                                                setRouteInfo(null);
                                                                searchAddress(e.target.value, index);
                                                            }}
                                                            onFocus={() => {
                                                                if (point.suggestions.length > 0) {
                                                                    setActiveSuggestionIndex(index);
                                                                }
                                                            }}
                                                            onBlur={() => {
                                                                setTimeout(() => setActiveSuggestionIndex(null), 200);
                                                            }}
                                                            className="h-9 border-0 bg-transparent shadow-none focus-visible:ring-0 px-0"
                                                        />
                                                        {activeSuggestionIndex === index && point.suggestions.length > 0 && (
                                                            <div className="absolute z-50 w-full mt-1 bg-popover border border-border rounded-lg shadow-xl max-h-48 overflow-y-auto">
                                                                {point.suggestions.map((s, si) => (
                                                                    <button key={si} type="button"
                                                                        onMouseDown={(e) => {
                                                                            e.preventDefault();
                                                                            selectAddress(s, index);
                                                                        }}
                                                                        className="w-full text-left px-3 py-2 text-sm hover:bg-accent transition-colors first:rounded-t-lg last:rounded-b-lg truncate">
                                                                        📍 {s.displayName}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="flex flex-col gap-0.5 ml-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => movePoint(index, 'up')}
                                                            disabled={index === 0}
                                                            className="flex items-center justify-center p-0.5 rounded text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
                                                            title="Przesuń w górę"
                                                        >
                                                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6" /></svg>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => movePoint(index, 'down')}
                                                            disabled={index === tripPoints.length - 1}
                                                            className="flex items-center justify-center p-0.5 rounded text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
                                                            title="Przesuń w dół"
                                                        >
                                                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                                                        </button>
                                                    </div>

                                                    {index > 0 && index < tripPoints.length - 1 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => removeWaypoint(index)}
                                                            className="flex-shrink-0 rounded-md p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                                                            title="Usuń przystanek"
                                                        >
                                                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                                                        </button>
                                                    )}

                                                    {point.selected && (
                                                        <span className="flex-shrink-0 text-emerald-400 text-xs">✓</span>
                                                    )}
                                                </div>

                                                {index < tripPoints.length - 1 && (
                                                    <div className="mx-3 border-b border-border/50" />
                                                )}

                                                {tripFormErrors[`point${index}`] && (
                                                    <p className="text-sm text-destructive px-10 pb-1">{tripFormErrors[`point${index}`]}</p>
                                                )}
                                            </div>
                                        ))}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={addWaypoint}
                                        className="flex items-center gap-2 w-full px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent/50 rounded-lg transition-colors"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M8 12h8" /><path d="M12 8v8" /></svg>
                                        Dodaj przystanek
                                    </button>

                                    {routeInfo && tripPoints.every(p => p.selected) && (
                                        <button type="button" onClick={() => setSaveFavoriteDialogOpen(true)}
                                            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-lg transition-colors">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
                                            Zapisz jako ulubioną trasę
                                        </button>
                                    )}
                                </div>

                                {calculatingRoute && (
                                    <div className="flex items-center gap-2 rounded-lg bg-muted/50 p-3">
                                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-400 border-t-transparent" />
                                        <span className="text-sm text-muted-foreground">Obliczanie trasy...</span>
                                    </div>
                                )}

                                {routeInfo && (
                                    <div className="space-y-3">
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="rounded-lg bg-muted/50 p-3 text-center">
                                                <p className="text-xs text-muted-foreground">Dystans</p>
                                                <p className="text-lg font-bold text-blue-400">{routeInfo.distanceKm} km</p>
                                            </div>
                                            <div className="rounded-lg bg-muted/50 p-3 text-center">
                                                <p className="text-xs text-muted-foreground">Czas jazdy</p>
                                                <p className="text-lg font-bold text-blue-400">{formatDuration(routeInfo.durationMin)}</p>
                                            </div>
                                        </div>
                                        {tripPoints[0].selected && tripPoints[tripPoints.length - 1].selected && (
                                            <TripMap
                                                startCoords={tripPoints[0].selected!}
                                                endCoords={tripPoints[tripPoints.length - 1].selected!}
                                                waypoints={tripPoints.slice(1, -1).filter((p) => p.selected).map((p) => p.selected!)}
                                                routeGeometry={routeInfo.geometry}
                                                height="200px"
                                            />
                                        )}
                                    </div>
                                )}

                                {tripFormErrors.route && <p className="text-sm text-destructive">{tripFormErrors.route}</p>}

                                <Button type="submit" disabled={submittingTrip || !routeInfo}
                                    className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transition-all">
                                    {submittingTrip ? "Dodawanie..." : "Dodaj podróż"}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    <div className="space-y-3">
                        <h2 className="text-lg font-semibold tracking-tight">Historia podróży</h2>
                        {trips.length === 0 ? (
                            <Card className="border-dashed">
                                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                                    <span className="text-4xl mb-3">🗺️</span>
                                    <h3 className="font-semibold">Brak podróży</h3>
                                    <p className="text-sm text-muted-foreground mt-1">Dodaj pierwszą podróż, aby zobaczyć historię.</p>
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="space-y-3">
                                {trips.map((trip) => (
                                    <Card key={trip.id} className="group overflow-hidden transition-all hover:border-blue-500/30">
                                        <CardContent className="p-4 space-y-3">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-xs text-muted-foreground">
                                                        {new Date(trip.date).toLocaleDateString("pl-PL")}
                                                    </p>
                                                    <div className="mt-1 space-y-1">
                                                        <div className="flex items-center gap-2 text-sm">
                                                            <span className="flex-shrink-0 w-2 h-2 rounded-full bg-emerald-400" />
                                                            <span className="truncate">{trip.startAddress.split(",").slice(0, 2).join(",")}</span>
                                                        </div>
                                                        {trip.waypoints && trip.waypoints.length > 0 && trip.waypoints.map((wp, i) => (
                                                            <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                                                                <span className="flex-shrink-0 w-2 h-2 rounded-full bg-blue-400" />
                                                                <span className="truncate">{wp.address.split(",").slice(0, 2).join(",")}</span>
                                                            </div>
                                                        ))}
                                                        <div className="flex items-center gap-2 text-sm">
                                                            <span className="flex-shrink-0 w-2 h-2 rounded-full bg-red-400" />
                                                            <span className="truncate">{trip.endAddress.split(",").slice(0, 2).join(",")}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <button type="button" onClick={() => openDeleteTripDialog(trip)}
                                                    className="z-10 rounded-md p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
                                                </button>
                                            </div>

                                            <div className="grid grid-cols-3 gap-2">
                                                <div className="rounded-md bg-muted/50 px-2 py-1.5 text-center">
                                                    <p className="text-[10px] text-muted-foreground">Dystans</p>
                                                    <p className="text-sm font-semibold text-blue-400">{trip.distanceKm} km</p>
                                                </div>
                                                <div className="rounded-md bg-muted/50 px-2 py-1.5 text-center">
                                                    <p className="text-[10px] text-muted-foreground">Czas</p>
                                                    <p className="text-sm font-semibold">{formatDuration(trip.durationMin)}</p>
                                                </div>
                                                <div className="rounded-md bg-muted/50 px-2 py-1.5 text-center">
                                                    <p className="text-[10px] text-muted-foreground">Koszt paliwa</p>
                                                    <p className="text-sm font-semibold text-emerald-400">
                                                        {trip.estimatedFuelCost !== null ? `${trip.estimatedFuelCost.toFixed(2)} zł` : "—"}
                                                    </p>
                                                </div>
                                            </div>

                                            <button type="button"
                                                onClick={() => setExpandedTrip(expandedTrip === trip.id ? null : trip.id)}
                                                className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1 py-1">
                                                {expandedTrip === trip.id ? "Ukryj mapę ▲" : "Pokaż mapę ▼"}
                                            </button>

                                            {expandedTrip === trip.id && (
                                                <TripMap
                                                    startCoords={trip.startCoords}
                                                    endCoords={trip.endCoords}
                                                    waypoints={trip.waypoints?.map((wp) => wp.coords)}
                                                    routeGeometry={trip.routeGeometry}
                                                    height="200px"
                                                />
                                            )}
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>
                </TabsContent>

                <TabsContent value="reminders" className="space-y-6">

                    {notifPermission !== "granted" && (
                        <Card className="border-blue-500/30 bg-blue-500/5">
                            <CardContent className="p-4 flex items-center gap-3">
                                <span className="text-2xl">🔔</span>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium">Włącz powiadomienia push</p>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        {notifPermission === "denied"
                                            ? "Powiadomienia są zablokowane — odblokuj je w ustawieniach przeglądarki."
                                            : "Otrzymuj alerty o terminach i przebiegu nawet gdy aplikacja jest w tle."}
                                    </p>
                                </div>
                                {notifPermission !== "denied" && (
                                    <Button size="sm" variant="outline" className="shrink-0 border-blue-500/50 text-blue-400"
                                        onClick={async () => {
                                            const perm = await requestNotificationPermission();
                                            setNotifPermission(perm);
                                            if (perm === "granted") toast.success("Powiadomienia włączone!");
                                            else toast.error("Nie udało się włączyć powiadomień.");
                                        }}>
                                        Włącz
                                    </Button>
                                )}
                            </CardContent>
                        </Card>
                    )}
                    {notifPermission === "granted" && (
                        <div className="flex items-center gap-2 text-xs text-emerald-400 px-1">
                            <span>✅</span> Powiadomienia push są włączone
                        </div>
                    )}

                    <Card className="border-amber-500/20">
                        <CardHeader className="pb-4">
                            <CardTitle className="text-base flex items-center gap-2">
                                <span>🔔</span> Nowe przypomnienie
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleAddReminder} className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Typ terminu</Label>
                                    <div className="flex rounded-lg border border-border overflow-hidden">
                                        <button type="button"
                                            className={`flex-1 py-2 text-sm font-medium transition-colors ${reminderTrigger === "date" ? "bg-amber-500 text-white" : "hover:bg-muted/50"}`}
                                            onClick={() => setReminderTrigger("date")}>
                                            📅 Data
                                        </button>
                                        <button type="button"
                                            className={`flex-1 py-2 text-sm font-medium transition-colors ${reminderTrigger === "mileage" ? "bg-amber-500 text-white" : "hover:bg-muted/50"}`}
                                            onClick={() => setReminderTrigger("mileage")}>
                                            🛣️ Przebieg (km)
                                        </button>
                                    </div>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label>Tytuł</Label>
                                        <Input placeholder="np. Wymiana oleju" value={reminderTitle}
                                            onChange={(e) => setReminderTitle(e.target.value)} />
                                    </div>

                                    {reminderTrigger === "date" ? (
                                        <div className="space-y-2">
                                            <Label>Termin (data)</Label>
                                            <Input type="date" value={reminderDueDate}
                                                onChange={(e) => setReminderDueDate(e.target.value)} />
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            <Label>Docelowy przebieg (km)</Label>
                                            <Input
                                                type="number" step="1" min="1"
                                                placeholder="np. 150000"
                                                value={reminderMileage}
                                                onChange={(e) => setReminderMileage(e.target.value)} />
                                            {entries.length > 0 && (() => {
                                                const latestOdo = Math.max(...entries.map(e => e.odometer));
                                                const presets = [5000, 10000, 20000, 30000];
                                                return (
                                                    <div className="flex flex-wrap gap-1 mt-1">
                                                        <span className="text-xs text-muted-foreground self-center">+km:</span>
                                                        {presets.map(p => (
                                                            <button key={p} type="button"
                                                                className="text-xs px-2 py-0.5 rounded border border-amber-500/40 text-amber-400 hover:bg-amber-500/10 transition-colors"
                                                                onClick={() => setReminderMileage(String(latestOdo + p))}>
                                                                +{(p / 1000).toFixed(0)}k
                                                            </button>
                                                        ))}
                                                        <span className="text-xs text-muted-foreground self-center ml-1">
                                                            (teraz: {latestOdo.toLocaleString("pl-PL")} km)
                                                        </span>
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label>Kategoria</Label>
                                    <Select value={reminderType} onValueChange={setReminderType}>
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="przegląd">🔧 Przegląd</SelectItem>
                                            <SelectItem value="wymiana_oleju">🛢️ Wymiana oleju</SelectItem>
                                            <SelectItem value="ubezpieczenie">🛡️ Ubezpieczenie</SelectItem>
                                            <SelectItem value="rejestracja">📋 Rejestracja</SelectItem>
                                            <SelectItem value="inne">📝 Inne</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <Button type="submit" disabled={submittingReminder}
                                    className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg">
                                    {submittingReminder ? "Dodawanie..." : "Dodaj przypomnienie"}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    <div className="space-y-3">
                        <h2 className="text-lg font-semibold tracking-tight">Przypomnienia</h2>
                        {reminders.length === 0 ? (
                            <Card className="border-dashed">
                                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                                    <span className="text-4xl mb-3">🔔</span>
                                    <h3 className="font-semibold">Brak przypomnień</h3>
                                    <p className="text-sm text-muted-foreground mt-1">Dodaj przypomnienie, aby nie zapomnieć o ważnych terminach.</p>
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="space-y-2">
                                {reminders.map((reminder) => {
                                    const colorClass = getReminderColor(reminder);
                                    const isMileage = reminder.triggerType === "mileage";
                                    const latestOdo = entries.length > 0 ? Math.max(...entries.map(e => e.odometer)) : 0;

                                    let statusText = "";
                                    if (isMileage && reminder.mileageTarget !== undefined) {
                                        const remaining = reminder.mileageTarget - latestOdo;
                                        if (remaining <= 0) statusText = `(${Math.abs(remaining).toLocaleString("pl-PL")} km po terminie!)`;
                                        else statusText = `(zostało ${remaining.toLocaleString("pl-PL")} km)`;
                                    } else if (reminder.dueDate) {
                                        const daysLeft = Math.ceil((new Date(reminder.dueDate).getTime() - Date.now()) / 86400000);
                                        if (daysLeft < 0) statusText = `(${Math.abs(daysLeft)} dni po terminie!)`;
                                        else if (daysLeft === 0) statusText = "(dziś!)";
                                        else statusText = `(za ${daysLeft} dni)`;
                                    }

                                    return (
                                        <Card key={reminder.id} className={`border ${colorClass}`}>
                                            <CardContent className="p-3 flex items-center gap-3">
                                                <button type="button" onClick={() => handleToggleReminder(reminder)}
                                                    className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${reminder.done ? "bg-emerald-500 border-emerald-500 text-white" : "border-current"}`}>
                                                    {reminder.done && <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>}
                                                </button>
                                                <div className="flex-1 min-w-0">
                                                    <p className={`text-sm font-medium ${reminder.done ? "line-through opacity-60" : ""}`}>
                                                        {REMINDER_TYPE_LABELS[reminder.type] || reminder.type} — {reminder.title}
                                                    </p>
                                                    <p className="text-xs mt-0.5 flex items-center gap-1">
                                                        {isMileage ? (
                                                            <>🛣️ {reminder.mileageTarget?.toLocaleString("pl-PL")} km</>
                                                        ) : (
                                                            <>📅 {reminder.dueDate ? new Date(reminder.dueDate).toLocaleDateString("pl-PL") : "—"}</>
                                                        )}
                                                        {!reminder.done && statusText && (
                                                            <span className="ml-1 opacity-80">{statusText}</span>
                                                        )}
                                                    </p>
                                                </div>
                                                <button type="button" onClick={() => handleDeleteReminder(reminder.id)}
                                                    className="flex-shrink-0 rounded p-1 hover:text-destructive hover:bg-destructive/10 transition-colors">
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
                                                </button>
                                            </CardContent>
                                        </Card>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </TabsContent>
            </Tabs>

            <Dialog open={deleteTripDialogOpen} onOpenChange={setDeleteTripDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Usunąć podróż?</DialogTitle>
                        <DialogDescription>Czy na pewno chcesz usunąć tę podróż? Tej operacji nie można cofnąć.</DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="flex gap-2 sm:gap-0">
                        <Button variant="outline" onClick={() => setDeleteTripDialogOpen(false)} disabled={deletingTrip}>Anuluj</Button>
                        <Button variant="destructive" onClick={handleDeleteTrip} disabled={deletingTrip}>
                            {deletingTrip ? "Usuwanie..." : "Usuń podróż"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={editEntryDialogOpen} onOpenChange={setEditEntryDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Edytuj tankowanie</DialogTitle>
                        <DialogDescription>Zmień dane tego wpisu.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="grid gap-4 grid-cols-2">
                            <div className="space-y-1">
                                <Label>Data</Label>
                                <Input type="date" value={editEntryData.date}
                                    onChange={(e) => setEditEntryData(p => ({ ...p, date: e.target.value }))} />
                            </div>
                            <div className="space-y-1">
                                <Label>Przebieg (km)</Label>
                                <Input type="number" value={editEntryData.odometer}
                                    onChange={(e) => setEditEntryData(p => ({ ...p, odometer: e.target.value }))} />
                            </div>
                            <div className="space-y-1">
                                <Label>Litry</Label>
                                <Input type="number" step="0.01" value={editEntryData.liters}
                                    onChange={(e) => setEditEntryData(p => ({ ...p, liters: e.target.value }))} />
                            </div>
                            <div className="space-y-1">
                                <Label>Cena/l (zł)</Label>
                                <Input type="number" step="0.01" value={editEntryData.pricePerLiter}
                                    onChange={(e) => setEditEntryData(p => ({ ...p, pricePerLiter: e.target.value }))} />
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Checkbox checked={editEntryData.fullTank} onCheckedChange={(c) => setEditEntryData(p => ({ ...p, fullTank: c === true }))} />
                            <Label>Do pełna</Label>
                        </div>
                    </div>
                    <DialogFooter className="flex gap-2 sm:gap-0">
                        <Button variant="outline" onClick={() => setEditEntryDialogOpen(false)} disabled={editingEntry}>Anuluj</Button>
                        <Button onClick={handleEditEntry} disabled={editingEntry}
                            className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-white">
                            {editingEntry ? "Zapisywanie..." : "Zapisz zmiany"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={deleteEntryDialogOpen} onOpenChange={setDeleteEntryDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Usunąć tankowanie?</DialogTitle>
                        <DialogDescription>Czy na pewno chcesz usunąć ten wpis? Tej operacji nie można cofnąć.</DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="flex gap-2 sm:gap-0">
                        <Button variant="outline" onClick={() => setDeleteEntryDialogOpen(false)} disabled={deletingEntry}>Anuluj</Button>
                        <Button variant="destructive" onClick={handleDeleteEntry} disabled={deletingEntry}>
                            {deletingEntry ? "Usuwanie..." : "Usuń wpis"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={saveFavoriteDialogOpen} onOpenChange={setSaveFavoriteDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>⭐ Zapisz trasę jako ulubioną</DialogTitle>
                        <DialogDescription>Nadaj nazwę tej trasie, aby szybko ją załadować następnym razem.</DialogDescription>
                    </DialogHeader>
                    <div className="py-2">
                        <Label>Nazwa trasy</Label>
                        <Input className="mt-1" placeholder="np. Dom → Praca" value={favoriteName}
                            onChange={(e) => setFavoriteName(e.target.value)} />
                    </div>
                    <DialogFooter className="flex gap-2 sm:gap-0">
                        <Button variant="outline" onClick={() => setSaveFavoriteDialogOpen(false)}>Anuluj</Button>
                        <Button onClick={handleSaveFavoriteRoute}
                            className="bg-gradient-to-r from-amber-500 to-orange-500 text-white">
                            Zapisz
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
