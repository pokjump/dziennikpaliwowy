import type { Metadata } from "next";
import Script from "next/script";
import { SessionGuard } from "@/components/SessionGuard";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dzienniczek Paliwowy",
  description:
    "Śledź wydatki na paliwo i monitoruj spalanie swoich pojazdów.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Paliwo",
  },
};

export const viewport = {
  themeColor: "#0a0a0c",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl">
      <body>
        <Script id="sw-register" strategy="afterInteractive">
          {`
               if ('serviceWorker' in navigator) {
                 window.addEventListener('load', function() {
                   navigator.serviceWorker.register('/sw.js').then(function(registration) {
                     console.log('ServiceWorker registration successful with scope: ', registration.scope);
                   }, function(err) {
                     console.log('ServiceWorker registration failed: ', err);
                   });
                 });
               }
            `}
        </Script>
        <SessionGuard />
        {children}
      </body>
    </html>
  );
}
