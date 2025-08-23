# Doctor Copilot (Local MVP Scaffold)

Local-first demo scaffold for a doctor copilot application.

## Stack
- Frontend: React + TypeScript + Vite
- Backend: Python + FastAPI (Uvicorn)
- DX: One command to run both, Vite proxy to `/api`

## Quickstart

### 1) Backend deps
```bash
python -m venv backend/.venv
source backend/.venv/bin/activate  # Windows: backend\.venv\Scripts\activate
pip install -r backend/requirements.txt
```

### 2) Frontend deps
```bash
npm --prefix frontend install
```

### 3) Root helper deps (concurrently)
```bash
npm install
```

### 4) Run both servers
```bash
npm run dev
```

Frontend: http://localhost:5173

Backend docs: http://localhost:8000/docs

## Scripts

- `npm run dev` — run backend (Uvicorn) + frontend (Vite) together
- `npm run dev:backend` — backend only
- `npm run dev:frontend` — frontend only

## API (GET only)

- `GET /api/health`
- `GET /api/patients`
- `GET /api/patients/{patient_id}`
- `GET /api/search?query=...`
- `GET /api/recommendations?patient_id=...`

This is an MVP scaffold with in-memory data. Tweak `backend/app/data.py` or wire it to a DB later.
