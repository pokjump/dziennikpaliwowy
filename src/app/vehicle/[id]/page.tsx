import { AppShell } from "@/components/AppShell";
import { loadInitialGarage } from "@/lib/initial-data";

export default async function VehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const initialData = await loadInitialGarage([id]);
  return <AppShell initialTab="garage" initialVehicleId={id} initialData={initialData} />;
}
