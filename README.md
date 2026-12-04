# Cadence

> **Your entire week, composed in one calm space.**

Cadence is a full-stack calendar, task, and team scheduling workspace built with **React 19**, **TypeScript**, **Tailwind CSS v4**, **Bun**, and **LibSQL / Turso**. It brings together personal calendars, academic/work schedules, tasks, Google Calendar two-way sync, `.ics` import/export, portrait multi-month printing, analytics, immutable audit logs, and role-based access control (RBAC).

---

## Key Features

- **Multi-View Calendar**: Switch seamlessly between **Day**, **Week**, **Month**, **Year**, **Schedule**, and **Custom (2–6 Days)** views with drag-and-drop rescheduling, resize, quick search, and advanced filters.
- **Rich Event Creation & Details**: Support for **Event**, **Focus Time**, **Out of Office**, **Working Location**, and **Appointment Slot** types, recurring schedules, reminders, participants, attachments, Google Maps links, and Yes/Maybe/No RSVP.
- **Multi-Calendar Sidebar & Tasks**: Toggle visibility, customize colors, share calendars with granular permissions, and manage due-dated tasks alongside your schedule.
- **Print, Import & Export**: Export/import `.ics` files, sync with Google Calendar, and print crisp **portrait** calendars for **This Month**, **Selected Months**, or **All 12 Months** with event times and a color-coded calendar legend.
- **People & Schedules**: Inspect individual calendars and compare team/peer schedules side-by-side.
- **Analytics & Audit Logs**: Track event distribution and task completion, and inspect an immutable activity log with role, action, and date filters plus CSV/Excel export.
- **Role-Based Access Control (RBAC)**: Manage users, role hierarchy (`Developer`, `Super Admin`, `Admin`, `User`), and live database-backed permission toggles.

---

## Screenshots

### Landing Page
![Cadence Landing Page](./Imgs/localhost_5173_.png)

### Calendar Workspace
![Cadence Calendar Workspace](./Imgs/localhost_5173_dashboard.png)

### Event Creation, Details & Calendar Sidebar
| Create Event | Event Details & RSVP | Calendar Sidebar |
| --- | --- | --- |
| ![Create Event Modal](./Imgs/Screenshot%202026-12-04%20160213.png) | ![Event Details Modal](./Imgs/Screenshot%202026-12-04%20160252.png) | ![Calendar Sidebar](./Imgs/Screenshot%202026-12-04%20160327.png) |

### People & Schedules
![People and Schedules Viewer](./Imgs/localhost_5173_dashboard%20(1).png)

### Analytics
![Analytics Dashboard](./Imgs/localhost_5173_dashboard%20(2).png)

### Activity Logs & Audit History
![Activity Logs](./Imgs/localhost_5173_dashboard%20(3).png)

### Users & Roles
![Users and Roles](./Imgs/localhost_5173_dashboard%20(4).png)

### Access Control & Permissions
![Access Control and Permissions](./Imgs/localhost_5173_dashboard%20(5).png)

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React, Oxlint
- **Backend**: Bun, `@libsql/client` (LibSQL / Turso)

---

## Project Structure

```text
.
├── backend/          # Bun API server, auth, RBAC, and LibSQL database logic
├── frontend/         # React + TypeScript + Vite + Tailwind CSS v4 client
├── Imgs/             # Application screenshots
└── README.md
```

---

## Getting Started

### 1. Backend (`backend/`)

```bash
cd backend
bun install
bun run seed   # Optional: seed initial data
bun run dev    # Starts the Bun server with --watch
```

Available backend scripts:
- `bun run dev` — Run `src/index.ts` in watch mode
- `bun run start` — Start `src/index.ts`
- `bun run seed` — Run `src/seed.ts`

### 2. Frontend (`frontend/`)

```bash
cd frontend
npm install
npm run dev    # Starts Vite dev server (http://localhost:5173)
```

Available frontend scripts:
- `npm run dev` — Start Vite development server
- `npm run build` — Type-check (`tsc -b`) and build for production (`vite build`)
- `npm run lint` — Run `oxlint`
- `npm run preview` — Preview production build locally
