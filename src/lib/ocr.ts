import type { FuelType } from "./types";

export interface ReceiptScanResult {
  date: string | null;
  fuelType: FuelType | null;
  liters: number | null;
  pricePerLiter: number | null;
  discountedPricePerLiter: number | null;
}

async function resizeImage(file: File, maxDimension = 1600, quality = 0.85): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    return blob || file;
  } catch {
    return file;
  }
}

export async function scanReceipt(file: File): Promise<ReceiptScanResult> {
  const image = await resizeImage(file);

  const formData = new FormData();
  formData.append("image", image, "receipt.jpg");

  const res = await fetch("/api/ocr-receipt", { method: "POST", body: formData });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || "Błąd podczas skanowania paragonu.");
  }
  return data as ReceiptScanResult;
}
