"use client";

import { useEffect, useRef, useState } from "react";
import { Sheet, FormError } from "@/components/ios/Sheet";
import { GroupedList, InputRow } from "@/components/ios/GroupedList";
import { SegmentedControl } from "@/components/ios/SegmentedControl";
import { ToggleSwitch } from "@/components/ios/ToggleSwitch";
import { CameraIcon, PhotoLibraryIcon, PlusChartIcon, SpinnerIcon } from "@/components/ios/icons";
import { fmtPln, parseNum, todayIso } from "@/lib/format";
import { scanReceipt } from "@/lib/ocr";
import type { FuelEntry, FuelPrices, FuelType, Vehicle } from "@/lib/types";

export interface FuelFormValues {
  date: string;
  odometer: number;
  liters: number;
  pricePerLiter: number;
  fullTank: boolean;
  fuelType: FuelType;
  lpgRanOut?: boolean;
  kmOnBenzynaAfterLpgOut?: number | null;
}

export function FuelFormSheet({
  open,
  vehicle,
  entry,
  fuelPrices,
  isOffline,
  onClose,
  onSubmit,
  onDelete,
}: {
  open: boolean;
  vehicle: Vehicle | null;
  entry: FuelEntry | null;
  fuelPrices: FuelPrices | null;
  isOffline: boolean;
  onClose: () => void;
  onSubmit: (values: FuelFormValues) => void;
  onDelete?: () => void;
}) {
  const [date, setDate] = useState(todayIso());
  const [odometer, setOdometer] = useState("");
  const [liters, setLiters] = useState("");
  const [price, setPrice] = useState("");
  const [fullTank, setFullTank] = useState(true);
  const [fuelType, setFuelType] = useState<FuelType>("benzyna");
  const [lpgRanOut, setLpgRanOut] = useState(false);
  const [kmAfterLpgOut, setKmAfterLpgOut] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrStatus, setOcrStatus] = useState("");
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const isDual = vehicle?.fuelType === "lpg";
  const showLpgRanOutQuestion = isDual && fuelType === "lpg";

  useEffect(() => {
    if (!open) return;
    setError(null);
    setOcrRunning(false);
    if (entry) {
      setDate(entry.date);
      setOdometer(String(entry.odometer));
      setLiters(String(entry.liters).replace(".", ","));
      setPrice(String(entry.pricePerLiter).replace(".", ","));
      setFullTank(entry.fullTank);
      setFuelType(entry.fuelType);
      setLpgRanOut(entry.lpgRanOut ?? false);
      setKmAfterLpgOut(entry.kmOnBenzynaAfterLpgOut != null ? String(entry.kmOnBenzynaAfterLpgOut).replace(".", ",") : "");
    } else {
      setDate(todayIso());
      setOdometer("");
      setLiters("");
      setPrice("");
      setFullTank(true);
      setFuelType(vehicle?.fuelType || "benzyna");
      setLpgRanOut(false);
      setKmAfterLpgOut("");
    }
  }, [open, entry, vehicle]);

  const total = parseNum(liters) * parseNum(price);

  const avgKey: keyof FuelPrices = fuelType === "benzyna" ? "benzyna95" : fuelType === "diesel" ? "diesel" : "lpg";
  const avgPrice = fuelPrices?.[avgKey] ?? null;

  const handleSubmit = () => {
    if (!date) return setError("Data jest wymagana.");
    if (parseNum(odometer) <= 0) return setError("Stan licznika musi być większy od 0.");
    if (parseNum(liters) <= 0) return setError("Ilość litrów musi być większa od 0.");
    if (parseNum(price) <= 0) return setError("Cena za litr musi być większa od 0.");
    if (showLpgRanOutQuestion && lpgRanOut && parseNum(kmAfterLpgOut) <= 0) {
      return setError("Podaj liczbę kilometrów przejechanych na benzynie po skończeniu się gazu.");
    }
    onSubmit({
      date,
      odometer: parseNum(odometer),
      liters: parseNum(liters),
      pricePerLiter: parseNum(price),
      fullTank,
      fuelType,
      lpgRanOut: showLpgRanOutQuestion ? lpgRanOut : false,
      kmOnBenzynaAfterLpgOut: showLpgRanOutQuestion && lpgRanOut ? parseNum(kmAfterLpgOut) : null,
    });
  };

  const runOcr = async (file: File) => {
    setOcrRunning(true);
    setOcrStatus("Skanowanie paragonu…");
    try {
      const result = await scanReceipt(file);

      let foundAny = false;
      if (result.date) {
        setDate(result.date);
        foundAny = true;
      }
      if (result.fuelType) {
        setFuelType(result.fuelType);
        foundAny = true;
      }
      if (result.liters) {
        setLiters(String(result.liters).replace(".", ","));
        foundAny = true;
      }
      const finalPrice = result.discountedPricePerLiter ?? result.pricePerLiter;
      if (finalPrice) {
        setPrice(finalPrice.toFixed(2).replace(".", ","));
        foundAny = true;
      }

      setError(foundAny ? null : "Nie udało się odnaleźć danych na paragonie. Wprowadź je ręcznie.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Błąd podczas skanowania paragonu.");
    } finally {
      setOcrRunning(false);
      if (cameraInputRef.current) cameraInputRef.current.value = "";
      if (galleryInputRef.current) galleryInputRef.current.value = "";
    }
  };

  return (
    <Sheet
      open={open}
      title={entry ? "Edytuj tankowanie" : "Nowe tankowanie"}
      primaryLabel={entry ? "Zapisz" : "Dodaj"}
      onPrimary={handleSubmit}
      onClose={onClose}
    >
      {isOffline && (
        <div className="mb-3 flex items-center gap-2 rounded-[14px] border-[0.5px] border-[rgba(255,214,10,0.25)] bg-[rgba(255,214,10,0.12)] px-3.5 py-2.5 text-[12px] text-[#FFD60A]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FFD60A]" />
          Tryb offline — wpis zapisze się lokalnie i zsynchronizuje po połączeniu.
        </div>
      )}

      <GroupedList>
        <InputRow label="Data" value={date} onChange={setDate} type="date" />
        <InputRow label="Stan licznika" value={odometer} onChange={setOdometer} placeholder="np. 52 340" suffix="km" inputMode="numeric" width="110px" />
        <InputRow label="Ilość paliwa" value={liters} onChange={setLiters} placeholder="np. 42,50" suffix="l" inputMode="decimal" width="110px" />
        <InputRow label="Cena za litr" value={price} onChange={setPrice} placeholder="np. 6,29" suffix="zł" inputMode="decimal" width="110px" last />
      </GroupedList>

      <div
        onClick={() => {
          if (avgPrice) setPrice(avgPrice.toFixed(2).replace(".", ","));
        }}
        className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[rgba(255,159,10,0.14)] px-3.5 py-1.5 text-[12px] font-semibold text-[#FF9F0A] active:opacity-70"
      >
        <PlusChartIcon />
        Średnia: {avgPrice != null ? `${avgPrice.toFixed(2).replace(".", ",")} zł/l` : "—"}
      </div>

      {isDual && (
        <>
          <div className="px-1.5 pb-1.5 pt-4 text-[13px] uppercase tracking-[0.3px] text-white/60">Paliwo (to tankowanie)</div>
          <SegmentedControl
            options={[
              { value: "lpg" as FuelType, label: "LPG" },
              { value: "benzyna" as FuelType, label: "Benzyna" },
            ]}
            value={fuelType}
            onChange={setFuelType}
          />
        </>
      )}

      <div className="mt-3.5 flex items-center gap-3 rounded-[18px] bg-white/[0.14] px-4 py-3">
        <div className="flex-1">
          <div className="text-[16px]">Tankowanie do pełna</div>
          <div className="mt-0.5 text-[12px] leading-[16px] text-white/55">Umożliwia dokładne obliczenie spalania.</div>
        </div>
        <ToggleSwitch checked={fullTank} onChange={setFullTank} />
      </div>

      {showLpgRanOutQuestion && (
        <>
          <div className="mt-3.5 flex items-center gap-3 rounded-[18px] bg-white/[0.14] px-4 py-3">
            <div className="flex-1">
              <div className="text-[16px]">Gaz skończył się w trakcie jazdy</div>
              <div className="mt-0.5 text-[12px] leading-[16px] text-white/55">Auto przełączyło się na benzynę zanim dojechałeś do stacji.</div>
            </div>
            <ToggleSwitch checked={lpgRanOut} onChange={setLpgRanOut} />
          </div>

          {lpgRanOut && (
            <div className="mt-3.5">
              <GroupedList>
                <InputRow
                  label="Km na benzynie"
                  value={kmAfterLpgOut}
                  onChange={setKmAfterLpgOut}
                  placeholder="np. 15"
                  suffix="km"
                  inputMode="numeric"
                  width="90px"
                  last
                />
              </GroupedList>
            </div>
          )}
        </>
      )}

      <div className="mt-3.5 flex items-center justify-between rounded-[18px] border-[0.5px] border-[rgba(255,159,10,0.2)] bg-[rgba(255,159,10,0.1)] px-4 py-[13px]">
        <span className="text-[14px] text-white/70">Kwota całkowita</span>
        <span className="text-[20px] font-bold tabular-nums text-[#FF9F0A]">{fmtPln(total)}</span>
      </div>

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) runOcr(file);
        }}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) runOcr(file);
        }}
      />

      {!ocrRunning ? (
        <div className="mt-3 flex gap-2.5">
          <div
            onClick={() => cameraInputRef.current?.click()}
            className="flex flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-[18px] bg-white/[0.14] py-[13px] text-[15px] font-semibold active:bg-white/20"
          >
            <CameraIcon />
            Zrób zdjęcie
          </div>
          <div
            onClick={() => galleryInputRef.current?.click()}
            className="flex flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-[18px] bg-white/[0.14] py-[13px] text-[15px] font-semibold active:bg-white/20"
          >
            <PhotoLibraryIcon />
            Z galerii
          </div>
        </div>
      ) : (
        <div className="mt-3 rounded-[18px] bg-white/[0.14] px-4 py-3.5">
          <div className="flex items-center gap-2.5 text-[13px] text-white/70">
            <SpinnerIcon />
            {ocrStatus}
          </div>
        </div>
      )}

      {entry && onDelete && (
        <div
          onClick={onDelete}
          className="mt-3 cursor-pointer rounded-[18px] bg-[rgba(255,69,58,0.12)] py-[13px] text-center text-[15px] font-semibold text-[#FF453A] active:bg-[rgba(255,69,58,0.2)]"
        >
          Usuń wpis
        </div>
      )}

      <FormError message={error} />
    </Sheet>
  );
}
