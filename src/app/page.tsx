"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import Link from "next/link";

interface Vehicle {
  id: string;
  brand: string;
  model: string;
  createdAt: string;
}

export default function GaragePage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ brand?: string; model?: string }>({});

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchVehicles = useCallback(async () => {
    try {
      const res = await fetch("/api/vehicles");
      const data = await res.json();
      setVehicles(data);
    } catch {
      toast.error("Nie udało się pobrać listy pojazdów.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const handleAddVehicle = async () => {
    const newErrors: { brand?: string; model?: string } = {};
    if (!brand.trim()) newErrors.brand = "Marka jest wymagana.";
    if (!model.trim()) newErrors.model = "Model jest wymagany.";
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brand: brand.trim(), model: model.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || "Błąd podczas dodawania pojazdu.");
        return;
      }

      toast.success("Pojazd został dodany!");
      setBrand("");
      setModel("");
      setErrors({});
      setDialogOpen(false);
      fetchVehicles();
    } catch {
      toast.error("Błąd połączenia z serwerem.");
    } finally {
      setSubmitting(false);
    }
  };

  const openDeleteDialog = (vehicle: Vehicle) => {
    setVehicleToDelete(vehicle);
    setDeleteDialogOpen(true);
  };

  const handleDeleteVehicle = async () => {
    if (!vehicleToDelete) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/vehicles/${vehicleToDelete.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Nie udało się usunąć pojazdu.");
        return;
      }
      toast.success("Pojazd został usunięty.");
      setDeleteDialogOpen(false);
      setVehicleToDelete(null);
      fetchVehicles();
    } catch {
      toast.error("Błąd połączenia z serwerem.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Garaż</h1>
          <p className="text-sm text-muted-foreground">
            Zarządzaj swoimi pojazdami
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) { setBrand(""); setModel(""); setErrors({}); }
        }}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-white shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all">
              + Dodaj pojazd
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Nowy pojazd</DialogTitle>
              <DialogDescription>
                Dodaj nowy pojazd do swojego garażu.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="brand">Marka</Label>
                <Input
                  id="brand"
                  placeholder="np. Toyota"
                  value={brand}
                  onChange={(e) => { setBrand(e.target.value); setErrors((prev) => ({ ...prev, brand: undefined })); }}
                />
                {errors.brand && (
                  <p className="text-sm text-destructive">{errors.brand}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="model">Model</Label>
                <Input
                  id="model"
                  placeholder="np. Corolla"
                  value={model}
                  onChange={(e) => { setModel(e.target.value); setErrors((prev) => ({ ...prev, model: undefined })); }}
                />
                {errors.model && (
                  <p className="text-sm text-destructive">{errors.model}</p>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={handleAddVehicle}
                disabled={submitting}
                className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 text-white"
              >
                {submitting ? "Dodawanie..." : "Dodaj pojazd"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Usunąć pojazd?</DialogTitle>
            <DialogDescription>
              Czy na pewno chcesz usunąć pojazd{" "}
              <strong>
                {vehicleToDelete?.brand} {vehicleToDelete?.model}
              </strong>
              ? Wszystkie wpisy tankowania zostaną trwale usunięte.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleting}
            >
              Anuluj
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteVehicle}
              disabled={deleting}
            >
              {deleting ? "Usuwanie..." : "Usuń pojazd"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent" />
        </div>
      ) : vehicles.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <span className="text-5xl mb-4">🚗</span>
            <h3 className="text-lg font-semibold">Brak pojazdów</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Dodaj swój pierwszy pojazd, aby zacząć śledzić tankowania.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {vehicles.map((vehicle) => (
            <Card
              key={vehicle.id}
              className="group relative overflow-hidden transition-all hover:shadow-lg hover:shadow-emerald-500/5 hover:border-emerald-500/30"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <CardHeader className="relative pb-2">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{vehicle.brand}</CardTitle>
                    <CardDescription className="text-base">
                      {vehicle.model}
                    </CardDescription>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      openDeleteDialog(vehicle);
                    }}
                    className="z-10 rounded-md p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    title="Usuń pojazd"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /><line x1="10" x2="10" y1="11" y2="17" /><line x1="14" x2="14" y1="11" y2="17" /></svg>
                  </button>
                </div>
              </CardHeader>
              <CardContent className="relative">
                <Link href={`/vehicle/${vehicle.id}`}>
                  <Button
                    variant="ghost"
                    className="w-full justify-between text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10"
                  >
                    Historia tankowań
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
