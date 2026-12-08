# Build status

| Area | Status |
|---|---|
| Front page, login / create account UI | Done |
| Dashboard Overview (live KPIs, readiness ring, activity, roadmap & assessment cards) | Done |
| Career Explorer (reference dataset, live match %, best-match sort, compare up to 3) | Done |
| Skill Assessment (interactive diagnostic quizzes & skill verification) | Done |
| Skill Gap Analyzer (readiness formula, dependency graph, JD decoder, weekly plan) | Done |
| My Roadmaps (personalized 4-phase roadmap with checkable tasks & progress) | Done |
| Projects & Portfolio + Certifications | Done |
| My Profile | Done |
| Backend auth: register, login, JWT, `/api/me`, Google OAuth 2.0 | Done |
| Backend profile persistence (`/api/profile/state`) & chat history (`/api/ai/history`) | Done |
| Real LLM AI Agent (`gemini` / `openai` / `anthropic` with 6 tools + local fallback) | Done |
| Email verification, password reset, rate limiting | Future |

The career dataset in `frontend/app.js` (`ROLES`) and `backend/ai_agent.py` is a labelled reference dataset, not live job-market data.
