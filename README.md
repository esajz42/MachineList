# MachineList

**Self-Hosted Shop-Floor Manufacturing, Job Tracking, Logistics & Business Intelligence Platform**

![React 19](https://img.shields.io/badge/Frontend-React_19_%2B_Vite-3b82f6)
![Node.js](https://img.shields.io/badge/Backend-Node.js_%2B_Express_5-10b981)
![SQLite](https://img.shields.io/badge/Database-SQLite_3-0ea5e9)
![Docker](https://img.shields.io/badge/Deploy-Docker_Compose-2496ed)
![Raspberry Pi Ready](https://img.shields.io/badge/Edge-Raspberry_Pi_Ready-c51a4a)

**MachineList** is a full-stack shop-floor operations web application built for machine shops and custom manufacturers. It tracks work end-to-end—from quoting, PO intake, and multi-vendor raw material procurement down to individual parts, step-by-step CNC/manufacturing processes, machinist time & remake logging, shop-wide chat, daily standup briefings, and business intelligence.

Designed to run completely **on-premises** (including on a standalone **Raspberry Pi** over shop Wi-Fi with zero cloud dependency), MachineList keeps operational data private while remaining accessible from any desktop, tablet, phone, or shop-floor display on the local network.

---

## Table of Contents

- [Visual Tour](#visual-tour)
- [Core Features](#core-features)
- [Role-Based Access & Shop-Floor Privacy](#role-based-access--shop-floor-privacy)
- [Architecture](#architecture)
- [Quick Start (Docker)](#quick-start-docker)
- [Raspberry Pi Deployment & Zero-Touch Auto-Updates](#raspberry-pi-deployment--zero-touch-auto-updates)
- [Local Development](#local-development)
- [Database Persistence, Backups & Migrations](#database-persistence-backups--migrations)
- [Project Structure](#project-structure)

---

## Visual Tour

### Jobs Dashboard — Card Grid & Expandable Hierarchy Table
Switch seamlessly between a high-contrast shop-floor card grid and an expandable master-detail table that reveals nested parts and statuses inline. Filter by workflow stage (`Active`, `Quoting`, `Pending`, `In Progress`, `Completed`), filter by assigned machinist, or sort by days until due.

![Jobs Dashboard — Card Grid View](docs/screenshots/jobs-dashboard-grid.png)

![Jobs Dashboard — Expandable Table View](docs/screenshots/jobs-dashboard-table.png)

---

### Morning Briefing Planner
Start daily standups with a real-time snapshot of **Active Jobs**, **Tracked Parts**, and **Pending Materials**, automatically grouped into **Overdue**, **Due Today**, **Due This Week**, and **Upcoming** action tables—filterable company-wide or per team member.

![Morning Briefing Planner](docs/screenshots/morning-briefing.png)

---

### Job Detail, Quote/PO Metadata & Multi-Material Procurement
Manage quote numbers, quote/PO dates, multiple raw material orders per job (with vendor, quantity, units, cost, order date, expected delivery date, and received date), file attachments/drawings, part breakdowns, and threaded job discussions.

![Job Detail View](docs/screenshots/job-detail.png)

---

### Part Routing & Manufacturing Process Steps
Break every part into ordered manufacturing operations (e.g., *CNC Milling*, *CNC Turning*, *Wire EDM*, *Welding*, *Anodizing*, *Quality Inspection*) with work instructions, due-date countdowns, logged minutes, remake counts, problem alerts, and operator notes.

![Manufacturing Process View](docs/screenshots/process-view.png)

---

### Business Intelligence (BI) Dashboard
Analyze shop performance over any date range: **On-Time Completion Rate**, **Daily Shop Throughput (Minutes Logged)**, **Machinist Efficiency & Remakes**, **Process Bottlenecks (Average Cycle Time)**, and **Vendor Spend & On-Time Material Delivery Rates**.

![BI Dashboard — Delivery & Throughput](docs/screenshots/bi-dashboard.png)

![BI Dashboard — Worker Efficiency, Bottlenecks & Vendor Performance](docs/screenshots/bi-dashboard-efficiency.png)

---

### Global Shop-Floor Chat
Communicate across the shop floor without leaving the page you are working on. The floating chat widget stays accessible on every screen, bubbling unread conversations to the top with live notification badges.

![Global Shop-Floor Chat Widget](docs/screenshots/shop-chat.png)

---

## Core Features

- **3-Tier Production Hierarchy (`Jobs → Parts → Processes`)**
  - Track jobs from `Quoting` through `Pending`, `In Progress`, and `Completed`.
  - Color-coded urgency indicators automatically flag items that are past due, due today, or due within 48 hours.
  - Automatic parent status rollups as underlying processes and parts progress.
- **Multi-Material & Vendor Logistics**
  - Attach multiple material line items to any job with vendor assignment, quantity, units, cost, order date, due date, and received date.
  - Unreceived materials with target delivery dates automatically surface in the **Morning Briefing** planner, while vendor spend and delivery reliability feed into the **BI Dashboard**.
- **Contextual Notes, File Artifacts & Global Messaging**
  - Threaded **Discussion & Notes** on individual jobs, parts, and manufacturing processes.
  - Upload reference artifacts (drawings, PDFs, invoices, setup sheets) directly to jobs, parts, or processes.
  - Always-available floating **Chat Widget** with unread counters and smart inbox sorting.
- **Audit Trail**
  - Administrative and operational mutations (user management, customer edits, job/part/process updates, note creation, file uploads) are recorded in a searchable **Audit Log**.

---

## Role-Based Access & Shop-Floor Privacy

MachineList enforces JWT-authenticated role permissions and protects customer confidentiality on shared shop-floor screens:

- **Customer Name Anonymization:** Across job cards, tables, and detail screens, customers are displayed strictly by numeric identifier (e.g., `Customer #11`) rather than company name. Only `Admin` users can view or edit the customer directory.

| Capability | Machinist | Manager | Admin |
| :--- | :---: | :---: | :---: |
| View Jobs, Parts, Processes & Morning Briefing | Yes | Yes | Yes |
| Update Process Status, Log Time, Remakes & Problem Notes | Yes | Yes | Yes |
| Post Threaded Notes & Use Shop-Floor Chat | Yes | Yes | Yes |
| Upload Job / Part / Process Files | Yes | Yes | Yes |
| Create, Edit & Delete Jobs, Parts, Processes & Materials | — | Yes | Yes |
| Access Business Intelligence (BI) Dashboard & Audit Logs | — | Yes | Yes |
| View/Download Uploaded Artifacts & Manage Customer Catalog | — | — | Yes |
| Create, Edit & Delete User Accounts & Roles | — | — | Yes |

---

## Architecture

MachineList ships as a single self-contained container in production: a multi-stage Docker build compiles the React/Vite SPA and serves it directly from the Express API server alongside a host-mounted SQLite database and uploads volume.

```mermaid
flowchart LR
  subgraph LAN["Shop Local Network (Wi-Fi / Ethernet)"]
    Clients["Shop Tablets, Desktops & Displays<br/>http://&lt;server-ip&gt;"]
  end

  subgraph Host["Host Machine / Raspberry Pi"]
    subgraph Docker["Docker Container (machinelist_server)"]
      Express["Node.js + Express 5<br/>Port 3001 (mapped to Host Port 80)<br/>REST API + Static React SPA"]
    end
    DB[("data/database.sqlite<br/>Persistent SQLite DB")]
    Uploads[("data/uploads/<br/>Persistent File Artifacts")]
  end

  Clients <-->|"HTTP (Port 80)"| Express
  Express <-->|"Bind Mount"| DB
  Express <-->|"Bind Mount"| Uploads
```

---

## Quick Start (Docker)

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) with the Docker Compose plugin (`docker compose`).

### 1. Clone the Repository
```bash
git clone <your-gitlab-repo-url> machineList
cd machineList
```

### 2. Initialize Persistent Host Storage
> **Important:** Always create `data/database.sqlite` as a file *before* starting Docker Compose for the first time. If the file does not exist on the host, Docker will create a directory at that path instead of a SQLite file.

```bash
mkdir -p data/uploads
touch data/database.sqlite
```

### 3. Configure Production Secret
Edit [`docker-compose.yml`](docker-compose.yml) and replace `JWT_SECRET` with a strong secret string before deploying:
```yaml
environment:
  - NODE_ENV=production
  - JWT_SECRET=replace-with-a-strong-random-secret
```

### 4. Build and Start
```bash
docker compose up -d --build
```

The application will be available immediately at **`http://localhost`** (or **`http://<host-ip-address>`** from any device on the same network).

> **First-Time Login:** On a brand-new empty database, MachineList automatically provisions an initial administrator account (`admin` / `admin123`). Sign in, open **Admin → Manage Users**, and change the administrator password immediately.

---

## Raspberry Pi Deployment & Zero-Touch Auto-Updates

MachineList is battle-tested on **64-bit Raspberry Pi OS** (e.g., Raspberry Pi 5) acting as a dedicated local shop server (`restart: always` automatically recovers the container after power outages).

### Installing Docker on Raspberry Pi
```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
# Log out and back in (or reboot) so group membership takes effect
```

Then follow steps 1–4 in [Quick Start (Docker)](#quick-start-docker). Any device on shop Wi-Fi can reach MachineList at `http://<pi-ip-address>` (run `hostname -I` on the Pi to check its IP).

### Zero-Touch Nightly Remote Updates
When the Pi has outbound internet access (without exposing any inbound ports), [`scripts/auto_updater.sh`](scripts/auto_updater.sh) can check your remote Git `main` branch on a schedule, pull new commits, rebuild the container with `--no-cache`, preserve `data/database.sqlite`, and prune dangling images:

```bash
chmod +x /home/pi/machineList/scripts/auto_updater.sh
crontab -e
```

Add the following line to check for updates automatically every night at 2:00 AM (update activity logs to `auto_updater.log`):
```cron
0 2 * * * /home/pi/machineList/scripts/auto_updater.sh
```

<details>
<summary><strong>Raspberry Pi Troubleshooting Tip: Chromium "Unlock Keyring" Freeze</strong></summary>

If you access the Pi's desktop directly (or via Raspberry Pi Connect) with Desktop Auto-Login enabled, Chromium may display an **"Unlock Login Keyring"** dialog and stall page loading (even on `http://localhost` / `http://127.0.0.1`) until the prompt is answered.

To launch Chromium without waiting on `gnome-keyring`:
```bash
chromium --password-store=basic http://127.0.0.1
```
</details>

---

## Local Development

To run the Express API and Vite HMR frontend separately during development:

### 1. Start the Backend (`http://localhost:3001`)
```bash
cd backend
npm install
node server.js
```

### 2. Start the Frontend (`http://localhost:5173`)
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Vite automatically proxies `/api` and `/uploads` requests to `http://localhost:3001` via [`frontend/vite.config.js`](frontend/vite.config.js).

> **Frontend Rebuild Note (Docker + Safari):** When rebuilding the production Docker image after frontend UI changes, run `docker compose build --no-cache machinelist-app && docker compose up -d` and perform a hard refresh (`Cmd + Option + R` in Safari / `Ctrl + Shift + R` in Chrome/Firefox) to clear cached assets.

---

## Database Persistence, Backups & Migrations

- **Backwards-Compatible Auto-Migrations:** On startup, [`backend/database.js`](backend/database.js) runs idempotent `CREATE TABLE IF NOT EXISTS` statements and non-destructive `ALTER TABLE` / data migrations so existing operational `database.sqlite` files upgrade cleanly across releases.
- **Single-Folder Backup:** All persistent shop state lives inside `data/` (`data/database.sqlite` and `data/uploads/`). Backing up or migrating an entire shop deployment is a single copy command:
  ```bash
  cp -r data/ /path/to/backup/machinelist_backup_$(date +%F)
  ```

---

## Project Structure

```text
machineList/
├── backend/
│   ├── database.js          # SQLite connection, schema initialization & auto-migrations
│   ├── server.js            # Express 5 REST API, JWT auth, RBAC, BI & static SPA serving
│   ├── seed.js              # Sample shop seed script
│   ├── seedBI.js            # Extended BI & historical metrics seed script
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx        # Main hub: Jobs, Parts, Processes & Catalog tabs
│   │   │   ├── JobDetail.jsx        # Quote/PO info, multi-material tracking, files & parts
│   │   │   ├── ProcessView.jsx      # Step-by-step manufacturing operations & time/remake logs
│   │   │   ├── AnalyticsView.jsx    # Morning Briefing Planner & action-item tables
│   │   │   ├── BIDashboard.jsx      # Delivery, throughput, efficiency, bottlenecks & vendor BI
│   │   │   ├── ChatWidget.jsx       # Persistent floating shop-floor messaging widget
│   │   │   ├── NotesSection.jsx     # Reusable threaded comments for jobs, parts & processes
│   │   │   ├── AdminDashboard.jsx   # User management & full system audit log viewer
│   │   │   └── Login.jsx            # Authentication screen
│   │   ├── App.jsx                  # Routing & top navigation bar
│   │   ├── AuthContext.jsx          # Client auth state management
│   │   └── index.css                # Dark slate theme tokens, status badges & glass UI styles
│   ├── vite.config.js
│   └── package.json
├── docs/
│   └── screenshots/         # Application screenshots embedded in this README
├── scripts/
│   └── auto_updater.sh      # Zero-touch remote Git pull & Docker rebuild script for Raspberry Pi
├── data/                    # Host-mounted runtime storage (database.sqlite & uploads/)
├── Dockerfile               # Multi-stage Node 20 Alpine frontend + backend production build
└── docker-compose.yml       # Production container orchestration (Port 80 -> 3001)
```
