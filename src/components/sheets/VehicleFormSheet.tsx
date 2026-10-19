"use client";

import { useEffect, useState } from "react";
import { Sheet, FormError } from "@/components/ios/Sheet";
import { GroupedList, InputRow } from "@/components/ios/GroupedList";
import { SegmentedControl } from "@/components/ios/SegmentedControl";
import { parseNum } from "@/lib/format";
import { normalizePlate } from "@/lib/parking";
import type { FuelType, Vehicle } from "@/lib/types";

export interface VehicleFormValues {
  brand: string;
  model: string;
  fuelType: FuelType;
  tankCapacity: number;
  secondaryTankCapacity: number | null;
  plateNumber: string;
  parkingEmail: string;
}

const FUEL_OPTIONS: { value: FuelType; label: string }[] = [
  { value: "benzyna", label: "Benzyna" },
  { value: "diesel", label: "Diesel" },
  { value: "lpg", label: "LPG" },
];

export function VehicleFormSheet({
  open,
  vehicle,
  onClose,
  onSubmit,
}: {
  open: boolean;
  vehicle: Vehicle | null;
  onClose: () => void;
  onSubmit: (values: VehicleFormValues) => void;
}) {
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [fuelType, setFuelType] = useState<FuelType>("benzyna");
  const [tank, setTank] = useState("");
  const [tank2, setTank2] = useState("");
  const [plate, setPlate] = useState("");
  const [parkingEmail, setParkingEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBrand(vehicle?.brand || "");
    setModel(vehicle?.model || "");
    setFuelType(vehicle?.fuelType || "benzyna");
    setTank(vehicle ? String(vehicle.tankCapacity) : "");
    setTank2(vehicle?.secondaryTankCapacity ? String(vehicle.secondaryTankCapacity) : "");
    setPlate(vehicle?.plateNumber || "");
    setParkingEmail(vehicle?.parkingEmail || "");
    setError(null);
  }, [open, vehicle]);

  const isLpg = fuelType === "lpg";

  const handleSubmit = () => {
    if (!brand.trim()) return setError("Marka jest wymagana.");
    if (!model.trim()) return setError("Model jest wymagany.");
    if (parseNum(tank) <= 0) return setError("Pojemność zbiornika musi być większa od 0.");
    if (isLpg && parseNum(tank2) <= 0) return setError("Pojemność zbiornika benzyny musi być większa od 0.");
    onSubmit({
      brand: brand.trim(),
      model: model.trim(),
      fuelType,
      tankCapacity: parseNum(tank),
      secondaryTankCapacity: isLpg ? parseNum(tank2) : null,
      plateNumber: normalizePlate(plate),
      parkingEmail: parkingEmail.trim(),
    });
  };

  return (
    <Sheet
      open={open}
      title={vehicle ? "Edytuj pojazd" : "Nowy pojazd"}
      primaryLabel={vehicle ? "Zapisz" : "Dodaj"}
      onPrimary={handleSubmit}
      onClose={onClose}
    >
      <GroupedList>
        <InputRow label="Marka" value={brand} onChange={setBrand} placeholder="np. Toyota" />
        <InputRow label="Model" value={model} onChange={setModel} placeholder="np. Corolla" last />
      </GroupedList>

      <div className="px-1.5 pb-1.5 pt-4 text-[13px] uppercase tracking-[0.3px] text-white/60">Rodzaj paliwa</div>
      <SegmentedControl options={FUEL_OPTIONS} value={fuelType} onChange={setFuelType} />

      {isLpg && (
        <div className="mt-3 rounded-[14px] border-[0.5px] border-[rgba(48,209,88,0.22)] bg-[rgba(48,209,88,0.1)] px-3.5 py-[11px] text-[12px] leading-[17px] text-white/75">
          Benzyna zostanie dodana jako drugie paliwo — zarejestrujesz tankowania obu paliw.
        </div>
      )}

      <div className="mt-4">
        <GroupedList>
          <InputRow
            label={isLpg ? "Zbiornik LPG" : "Pojemność zbiornika"}
            value={tank}
            onChange={setTank}
            placeholder="np. 50"
            suffix="l"
            inputMode="decimal"
            width="90px"
            last={!isLpg}
          />
          {isLpg && (
            <InputRow
              label="Zbiornik benzyny"
              value={tank2}
              onChange={setTank2}
              placeholder="np. 45"
              suffix="l"
              inputMode="decimal"
              width="90px"
              last
            />
          )}
        </GroupedList>
      </div>

      <div className="px-1.5 pb-1.5 pt-4 text-[13px] uppercase tracking-[0.3px] text-white/60">Parking</div>
      <GroupedList>
        <InputRow
          label="Rejestracja"
          value={plate}
          onChange={(v) => setPlate(v.toUpperCase())}
          placeholder="np. WA 12345"
        />
        <InputRow
          label="Email"
          value={parkingEmail}
          onChange={setParkingEmail}
          placeholder="na potwierdzenie"
          type="email"
          inputMode="email"
          last
        />
      </GroupedList>
      <div className="px-1.5 pt-1.5 text-[12px] leading-[17px] text-white/50">
        Opcjonalne — potrzebne do opłacania parkingu UBB z aplikacji.
      </div>

      <FormError message={error} />
    </Sheet>
  );
}
