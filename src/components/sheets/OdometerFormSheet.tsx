"use client";

import { useEffect, useState } from "react";
import { Sheet, FormError } from "@/components/ios/Sheet";
import { GroupedList, InputRow } from "@/components/ios/GroupedList";
import { parseNum, todayIso } from "@/lib/format";
import type { Vehicle } from "@/lib/types";

export interface OdometerFormValues {
  date: string;
  odometer: number;
}

export function OdometerFormSheet({
  open,
  vehicle,
  currentOdometer,
  onClose,
  onSubmit,
}: {
  open: boolean;
  vehicle: Vehicle | null;
  currentOdometer: number;
  onClose: () => void;
  onSubmit: (values: OdometerFormValues) => void;
}) {
  const [date, setDate] = useState(todayIso());
  const [odometer, setOdometer] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDate(todayIso());
    setOdometer("");
    setError(null);
  }, [open]);

  const handleSubmit = () => {
    if (!date) return setError("Data jest wymagana.");
    const value = parseNum(odometer);
    if (value <= 0) return setError("Stan licznika musi być większy od 0.");
    if (value <= currentOdometer) {
      return setError(`Stan licznika musi być wyższy niż ostatnio zarejestrowany (${currentOdometer} km).`);
    }
    onSubmit({ date, odometer: value });
  };

  return (
    <Sheet open={open} title="Zaktualizuj przebieg" primaryLabel="Zapisz" onPrimary={handleSubmit} onClose={onClose}>
      {vehicle && (
        <div className="mb-3 px-1.5 text-[13px] text-white/60">
          {vehicle.brand} {vehicle.model} · aktualnie: {currentOdometer.toLocaleString("pl-PL")} km
        </div>
      )}

      <GroupedList>
        <InputRow label="Data" value={date} onChange={setDate} type="date" />
        <InputRow label="Stan licznika" value={odometer} onChange={setOdometer} placeholder="np. 52 340" suffix="km" inputMode="numeric" width="110px" last />
      </GroupedList>

      <FormError message={error} />
    </Sheet>
  );
}
