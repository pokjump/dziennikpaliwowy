"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Sheet, FormError } from "@/components/ios/Sheet";
import { GroupedList, InputRow } from "@/components/ios/GroupedList";
import { ArrowDownIcon, ArrowUpIcon, CircleAddIcon, CloseIcon, SpinnerIcon, StarIcon } from "@/components/ios/icons";
import { fmtDur, todayIso } from "@/lib/format";
import type { Coords, FavoriteRoute } from "@/lib/types";

const TripMap = dynamic(() => import("@/components/trip-map"), { ssr: false });

interface GeoResult {
  displayName: string;
  lat: number;
  lng: number;
}

interface TripPointState {
  address: string;
  selected: GeoResult | null;
  suggestions: GeoResult[];
}

export interface TripFormValues {
  date: string;
  startAddress: string;
  endAddress: string;
  startCoords: Coords;
  endCoords: Coords;
  waypoints: { address: string; coords: Coords }[];
  distanceKm: number;
  durationMin: number;
  routeGeometry: string;
}

const emptyPoints = (): TripPointState[] => [
  { address: "", selected: null, suggestions: [] },
  { address: "", selected: null, suggestions: [] },
];

function pointDotColor(index: number, total: number) {
  if (index === 0) return "#30D158";
  if (index === total - 1) return "#FF453A";
  return "#0A84FF";
}

function pointLabel(index: number, total: number) {
  if (index === 0) return "Skąd";
  if (index === total - 1) return "Dokąd";
  return `Przystanek ${index}`;
}

export function TripFormSheet({
  open,
  favoriteRoutes,
  onClose,
  onSubmit,
  onSaveFavorite,
  onDeleteFavorite,
}: {
  open: boolean;
  favoriteRoutes: FavoriteRoute[];
  onClose: () => void;
  onSubmit: (values: TripFormValues) => void;
  onSaveFavorite: (name: string, points: { address: string; coords: Coords }[]) => void;
  onDeleteFavorite: (id: string) => void;
}) {
  const [date, setDate] = useState(todayIso());
  const [points, setPoints] = useState<TripPointState[]>(emptyPoints());
  const [activeSuggestion, setActiveSuggestion] = useState<number | null>(null);
  const [routeInfo, setRouteInfo] = useState<{ distanceKm: number; durationMin: number; geometry: string } | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savingFavorite, setSavingFavorite] = useState(false);
  const [favoriteName, setFavoriteName] = useState("");

  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!open) return;
    setDate(todayIso());
    setPoints(emptyPoints());
    setRouteInfo(null);
    setError(null);
    setSavingFavorite(false);
    setFavoriteName("");
  }, [open]);

  const updatePoint = (index: number, updates: Partial<TripPointState>) => {
    setPoints((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], ...updates };
      return copy;
    });
  };

  const searchAddress = (query: string, index: number) => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (query.length < 3) {
      updatePoint(index, { suggestions: [] });
      return;
    }
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        updatePoint(index, { suggestions: data });
        setActiveSuggestion(index);
      } catch {
      }
    }, 300);
  };

  const selectAddress = (result: GeoResult, index: number) => {
    updatePoint(index, { address: result.displayName, selected: result, suggestions: [] });
    setActiveSuggestion(null);
    setRouteInfo(null);
  };

  const addWaypoint = () => {
    setPoints((prev) => {
      const copy = [...prev];
      copy.splice(copy.length - 1, 0, { address: "", selected: null, suggestions: [] });
      return copy;
    });
    setRouteInfo(null);
  };

  const removeWaypoint = (index: number) => {
    setPoints((prev) => prev.filter((_, i) => i !== index));
    setRouteInfo(null);
  };

  const movePoint = (index: number, direction: "up" | "down") => {
    setPoints((prev) => {
      const copy = [...prev];
      const target = direction === "up" ? index - 1 : index + 1;
      if (target < 0 || target >= copy.length) return prev;
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
    setRouteInfo(null);
  };

  const calculateRoute = useCallback(async () => {
    const allSelected = points.every((p) => p.selected !== null);
    if (!allSelected || points.length < 2) return;
    setCalculating(true);
    setRouteInfo(null);
    try {
      const pointsStr = points.map((p) => `${p.selected!.lat},${p.selected!.lng}`).join(";");
      const res = await fetch(`/api/route-calc?points=${pointsStr}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Nie udało się obliczyć trasy.");
        return;
      }
      setRouteInfo(data);
    } catch {
      setError("Błąd połączenia z serwerem.");
    } finally {
      setCalculating(false);
    }
  }, [points]);

  useEffect(() => {
    const allSelected = points.every((p) => p.selected !== null);
    if (allSelected && points.length >= 2) calculateRoute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points.map((p) => p.selected).join(",")]);

  const loadFavorite = (route: FavoriteRoute) => {
    setPoints(
      route.points.map((p) => ({
        address: p.address,
        selected: { displayName: p.address, lat: p.coords.lat, lng: p.coords.lng },
        suggestions: [],
      }))
    );
    setRouteInfo(null);
    setError(null);
  };

  const handleSaveFavorite = () => {
    if (!favoriteName.trim()) return;
    onSaveFavorite(
      favoriteName.trim(),
      points.map((p) => ({ address: p.address, coords: { lat: p.selected!.lat, lng: p.selected!.lng } }))
    );
    setSavingFavorite(false);
    setFavoriteName("");
  };

  const handleSubmit = () => {
    if (!date) return setError("Data jest wymagana.");
    const allSelected = points.every((p) => p.selected !== null);
    if (!allSelected) return setError("Wybierz adresy z sugestii dla wszystkich punktów.");
    if (!routeInfo) return setError("Oblicz trasę przed dodaniem podróży.");

    const start = points[0];
    const end = points[points.length - 1];
    const waypoints = points.slice(1, -1);

    onSubmit({
      date,
      startAddress: start.address,
      endAddress: end.address,
      startCoords: { lat: start.selected!.lat, lng: start.selected!.lng },
      endCoords: { lat: end.selected!.lat, lng: end.selected!.lng },
      waypoints: waypoints.map((w) => ({ address: w.address, coords: { lat: w.selected!.lat, lng: w.selected!.lng } })),
      distanceKm: routeInfo.distanceKm,
      durationMin: routeInfo.durationMin,
      routeGeometry: routeInfo.geometry,
    });
  };

  const canSaveFavorite = routeInfo != null && points.every((p) => p.selected);

  return (
    <Sheet open={open} title="Nowa podróż" primaryLabel="Dodaj" onPrimary={handleSubmit} onClose={onClose}>
      <GroupedList>
        <InputRow label="Data" value={date} onChange={setDate} type="date" last />
      </GroupedList>

      {favoriteRoutes.length > 0 && (
        <div className="mt-4">
          <div className="px-1.5 pb-1.5 text-[13px] uppercase tracking-[0.3px] text-white/60">Ulubione trasy</div>
          <div className="flex flex-wrap gap-2">
            {favoriteRoutes.map((route) => (
              <div
                key={route.id}
                className="flex items-center gap-1.5 rounded-full bg-[rgba(255,214,10,0.12)] py-1.5 pl-3 pr-2"
              >
                <StarIcon />
                <span onClick={() => loadFavorite(route)} className="cursor-pointer text-[13px] font-semibold text-[#FFD60A]">
                  {route.name}
                </span>
                <div
                  onClick={() => onDeleteFavorite(route.id)}
                  className="flex h-4 w-4 cursor-pointer items-center justify-center rounded-full active:bg-white/10"
                >
                  <CloseIcon />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4">
        <div className="px-1.5 pb-1.5 text-[13px] uppercase tracking-[0.3px] text-white/60">Trasa</div>
        <div className="overflow-hidden rounded-[18px] bg-white/[0.14]">
          {points.map((point, index) => (
            <div key={index} className="relative" style={{ zIndex: activeSuggestion === index ? 20 : 1 }}>
              <div
                className="flex items-center gap-2.5 px-3.5 py-2.5"
                style={{ borderTop: index === 0 ? "none" : "0.5px solid rgba(84,84,88,0.5)" }}
              >
                <span
                  className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                  style={{ background: pointDotColor(index, points.length) }}
                />
                <div className="relative min-w-0 flex-1">
                  <input
                    value={point.address}
                    onChange={(e) => {
                      updatePoint(index, { address: e.target.value, selected: null });
                      setRouteInfo(null);
                      searchAddress(e.target.value, index);
                    }}
                    onFocus={() => {
                      if (point.suggestions.length > 0) setActiveSuggestion(index);
                    }}
                    onBlur={() => setTimeout(() => setActiveSuggestion(null), 200)}
                    placeholder={pointLabel(index, points.length)}
                    className="w-full bg-transparent text-[15px] text-white outline-none placeholder:text-white/35"
                  />
                  {activeSuggestion === index && point.suggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-[26px] z-30 max-h-44 overflow-y-auto rounded-[14px] border-[0.5px] border-white/10 bg-[rgba(44,44,46,0.98)] py-1 shadow-xl">
                      {point.suggestions.map((s, si) => (
                        <div
                          key={si}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            selectAddress(s, index);
                          }}
                          className="truncate px-3.5 py-2 text-[13px] text-white/85 active:bg-white/5"
                        >
                          {s.displayName}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-shrink-0 items-center gap-0.5">
                  {index > 0 && (
                    <div onClick={() => movePoint(index, "up")} className="cursor-pointer rounded-full p-1 active:bg-white/10">
                      <ArrowUpIcon />
                    </div>
                  )}
                  {index < points.length - 1 && (
                    <div onClick={() => movePoint(index, "down")} className="cursor-pointer rounded-full p-1 active:bg-white/10">
                      <ArrowDownIcon />
                    </div>
                  )}
                  {index > 0 && index < points.length - 1 && (
                    <div onClick={() => removeWaypoint(index)} className="cursor-pointer rounded-full p-1 active:bg-white/10">
                      <CloseIcon />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div
          onClick={addWaypoint}
          className="mt-2.5 flex cursor-pointer items-center gap-2 px-1.5 py-1.5 text-[14px] font-medium text-white/60 active:opacity-70"
        >
          <CircleAddIcon />
          Dodaj przystanek
        </div>
      </div>

      {calculating && (
        <div className="mt-3 flex items-center justify-center gap-2.5 rounded-[14px] bg-white/[0.06] py-3 text-[13px] text-white/60">
          <SpinnerIcon color="#0A84FF" />
          Obliczanie trasy...
        </div>
      )}

      {routeInfo && !calculating && (
        <div className="mt-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[14px] bg-white/[0.06] py-3 text-center">
              <div className="text-[12px] text-white/55">Dystans</div>
              <div className="mt-0.5 text-[17px] font-bold tabular-nums text-[#0A84FF]">{routeInfo.distanceKm} km</div>
            </div>
            <div className="rounded-[14px] bg-white/[0.06] py-3 text-center">
              <div className="text-[12px] text-white/55">Czas jazdy</div>
              <div className="mt-0.5 text-[17px] font-bold tabular-nums text-[#0A84FF]">{fmtDur(routeInfo.durationMin)}</div>
            </div>
          </div>

          <div className="mt-3 overflow-hidden rounded-[14px]">
            <TripMap
              startCoords={points[0].selected!}
              endCoords={points[points.length - 1].selected!}
              waypoints={points.slice(1, -1).filter((p) => p.selected).map((p) => p.selected!)}
              routeGeometry={routeInfo.geometry}
              height="180px"
            />
          </div>

          {canSaveFavorite && !savingFavorite && (
            <div
              onClick={() => setSavingFavorite(true)}
              className="mt-2.5 flex cursor-pointer items-center justify-center gap-1.5 py-2 text-[14px] font-semibold text-[#FFD60A] active:opacity-70"
            >
              <StarIcon />
              Zapisz jako ulubioną trasę
            </div>
          )}

          {savingFavorite && (
            <div className="mt-2.5 flex items-center gap-2">
              <input
                value={favoriteName}
                onChange={(e) => setFavoriteName(e.target.value)}
                placeholder="np. Dom → Praca"
                autoFocus
                className="flex-1 rounded-[12px] bg-white/[0.1] px-3.5 py-2.5 text-[14px] text-white outline-none placeholder:text-white/35"
              />
              <div
                onClick={handleSaveFavorite}
                className="cursor-pointer rounded-full bg-[#FFD60A] px-4 py-2.5 text-[13px] font-semibold text-black active:opacity-75"
              >
                Zapisz
              </div>
            </div>
          )}
        </div>
      )}

      <FormError message={error} />
    </Sheet>
  );
}
