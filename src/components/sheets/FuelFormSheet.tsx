"use client";

import { useEffect, useRef, useState } from "react";
import { Sheet, FormError } from "@/components/ios/Sheet";
import { GroupedList, InputRow } from "@/components/ios/GroupedList";
import { SegmentedControl } from "@/components/ios/SegmentedControl";
import { ToggleSwitch } from "@/components/ios/ToggleSwitch";
import { CameraIcon, PlusChartIcon, SpinnerIcon } from "@/components/ios/icons";
import { fmtPln, parseNum, todayIso } from "@/lib/format";
import { parseReceiptText } from "@/lib/ocr";
import type { FuelEntry, FuelPrices, FuelType, Vehicle } from "@/lib/types";

export interface FuelFormValues {
  date: string;
  odometer: number;
  liters: number;
  pricePerLiter: number;
  fullTank: boolean;
  fuelType: FuelType;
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
  const [error, setError] = useState<string | null>(null);

  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatus, setOcrStatus] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isDual = vehicle?.fuelType === "lpg";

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
    } else {
      setDate(todayIso());
      setOdometer("");
      setLiters("");
      setPrice("");
      setFullTank(true);
      setFuelType(vehicle?.fuelType || "benzyna");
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
    onSubmit({
      date,
      odometer: parseNum(odometer),
      liters: parseNum(liters),
      pricePerLiter: parseNum(price),
      fullTank,
      fuelType,
    });
  };

  const runOcr = async (file: File) => {
    setOcrRunning(true);
    setOcrProgress(0);
    setOcrStatus("Inicjalizacja skanera…");
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("pol", 1, {
        logger: (m: { status: string; progress: number }) => {
          if (m.status === "recognizing text") {
            const pct = Math.round(m.progress * 100);
            setOcrProgress(pct);
            setOcrStatus(`Skanowanie paragonu (${pct}%)…`);
          } else {
            setOcrStatus("Przygotowywanie obrazu…");
          }
        },
      });
      const {
        data: { text },
      } = await worker.recognize(file);
      await worker.terminate();

      const result = parseReceiptText(text);
      if (result.liters) setLiters(String(result.liters).replace(".", ","));
      if (result.totalCost && result.liters && result.liters > 0) {
        setPrice((result.totalCost / result.liters).toFixed(2).replace(".", ","));
      }
      if (!result.liters && !result.totalCost) {
        setError("Nie udało się odnaleźć danych na paragonie. Wprowadź je ręcznie.");
      } else {
        setError(null);
      }
    } catch {
      setError("Błąd podczas skanowania paragonu.");
    } finally {
      setOcrRunning(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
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

      <div className="mt-3.5 flex items-center justify-between rounded-[18px] border-[0.5px] border-[rgba(255,159,10,0.2)] bg-[rgba(255,159,10,0.1)] px-4 py-[13px]">
        <span className="text-[14px] text-white/70">Kwota całkowita</span>
        <span className="text-[20px] font-bold tabular-nums text-[#FF9F0A]">{fmtPln(total)}</span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) runOcr(file);
        }}
      />

      {!ocrRunning ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="mt-3 flex cursor-pointer items-center justify-center gap-2.5 rounded-[18px] bg-white/[0.14] py-[13px] text-[15px] font-semibold active:bg-white/20"
        >
          <CameraIcon />
          Skanuj paragon (OCR)
        </div>
      ) : (
        <div className="mt-3 rounded-[18px] bg-white/[0.14] px-4 py-3.5">
          <div className="flex items-center gap-2.5 text-[13px] text-white/70">
            <SpinnerIcon />
            {ocrStatus}
          </div>
          <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-[#FF9F0A] transition-[width] duration-200" style={{ width: `${ocrProgress}%` }} />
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
