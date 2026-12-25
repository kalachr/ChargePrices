# Charging Prices - EV Charging Price Optimizer & ABRP Tesla HUD

Online kalkulácia a porovnávanie reálnych cien nabíjania elektromobilov (ZSE Drive, ČEZ FutureGo, PRE POINT, E.ON Drive, OMV eMotion, Octopus Electroverse, Lidl Plus, ÖAMTC, Tesla Supercharger) v prostredí ABRP a integrovanej webovej aplikácie.

Kompletná dokumentácia sa nachádza v [docs/README.md](docs/README.md).

## Rýchly štart

### 1. Lokálne spustenie (Node.js >= 20, bez externých závislostí)
```bash
npm start
# Server beží na porte 3003: http://localhost:3003
```

### 2. Predvolené účty a prihlásenie
- **Administrátorský účet (`chargingev`)**:
  - Prihlasovacie meno: `chargingev`
  - Heslo: `ChargingEv2026!` *(konfigurovateľné cez `CHARGINGEV_INITIAL_PASSWORD`)*
  - Rola: `admin` s predkonfigurovanou multikartovou peňaženkou
- **Základný admin účet**: `admin` / `AdminEv2026!`
- **Vodičský účet**: `driver` / `DriverEv2026!`

### 3. Nasadenie na Raspberry Pi 4 (Docker Compose)
Aplikácia je predvolene nakonfigurovaná na port **3003** pre bezproblémový beh popri iných službách:
```bash
docker compose up -d --build
```
Dostupná na subpath: `https://tesla.kalachovi.cz/abrp` (Nginx reverzná proxy konfigurácia je pripravená v `nginx/ev-charging.conf`).

### 4. Automatické aktualizácie priamo z GitHubu
Aplikácia sa vie automaticky aktualizovať z repozitára `https://github.com/kalachr/ChargePrices`:
- **In-App & Webhook:** `GET /api/system/version`, `POST /api/admin/system/update`, `POST /api/webhook/github`
- **Raspberry Pi automatický skript:** `scripts/auto-update.sh` (sťahuje aktualizácie, zálohuje `data/`, prestavia kontajner a overí zdravie)
- **Automatický časovač (systemd timer):** `scripts/chargeprices-updater.timer` (kontrola každých 6 hodín)

### 5. Verifikačné a bezpečnostné testy
```bash
npm test
npm run test:providers
```
