"use client";

import { use } from "react";
import { AppShell } from "@/components/AppShell";

export default function VehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AppShell initialTab="garage" initialVehicleId={id} />;
}
