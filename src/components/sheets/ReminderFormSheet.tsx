"use client";

import { useEffect, useState } from "react";
import { Sheet, FormError } from "@/components/ios/Sheet";
import { GroupedList, InputRow } from "@/components/ios/GroupedList";
import { SegmentedControl, ChipGroup } from "@/components/ios/SegmentedControl";
import { fmtN, parseNum, todayIso } from "@/lib/format";
import type { ReminderTrigger, ReminderType } from "@/lib/types";

export interface ReminderFormValues {
  triggerType: ReminderTrigger;
  title: string;
  type: ReminderType;
  dueDate?: string;
  mileageTarget?: number;
}

const TYPE_OPTIONS: { value: ReminderType; label: string }[] = [
  { value: "przegląd", label: "Przegląd" },
  { value: "wymiana_oleju", label: "Wymiana oleju" },
  { value: "ubezpieczenie", label: "Ubezpieczenie" },
  { value: "rejestracja", label: "Rejestracja" },
  { value: "inne", label: "Inne" },
];

const MILEAGE_PRESETS = [5000, 10000, 20000, 30000];

export function ReminderFormSheet({
  open,
  latestOdometer,
  onClose,
  onSubmit,
}: {
  open: boolean;
  latestOdometer: number;
  onClose: () => void;
  onSubmit: (values: ReminderFormValues) => void;
}) {
  const [triggerType, setTriggerType] = useState<ReminderTrigger>("date");
  const [title, setTitle] = useState("");
  const [type, setType] = useState<ReminderType>("przegląd");
  const [dueDate, setDueDate] = useState("");
  const [mileageTarget, setMileageTarget] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTriggerType("date");
    setTitle("");
    setType("przegląd");
    setDueDate(todayIso());
    setMileageTarget("");
    setError(null);
  }, [open]);

  const handleSubmit = () => {
    if (!title.trim()) return setError("Tytuł jest wymagany.");
    if (triggerType === "date" && !dueDate) return setError("Wybierz datę terminu.");
    if (triggerType === "mileage" && parseNum(mileageTarget) <= 0) {
      return setError("Podaj docelowy przebieg w km.");
    }
    onSubmit({
      triggerType,
      title: title.trim(),
      type,
      dueDate: triggerType === "date" ? dueDate : undefined,
      mileageTarget: triggerType === "mileage" ? parseNum(mileageTarget) : undefined,
    });
  };

  return (
    <Sheet open={open} title="Nowe przypomnienie" primaryLabel="Dodaj" onPrimary={handleSubmit} onClose={onClose}>
      <SegmentedControl
        options={[
          { value: "date", label: "Data" },
          { value: "mileage", label: "Przebieg (km)" },
        ]}
        value={triggerType}
        onChange={setTriggerType}
      />

      <div className="mt-4">
        <GroupedList>
          <InputRow label="Tytuł" value={title} onChange={setTitle} placeholder="np. Wymiana oleju" />
          {triggerType === "date" ? (
            <InputRow label="Termin" value={dueDate} onChange={setDueDate} type="date" last />
          ) : (
            <InputRow
              label="Docelowy przebieg"
              value={mileageTarget}
              onChange={setMileageTarget}
              placeholder="np. 150000"
              suffix="km"
              inputMode="numeric"
              width="110px"
              last
            />
          )}
        </GroupedList>
      </div>

      {triggerType === "mileage" && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 px-1.5">
          <span className="text-[12px] text-white/45">+km:</span>
          {MILEAGE_PRESETS.map((p) => (
            <div
              key={p}
              onClick={() => setMileageTarget(String(latestOdometer + p))}
              className="cursor-pointer rounded-full border-[0.5px] border-[rgba(255,159,10,0.35)] px-2.5 py-[3px] text-[12px] font-semibold text-[#FF9F0A] active:opacity-70"
            >
              +{p / 1000}k
            </div>
          ))}
          <span className="text-[12px] text-white/45">(teraz: {fmtN(latestOdometer)} km)</span>
        </div>
      )}

      <div className="mt-4">
        <div className="px-1.5 pb-1.5 text-[13px] uppercase tracking-[0.3px] text-white/60">Kategoria</div>
        <ChipGroup options={TYPE_OPTIONS} value={type} onChange={setType} />
      </div>

      <FormError message={error} />
    </Sheet>
  );
}
