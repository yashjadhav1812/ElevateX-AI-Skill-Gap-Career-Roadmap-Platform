"""ElevateX Real LLM AI Agent with multi-provider support and native tool calling."""
from __future__ import annotations

import json
import os
from typing import Any

import httpx

# Canonical role & skill graph matching ElevateX's domain model
ROLES: dict[str, dict[str, Any]] = {
    "Software Engineer": {
        "category": "Software Engineering",
        "summary": "Designs, builds and maintains software systems and services.",
        "required": ["Data Structures", "Algorithms", "Git", "Testing", "System Design", "APIs"],
        "languages": ["Python", "Java", "JavaScript"],
    },
    "Security Analyst": {
        "category": "Cybersecurity",
        "summary": "Monitors systems, investigates incidents and reduces security risk.",
        "required": ["Networking", "Linux", "Threat Analysis", "Incident Response", "Logging & SIEM", "Cryptography Basics"],
        "languages": ["Python", "Bash"],
    },
    "Machine Learning Engineer": {
        "category": "AI and Machine Learning",
        "summary": "Trains, evaluates and deploys machine learning models.",
        "required": ["Python", "Statistics", "Machine Learning", "Data Preprocessing", "Model Evaluation", "Git"],
        "languages": ["Python"],
    },
    "Data Analyst": {
        "category": "Data Science and Analytics",
        "summary": "Turns data into answers using queries, statistics and visualisation.",
        "required": ["SQL", "Statistics", "Data Visualisation", "Data Cleaning", "Spreadsheets"],
        "languages": ["Python", "SQL", "R"],
    },
    "Cloud Engineer": {
        "category": "Cloud Computing",
        "summary": "Builds and operates infrastructure on cloud platforms.",
        "required": ["Networking", "Linux", "Cloud Services", "Security Basics", "Scripting", "Git"],
        "languages": ["Python", "Bash"],
    },
    "DevOps Engineer": {
        "category": "DevOps and Infrastructure",
        "summary": "Automates build, deployment and monitoring of software.",
        "required": ["Linux", "Git", "CI/CD", "Containers", "Monitoring", "Scripting"],
        "languages": ["Bash", "Python"],
    },
    "Web Developer": {
        "category": "Web Development",
        "summary": "Builds interfaces and server logic for websites and web apps.",
        "required": ["HTML & CSS", "JavaScript", "APIs", "Git", "Databases", "Testing"],
        "languages": ["JavaScript", "TypeScript"],
    },
    "Mobile App Developer": {
        "category": "Mobile Application Development",
        "summary": "Builds apps for Android and iOS devices.",
        "required": ["Mobile UI", "APIs", "Git", "Testing", "Data Structures"],
        "languages": ["Kotlin", "Swift", "Dart"],
    },
    "Network Engineer": {
        "category": "Networking",
        "summary": "Designs and troubleshoots computer networks.",
        "required": ["Networking", "Routing & Switching", "Linux", "Network Security", "Troubleshooting"],
        "languages": ["Python", "Bash"],
    },
    "Technical Business Analyst": {
        "category": "Product and Business Technology",
        "summary": "Connects business needs to technical solutions.",
        "required": ["Requirements Analysis", "Communication", "SQL", "Data Visualisation", "Process Modelling"],
        "languages": ["SQL"],
    },
}

PRE: dict[str, list[str]] = {
    "Programming Basics": [],
    "Python": ["Programming Basics"],
    "JavaScript": ["Programming Basics"],
    "Data Structures": ["Programming Basics"],
    "Algorithms": ["Data Structures"],
    "APIs": ["Programming Basics"],
    "Testing": ["Programming Basics"],
    "Scripting": ["Programming Basics"],
    "System Design": ["Algorithms", "APIs", "Databases"],
    "Databases": ["SQL"],
    "SQL": [],
    "Statistics": [],
    "Machine Learning": ["Statistics", "Python"],
    "Data Preprocessing": ["Python", "Statistics"],
    "Model Evaluation": ["Machine Learning"],
    "Spreadsheets": [],
    "Data Cleaning": ["Spreadsheets"],
    "Data Visualisation": ["Data Cleaning"],
    "Networking": [],
    "Linux": [],
    "Git": [],
    "Cloud Services": ["Networking", "Linux"],
    "Containers": ["Linux"],
    "CI/CD": ["Git", "Scripting"],
    "Monitoring": ["Linux"],
    "Logging & SIEM": ["Linux", "Networking"],
    "Threat Analysis": ["Networking"],
    "Incident Response": ["Networking", "Logging & SIEM"],
    "Security Basics": ["Networking"],
    "Network Security": ["Networking"],
    "Routing & Switching": ["Networking"],
    "Troubleshooting": ["Networking"],
    "Cryptography Basics": [],
    "HTML & CSS": [],
    "Mobile UI": ["Programming Basics"],
    "Requirements Analysis": [],
    "Communication": [],
    "Process Modelling": [],
}

LEVEL_WEIGHTS = {"Beginner": 0.25, "Developing": 0.5, "Proficient": 0.85}

DEFAULT_MODELS = {
    "gemini": "gemini-3.8-flash",
    "openai": "gpt-4o-mini",
    "anthropic": "claude-3-5-haiku-latest",
}


def get_llm_config() -> dict[str, Any]:
    provider = os.getenv("LLM_PROVIDER", "").strip().lower()
    api_key = os.getenv("LLM_API_KEY", "").strip()
    # Also allow provider-specific keys if LLM_API_KEY isn't set
    if not api_key:
        if provider == "gemini" or (not provider and os.getenv("GEMINI_API_KEY")):
            provider = provider or "gemini"
            api_key = os.getenv("GEMINI_API_KEY", "").strip()
        elif provider == "openai" or (not provider and os.getenv("OPENAI_API_KEY")):
            provider = provider or "openai"
            api_key = os.getenv("OPENAI_API_KEY", "").strip()
        elif provider == "anthropic" or (not provider and os.getenv("ANTHROPIC_API_KEY")):
            provider = provider or "anthropic"
            api_key = os.getenv("ANTHROPIC_API_KEY", "").strip()

    model = os.getenv("LLM_MODEL", "").strip() or DEFAULT_MODELS.get(provider, "")
    base_url = os.getenv("LLM_BASE_URL", "").strip()
    configured = bool(provider in DEFAULT_MODELS and api_key)
    return {
        "configured": configured,
        "provider": provider or None,
        "model": model or None,
        "base_url": base_url or None,
        "agent_tools": [
            "get_user_career_profile",
            "analyze_skill_gaps",
            "build_weekly_roadmap",
            "set_target_role",
            "upsert_user_skill",
            "navigate_to_section",
        ],
    }


def _skill_score(skills: dict[str, Any], skill_name: str) -> float:
    entry = skills.get(skill_name)
    if not isinstance(entry, dict):
        return 0.0
    lv = LEVEL_WEIGHTS.get(entry.get("level", ""), 0.0)
    return lv * (1.0 if entry.get("verified") else 0.5)


def _skill_chain(role_name: str) -> list[str]:
    role = ROLES.get(role_name)
    if not role:
        return []
    seen: set[str] = set()
    order: list[str] = []

    def add(s: str) -> None:
        if s in seen:
            return
        seen.add(s)
        for p in PRE.get(s, []):
            add(p)
        order.append(s)

    for req in role["required"]:
        add(req)
    return order


def _depth(skill: str, memo: dict[str, int]) -> int:
    if skill in memo:
        return memo[skill]
    parents = PRE.get(skill, [])
    memo[skill] = 1 + max((_depth(p, memo) for p in parents), default=0) if parents else 0
    return memo[skill]


def _analyze_role_gaps(role_name: str, skills: dict[str, Any]) -> dict[str, Any]:
    role = ROLES.get(role_name)
    if not role:
        return {"error": f"Unknown role '{role_name}'. Available roles: {', '.join(ROLES.keys())}"}

    rows = []
    for req in role["required"]:
        sc = _skill_score(skills, req)
        entry = skills.get(req)
        rows.append({
            "skill": req,
            "score": round(sc, 3),
            "status": (
                f"{'Verified ' if entry.get('verified') else ''}{entry.get('level')}"
                if isinstance(entry, dict) and entry.get("level")
                else "Missing"
            ),
        })
    readiness = round(100 * sum(r["score"] for r in rows) / max(len(rows), 1))
    memo: dict[str, int] = {}
    learn_first = sorted(
        [s for s in _skill_chain(role_name) if _skill_score(skills, s) < 0.4],
        key=lambda s: _depth(s, memo),
    )
    return {
        "role": role_name,
        "category": role["category"],
        "readiness_percent": readiness,
        "required_skills": rows,
        "recommended_learning_order": learn_first,
        "recommended_languages": role["languages"],
    }


def _build_roadmap(role_name: str, skills: dict[str, Any], hours_per_week: int = 6) -> dict[str, Any]:
    gaps = _analyze_role_gaps(role_name, skills)
    if "error" in gaps:
        return gaps
    hours = max(2, min(40, int(hours_per_week or 6)))
    queue = gaps["recommended_learning_order"]
    if not queue:
        return {
            "role": role_name,
            "hours_per_week": hours,
            "weeks": [],
            "note": "All prerequisite and required skills already meet the 0.4 threshold.",
        }
    weeks = []
    hrs_per_skill = 8
    skills_per_week = max(1, hours // 4)
    idx = 0
    week_num = 1
    while idx < len(queue) and week_num <= 12:
        batch = queue[idx : idx + skills_per_week]
        weeks.append({
            "week": week_num,
            "focus_skills": batch,
            "hours_budget": hours,
            "suggested_deliverable": f"Practice exercises + mini artifact for {', '.join(batch)}",
        })
        idx += skills_per_week
        week_num += 1
    return {
        "role": role_name,
        "hours_per_week": hours,
        "estimated_weeks": len(weeks),
        "weeks": weeks,
        "hours_per_skill_baseline": hrs_per_skill,
    }


# Tool schemas (JSON Schema format shared across providers)
AGENT_TOOLS = [
    {
        "name": "get_user_career_profile",
        "description": "Retrieve the user's current ElevateX profile: name, target role, self-reported/verified skills, and weekly study hours.",
        "parameters": {"type": "object", "properties": {}, "required": []},
    },
    {
        "name": "analyze_skill_gaps",
        "description": "Compute readiness score, per-skill status, and prerequisite-ordered learning path for a target role.",
        "parameters": {
            "type": "object",
            "properties": {
                "role_name": {
                    "type": "string",
                    "description": f"Target role name. One of: {', '.join(ROLES.keys())}",
                }
            },
            "required": ["role_name"],
        },
    },
    {
        "name": "build_weekly_roadmap",
        "description": "Generate a week-by-week learning roadmap based on missing skills, prerequisites, and weekly hours.",
        "parameters": {
            "type": "object",
            "properties": {
                "role_name": {"type": "string", "description": "Target role name"},
                "hours_per_week": {"type": "integer", "description": "Study hours per week (2-40)"},
            },
            "required": ["role_name"],
        },
    },
    {
        "name": "set_target_role",
        "description": "Update the user's active target role in the ElevateX UI.",
        "parameters": {
            "type": "object",
            "properties": {
                "role_name": {
                    "type": "string",
                    "description": f"Role to set as target. Must be one of: {', '.join(ROLES.keys())}",
                }
            },
            "required": ["role_name"],
        },
    },
    {
        "name": "upsert_user_skill",
        "description": "Add or update a skill level in the user's ElevateX profile (self-reported).",
        "parameters": {
            "type": "object",
            "properties": {
                "skill_name": {
                    "type": "string",
                    "description": f"Canonical skill name. One of: {', '.join(sorted(PRE.keys()))}",
                },
                "level": {
                    "type": "string",
                    "enum": ["Beginner", "Developing", "Proficient"],
                    "description": "Skill proficiency level.",
                },
            },
            "required": ["skill_name", "level"],
        },
    },
    {
        "name": "navigate_to_section",
        "description": "Navigate the ElevateX UI to a specific section when helpful for the user.",
        "parameters": {
            "type": "object",
            "properties": {
                "section": {
                    "type": "string",
                    "enum": [
                        "Overview",
                        "Career Explorer",
                        "Skill Assessment",
                        "Skill Gap Analyzer",
                        "My Roadmaps",
                        "Projects & Portfolio",
                        "Certifications",
                        "Job Decoder",
                        "Skill Graph",
                        "Weekly Planner",
                        "My Profile",
                    ],
                }
            },
            "required": ["section"],
        },
    },
]


def _execute_tool(
    name: str,
    args: dict[str, Any],
    profile: dict[str, Any],
    actions_out: list[dict[str, Any]],
) -> dict[str, Any]:
    skills = profile.get("skills") or {}
    target_role = profile.get("targetRole")
    hours_per_week = profile.get("hoursPerWeek") or 6

    if name == "get_user_career_profile":
        return {
            "name": profile.get("name", "User"),
            "target_role": target_role,
            "hours_per_week": hours_per_week,
            "current_page": profile.get("currentPage", "Overview"),
            "skills": skills,
            "available_roles": list(ROLES.keys()),
        }

    if name == "analyze_skill_gaps":
        role = args.get("role_name") or target_role
        if not role:
            return {"error": "No target role specified and user has not selected one yet."}
        return _analyze_role_gaps(role, skills)

    if name == "build_weekly_roadmap":
        role = args.get("role_name") or target_role
        if not role:
            return {"error": "No target role specified and user has not selected one yet."}
        hrs = args.get("hours_per_week") or hours_per_week
        return _build_roadmap(role, skills, hrs)

    if name == "set_target_role":
        role = args.get("role_name", "")
        if role not in ROLES:
            return {"error": f"Invalid role '{role}'. Choose from: {', '.join(ROLES.keys())}"}
        profile["targetRole"] = role
        actions_out.append({"type": "set_target_role", "role": role})
        return {"updated": True, "target_role": role}

    if name == "upsert_user_skill":
        skill = args.get("skill_name", "")
        level = args.get("level", "")
        if skill not in PRE:
            return {"error": f"Unknown skill '{skill}'. Valid skills: {', '.join(sorted(PRE.keys()))}"}
        if level not in LEVEL_WEIGHTS:
            return {"error": "Level must be Beginner, Developing, or Proficient."}
        skills[skill] = {"level": level, "verified": False}
        profile["skills"] = skills
        actions_out.append({"type": "upsert_skill", "skill": skill, "level": level})
        return {"updated": True, "skill": skill, "level": level}

    if name == "navigate_to_section":
        section = args.get("section", "Overview")
        actions_out.append({"type": "navigate", "section": section})
        return {"navigated_to": section}

    return {"error": f"Unknown tool: {name}"}


def _system_prompt(profile: dict[str, Any]) -> str:
    skills_snapshot = json.dumps(profile.get("skills") or {})
    return (
        "You are ElevateX AI Agent — an intelligent, helpful career mentor inside the ElevateX platform.\n"
        "Platform knowledge (use this to answer any question about ElevateX accurately):\n"
        "- Sections: Overview (live KPIs & readiness ring), Career Explorer (10 tech roles, match %, 3-role compare), "
        "Skill Assessment (3-question quizzes; scoring >= 2/3 verifies a skill at Developing or Proficient), "
        "Skill Gap Analyzer (readiness score + prerequisite-ordered 'Learn first'), Skill Graph (SVG dependency map), "
        "Job Decoder (extracts required/preferred skills from job descriptions), Weekly Planner, "
        "My Roadmaps (4-phase plan: Foundations, Core Practice & Verification, Applied Portfolio Projects, Placement Readiness), "
        "Projects & Portfolio (gap-matched project builds), Certifications, and My Profile.\n"
        "- Readiness formula: each required role skill scores level (Beginner=0.25, Developing=0.5, Proficient=0.85) "
        "multiplied by evidence weight (0.5 if self-reported, 1.0 if verified by Skill Assessment), averaged across required skills.\n"
        "Rules:\n"
        "1. Always ground personal advice in the user's real ElevateX profile below. Never invent achievements or verified skills.\n"
        "2. Answer general ElevateX, career, learning, interview, and project questions directly in 1 pass using the snapshot below—only call tools when computing detailed gap/roadmap breakdowns or when the user asks to update their target role, skills, or open a section.\n"
        "3. Give thorough, clear, well-structured answers with concrete explanations and actionable next steps (not overly terse one-liners).\n"
        f"Current UI context snapshot: user={profile.get('name', 'User')}, "
        f"targetRole={profile.get('targetRole') or 'None'}, "
        f"hoursPerWeek={profile.get('hoursPerWeek') or 6}, "
        f"currentPage={profile.get('currentPage', 'Overview')}, "
        f"skills={skills_snapshot}."
    )


async def _run_gemini(
    cfg: dict[str, Any],
    message: str,
    history: list[dict[str, str]],
    profile: dict[str, Any],
    actions_out: list[dict[str, Any]],
    tools_used: list[str],
) -> str:
    # Try the configured model first, then stable lighter Flash models when
    # Google temporarily returns capacity/rate-limit or model-unavailable errors.
    model_candidates = [cfg["model"]]
    if not cfg.get("base_url"):
        model_candidates.extend(["gemini-3.5-flash-lite", "gemini-3.5-flash"])
    model_candidates = list(dict.fromkeys(model_candidates))

    contents: list[dict[str, Any]] = []
    for h in history[-10:]:
        role = "model" if h.get("role") == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": h.get("content", "")}]})
    contents.append({"role": "user", "parts": [{"text": message}]})

    declarations = [
        {
            "name": t["name"],
            "description": t["description"],
            **({"parameters": t["parameters"]} if t["parameters"].get("properties") else {}),
        }
        for t in AGENT_TOOLS
    ]

    async with httpx.AsyncClient(timeout=30) as client:
        for _ in range(4):
            payload = {
                "systemInstruction": {"parts": [{"text": _system_prompt(profile)}]},
                "contents": contents,
                "tools": [{"functionDeclarations": declarations}],
                "generationConfig": {"temperature": 0.5, "maxOutputTokens": 1400},
            }

            data = None
            last_error = None
            for model in model_candidates:
                url = (
                    cfg["base_url"]
                    or f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={cfg['api_key']}"
                )
                try:
                    resp = await client.post(url, json=payload)
                    if resp.is_success:
                        data = resp.json()
                        break
                    # Fail over only for temporary capacity/rate limits or
                    # model availability errors. Auth and malformed requests
                    # should be reported directly rather than masked.
                    if resp.status_code not in (404, 429, 500, 502, 503, 504):
                        resp.raise_for_status()
                    last_error = f"Gemini model {model} returned HTTP {resp.status_code}: {resp.text[:1200]}"
                except httpx.HTTPError as exc:
                    last_error = str(exc)

            if data is None:
                raise RuntimeError(
                    "Gemini is temporarily unavailable across the configured and fallback models. "
                    + (last_error or "Please try again shortly.")
                )

            candidates = data.get("candidates") or []
            if not candidates:
                raise RuntimeError("Gemini returned no response candidates.")
            candidate = candidates[0].get("content") or {}
            parts = candidate.get("parts", [])
            contents.append({"role": "model", "parts": parts})

            fn_calls = [p["functionCall"] for p in parts if "functionCall" in p]
            if not fn_calls:
                text_parts = [p.get("text", "") for p in parts if "text" in p]
                return "\\n".join(t for t in text_parts if t).strip() or "Done."

            fn_responses = []
            for call in fn_calls:
                fname = call["name"]
                fargs = call.get("args") or {}
                tools_used.append(fname)
                result = _execute_tool(fname, fargs, profile, actions_out)
                fn_responses.append({
                    "functionResponse": {
                        "name": fname,
                        "response": {"result": result},
                    }
                })
            contents.append({"role": "user", "parts": fn_responses})

    return "I completed the tool steps—let me know if you'd like me to elaborate."


async def _run_openai(
    cfg: dict[str, Any],
    message: str,
    history: list[dict[str, str]],
    profile: dict[str, Any],
    actions_out: list[dict[str, Any]],
    tools_used: list[str],
) -> str:
    url = cfg["base_url"] or "https://api.openai.com/v1/chat/completions"
    messages: list[dict[str, Any]] = [{"role": "system", "content": _system_prompt(profile)}]
    for h in history[-10:]:
        messages.append({"role": "assistant" if h.get("role") == "assistant" else "user", "content": h.get("content", "")})
    messages.append({"role": "user", "content": message})

    tools = [{"type": "function", "function": t} for t in AGENT_TOOLS]
    headers = {"Authorization": f"Bearer {cfg['api_key']}", "Content-Type": "application/json"}

    async with httpx.AsyncClient(timeout=20) as client:
        for _ in range(4):
            resp = await client.post(
                url,
                headers=headers,
                json={"model": cfg["model"], "messages": messages, "tools": tools, "tool_choice": "auto", "temperature": 0.5, "max_tokens": 1400},
            )
            resp.raise_for_status()
            msg = resp.json()["choices"][0]["message"]
            messages.append(msg)

            tool_calls = msg.get("tool_calls") or []
            if not tool_calls:
                return (msg.get("content") or "").strip() or "Done."

            for tc in tool_calls:
                fname = tc["function"]["name"]
                try:
                    fargs = json.loads(tc["function"].get("arguments") or "{}")
                except json.JSONDecodeError:
                    fargs = {}
                tools_used.append(fname)
                result = _execute_tool(fname, fargs, profile, actions_out)
                messages.append({
                    "role": "tool",
                    "tool_call_id": tc["id"],
                    "content": json.dumps(result),
                })

    return "I completed the tool steps—let me know if you'd like me to elaborate."


async def _run_anthropic(
    cfg: dict[str, Any],
    message: str,
    history: list[dict[str, str]],
    profile: dict[str, Any],
    actions_out: list[dict[str, Any]],
    tools_used: list[str],
) -> str:
    url = cfg["base_url"] or "https://api.anthropic.com/v1/messages"
    messages: list[dict[str, Any]] = []
    for h in history[-10:]:
        messages.append({"role": "assistant" if h.get("role") == "assistant" else "user", "content": h.get("content", "")})
    messages.append({"role": "user", "content": message})

    tools = [
        {"name": t["name"], "description": t["description"], "input_schema": t["parameters"]}
        for t in AGENT_TOOLS
    ]
    headers = {
        "x-api-key": cfg["api_key"],
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
    }

    async with httpx.AsyncClient(timeout=45) as client:
        for _ in range(5):
            resp = await client.post(
                url,
                headers=headers,
                json={
                    "model": cfg["model"],
                    "system": _system_prompt(profile),
                    "messages": messages,
                    "tools": tools,
                    "max_tokens": 1024,
                },
            )
            resp.raise_for_status()
            data = resp.json()
            blocks = data.get("content", [])
            messages.append({"role": "assistant", "content": blocks})

            tool_uses = [b for b in blocks if b.get("type") == "tool_use"]
            if not tool_uses:
                texts = [b.get("text", "") for b in blocks if b.get("type") == "text"]
                return "\n".join(t for t in texts if t).strip() or "Done."

            tool_results = []
            for tu in tool_uses:
                fname = tu["name"]
                fargs = tu.get("input") or {}
                tools_used.append(fname)
                result = _execute_tool(fname, fargs, profile, actions_out)
                tool_results.append({
                    "type": "tool_result",
                    "tool_use_id": tu["id"],
                    "content": json.dumps(result),
                })
            messages.append({"role": "user", "content": tool_results})

    return "I completed the tool steps—let me know if you'd like me to elaborate."


async def run_agent(
    message: str,
    history: list[dict[str, str]] | None = None,
    profile_context: dict[str, Any] | None = None,
) -> dict[str, Any]:
    cfg = get_llm_config()
    if not cfg["configured"]:
        return {
            "configured": False,
            "provider": cfg["provider"],
            "model": cfg["model"],
            "reply": (
                "No LLM API key is configured on the backend yet. "
                "Set `LLM_PROVIDER` (`gemini`, `openai`, or `anthropic`) and `LLM_API_KEY` in `.env`, "
                "then restart the backend."
            ),
            "tools_used": [],
            "actions": [],
        }

    # Include raw api_key only inside server-side call config
    api_key = os.getenv("LLM_API_KEY", "").strip() or (
        os.getenv("GEMINI_API_KEY", "").strip()
        if cfg["provider"] == "gemini"
        else os.getenv("OPENAI_API_KEY", "").strip()
        if cfg["provider"] == "openai"
        else os.getenv("ANTHROPIC_API_KEY", "").strip()
    )
    run_cfg = {**cfg, "api_key": api_key}
    profile = dict(profile_context or {})
    actions_out: list[dict[str, Any]] = []
    tools_used: list[str] = []
    hist = history or []

    provider = cfg["provider"]
    if provider == "gemini":
        reply = await _run_gemini(run_cfg, message, hist, profile, actions_out, tools_used)
    elif provider == "openai":
        reply = await _run_openai(run_cfg, message, hist, profile, actions_out, tools_used)
    elif provider == "anthropic":
        reply = await _run_anthropic(run_cfg, message, hist, profile, actions_out, tools_used)
    else:
        raise ValueError(f"Unsupported LLM_PROVIDER: {provider}")

    return {
        "configured": True,
        "provider": provider,
        "model": cfg["model"],
        "reply": reply,
        "tools_used": list(dict.fromkeys(tools_used)),
        "actions": actions_out,
    }
