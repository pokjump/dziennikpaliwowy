"use client";

import { useState } from "react";
import { GlassCard } from "@/components/ios/GlassCard";
import { LargeTitleHeader } from "@/components/ios/NavHeader";
import { Sheet, ActionSheetItem } from "@/components/ios/Sheet";
import { LocationPinIcon, SpinnerIcon } from "@/components/ios/icons";
import { appleMapsUrl, fmtDistance, googleMapsUrl, haversineKm, wazeUrl } from "@/lib/geo";
import type { FuelStation } from "@/lib/types";

type Status = "idle" | "locating" | "loading" | "ready" | "error";

interface StationWithDistance extends FuelStation {
  distanceKm: number;
}

export function StationsScreen() {
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [stations, setStations] = useState<StationWithDistance[]>([]);
  const [selected, setSelected] = useState<StationWithDistance | null>(null);

  const findStations = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("error");
      setErrorMsg("Twoja przeglądarka nie obsługuje lokalizacji.");
      return;
    }

    setStatus("locating");
    setErrorMsg(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setStatus("loading");
        try {
          const res = await fetch(`/api/stations?lat=${latitude}&lon=${longitude}&radius=5000`);
          const data = await res.json();
          if (!res.ok) {
            setStatus("error");
            setErrorMsg(data.error || "Nie udało się pobrać stacji paliw.");
            return;
          }
          const withDistance: StationWithDistance[] = (data as FuelStation[])
            .map((s) => ({ ...s, distanceKm: haversineKm({ lat: latitude, lon: longitude }, { lat: s.lat, lon: s.lon }) }))
            .sort((a, b) => a.distanceKm - b.distanceKm);
          setStations(withDistance);
          setStatus("ready");
        } catch {
          setStatus("error");
          setErrorMsg("Błąd połączenia z serwerem.");
        }
      },
      (error) => {
        setStatus("error");
        setErrorMsg(
          error.code === error.PERMISSION_DENIED
            ? "Odmówiono dostępu do lokalizacji. Włącz go w ustawieniach przeglądarki."
            : "Nie udało się ustalić lokalizacji."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div
      className="absolute inset-0 overflow-y-auto pb-36"
      style={{ paddingTop: "calc(env(safe-area-inset-top) + 12px)", animation: "screenin 0.35s cubic-bezier(0.32,0.72,0,1)" }}
    >
      <LargeTitleHeader title="Stacje paliw" />

      {status === "idle" && (
        <div className="mx-4 mt-6 rounded-[22px] border border-dashed border-white/[0.16] px-6 py-11 text-center">
          <div className="flex justify-center opacity-50">
            <LocationPinIcon color="#8E8E93" size={40} />
          </div>
          <div className="mt-3 text-[17px] font-semibold">Znajdź stacje w pobliżu</div>
          <div className="mt-1 text-[14px] leading-[19px] text-white/60">
            Udostępnij lokalizację, aby zobaczyć
            <br />
            najbliższe stacje paliw.
          </div>
          <div
            onClick={findStations}
            className="mt-[18px] inline-flex cursor-pointer rounded-full bg-[#FF9F0A] px-[22px] py-2.5 text-[15px] font-semibold text-black active:opacity-75"
          >
            Udostępnij lokalizację
          </div>
        </div>
      )}

      {(status === "locating" || status === "loading") && (
        <div className="mt-10 flex flex-col items-center gap-3">
          <SpinnerIcon size={28} />
          <div className="text-[14px] text-white/60">
            {status === "locating" ? "Ustalanie lokalizacji..." : "Szukanie stacji w pobliżu..."}
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="mx-4 mt-6 rounded-[22px] border border-dashed border-[rgba(255,69,58,0.35)] px-6 py-11 text-center">
          <div className="text-[17px] font-semibold text-[#FF453A]">Coś poszło nie tak</div>
          <div className="mt-1 text-[14px] leading-[19px] text-white/60">{errorMsg}</div>
          <div
            onClick={findStations}
            className="mt-[18px] inline-flex cursor-pointer rounded-full bg-[#FF9F0A] px-[22px] py-2.5 text-[15px] font-semibold text-black active:opacity-75"
          >
            Spróbuj ponownie
          </div>
        </div>
      )}

      {status === "ready" && (
        <div className="flex flex-col gap-3 px-4 pt-1">
          {stations.length === 0 ? (
            <div className="mt-6 rounded-[22px] border border-dashed border-white/[0.16] px-6 py-11 text-center">
              <div className="text-[17px] font-semibold">Brak stacji w pobliżu</div>
              <div className="mt-1 text-[14px] text-white/60">Spróbuj zwiększyć zasięg wyszukiwania.</div>
            </div>
          ) : (
            stations.map((station) => (
              <GlassCard
                key={station.id}
                onClick={() => setSelected(station)}
                className="flex items-center gap-3.5 px-4 py-3.5"
              >
                <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-[rgba(255,159,10,0.16)]">
                  <LocationPinIcon />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[16px] font-semibold">{station.name}</div>
                  {station.address && <div className="mt-0.5 truncate text-[13px] text-white/55">{station.address}</div>}
                </div>
                <div className="flex-shrink-0 text-[14px] font-semibold tabular-nums text-[#FF9F0A]">
                  {fmtDistance(station.distanceKm)}
                </div>
              </GlassCard>
            ))
          )}
        </div>
      )}

      <Sheet open={selected !== null} title={selected?.name || ""} onClose={() => setSelected(null)}>
        {selected && (
          <>
            <ActionSheetItem label="Otwórz w Google Maps" onClick={() => window.open(googleMapsUrl(selected.lat, selected.lon), "_blank")} />
            <ActionSheetItem label="Otwórz w Apple Maps" onClick={() => window.open(appleMapsUrl(selected.lat, selected.lon), "_blank")} hasBorder />
            <ActionSheetItem label="Otwórz w Waze" onClick={() => window.open(wazeUrl(selected.lat, selected.lon), "_blank")} hasBorder />
          </>
        )}
      </Sheet>
    </div>
  );
}
