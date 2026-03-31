export const registerServiceWorker = () => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
        window.addEventListener("load", () => {
            navigator.serviceWorker
                .register("/sw.js")
                .then((registration) => {
                    console.log("Service Worker registered with scope:", registration.scope);
                })
                .catch((error) => {
                    console.error("Service Worker registration failed:", error);
                });
        });
    }
};

export const requestNotificationPermission = async (): Promise<NotificationPermission> => {
    if (typeof window === "undefined" || !("Notification" in window)) {
        return "denied";
    }
    if (Notification.permission === "granted") return "granted";
    const result = await Notification.requestPermission();
    return result;
};

export const showReminderNotification = async (
    title: string,
    body: string,
    tag?: string,
    url?: string
): Promise<void> => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    if ("serviceWorker" in navigator) {
        const registration = await navigator.serviceWorker.ready.catch(() => null);
        if (registration) {
            await registration.showNotification(title, {
                body,
                icon: "/icon-192.svg",
                badge: "/icon-192.svg",
                tag: tag || "reminder",
                data: url ? { url } : undefined,
            });
            return;
        }
    }

    new Notification(title, { body, icon: "/icon-192.svg", tag: tag || "reminder" });
};
