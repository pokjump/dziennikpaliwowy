# Dzienniczek Paliwowy

Aplikacja (PWA) do śledzenia wydatków na paliwo i spalania pojazdów.
Next.js App Router, wdrażana na Cloudflare Workers przez adapter OpenNext.

## Uruchomienie lokalne

```bash
npm run dev
```

Otwórz [http://localhost:3000](http://localhost:3000).

## Baza danych — Cloudflare D1

Dane (pojazdy, tankowania, przypomnienia, odczyty licznika) trzyma baza D1
`dziennikpaliwowy-db`, podpięta jako binding `DB` w `wrangler.jsonc`.
Schemat opisują pliki w `migrations/`.

```bash
npm run db:migrate:local        # migracje na lokalnej bazie (.wrangler/state)
npm run db:migrate              # migracje na bazie produkcyjnej
npm run db:console "SELECT COUNT(*) FROM fuel_entries"
```

`npm run dev` wstrzykuje binding D1 do Next.js przez `initOpenNextCloudflareForDev()`
(patrz `next.config.ts`), więc lokalny dev pracuje na lokalnej kopii bazy — bez
plików JSON i bez połączenia z produkcją.

Typy bindingów trzymamy ręcznie w `src/types/cloudflare.d.ts` — `wrangler types`
nadpisuje globalne typy DOM i psuje kod komponentów.

Jednorazowy import z eksportu starej bazy (Upstash Redis, klucz `dzienniczek_db`):

```bash
node scripts/import-json-to-d1.mjs dzienniczek_db.json > import.sql
npx wrangler d1 execute dziennikpaliwowy-db --remote --file=import.sql
```

## Deploy na Cloudflare Workers

Główny cel wdrożenia, przez [adapter OpenNext](https://opennext.js.org/cloudflare):

```bash
npm run cf:deploy
```

Wymaga jednorazowego `wrangler login` oraz `wrangler secret put OPENAI_API_KEY`
(OCR paragonów). Baza D1 jest podpięta bindingiem, nie sekretem. Konfiguracja
w `wrangler.jsonc` i `open-next.config.ts`. `npm run cf:preview` buduje i uruchamia
podgląd lokalnie przed wdrożeniem.
