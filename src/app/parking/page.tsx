import type { Metadata } from "next";
import { ParkingScreen } from "@/components/screens/ParkingScreen";
import { loadInitialVehicles } from "@/lib/initial-data";

export const metadata: Metadata = {
  title: "Parking UBB",
};

export default async function ParkingPage() {
  return <ParkingScreen vehicles={await loadInitialVehicles()} />;
}
