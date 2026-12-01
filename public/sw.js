const CACHE_NAME = 'dzienniczek-paliwowy-v5';
const urlsToCache = [
    '/manifest.json',
    '/icon-192.svg',
    '/icon-512.svg'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                return cache.addAll(urlsToCache);
            })
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    if (event.request.url.includes('/api/')) {
        return;
    }

    event.respondWith(
        fetch(event.request).then((response) => {
            const url = new URL(event.request.url);
            if (event.request.mode === 'navigate' && url.pathname === '/' && response.ok && !response.redirected) {
                const copy = response.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put('/', copy));
            }
            return response;
        }).catch(() => {
            return caches.match(event.request).then(response => {
                if (response) {
                    return response;
                }
                if (event.request.mode === 'navigate') {
                    return caches.match('/');
                }
                return new Response('Network error and no cache available', {
                    status: 408,
                    headers: { 'Content-Type': 'text/plain' },
                });
            });
        })
    );
});

self.addEventListener('push', (event) => {
    let data = { title: 'Dzienniczek Paliwowy', body: 'Masz nowe przypomnienie!', icon: '/icon-192.svg' };
    if (event.data) {
        try {
            data = { ...data, ...event.data.json() };
        } catch {
            data.body = event.data.text();
        }
    }
    event.waitUntil(
        self.registration.showNotification(data.title, {
            body: data.body,
            icon: data.icon || '/icon-192.svg',
            badge: '/icon-192.svg',
            tag: data.tag || 'reminder',
            data: data.url ? { url: data.url } : undefined,
            requireInteraction: true,
        })
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const url = (event.notification.data && event.notification.data.url) || '/';
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
            for (const client of clientList) {
                if (client.url.includes(self.location.origin) && 'focus' in client) {
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow(url);
            }
        })
    );
});

self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
        const { title, body, tag, url } = event.data;
        self.registration.showNotification(title || 'Dzienniczek Paliwowy', {
            body: body || '',
            icon: '/icon-192.svg',
            badge: '/icon-192.svg',
            tag: tag || 'reminder',
            data: url ? { url } : undefined,
            requireInteraction: false,
        });
    }
});
