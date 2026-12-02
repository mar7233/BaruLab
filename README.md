# BaruLab — Secure Laboratory Showcase and Service Request System

[![CI](https://github.com/mar7233/BaruLab/actions/workflows/ci.yml/badge.svg)](https://github.com/mar7233/BaruLab/actions/workflows/ci.yml)

A Cyber Security course project. It showcases the student laboratories of the Faculty of Engineering, Architecture and Design
and the Faculty of Science at Bartın University, and lets students request to use them.

- **Student**: can register only with `studentnumber@ogrenci.bartin.edu.tr` (the number is taken from the e-mail), creates requests and sees only their own requests.
- **Lab manager**: approves or rejects requests only for the labs they are responsible for, and updates device status.
- **System administrator**: opens staff accounts, assigns roles and labs, monitors security records and removes IP blocks.
- **Security auditor**: **read-only** access to the audit log and security alerts (separation of duties); cannot change users, requests or devices.

Frontend: React 19 + Vite + TypeScript + Tailwind v4 + Motion · Backend: Node.js + Express 5 + Drizzle ORM · Database: PostgreSQL 16

![Home page](docs/screenshots/01-ana-sayfa.png)

## Contents
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [How accounts are created](#how-accounts-are-created)
- [Security measures](#security-measures)
- [Setup (Windows + VS Code)](#setup-windows--vs-code)
- [Live demo (Render)](#live-demo-render)
- [Folder structure](#folder-structure)

## Screenshots
The screenshots were taken with demo accounts and contain no real personal data.

### Showcase
| Lab showcase | Laboratories |
|---|---|
| ![](docs/screenshots/01b-laboratuvar-vitrini.png) | ![](docs/screenshots/02-laboratuvarlar.png) |
| **Lab details** | **Device list and status** |
| ![](docs/screenshots/03-laboratuvar-detay.png) | ![](docs/screenshots/03b-cihaz-listesi.png) |

### Authentication
| Login + phishing warning | Registration + password policy | 2FA for staff |
|---|---|---|
| ![](docs/screenshots/04-giris-oltalama-uyarisi.png) | ![](docs/screenshots/04b-kayit-sifre-politikasi.png) | ![](docs/screenshots/06-iki-adimli-dogrulama.png) |

### Student and lab manager
| Request form (PDF only) | Student panel + account security | Manager's request screen |
|---|---|---|
| ![](docs/screenshots/05-talep-formu.png) | ![](docs/screenshots/07-ogrenci-panel-hesap-guvenligi.png) | ![](docs/screenshots/08-sorumlu-talepler.png) |

### Security management
| Security alerts and IP blocks (detection + response) | Hash-chained audit log |
|---|---|
| ![](docs/screenshots/09-guvenlik-uyarilari.png) | ![](docs/screenshots/10-denetim-kaydi-zincir.png) |
| **Users and roles** | **Security auditor (read-only)** |
| ![](docs/screenshots/11-kullanicilar-roller.png) | ![](docs/screenshots/13-guvenlik-denetmeni.png) |
| **Security guide for users** | **Unauthorized access blocked** |
| ![](docs/screenshots/12-guvenlik-rehberi.png) | ![](docs/screenshots/14-yetkisiz-erisim-403.png) |

## Architecture
```
Browser (React SPA)
   │  HTTPS · __Host- cookie (HttpOnly, Secure, SameSite=Strict) · X-CSRF-Token
   ▼
Express API ── Helmet (CSP, HSTS, X-Frame-Options: DENY) ── IP block ── rate limit
   │           session + role (RBAC) + object-level authorization (IDOR) ── zod validation
   │           audit log ──► alert / e-mail / automatic IP block
   ▼
PostgreSQL ── least-privilege application role · AES-256-GCM encrypted fields
              audit_logs: hash chain + trigger that blocks UPDATE/DELETE
              rate_limits, ip_blocks (survive restarts)
```

| Role | Permissions |
|---|---|
| Student | Their own requests |
| Lab manager (2FA) | Requests and devices of their own labs only |
| System administrator (2FA) | Staff, roles, security alerts, removing IP blocks |
| Security auditor (2FA) | **Read-only** access to the audit log and alerts |

## How accounts are created

| Account | How |
|---|---|
| Student | **Sign Up** on the site → `studentnumber@ogrenci.bartin.edu.tr` → verify with the link in the e-mail |
| First system administrator | Once, from the terminal: `cd server` → `npm run create-admin -- name.surname@bartin.edu.tr "Name Surname"` → set the password from the printed link → set up 2FA at first login |
| Other administrators / lab managers / security auditors | The administrator goes to **Management → Users and roles → Open staff account**; the person receives an invitation e-mail |

Staff cannot register themselves; this prevents fake "manager" accounts.

## Downloading the videos and photos (optional)
The home page videos (Pexels) and background photos (Unsplash) are loaded from the internet. If there is no internet during
the presentation, first run `npm run media:download` in the project root; the files are saved to `public/media` and the site uses them first.

- The home page video has no text on it: aerial footage of Amasra (Bartın) and lab footage play in turn.
- Every lab has **its own** cover photo (`src/data/medya.ts` → `LAB_FOTO`). These are representative stock photos;
  the university's real lab photos are in the **"Lab photos" capsule** on the lab page and appear only when it is opened.

## Security measures

| Scenario | Measure | Code |
|---|---|---|
| Trying to log into someone else's account | Argon2id password hashing, e-mail verification, TOTP 2FA for staff (replay blocked), HttpOnly + Secure + SameSite=Strict `__Host-` cookie, session renewal at login, 15 min idle / 8 h absolute session timeout, generic error messages that prevent user enumeration | `server/src/routes/auth.ts`, `middleware/auth.ts` |
| A student viewing another student's request | Every query is filtered by the logged-in user (the id in the URL is not trusted), unguessable UUIDs, 404 + critical log entry on unauthorized access | `routes/requests.ts` (`loadAuthorized`) |
| Many password attempts | Limits per IP (50 / 15 min) and per account (5 attempts → 15 min lock), 2FA, limits on registration and e-mail sending | `middleware/rateLimit.ts`, `routes/auth.ts` |
| Theft of user data | HTTPS + HSTS, Helmet (CSP, frame blocking, nosniff), student number and 2FA secret encrypted with AES-256-GCM, only SHA-256 hashes of session and e-mail tokens are stored, parameterized queries (SQL injection), least-privilege database role | `index.ts`, `lib/crypto.ts`, `sql/setup-database.sql` |
| Malicious file upload | PDF only: extension, MIME, 5 MB, `%PDF-` signature, `%%EOF`, double extension and JavaScript/embedded file checks; stored outside the web root under a random name, SHA-256 integrity check, served only as a download | `lib/upload.ts`, `routes/requests.ts` |
| Unauthorized staff changing a request | Role-based access + object-level checks (a manager only for their own lab), state machine (only Pending → Approved/Rejected), version lock, a student account cannot be promoted to staff | `middleware/auth.ts`, `routes/requests.ts`, `routes/admin.ts` |
| Denying a change (repudiation) | **Tamper-proof, hash-chained** audit log with who/what/when/IP + before/after values; a database trigger blocks UPDATE/DELETE; chain verification | `lib/audit.ts`, `drizzle/0001_audit_protection.sql` |
| Cross-site request forgery (CSRF) | Origin check + session-bound `X-CSRF-Token` + SameSite=Strict | `middleware/auth.ts` |
| An attack going unnoticed (**detection**) | Critical events are listed in *Management → Security alerts* and e-mailed to administrators/auditors; the "reviewed" mark is stored with who/when | `lib/alerts.ts`, `routes/security.ts` |
| An attack continuing (**response**) | An IP that causes 5 critical events in 10 minutes is automatically blocked for 60 minutes (in the database); the administrator can remove the block | `lib/alerts.ts` |
| Login with a stolen password (phishing, keylogging) | E-mail to the user on login from a new device; recent logins and failed attempts on the *Account security* card; "log out of all sessions"; phishing warning on the login page and the `/guvenlik` guide | `routes/auth.ts`, `components/HesapGuvenligi.tsx` |
| An administrator acting unchecked | A separate **Security Auditor** role: read-only access to the records, 2FA required | `routes/security.ts` |
| Attempt counters resetting on server restart | Rate limits are stored in PostgreSQL (`rate_limits`) | `middleware/rateLimit.ts` |
| Data loss | Daily **AES-256-GCM encrypted** backup, SHA-256, automatic verification, restore | `scripts/backup.ts`, `scripts/restore.ts` |
| Visitor data going to third parties (KVKK) | Fonts are served with the site; Google Fonts is not used and the CSP does not allow it | `src/main.tsx`, `index.ts` |
| Reconnaissance / information gathering | `robots.txt` contains no hidden paths, `security.txt`, version information and stack traces are hidden | `public/`, `lib/http.ts` |

Mapping to the course topics (CIA, risk analysis, data classification, attack classes): **`docs/GUVENLIK-ANALIZI.md`**  
OWASP ZAP scan steps: **`docs/ZAP-TESTI.md`**

Automated attack tests (72 scenarios): `cd server && npm run test:security`

## Setup (Windows + VS Code)

Requirements: **Node.js 20+**, **PostgreSQL 16** (https://www.postgresql.org/download/windows/ — note the `postgres` password during installation), **mkcert** (local HTTPS).

### 1) Database
Change the two passwords in `server/sql/setup-database.sql`, then:
```powershell
cd server
psql -U postgres -f sql/setup-database.sql
```
(If `psql` is not found: `"C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -f sql/setup-database.sql`)

### 2) Server settings
```powershell
cd server
npm install
copy .env.example .env
npm run gen:keys        # paste the two printed lines into .env
```
In `.env`, set the passwords in `DATABASE_URL` and `DIRECT_DATABASE_URL` to the ones from step 1.
```powershell
npm run db:migrate      # creates the tables and the audit log protection
npm run db:seed         # loads the 14 labs and their devices
npm run create-admin -- name.surname@bartin.edu.tr "Name Surname"
```
The last command prints a link: open it while the server is running and set the administrator password. 2FA is set up
with a phone at the first login (Google/Microsoft Authenticator).

### 3) Local HTTPS certificate
```powershell
winget install FiloSottile.mkcert
mkcert -install
cd ..                   # project root folder
mkdir certs
mkcert -key-file certs/localhost-key.pem -cert-file certs/localhost.pem localhost 127.0.0.1
```

### 4) Running (two terminals)
```powershell
# Terminal 1
cd server
npm run dev

# Terminal 2 (project root)
npm install
npm run dev
```
Browser: **https://localhost:5173**

In development mode, e-mails (verification, password reset, staff invitation) are **printed in Terminal 1**; open the link from there.
For real e-mail, add `SMTP_URL` to `.env`.

### Rebuilding the database from scratch (deleting all users)
Double-click **`VERITABANI-SIFIRLA.bat`** in the project root (type `EVET` to confirm):
1. The `barulab` database is dropped and recreated empty (`server/sql/reset-database.sql`, asks for the `postgres` password).
2. Old uploaded files (`server/storage/uploads`) are deleted.
3. `DATA_KEY` / `HMAC_KEY` are regenerated (old encrypted data can no longer be read).
4. The tables and the 14 labs are loaded and the first administrator account is created.

The audit log **cannot be deleted** by the application; a clean start is possible only when the database superuser
recreates the database. This is a deliberate security design.

For daily use, **`BASLAT.bat`** opens the API server in a separate window and the site at https://localhost:5173.

> `npm run test:security` adds test users to the database. If you ran the tests before the presentation,
> clean up again with `VERITABANI-SIFIRLA.bat`.

### Backups
| File | Purpose |
|---|---|
| `YEDEK-AL.bat` | Takes an encrypted backup → `server/storage/backups` (the last 14 are kept) |
| `YEDEK-ZAMANLA.bat` | Automatic backup every day at 18:00 with Windows Task Scheduler |
| `YEDEKTEN-GERI-YUKLE.bat` | Verifies and restores the chosen backup (later changes are lost) |

Backups are encrypted with a key derived from `DATA_KEY`. Because `VERITABANI-SIFIRLA.bat` regenerates the key,
**old backups cannot be opened after a reset**. Also copy the backup folder to an external disk regularly.
If `pg_dump` is not found, add `PG_BIN="C:\Program Files\PostgreSQL\16\bin"` to `server/.env`.

### Useful commands (in the server folder)
| Command | Purpose |
|---|---|
| `npm run test:security` | Runs the attack scenarios (while the server is running; adds test users) |
| `npm run backup` | Takes an encrypted backup (`storage/backups`) |
| `npm run restore -- <file>` | Loads a backup into an empty database (use `YEDEKTEN-GERI-YUKLE.bat`) |
| `npm run audit:verify` | Checks whether the audit log chain has been broken |
| `npm run typecheck` | TypeScript check |
| `npm run db:generate` | Generates a new migration when `src/db/schema.ts` changes |

## Live demo (Render)
With the `render.yaml` in the repository, the site can be published on the internet for free (Render Blueprint: web service + PostgreSQL).
The keys are generated randomly by Render and never go into Git; demo e-mails are written to the Render log, and search engines
do not list the site (`noindex`). Step-by-step setup and the limits of the free plan: **[`docs/CANLI-YAYIN.md`](docs/CANLI-YAYIN.md)**

## Folder structure
```
src/                       React frontend
  data/labs.ts             14 labs (the server also reads from this file)
  lib/api.ts               API client (CSRF header, roles)
  components/              Layout, HesapGuvenligi, lab showcase…
  pages/                   AnaSayfa, Laboratuvarlar, LabDetay, Talep, Panel, Yonetim, Giris, Kayit,
                           HesapIslemleri, GuvenlikRehberi
server/
  src/routes/              auth, requests (student + manager), admin, security (audit, alerts, IP blocks)
  src/middleware/          session/CSRF/role, persistent rate limiting
  src/lib/                 crypto, password (Argon2id), audit (hash chain), alerts (detection + response),
                           backup (encrypted backup), upload (PDF validation), mail
  src/scripts/             migrate, seed, create-admin, bootstrap-admin, backup, restore,
                           rotate-keys, verify-audit, security-test (72 scenarios)
  drizzle/                 SQL migration files
  sql/                     database and role setup, and reset
docs/
  GUVENLIK-ANALIZI.md      mapping to the course topics (CIA, risk, data classification…)
  ZAP-TESTI.md             OWASP ZAP scan
  CANLI-YAYIN.md           publishing on Render
  screenshots/             README images
render.yaml                Render Blueprint definition
*.bat                      Windows scripts for starting, resetting and backups
```

Secrets (`server/.env`, `certs/`, `server/storage/`) are kept out of the repository with `.gitignore`.

## Photos
The photos on the lab pages are taken from Bartın University's public pages (`public/labs` and
`cdn.bartin.edu.tr`). The representative background photos are used under the Unsplash License and are not shown on the lab pages.

> This is a student project; it is not the official website of Bartın University.
