"use client";

import { useEffect, useRef } from "react";
import { VehicleLogo } from "@/components/VehicleLogo";
import type { Vehicle } from "@/lib/types";

const ACCENT = "#FF9F0A";

export function VehicleChips({
  vehicles,
  value,
  onChange,
}: {
  vehicles: Vehicle[];
  value: string;
  onChange: (id: string) => void;
}) {
  const selectedRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [value]);

  const chip = (id: string, label: string, vehicle?: Vehicle) => {
    const active = id === value;
    return (
      <button
        key={id}
        ref={active ? selectedRef : undefined}
        onClick={() => onChange(id)}
        className="flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-[7px] text-[13px] font-semibold transition-colors active:opacity-70"
        style={{
          color: active ? "#000" : "rgba(235,235,245,0.8)",
          background: active ? ACCENT : "rgba(118,118,128,0.2)",
          border: `0.5px solid ${active ? ACCENT : "rgba(255,255,255,0.08)"}`,
        }}
      >
        {vehicle && <VehicleLogo brand={vehicle.brand} size={15} colorHex={active ? "000000" : "FF9F0A"} />}
        {label}
      </button>
    );
  };

  return (
    <div className="flex gap-2 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {chip("all", "Wszystkie")}
      {vehicles.map((v) => chip(v.id, `${v.brand} ${v.model}`, v))}
    </div>
  );
}
