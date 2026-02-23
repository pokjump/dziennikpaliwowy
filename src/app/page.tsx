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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import Link from "next/link";

type FuelType = "benzyna" | "diesel" | "lpg";

interface Vehicle {
  id: string;
  brand: string;
  model: string;
  fuelType: FuelType;
  tankCapacity: number;
  secondaryFuelType: "benzyna" | null;
  secondaryTankCapacity: number | null;
  createdAt: string;
}

const FUEL_LABELS: Record<FuelType, string> = {
  benzyna: "Benzyna",
  diesel: "Diesel",
  lpg: "LPG",
};

const FUEL_COLORS: Record<FuelType, string> = {
  benzyna: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  diesel: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  lpg: "bg-green-500/10 text-green-400 border-green-500/20",
};

export default function GaragePage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [fuelType, setFuelType] = useState<FuelType>("benzyna");
  const [tankCapacity, setTankCapacity] = useState("");
  const [secondaryTankCapacity, setSecondaryTankCapacity] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ brand?: string; model?: string; tankCapacity?: string; secondaryTankCapacity?: string }>({});

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [vehicleToEdit, setVehicleToEdit] = useState<Vehicle | null>(null);
  const [editBrand, setEditBrand] = useState("");
  const [editModel, setEditModel] = useState("");
  const [editFuelType, setEditFuelType] = useState<FuelType>("benzyna");
  const [editTankCapacity, setEditTankCapacity] = useState("");
  const [editSecondaryTankCapacity, setEditSecondaryTankCapacity] = useState("");
  const [editing, setEditing] = useState(false);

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
    const newErrors: { brand?: string; model?: string; tankCapacity?: string; secondaryTankCapacity?: string } = {};
    if (!brand.trim()) newErrors.brand = "Marka jest wymagana.";
    if (!model.trim()) newErrors.model = "Model jest wymagany.";
    if (!tankCapacity || parseFloat(tankCapacity) <= 0) newErrors.tankCapacity = "Pojemność zbiornika musi być większa od 0.";
    if (fuelType === "lpg" && (!secondaryTankCapacity || parseFloat(secondaryTankCapacity) <= 0)) newErrors.secondaryTankCapacity = "Pojemność zbiornika benzyny musi być większa od 0.";
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand: brand.trim(),
          model: model.trim(),
          fuelType,
          tankCapacity: parseFloat(tankCapacity),
          ...(fuelType === "lpg" ? { secondaryTankCapacity: parseFloat(secondaryTankCapacity) } : {}),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || "Błąd podczas dodawania pojazdu.");
        return;
      }

      toast.success("Pojazd został dodany!");
      setBrand("");
      setModel("");
      setFuelType("benzyna");
      setTankCapacity("");
      setSecondaryTankCapacity("");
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

  const resetDialog = () => {
    setBrand("");
    setModel("");
    setFuelType("benzyna");
    setTankCapacity("");
    setSecondaryTankCapacity("");
    setErrors({});
  };

  const openEditDialog = (vehicle: Vehicle) => {
    setVehicleToEdit(vehicle);
    setEditBrand(vehicle.brand);
    setEditModel(vehicle.model);
    setEditFuelType(vehicle.fuelType);
    setEditTankCapacity(String(vehicle.tankCapacity));
    setEditSecondaryTankCapacity(String(vehicle.secondaryTankCapacity || ""));
    setEditDialogOpen(true);
  };

  const handleEditVehicle = async () => {
    if (!vehicleToEdit) return;
    setEditing(true);
    try {
      const res = await fetch(`/api/vehicles/${vehicleToEdit.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand: editBrand.trim(),
          model: editModel.trim(),
          fuelType: editFuelType,
          tankCapacity: parseFloat(editTankCapacity),
          ...(editFuelType === "lpg" && editSecondaryTankCapacity ? { secondaryTankCapacity: parseFloat(editSecondaryTankCapacity) } : {}),
        }),
      });
      if (!res.ok) { toast.error("Nie udało się edytować pojazdu."); return; }
      toast.success("Pojazd zaktualizowany!");
      setEditDialogOpen(false);
      fetchVehicles();
    } catch { toast.error("Błąd połączenia."); }
    finally { setEditing(false); }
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
          if (!open) resetDialog();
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
              <div className="space-y-2">
                <Label>Rodzaj paliwa</Label>
                <Select value={fuelType} onValueChange={(v) => setFuelType(v as FuelType)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Wybierz paliwo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="benzyna">⛽ Benzyna</SelectItem>
                    <SelectItem value="diesel">🛢️ Diesel</SelectItem>
                    <SelectItem value="lpg">🟢 LPG</SelectItem>
                  </SelectContent>
                </Select>
                {fuelType === "lpg" && (
                  <p className="text-xs text-muted-foreground rounded-md bg-green-500/5 border border-green-500/20 p-2">
                    💡 Benzyna zostanie automatycznie dodana jako drugie paliwo — będziesz mógł rejestrować tankowania obu paliw.
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="tankCapacity">Pojemność zbiornika {fuelType === "lpg" ? "LPG" : ""} (l)</Label>
                <Input
                  id="tankCapacity"
                  type="number"
                  step="1"
                  min="1"
                  placeholder="np. 50"
                  value={tankCapacity}
                  onChange={(e) => { setTankCapacity(e.target.value); setErrors((prev) => ({ ...prev, tankCapacity: undefined })); }}
                />
                {errors.tankCapacity && (
                  <p className="text-sm text-destructive">{errors.tankCapacity}</p>
                )}
              </div>
              {fuelType === "lpg" && (
                <div className="space-y-2">
                  <Label htmlFor="secondaryTankCapacity">Pojemność zbiornika benzyny (l)</Label>
                  <Input
                    id="secondaryTankCapacity"
                    type="number"
                    step="1"
                    min="1"
                    placeholder="np. 45"
                    value={secondaryTankCapacity}
                    onChange={(e) => { setSecondaryTankCapacity(e.target.value); setErrors((prev) => ({ ...prev, secondaryTankCapacity: undefined })); }}
                  />
                  {errors.secondaryTankCapacity && (
                    <p className="text-sm text-destructive">{errors.secondaryTankCapacity}</p>
                  )}
                </div>
              )}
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
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold border ${FUEL_COLORS[vehicle.fuelType] || "bg-muted text-muted-foreground"}`}>
                      {FUEL_LABELS[vehicle.fuelType] || vehicle.fuelType}
                    </span>
                    {vehicle.fuelType === "lpg" && (
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold border ${FUEL_COLORS.benzyna}`}>
                        +Benzyna
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        openEditDialog(vehicle);
                      }}
                      className="z-10 rounded-md p-2 text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
                      title="Edytuj pojazd"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></svg>
                    </button>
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
                </div>
              </CardHeader>
              <CardContent className="relative">
                <div className="flex items-center gap-2 mb-2 text-xs text-muted-foreground">
                  <span>⛽ {vehicle.tankCapacity}l</span>
                </div>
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

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edytuj pojazd</DialogTitle>
            <DialogDescription>Zmień dane pojazdu.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid gap-4 grid-cols-2">
              <div className="space-y-1">
                <Label>Marka</Label>
                <Input value={editBrand} onChange={(e) => setEditBrand(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Model</Label>
                <Input value={editModel} onChange={(e) => setEditModel(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Rodzaj paliwa</Label>
              <Select value={editFuelType} onValueChange={(v) => setEditFuelType(v as FuelType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="benzyna">⛽ Benzyna</SelectItem>
                  <SelectItem value="diesel">🛢️ Diesel</SelectItem>
                  <SelectItem value="lpg">🟢 LPG</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Pojemność zbiornika {editFuelType === "lpg" ? "LPG" : ""} (l)</Label>
              <Input type="number" value={editTankCapacity} onChange={(e) => setEditTankCapacity(e.target.value)} />
            </div>
            {editFuelType === "lpg" && (
              <div className="space-y-1">
                <Label>Pojemność zbiornika benzyny (l)</Label>
                <Input type="number" value={editSecondaryTankCapacity} onChange={(e) => setEditSecondaryTankCapacity(e.target.value)} />
              </div>
            )}
          </div>
          <DialogFooter className="flex gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setEditDialogOpen(false)} disabled={editing}>Anuluj</Button>
            <Button onClick={handleEditVehicle} disabled={editing}
              className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-white">
              {editing ? "Zapisywanie..." : "Zapisz zmiany"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
