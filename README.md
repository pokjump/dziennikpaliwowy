# Dzienniczek Paliwowy

Aplikacja webowa (PWA) do prowadzenia dziennika tankowań, liczenia spalania i kontroli
kosztów utrzymania pojazdów. Interfejs na telefonie wzorowany jest na iOS 26, a na
komputerze aplikacja przechodzi w widok analityczny z interaktywnymi wykresami.

## Funkcje

- **Garaż**: wiele pojazdów, w tym dwupaliwowe (benzyna + LPG), z osobną pojemnością baków.
- **Tankowania**: historia z edycją, spalanie liczone metodą od pełnego do pełnego baku,
  osobno dla każdego rodzaju paliwa.
- **Odczyty licznika**: przebieg zapisywany także poza tankowaniami.
- **Przypomnienia**: terminowe lub według przebiegu, z powiadomieniami push.
- **Dashboard**: koszty, litry, dystans i spalanie w ujęciu rocznym i miesięcznym,
  porównanie miesiąc do miesiąca i ranking pojazdów.
- **Skanowanie paragonów**: odczyt kwoty, litrów, ceny i rabatu ze zdjęcia przez OpenAI Vision.
- **Stacje w pobliżu**: lista i mapa stacji paliw na podstawie lokalizacji użytkownika.
- **Eksport**: historia tankowań do CSV i Excela.
- **Parking UBB**: opłacanie parkingu uczelnianego bezpośrednio z aplikacji.
- **Tryb offline**: wpisy zapisane bez sieci trafiają do IndexedDB i synchronizują się później.
- **Dostęp chroniony hasłem**: wszystkie strony i API wymagają zalogowania.

## Stack technologiczny

| Obszar | Technologie |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components, React Compiler) |
| UI | React 19, TypeScript 5, Tailwind CSS 4, WebGL (efekt Liquid Glass w pasku zakładek) |
| Hosting | Cloudflare Workers przez adapter OpenNext |
| Baza danych | Cloudflare D1 (SQLite) |
| AI | OpenAI API (`gpt-4o-mini`) do odczytu paragonów |
| Mapy i geolokalizacja | Leaflet, OpenStreetMap, Overpass API, Nominatim |
| Offline i PWA | Service Worker, IndexedDB (`idb`), Web App Manifest |
| Eksport | SheetJS (`xlsx`) |
| Jakość kodu | ESLint (`eslint-config-next`), TypeScript strict |

## Architektura

```
przeglądarka (PWA)
  └─ Cloudflare Worker (OpenNext)
       ├─ proxy.ts          weryfikacja sesji dla stron i API
       ├─ app/              strony renderowane na serwerze (SSR)
       ├─ app/api/          route handlery REST
       └─ D1 (binding DB)   pojazdy, tankowania, przypomnienia, odczyty licznika
```

Strony garażu i dashboardu są renderowane na serwerze z danymi z D1, więc aplikacja
otwiera się bez pustego stanu. Historia pojazdu doczytywana jest dopiero po jego otwarciu,
co utrzymuje mały rozmiar odpowiedzi przy wielu pojazdach.

## Struktura projektu

```
migrations/          schemat bazy D1
public/              manifest, ikony, service worker
scripts/             jednorazowy import danych do D1
src/app/             strony i route handlery API
src/components/      komponenty UI (ekrany, arkusze, elementy w stylu iOS, wykresy)
src/lib/             dostęp do bazy, logika domenowa, uwierzytelnianie, narzędzia
src/proxy.ts         ochrona dostępu i przekierowanie starej domeny
```

## Uruchomienie lokalne

Wymagania: Node.js 22 lub nowszy.

```bash
npm install
npm run db:migrate:local
npm run dev
```

Aplikacja działa pod adresem [http://localhost:3000](http://localhost:3000).
`npm run dev` podłącza lokalną kopię bazy D1 (`.wrangler/state`), więc praca lokalna
nie dotyka danych produkcyjnych.

Zmienne środowiskowe dla trybu deweloperskiego umieszcza się w `.env.local`
(wzór w `.env.example`). Bez `APP_PASSWORD` tryb deweloperski działa bez logowania.

## Konfiguracja

| Zmienna | Wymagana | Opis |
| --- | --- | --- |
| `APP_PASSWORD` | tak (produkcja) | Hasło do aplikacji. Bez niego produkcja odpowiada kodem 503. |
| `OPENAI_API_KEY` | tak (OCR) | Klucz OpenAI do skanowania paragonów. |
| `OPENAI_OCR_MODEL` | nie | Model używany do OCR, domyślnie `gpt-4o-mini`. |

Na Cloudflare zmienne ustawia się jako sekrety:

```bash
npx wrangler secret put APP_PASSWORD
npx wrangler secret put OPENAI_API_KEY
```

Zmiana `APP_PASSWORD` unieważnia wszystkie aktywne sesje.

## Baza danych

Schemat znajduje się w katalogu `migrations/`.

```bash
npm run db:migrate:local                          # migracje na bazie lokalnej
npm run db:migrate                                # migracje na bazie produkcyjnej
npm run db:console "SELECT COUNT(*) FROM fuel_entries"
```

Typy bindingów Cloudflare są utrzymywane ręcznie w `src/types/cloudflare.d.ts`, ponieważ
typy generowane przez `wrangler types` nadpisują globalne typy DOM.

## Wdrożenie

Każdy push na gałąź `main` uruchamia automatyczne wdrożenie przez Cloudflare Workers Builds.
Ręczne wdrożenie:

```bash
npm run cf:deploy
```

Podgląd zbudowanego workera lokalnie:

```bash
npm run cf:preview
```

## Skrypty

| Polecenie | Działanie |
| --- | --- |
| `npm run dev` | serwer deweloperski Next.js |
| `npm run build` | build produkcyjny Next.js |
| `npm run lint` | ESLint |
| `npm run cf:preview` | build OpenNext i lokalny podgląd workera |
| `npm run cf:deploy` | build OpenNext i wdrożenie na Cloudflare |
| `npm run db:migrate` | migracje na produkcyjnej bazie D1 |
| `npm run db:migrate:local` | migracje na lokalnej bazie D1 |
| `npm run db:console` | zapytanie SQL do produkcyjnej bazy D1 |
