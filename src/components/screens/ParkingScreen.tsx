"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { GlassCard } from "@/components/ios/GlassCard";
import { GlassIconButton, LargeTitleHeader } from "@/components/ios/NavHeader";
import { ChevronLeftIcon, ChevronRightIcon, SpinnerIcon } from "@/components/ios/icons";
import { VehicleLogo } from "@/components/VehicleLogo";
import { getTicketInfo, startTicketPayment, type ParkingTicketInfo } from "@/lib/parking";
import type { Vehicle } from "@/lib/types";

type ParkingVehicle = Vehicle & { plateNumber: string; parkingEmail: string };

interface Lookup {
  plate: string;
  ticket?: ParkingTicketInfo;
  error?: string;
}

const isParkingVehicle = (v: Vehicle): v is ParkingVehicle => !!v.plateNumber && !!v.parkingEmail;

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString("pl-PL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "Błąd połączenia z ParkCash.");

export function ParkingScreen({ vehicles }: { vehicles: Vehicle[] | null }) {
  const router = useRouter();
  const payable = (vehicles ?? []).filter(isParkingVehicle);
  const [selectedId, setSelectedId] = useState<string | null>(payable.length === 1 ? payable[0].id : null);
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const selected = payable.find((v) => v.id === selectedId) ?? null;
  const plate = selected?.plateNumber ?? null;
  const current = lookup && lookup.plate === plate ? lookup : null;

  useEffect(() => {
    if (!plate) return;
    let active = true;
    getTicketInfo(plate).then(
      (ticket) => active && setLookup({ plate, ticket }),
      (err) => active && setLookup({ plate, error: errorMessage(err) })
    );
    return () => {
      active = false;
    };
  }, [plate]);

  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => e.persisted && setPaying(false);
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const select = (id: string | null) => {
    setSelectedId(id);
    setPayError(null);
  };

  const pay = async () => {
    if (!selected || paying) return;
    setPaying(true);
    setPayError(null);
    try {
      window.location.assign(await startTicketPayment(selected.plateNumber, selected.parkingEmail));
    } catch (err) {
      setPayError(errorMessage(err));
      setPaying(false);
    }
  };

  const price = current?.ticket?.price;
  const nothingToPay = price !== undefined && !(price > 0);
  const canPay = !!current && !nothingToPay && !paying;

  return (
    <div
      className="absolute inset-0 overflow-y-auto pb-16"
      style={{ paddingTop: "calc(env(safe-area-inset-top) + 12px)", animation: "screenin 0.35s cubic-bezier(0.32,0.72,0,1)" }}
    >
      <div className="px-4">
        <GlassIconButton onClick={() => router.push("/")} size={36}>
          <ChevronLeftIcon />
        </GlassIconButton>
      </div>
      <LargeTitleHeader title="Parking UBB" />

      <div className="flex flex-col gap-3 px-4 pt-1">
        {vehicles === null ? (
          <GlassCard className="px-4 py-4">
            <div className="text-[17px] font-semibold text-[#FF453A]">Nie udało się wczytać pojazdów</div>
            <div className="mt-1 text-[14px] leading-[19px] text-white/60">Spróbuj odświeżyć stronę.</div>
          </GlassCard>
        ) : payable.length === 0 ? (
          <div className="mt-6 rounded-[22px] border border-dashed border-white/[0.16] px-6 py-9 text-center">
            <div className="text-[17px] font-semibold">Brak danych do parkingu</div>
            <div className="mt-1 text-[14px] leading-[19px] text-white/60">
              Dodaj numer rejestracyjny i email w ustawieniach pojazdu:
              <br />
              Garaż → ⋯ → Edytuj pojazd.
            </div>
          </div>
        ) : !selected ? (
          <>
            <div className="px-1.5 text-[13px] uppercase tracking-[0.3px] text-white/60">Wybierz pojazd</div>
            {payable.map((v) => (
              <GlassCard key={v.id} onClick={() => select(v.id)}>
                <div className="flex items-center gap-3.5 px-4 py-3.5">
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-[rgba(255,159,10,0.16)]">
                    <VehicleLogo brand={v.brand} size={24} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[17px] font-semibold tracking-[-0.43px]">
                      {v.brand} {v.model}
                    </div>
                    <div className="mt-0.5 text-[14px] font-medium tracking-[0.5px] text-white/60">{v.plateNumber}</div>
                  </div>
                  <ChevronRightIcon />
                </div>
              </GlassCard>
            ))}
          </>
        ) : (
          <>
            <GlassCard>
              <div className="flex items-center gap-3.5 px-4 py-3.5">
                <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-[rgba(255,159,10,0.16)]">
                  <VehicleLogo brand={selected.brand} size={24} />
                </div>
                <div className="min-w-0 flex-1 text-[17px] font-semibold tracking-[-0.43px]">
                  {selected.brand} {selected.model}
                </div>
              </div>
              <div className="ml-4 h-px bg-white/[0.15]" />
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-[15px] text-white/60">Rejestracja</span>
                <span className="text-[16px] font-semibold tracking-[0.5px]">{selected.plateNumber}</span>
              </div>
              <div className="ml-4 h-px bg-white/[0.15]" />
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-[15px] text-white/60">Email</span>
                <span className="truncate text-[15px]">{selected.parkingEmail}</span>
              </div>
            </GlassCard>

            <GlassCard className="px-4 py-3.5">
              {!current ? (
                <div className="flex items-center gap-3 text-[15px] text-white/70">
                  <SpinnerIcon size={16} />
                  Sprawdzam opłatę…
                </div>
              ) : current.error ? (
                <div className="text-[14px] leading-[19px] text-[#FF453A]">{current.error}</div>
              ) : nothingToPay ? (
                <>
                  <div className="text-[17px] font-semibold text-[#30D158]">Nic do zapłaty</div>
                  <div className="mt-1 text-[14px] leading-[19px] text-white/60">
                    Na parkingu od {fmtTime(current.ticket!.parkingStart)} — czas darmowy albo bilet już opłacony.
                  </div>
                </>
              ) : (
                <>
                  <div className="text-[13px] text-white/60">Do zapłaty</div>
                  <div className="mt-0.5 text-[28px] font-bold tabular-nums text-[#FF9F0A]">
                    {price?.toFixed(2).replace(".", ",")}
                    <span className="text-[16px] font-medium text-white/50"> zł</span>
                  </div>
                  <div className="text-[13px] text-white/60">Na parkingu od {fmtTime(current.ticket!.parkingStart)}</div>
                </>
              )}
            </GlassCard>

            {payError && <div className="px-1.5 text-[14px] leading-[19px] text-[#FF453A]">{payError}</div>}

            <div
              onClick={canPay ? pay : undefined}
              className={`mt-1 flex items-center justify-center gap-2 rounded-[14px] py-3.5 text-[17px] font-semibold text-black transition-opacity ${
                canPay ? "cursor-pointer bg-[#FF9F0A] active:opacity-75" : "bg-[#FF9F0A]/40"
              }`}
            >
              {paying && <SpinnerIcon color="#000000" size={16} />}
              {paying ? "Otwieram Autopay…" : "Zapłać"}
            </div>

            {payable.length > 1 && (
              <div
                onClick={() => select(null)}
                className="cursor-pointer py-2 text-center text-[15px] font-medium text-[#FF9F0A] active:opacity-60"
              >
                Wybierz inny pojazd
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
