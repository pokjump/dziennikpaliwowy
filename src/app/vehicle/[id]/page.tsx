import { AppShell } from "@/components/AppShell";
import { loadInitialGarage } from "@/lib/initial-data";

export default async function VehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, initialData] = await Promise.all([params, loadInitialGarage()]);
  return <AppShell initialTab="garage" initialVehicleId={id} initialData={initialData} />;
}
