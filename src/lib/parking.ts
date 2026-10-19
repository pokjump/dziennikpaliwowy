const API_BASE = "https://app.parkcash.io/api/ExternalParkingTicket";
const PARKCASH_WEB = "https://app.parkcash.io";
export const UBB_PARKING_ID = "01a0574f-4391-4354-b377-c98b43c34f46";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ParkingTicketInfo {
  id: string;
  plateNumber: string;
  price: number;
  parkingName: string;
  parkingStart: string;
}

interface ApiResponse<T> {
  isSuccess: boolean;
  result?: T;
  error?: { code?: number | string; message?: string };
}

export const normalizePlate = (plate: string) => plate.toUpperCase().replace(/\s/g, "");

export function parseParkingFields(body: { plateNumber?: unknown; parkingEmail?: unknown }):
  | { plateNumber: string | null; parkingEmail: string | null }
  | { error: string } {
  const plate = typeof body.plateNumber === "string" ? normalizePlate(body.plateNumber) : "";
  const email = typeof body.parkingEmail === "string" ? body.parkingEmail.trim() : "";
  if (plate && !/^[A-Z0-9]{2,10}$/.test(plate)) {
    return { error: "Numer rejestracyjny może zawierać tylko litery i cyfry." };
  }
  if (email && !EMAIL_RE.test(email)) {
    return { error: "Nieprawidłowy adres email." };
  }
  return { plateNumber: plate || null, parkingEmail: email || null };
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { Accept: "application/json", ...init?.headers } });
  const data = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (!data?.isSuccess || !data.result) {
    throw new Error(data?.error?.message || `Błąd ParkCash (HTTP ${res.status}).`);
  }
  return data.result;
}

export function getTicketInfo(plate: string): Promise<ParkingTicketInfo> {
  const qs = new URLSearchParams({ TicketIdentifier: normalizePlate(plate), ParkingId: UBB_PARKING_ID });
  return call<ParkingTicketInfo>(`${API_BASE}/external-parking-ticket-info?${qs}`);
}

export async function startTicketPayment(plate: string, email: string): Promise<string> {
  const result = await call<{ id: string; paymentUrl?: string }>(`${API_BASE}/start-external-parking-ticket-payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      parkingId: UBB_PARKING_ID,
      ticketIdentifier: normalizePlate(plate),
      email: email.trim(),
      webBaseUrl: PARKCASH_WEB,
    }),
  });
  return (
    result.paymentUrl ||
    `${PARKCASH_WEB}/op/external-ticket-payment-status/${result.id}?parkingId=${UBB_PARKING_ID}`
  );
}
