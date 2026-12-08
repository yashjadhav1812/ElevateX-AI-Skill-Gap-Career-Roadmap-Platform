# ElevateX

AI-powered skill gap analysis, verification, and personalized career roadmap platform built for the **PromptWars × ABC Nexus Hackathon (Campus Vertical)**.

ElevateX helps students compare their current technical skills against real role requirements, verify skills through interactive assessments, follow prerequisite-ordered 4-phase roadmaps, build gap-matched portfolio projects, and interact with an AI career mentor.

## Live Demo
- **Public URL:** `https://<your-deployed-url>` *(update after deploying with `render.yaml` or your host)*

## Key Features
- **Authentication & Persistent Profiles:** Email/password registration & login (PBKDF2 + JWT), Google OAuth 2.0 sign-in, and database-backed career state (`GET/PUT /api/profile/state`).
- **Career Explorer & Recommendations:** Browse 10 tech roles across 10 categories, view live skill-based match %, sort by Best Match, and compare up to 3 roles side by side.
- **Skill Assessment (Verification):** Interactive 3-question skill assessments across the skill vocabulary. Passing (`≥ 2/3`) marks a skill as **Verified**, upgrading its readiness weight from `0.5×` (self-reported) to `1.0×` (verified).
- **Skill Gap Analyzer & Prerequisite Graph:** Computes role readiness score, orders missing skills topologically (*Learn first*), and renders an interactive SVG dependency graph.
- **My Roadmaps:** Generates a personalized 4-phase roadmap (*Foundations → Core Practice & Verification → Applied Portfolio Projects → Placement & Job Readiness*) around your target role and weekly study hours, with checkable tasks synced to the Overview dashboard.
- **Projects & Portfolio + Certifications:** Gap-matched project recommendations tied to missing skills, custom portfolio tracking, and optional certification tracking.
- **Job Description Decoder & Weekly Planner:** Extracts required vs. preferred skills from pasted job descriptions and allocates weekly study hours across top gaps.
- **AI Career Agent:** Multi-provider LLM agent (`gemini`, `openai`, `anthropic`) in `backend/ai_agent.py` with 6 function-calling tools (`get_user_career_profile`, `analyze_skill_gaps`, `build_weekly_roadmap`, `set_target_role`, `upsert_user_skill`, `navigate_to_section`) and persistent chat history (`GET/DELETE /api/ai/history`), with a local rule-based fallback if no API key is configured.

## Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`frontend/`)
- **Backend:** FastAPI, SQLAlchemy, PyJWT, HTTPX (`backend/`)
- **Database:** SQLite (`elevatex.db` locally) or PostgreSQL (`docker-compose.yml` / `DATABASE_URL`)
- **AI:** Google Gemini / OpenAI / Anthropic tool-calling API (`backend/ai_agent.py`)

## Environment Setup
Copy `.env.example` to `.env` (never commit `.env` to Git):

```bash
cp .env.example .env
```

Key variables in `.env`:
- `JWT_SECRET` — long random signing secret
- `CORS_ORIGINS` — e.g. `http://127.0.0.1:5500,http://localhost:5500`
- `FRONTEND_URL` — e.g. `http://127.0.0.1:5500`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` — Google OAuth 2.0 credentials
- `LLM_PROVIDER` (`gemini` | `openai` | `anthropic`) and `LLM_API_KEY` — enables the live AI Career Agent

## Run Locally

### Option 1: Single server (API + Frontend on port `8000`)
```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
Open `http://localhost:8000` (API docs at `http://localhost:8000/docs`).

### Option 2: Separate Frontend (`http://127.0.0.1:5500`) + Backend (`http://localhost:8000`)
1. Start the backend on port `8000` as shown above.
2. Serve `frontend/` on `127.0.0.1:5500` (VS Code Live Server or Python):
   ```bash
   cd frontend
   python3 -m http.server 5500 --bind 127.0.0.1
   ```
   `frontend/config.js` automatically targets `http://localhost:8000` when opened on `127.0.0.1:5500`, and uses same-origin (`window.location.origin`) when served from port `8000` or deployed.

## Deploy Publicly (Render)
1. Push this repository to a **public single-branch GitHub repo** (< 10 MB, no `.env` or `*.db` files).
2. Create a new Web Service / Blueprint on **Render** using [`render.yaml`](render.yaml).
3. In Render **Environment Variables**, set:
   - `LLM_API_KEY` (your Gemini API key)
   - `FRONTEND_URL=https://<your-app>.onrender.com`
   - `CORS_ORIGINS=https://<your-app>.onrender.com`
   - `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`
   - `GOOGLE_REDIRECT_URI=https://<your-app>.onrender.com/api/auth/google/callback`
4. In **Google Cloud Console → Credentials**, add:
   - **Authorized JavaScript origins:** `https://<your-app>.onrender.com` (and `http://127.0.0.1:5500` for local)
   - **Authorized redirect URIs:** `https://<your-app>.onrender.com/api/auth/google/callback` (and `http://localhost:8000/api/auth/google/callback` for local)

## Docker (PostgreSQL + API)
```bash
cp .env.example .env
docker compose up --build
```

## API Endpoints
- `GET /api/health` — service health check
- `POST /api/auth/register` — create account (`name`, `email`, `password`)
- `POST /api/auth/login` — returns JWT Bearer token
- `GET /api/auth/google/login` & `GET /api/auth/google/callback` — Google OAuth 2.0 flow
- `GET /api/me` — current authenticated user
- `GET /api/profile/state` & `PUT /api/profile/state` — load/save target role, skills, assessments, roadmap tasks, projects, certifications, and weekly activity
- `GET /api/ai/status`, `POST /api/ai/chat`, `GET/DELETE /api/ai/history` — AI Career Agent
