import { AppShell } from "@/components/AppShell";
import { loadInitialGarage } from "@/lib/initial-data";

export default async function GaragePage() {
  return <AppShell initialTab="garage" initialData={await loadInitialGarage()} />;
}
