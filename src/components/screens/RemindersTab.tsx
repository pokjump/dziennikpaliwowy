"use client";

import { GlassCard } from "@/components/ios/GlassCard";
import { BellIcon, CheckIcon, TrashIcon } from "@/components/ios/icons";
import { fmtDate, fmtN } from "@/lib/format";
import type { Reminder, ReminderType } from "@/lib/types";

const REMINDER_TYPE_LABELS: Record<ReminderType, string> = {
  "przegląd": "Przegląd",
  wymiana_oleju: "Wymiana oleju",
  ubezpieczenie: "Ubezpieczenie",
  rejestracja: "Rejestracja",
  inne: "Inne",
};

function statusColor(reminder: Reminder, latestOdometer: number): string {
  if (reminder.done) return "#30D158";
  if (reminder.triggerType === "mileage" && reminder.mileageTarget != null) {
    const remaining = reminder.mileageTarget - latestOdometer;
    if (remaining <= 0) return "#FF453A";
    if (remaining <= 2000) return "#FFD60A";
    return "#0A84FF";
  }
  if (!reminder.dueDate) return "#0A84FF";
  const days = Math.ceil((new Date(reminder.dueDate).getTime() - Date.now()) / 86400000);
  if (days < 0) return "#FF453A";
  if (days <= 14) return "#FFD60A";
  return "#0A84FF";
}

function statusText(reminder: Reminder, latestOdometer: number): string {
  if (reminder.done) return "";
  if (reminder.triggerType === "mileage" && reminder.mileageTarget != null) {
    const remaining = reminder.mileageTarget - latestOdometer;
    if (remaining <= 0) return `${fmtN(Math.abs(remaining))} km po terminie!`;
    return `zostało ${fmtN(remaining)} km`;
  }
  if (!reminder.dueDate) return "";
  const days = Math.ceil((new Date(reminder.dueDate).getTime() - Date.now()) / 86400000);
  if (days < 0) return `${Math.abs(days)} dni po terminie!`;
  if (days === 0) return "dziś!";
  return `za ${days} dni`;
}

export function RemindersTab({
  reminders,
  latestOdometer,
  notifPermission,
  onEnableNotifications,
  onToggle,
  onDelete,
}: {
  reminders: Reminder[];
  latestOdometer: number;
  notifPermission: NotificationPermission;
  onEnableNotifications: () => void;
  onToggle: (reminder: Reminder) => void;
  onDelete: (reminder: Reminder) => void;
}) {
  return (
    <div className="px-4 pt-1">
      {notifPermission !== "granted" && (
        <GlassCard className="mb-3 flex items-center gap-3 px-4 py-3.5">
          <BellIcon />
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-medium">Włącz powiadomienia push</div>
            <div className="mt-0.5 text-[12px] leading-[16px] text-white/55">
              {notifPermission === "denied"
                ? "Powiadomienia są zablokowane — odblokuj je w ustawieniach przeglądarki."
                : "Otrzymuj alerty o terminach i przebiegu nawet gdy aplikacja jest w tle."}
            </div>
          </div>
          {notifPermission !== "denied" && (
            <div
              onClick={onEnableNotifications}
              className="flex-shrink-0 cursor-pointer rounded-full border-[0.5px] border-[rgba(10,132,255,0.4)] px-3.5 py-1.5 text-[13px] font-semibold text-[#0A84FF] active:opacity-70"
            >
              Włącz
            </div>
          )}
        </GlassCard>
      )}

      {reminders.length === 0 ? (
        <div className="mt-1 rounded-[22px] border border-dashed border-white/[0.16] px-6 py-10 text-center">
          <div className="text-[17px] font-semibold">Brak przypomnień</div>
          <div className="mt-1 text-[14px] text-white/60">Dodaj przypomnienie przyciskiem +.</div>
        </div>
      ) : (
        <GlassCard>
          {reminders.map((reminder, i) => {
            const color = statusColor(reminder, latestOdometer);
            const text = statusText(reminder, latestOdometer);
            return (
              <div
                key={reminder.id}
                className="flex items-center gap-3 px-4 py-3"
                style={{ borderTop: i === 0 ? "none" : "0.5px solid rgba(84,84,88,0.5)" }}
              >
                <div
                  onClick={() => onToggle(reminder)}
                  className="flex h-[22px] w-[22px] flex-shrink-0 cursor-pointer items-center justify-center rounded-full border-2"
                  style={{
                    borderColor: reminder.done ? "#30D158" : "rgba(235,235,245,0.35)",
                    background: reminder.done ? "#30D158" : "transparent",
                  }}
                >
                  {reminder.done && <CheckIcon color="#000" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className={`text-[15px] font-medium ${reminder.done ? "text-white/40 line-through" : ""}`}>
                    {REMINDER_TYPE_LABELS[reminder.type] || reminder.type} — {reminder.title}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[12px]" style={{ color: reminder.done ? "rgba(235,235,245,0.4)" : "rgba(235,235,245,0.6)" }}>
                    <span>
                      {reminder.triggerType === "mileage"
                        ? `${fmtN(reminder.mileageTarget ?? 0)} km`
                        : reminder.dueDate
                          ? fmtDate(reminder.dueDate)
                          : "—"}
                    </span>
                    {!reminder.done && text && <span style={{ color }}>· {text}</span>}
                  </div>
                </div>
                <div
                  onClick={() => onDelete(reminder)}
                  className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full active:bg-white/[0.08]"
                >
                  <TrashIcon />
                </div>
              </div>
            );
          })}
        </GlassCard>
      )}
    </div>
  );
}
