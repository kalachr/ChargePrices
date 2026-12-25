# Charging Prices - EV Charging Price Optimizer, REST API, AI Agent & Mobile/Tesla App

Kompletná webová aplikácia, zabezpečené REST API pre verejnú IP, oficiálny kurzový prepočet Českej národnej banky (ČNB), AI Agent pre extrakciu PDF a `.har` cenníkov (vrátane **Octopus Electroverse** a **Lidl v 10 krajinách**) a offline-first mobilná / in-car aplikácia (**Android, Apple iOS, Tesla Browser**) navrhnutá pre beh v **Dockeri na Raspberry Pi (`linux/arm64`)** aj na lokálnom serveri.

---

## 1. Hlavné funkcie

1. **Finálna 14-stĺpcová tabuľka podľa `Tabulka.xlsx` + prepočet kurzom ČNB**:
   - Presná štruktúra stĺpcov:
     1. `Krajina / Region`
     2. `Kategoria`
     3. `Vlastnik karty / Sluzba`
     4. `Nabijacia siet / Partner`
     5. `Tarif / Program`
     6. `Technologia / Vykon`
     7. `Cena s DPH` (+ zobrazený `🏦 Prepočet ČNB` do zvolenej meny v UI)
     8. `Cena bez DPH`
     9. `Mena`
     10. `Volne minuty`
     11. `Sadzba po limite s DPH`
     12. `Sadzba bez DPH`
     13. `Mesacny pausal s DPH`
     14. `Poznamka`
   - Obsahuje **350 cenníkových položiek** (**ZSE Drive**, **ČEZ FutureGo**, **E.ON Drive CZ & EU Roaming**, **PRE POINT**, **Octopus Electroverse**, **Lidl nabíjanie v 10 krajinách** — `Lidl Plus` aj `Bez registrácie` pre SK, CZ, DE, AT, PL, HR, SI, FR, GB, CH vrátane časových a parkovacích limitov) a umožňuje priamy export do **`Tabulka.xlsx`** a **`Tabulka.csv`**.

2. **Oficiálny kurzový prepočet Českej národnej banky (`src/cnbService.js` — `api.cnb.cz`)**:
   - Automatické sťahovanie aktuálneho denného kurzového lístka z oficiálneho REST API ČNB (`https://api.cnb.cz/cnbapi/exrates/daily?lang=EN`, dokumentácia: `https://api.cnb.cz/cnbapi/swagger-ui.html`).
   - Všetky ceny v cudzej mene (mimo `CZK` alebo mimo používateľom zvolenej výstupnej meny `CZK`, `EUR`, `PLN`, `GBP`, `CHF`, `HUF`, `DKK`, `USD`) sa automaticky prepočítavajú presným kurzom ČNB s prihliadnutím na jednotkové množstvo (`amount` 1 alebo 100) v kalkulačke, na mape aj v cenníkovej tabuľke.

3. **Rozdelená 3-vrstvová architektúra reálnych nabíjacích staníc (`Open Charge Map` + `data.europa.eu` + Národné registre)**:
   - Obsahuje **11 030+ 100 % reálnych nabíjacích lokalít** a **31 500+ fyzických nabíjacích bodov** v Európe (**0 syntetických staníc**), z toho **4 666 reálnych nabíjacích staníc (10 271 fyzických nabíjacích bodov) len v Českej republike** (MPO ČR `data.gov.cz` + Open Charge Map + `data.europa.eu` + OpenStreetMap), **850+ v SR**, **1 230+ v Nemecku (`BNetzA`)**, **619+ vo Švajčiarsku (`SFOE` Live OICP)** a tisíce ďalších v AT, PL, HU, SI, HR, IT, DK, FR, GB.
   - Architektúra je čisto rozdelená na menšie nezávislé časti:
     1. **Part 1 (`src/euDataPortalService.js` — `data.europa.eu` Catalog Discovery)**: Vyhľadáva oficiálne národné datasety cez `data.europa.eu/api/hub/search/search` a `data.gov.cz/sparql`.
     2. **Part 2 (`src/chargingPointsService.js` + `src/openChargeMapService.js` — Get Charging Points)**: Statický register nabíjacích bodov, výkonu (`kW`), konektorov a adries s bezkľúčovým aj API syncom z Open Charge Map a národných registrov.
     3. **Part 3 (`src/chargingStatusService.js` — Get Status for Charging Points)**: Samostatná ľahká vrstva pre živú obsadenosť konektorov (`FREE` / `OCCUPIED` / `OUT_OF_SERVICE`) napojená na živý OICP `EVSEStatuses` feed (`data.geo.admin.ch`), Open Charge Map `StatusTypeID` a TomTom `chargingAvailability`.

4. **Globálne vyhľadávanie podľa adresy, ulice, mesta a plná podpora GPS (`src/geocodeService.js`)**:
   - Trvalo viditeľná horná vyhľadávacia lišta (`#globalAddressInput`) nad záložkami aj na mape (`#mapAddressInput`) s viacslovným tokenizovaným našepkávačom ulíc, adries a miest (`/api/geocode`) a spätným geokódovaním (`/api/reverse-geocode`) fungujúcim online (OpenStreetMap Nominatim) aj 100 % offline.
   - Tlačidlá **`📍 GPS Poloha`** a **`🛰️ Živé GPS`** (`watchPosition`), výber okruhu v `km`, kliknutie na mapu pre výber bodu záujmu a priame spustenie navigácie do Google Maps.

5. **Peňaženka viacerých kariet a taríf súčasne (Multi-Card & Multi-Tariff Wallet)**:
   - Používateľ si môže do svojho profilu pridať **viacero kariet a taríf od rôznych operátorov naraz** (napr. `Octopus Electroverse`, `Lidl Plus`, `ZSE Drive`, `CEZ FutureGo`, `PRE POINT`, `E.ON Drive CZ`).
   - Kalkulačka najlepšej ceny, mapa aj tabuľka automaticky porovnajú všetky vybrané karty naraz v jednotnej zvolenej mene podľa kurzu ČNB.

6. **Octopus Electroverse – Online Kontrola, JSON Sync & `.har` Extractor (`src/octopusService.js` + `src/harAgent.js`)**:
   - Živá diagnostika `GET /api/octopus/status` overuje dostupnosť `https://electroverse.com/map` (`HTTP 200`), zisťuje stav API (`HTTP 403 UNAUTHORIZED` chránené cez Google reCAPTCHA + 6-miestny e-mailový OTP kód `verifyOneTimePasscode`), kontroluje lokálny súbor `tmp/electroverse.com.har` a potvrdzuje **34 aktívnych taríf Octopus Electroverse** v databáze.
   - Po prihlásení používateľa vo vlastnom prehliadači cez e-mailový kód je možné nahrať exportovaný `.har` súbor (`POST /api/ai/parse-har`) alebo priamo vložiť JSON odpoveď z DevTools (`POST /api/octopus/sync`).

7. **Počet konektorov a živá obsadenosť portov práve teraz (`FREE` / `OCCUPIED` / `OUT_OF_SERVICE`)**:
   - Detail každého portu zobrazuje typ konektora (`CCS2`, `Type 2`, `CHAdeMO`), reálny výkon (`kW`) a stav (`VOĽNÝ` / `OBSADENÝ` / `MIMO PREVÁDZKY`) s možnosťou filtrovania **„🟢 Iba voľné práve teraz“**.

8. **Zabezpečenie pre verejnú IP, Používateľské účty a Admin správa rolí (`src/authService.js`)**:
   - Hashovanie hesiel cez `crypto.scrypt`, podpísané `HMAC-SHA256` tokeny (`HttpOnly; SameSite=Strict`), IP rate-limiter proti brute-force útokom (`429`), prísne RBAC (`user` vs. `admin`) a bezpečnostné hlavičky (`CSP`, `X-Frame-Options: DENY`, `nosniff`).

9. **AI Agent pre čítanie PDF cenníkov (`src/pdfAgent.js`) & Offline-First PWA (`Service Worker v4` + `IndexedDB`)**:
   - Extrakcia PDF cenníkov zo zložky `tmp/*.pdf` cez lokálne Ollama LLM alebo deterministický parser.
   - Network-first Service Worker (`ev-charging-pwa-v4`): ak je server zastavený, stránka v prehliadači jasne zobrazí stav offline režimu namiesto tichého podávania zastaranej cache; pri výpadku internetu funguje kompletný výpočet cien aj mapa offline z `IndexedDB`.

---

## 2. Predvolené účty a Bezpečné nasadenie na verejnú IP

Pri prvom štarte sa vytvoria dva účty:
- **Admin**: `admin` / `AdminEv2026!` (rola `admin`)
- **Vodič (ukážkový účet)**: `driver` / `DriverEv2026!` (rola `user`)

> **Dôležité pred vystavením na verejnú IP:**
> 1. Nastavte silný tajný kľúč `JWT_SECRET` (min. 32 náhodných bajtov) a vlastné `ADMIN_INITIAL_PASSWORD` v `docker-compose.yml` alebo premenných prostredia.
> 2. Po prvom prihlásení si zmeňte heslo cez tlačidlo **`Prihlásiť / Účet` -> `Zmena hesla`**.
> 3. Pre HTTPS na verejnej IP odporúčame pred port `3000` zaradiť reverznú proxy s automatickým Let's Encrypt certifikátom (napr. Caddy alebo Nginx Proxy Manager).

---

## 3. Spustenie na Raspberry Pi (Docker Compose)

```bash
export JWT_SECRET="$(openssl rand -hex 32)"
export ADMIN_INITIAL_PASSWORD="ZmenteTotoHeslo2026!"
export OCM_API_KEY=""      # Voliteľný bezplatný kľúč z openchargemap.org
export TOMTOM_API_KEY=""   # Voliteľný bezplatný kľúč z developer.tomtom.com (2500 req/deň zdarma)
export HERE_API_KEY=""     # Voliteľný bezplatný kľúč z platform.here.com (30000 req/mesiac zdarma)

docker compose up -d --build
docker exec -it ev-charging-ollama ollama pull llama3.2:3b
```

---

## 4. Lokálne spustenie bez Dockeru

Aplikácia nevyžaduje žiadne externé `npm` balíčky (využíva natívne moduly Node.js >= 20 vrátane systémových TLS certifikátov a proxy cez `src/runWithEnv.js`):

```bash
# Spustenie servera na http://localhost:3000
npm start

# Spustenie kompletných end-to-end a bezpečnostných testov
npm test
```

---

## 5. Mobilná aplikácia (Android, Apple iOS, Tesla)

- **Tesla Browser**: Otvorte `http://<IP_SERVERA>:3000` v prehliadači vozidla Tesla a kliknite na tlačidlo **`🚗 Tesla Režim`** v hornej lište.
- **Apple iOS (iPhone / iPad)**: Otvorte v Safari -> **Zdieľať (Share)** -> **Pridať na plochu (Add to Home Screen)**.
- **Android**: Otvorte v Chrome -> **Inštalovať aplikáciu (Install App)** alebo použite [capacitor.config.json](../capacitor.config.json).

---

## 6. Prehľad REST API Endpointov

### Verejné / Čítacie a Výpočtové Endpointy
| Metóda | Endpoint | Popis |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Healthcheck servera, počet riadkov cenníka (`350`), staníc (`11 030+`, v ČR `4 666` staníc / `10 271` bodov), stav ČNB kurzov a týždenného online syncu |
| `GET` | `/api/sync?light=true` | Rýchly štartovací sync (`<50 ms`) bez viacmegabajtového poľa staníc |
| `GET` | `/api/eu-data/catalog` | Part 1: Vyhľadávanie oficiálnych národných EV datasetov na `data.europa.eu` |
| `GET` | `/api/charging-points` | Part 2: Statický register nabíjacích bodov (`country`, `bbox`, `nearLat`, `nearLng`, `compact=true`) |
| `GET` | `/api/charging-points/summary` | Part 2: Súhrn počtu staníc a fyzických nabíjacích bodov podľa krajín |
| `POST` | `/api/charging-points/sync` | Part 2: Modulárna synchronizácia vybraných krajín z `data.europa.eu` a `Open Charge Map` |
| `GET` | `/api/charging-points/status` | Part 3: Ľahký snapshot aktuálnej obsadenosti portov (`FREE` / `OCCUPIED` / `OUT_OF_SERVICE`) |
| `POST` | `/api/charging-points/status/refresh` | Part 3: Živá aktualizácia obsadenosti konektorov (OICP / Open Charge Map / TomTom / Telemetry) |
| `GET` | `/api/octopus/status` | Živá kontrola sťahovania z Octopus Electroverse (`electroverse.com`), stavu `.har` a aktívnych taríf |
| `POST` | `/api/octopus/sync` | Extrakcia cien a staníc z JSON odpovede Octopus Electroverse |
| `GET` | `/api/cnb-rates` | Aktuálny denný kurzový lístok ČNB (`api.cnb.cz/cnbapi/exrates/daily`) pre prepočet mien |
| `POST` | `/api/cnb-rates/refresh` | Okamžitá online aktualizácia kurzového lístka z ČNB API |
| `GET` | `/api/sync` | Kompletná synchronizácia pre mobilnú/offline aplikáciu (cenníky, stanice, kurzy ČNB, `.har` a `.pdf` zoznam) |
| `GET` | `/api/prices` | Filtrovanie cenníkov (`country`, `category`, `cardOwner`, `network`, `tariff`, `technology`, `q`) |
| `POST` | `/api/best-price` | Výpočet najlepšej ceny pre `kwh`, `minutes`, `technology`, `network`, `country`, `displayCurrency` (prepočet ČNB) a peňaženku `wallet[]` |
| `GET` | `/api/stations` | Zoznam staníc obohatený o `bestPrice` v zvolenej mene, vzdialenosť od GPS (`nearLat`, `nearLng`, `radiusKm`) a voľné porty (`onlyAvailable`) |
| `GET` | `/api/geocode` | Vyhľadávanie adresy, ulice alebo mesta (`q`, voliteľne `autoSyncStations=true`) |
| `GET` | `/api/reverse-geocode` | Prevod GPS súradníc (`lat`, `lng`) na čitateľnú adresu a mesto |
| `GET` | `/api/stations/sync-status` | Stav automatickej týždennej online synchronizácie nabíjacích staníc (`intervalDays: 7`, `lastOnlineSyncAt`, `nextScheduledSyncAt`) |
| `POST` | `/api/stations/sync-online` | Spustenie online synchronizácie národných registrov nabíjacích staníc (MPO ČR, BNetzA, SFOE, OCM, OSM) |
| `POST` | `/api/stations/live-status` | Živá aktualizácia obsadenosti portov (`FREE`/`OCCUPIED`) |
| `POST` | `/api/stations/refresh` | Stiahnutie a uloženie staníc v okolí GPS |
| `POST` | `/api/ai/parse-har` | Extrakcia cien a staníc zo súboru `.har` (napr. Octopus Electroverse `tmp/electroverse.com.har`) s detekciou e-mailového OTP kódu |
| `POST` | `/api/ai/chat` | Konverzačný AI Agent pre otázky k cenám nabíjania |
| `GET` | `/api/export/xlsx` | Stiahnutie aktuálnej databázy ako Excel súbor `Tabulka.xlsx` |
| `GET` | `/api/export/csv` | Stiahnutie aktuálnej databázy ako `Tabulka.csv` (UTF-8 s BOM) |

### Autentifikácia a Používateľský účet (`requireAuth`)
| Metóda | Endpoint | Popis |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Registrácia nového používateľského účtu (`role: 'user'`) |
| `POST` | `/api/auth/login` | Prihlásenie menom a heslom (chránené IP rate-limiterom) |
| `POST` | `/api/auth/logout` | Odhlásenie a zneplatnenie `HttpOnly` cookie |
| `GET` | `/api/auth/me` | Informácie o prihlásenom účte a uloženej peňaženke kariet |
| `PUT` | `/api/auth/profile` | Synchronizácia peňaženky viacerých kariet/taríf na server |
| `POST` | `/api/auth/change-password` | Bezpečná zmena hesla |

### Chránené Admin Endpointy (`requireAdmin` — vyžaduje rolu `admin`)
| Metóda | Endpoint | Popis |
| :--- | :--- | :--- |
| `POST` | `/api/prices` | Pridanie novej položky alebo hromadný import cenníka |
| `PUT` | `/api/prices/:id` | Manuálna úprava ceny alebo atribútov existujúceho riadku |
| `DELETE` | `/api/prices/:id` | Odstránenie cenníkového riadku |
| `POST` | `/api/prices/reset` | Obnovenie predvolených 350 cenníkových riadkov |
| `POST` | `/api/ai/parse-pdf` | AI extrakcia PDF cenníka a uloženie do databázy (`autoImport: true`) |
| `POST` | `/api/ai/config` | Nastavenie Ollama servera a kurzov |
| `GET/POST` | `/api/stations/providers` | Konfigurácia API kľúčov (`OCM_API_KEY`, `TOMTOM_API_KEY`, `HERE_API_KEY`) |
| `POST` | `/api/stations` | Manuálne pridanie alebo úprava nabíjacej stanice |
| `GET/POST/PUT/DELETE` | `/api/admin/users*` | Správa používateľských účtov a rolí (`user` / `admin`) |
