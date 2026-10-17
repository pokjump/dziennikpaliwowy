import { AppShell } from "@/components/AppShell";
import { loadInitialGarage } from "@/lib/initial-data";

export default async function DashboardPage() {
  return <AppShell initialTab="dashboard" initialData={await loadInitialGarage()} />;
}
