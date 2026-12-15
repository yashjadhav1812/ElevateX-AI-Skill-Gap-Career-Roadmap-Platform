"""ElevateX API - Auth, user profile, and real LLM AI Agent."""
import datetime as dt
import hashlib
import hmac
import json
import os
import secrets
import sys
from pathlib import Path
from typing import Any
from urllib.parse import urlencode

import httpx
import jwt
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import DateTime, ForeignKey, String, Text, create_engine, delete, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ai_agent import get_llm_config, run_agent

_BASE_DIR = Path(__file__).resolve().parent
load_dotenv(_BASE_DIR.parent / ".env")
load_dotenv(_BASE_DIR / ".env")

# Runtime configuration. Values are supplied through Vercel Environment Variables.
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
JWT_SECRET = os.getenv("JWT_SECRET", "").strip()
if not JWT_SECRET:
    raise RuntimeError("JWT_SECRET is missing. Configure a secure JWT_SECRET in Vercel.")

try:
    JWT_HOURS = int(os.getenv("SESSION_TTL_HOURS", os.getenv("JWT_EXPIRE_HOURS", os.getenv("JWT_HOURS", "12"))))
except ValueError as exc:
    raise RuntimeError("SESSION_TTL_HOURS must be a positive integer.") from exc
if JWT_HOURS <= 0:
    raise RuntimeError("JWT_EXPIRE_HOURS must be a positive integer.")

# Explicitly allow the deployed frontend origin(s). Separate origins are comma-separated.
CORS_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.getenv("CORS_ORIGINS", "").split(",")
    if origin.strip()
]
_frontend_origin = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
if _frontend_origin and _frontend_origin not in CORS_ORIGINS:
    CORS_ORIGINS.append(_frontend_origin)

if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL is missing. Configure PostgreSQL in Vercel Environment Variables."
    )

# Normalize legacy PostgreSQL URLs
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace(
        "postgres://", "postgresql://", 1
    )

if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False}
    )
else:
    engine = create_engine(
        DATABASE_URL,
        pool_pre_ping=True,
        pool_recycle=300
    )

SessionLocal = sessionmaker(
    bind=engine,
    expire_on_commit=False
)


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(254), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(300))
    created_at: Mapped[dt.datetime] = mapped_column(DateTime, default=lambda: dt.datetime.utcnow())


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    expires_at: Mapped[dt.datetime] = mapped_column(DateTime)
    used_at: Mapped[dt.datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime, default=lambda: dt.datetime.utcnow())


class ChatMessage(Base):
    __tablename__ = "chat_messages"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    role: Mapped[str] = mapped_column(String(20))  # user | assistant
    content: Mapped[str] = mapped_column(Text)
    tools_json: Mapped[str] = mapped_column(Text, default="[]")
    created_at: Mapped[dt.datetime] = mapped_column(DateTime, default=lambda: dt.datetime.utcnow())


class UserProfile(Base):
    __tablename__ = "user_profiles"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True)
    avatar_data: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_at: Mapped[dt.datetime] = mapped_column(DateTime, default=lambda: dt.datetime.utcnow())


class UserCareerState(Base):
    __tablename__ = "user_career_states"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True)
    target_role: Mapped[str | None] = mapped_column(String(120), nullable=True)
    hours_per_week: Mapped[int] = mapped_column(default=6)
    skills_json: Mapped[str] = mapped_column(Text, default="{}")
    assessments_json: Mapped[str] = mapped_column(Text, default="[]")
    roadmap_done_json: Mapped[str] = mapped_column(Text, default="{}")
    projects_json: Mapped[str] = mapped_column(Text, default="[]")
    certs_json: Mapped[str] = mapped_column(Text, default="[]")
    activity_json: Mapped[str] = mapped_column(Text, default="[0,0,0,0,0,0,0]")
    updated_at: Mapped[dt.datetime] = mapped_column(DateTime, default=lambda: dt.datetime.utcnow())


Base.metadata.create_all(engine)
app = FastAPI(title="ElevateX API", version="0.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)
bearer = HTTPBearer(auto_error=False)


def db():
    with SessionLocal() as s:
        yield s


def hash_pw(pw: str, salt: bytes | None = None) -> str:
    salt = salt or os.urandom(16)
    h = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt, 260_000)
    return f"{salt.hex()}${h.hex()}"


def check_pw(pw: str, stored: str) -> bool:
    salt_hex, h = stored.split("$")
    return hmac.compare_digest(hash_pw(pw, bytes.fromhex(salt_hex)).split("$")[1], h)


class RegisterIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(max_length=128)


class PasswordResetRequestIn(BaseModel):
    email: EmailStr


class PasswordResetConfirmIn(BaseModel):
    token: str = Field(min_length=32, max_length=200)
    password: str = Field(min_length=8, max_length=128)


def current_user(cred: HTTPAuthorizationCredentials | None = Depends(bearer), s: Session = Depends(db)) -> User:
    if not cred:
        raise HTTPException(401, "Login required.")
    try:
        uid = int(jwt.decode(cred.credentials, JWT_SECRET, algorithms=["HS256"])["sub"])
    except Exception:
        raise HTTPException(401, "Session expired. Log in again.")
    user = s.get(User, uid)
    if not user:
        raise HTTPException(401, "Account not found.")
    return user


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/auth/register", status_code=201)
def register(body: RegisterIn, s: Session = Depends(db)):
    email = body.email.lower()
    if s.scalar(select(User).where(User.email == email)):
        raise HTTPException(409, "An account with this email already exists. Use Login.")
    s.add(User(name=body.name.strip(), email=email, password_hash=hash_pw(body.password)))
    s.commit()
    return {"message": "Account created."}


@app.post("/api/auth/login")
def login(body: LoginIn, s: Session = Depends(db)):
    user = s.scalar(select(User).where(User.email == body.email.lower()))
    if not user:
        raise HTTPException(404, "No account found for this email. Create an account first.")
    if not check_pw(body.password, user.password_hash):
        raise HTTPException(401, "Incorrect email or password.")
    exp = dt.datetime.utcnow() + dt.timedelta(hours=JWT_HOURS)
    token = jwt.encode({"sub": str(user.id), "exp": exp}, JWT_SECRET, algorithm="HS256")
    return {"access_token": token, "token_type": "bearer", "name": user.name}


def _reset_email_config() -> tuple[str, str]:
    api_key = os.getenv("RESEND_API_KEY", "").strip()
    sender = os.getenv("EMAIL_FROM", "").strip()
    if not api_key or not sender:
        raise HTTPException(
            503,
            "Password reset email is not configured. Set RESEND_API_KEY and EMAIL_FROM in the backend environment.",
        )
    return api_key, sender


@app.post("/api/auth/password/forgot")
async def request_password_reset(body: PasswordResetRequestIn, s: Session = Depends(db)):
    api_key, sender = _reset_email_config()
    email = str(body.email).lower().strip()
    account = s.scalar(select(User).where(User.email == email))
    # Always return the same public response for unknown accounts.
    if not account:
        return {"message": "If an account exists for that email, a reset link has been sent."}

    raw_token = secrets.token_urlsafe(48)
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
    now = dt.datetime.utcnow()
    s.add(PasswordResetToken(
        user_id=account.id,
        token_hash=token_hash,
        expires_at=now + dt.timedelta(minutes=30),
    ))
    s.commit()

    frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
    if not frontend_url:
        frontend_url = os.getenv("PUBLIC_APP_URL", "").strip().rstrip("/")
    if not frontend_url:
        frontend_url = "https://elevatex-1812.vercel.app"
    reset_url = f"{frontend_url}/#reset={raw_token}"
    safe_name = account.name.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    html = f"""<!doctype html><html><body style="margin:0;background:#100b1d;color:#f7f3ff;font-family:Arial,sans-serif;padding:32px">
      <div style="max-width:560px;margin:auto;background:#1b1230;border:1px solid #49316d;border-radius:18px;padding:32px">
      <h1 style="color:#c084fc;margin-top:0">Reset your ElevateX password</h1>
      <p>Hello {safe_name},</p><p>We received a request to reset your ElevateX password. This link expires in 30 minutes and can only be used once.</p>
      <p style="margin:28px 0"><a href="{reset_url}" style="display:inline-block;background:#7628e8;color:white;text-decoration:none;padding:14px 24px;border-radius:10px;font-weight:bold">Reset password</a></p>
      <p>If you did not request this, you can ignore this email. Your password will not change.</p>
      <p style="color:#aaa;font-size:12px">If the button does not work, copy this link:<br>{reset_url}</p></div></body></html>"""
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.post(
                "https://api.resend.com/emails",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={
                    "from": sender,
                    "to": [email],
                    "subject": "Reset your ElevateX password",
                    "html": html,
                    "text": f"Hello {account.name}, reset your ElevateX password within 30 minutes: {reset_url}",
                },
            )
        if response.status_code not in (200, 201):
            s.execute(delete(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash))
            s.commit()
            raise HTTPException(502, "The password reset email could not be sent. Please try again later.")
    except httpx.RequestError:
        s.execute(delete(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash))
        s.commit()
        raise HTTPException(502, "The email service could not be reached. Please try again later.")
    return {"message": "If an account exists for that email, a reset link has been sent."}


@app.post("/api/auth/password/reset")
def reset_password(body: PasswordResetConfirmIn, s: Session = Depends(db)):
    token_hash = hashlib.sha256(body.token.encode("utf-8")).hexdigest()
    now = dt.datetime.utcnow()
    record = s.scalar(select(PasswordResetToken).where(
        PasswordResetToken.token_hash == token_hash,
        PasswordResetToken.used_at.is_(None),
        PasswordResetToken.expires_at > now,
    ))
    if not record:
        raise HTTPException(400, "This reset link is invalid or expired. Request a new one.")
    account = s.get(User, record.user_id)
    if not account:
        raise HTTPException(400, "This reset link is invalid or expired. Request a new one.")
    account.password_hash = hash_pw(body.password)
    record.used_at = now
    s.execute(
        delete(PasswordResetToken).where(
            PasswordResetToken.user_id == account.id,
            PasswordResetToken.id != record.id,
        )
    )
    s.commit()
    return {"message": "Your password has been reset. You can now log in."}


@app.get("/api/auth/google/login")
def google_login(frontend_redirect: str | None = None):
    frontend_redirect = frontend_redirect or os.getenv("FRONTEND_URL", "http://127.0.0.1:5500")
    client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()
    redirect_uri = os.getenv("GOOGLE_REDIRECT_URI", "http://localhost:8000/api/auth/google/callback").strip()
    if not client_id or not client_secret:
        raise HTTPException(503, "Google sign-in is not configured on the backend (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).")
    state = jwt.encode(
        {
            "redir": frontend_redirect,
            "nonce": secrets.token_urlsafe(12),
            "exp": dt.datetime.utcnow() + dt.timedelta(minutes=10),
        },
        JWT_SECRET,
        algorithm="HS256",
    )
    params = urlencode({
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "prompt": "select_account",
    })
    return RedirectResponse(f"https://accounts.google.com/o/oauth2/v2/auth?{params}")


@app.get("/api/auth/google/callback")
async def google_callback(
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    s: Session = Depends(db),
):
    if error:
        return HTMLResponse(
            f"<html><body style='font-family:sans-serif;padding:24px'><h3>Google sign-in cancelled</h3><p>{error}</p></body></html>",
            status_code=400,
        )
    if not code or not state:
        raise HTTPException(400, "Missing OAuth code or state.")
    try:
        st = jwt.decode(state, JWT_SECRET, algorithms=["HS256"])
        frontend_redirect = st.get("redir") or os.getenv("FRONTEND_URL", "http://127.0.0.1:5500")
    except Exception:
        raise HTTPException(400, "Invalid or expired OAuth state. Please try signing in again.")

    client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()
    redirect_uri = os.getenv("GOOGLE_REDIRECT_URI", "http://localhost:8000/api/auth/google/callback").strip()

    async with httpx.AsyncClient(timeout=20) as client:
        tok_resp = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": client_id,
                "client_secret": client_secret,
                "redirect_uri": redirect_uri,
                "grant_type": "authorization_code",
            },
        )
        if tok_resp.status_code != 200:
            raise HTTPException(502, f"Google token exchange failed: {tok_resp.text[:200]}")
        access_tok = tok_resp.json().get("access_token")

        info_resp = await client.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {access_tok}"},
        )
        if info_resp.status_code != 200:
            raise HTTPException(502, "Failed to fetch Google user profile.")
        info = info_resp.json()

    email = (info.get("email") or "").lower().strip()
    if not email:
        raise HTTPException(400, "Google account did not return an email address.")
    name = (info.get("name") or email.split("@")[0]).strip()[:120]

    user = s.scalar(select(User).where(User.email == email))
    if not user:
        user = User(name=name, email=email, password_hash=hash_pw(secrets.token_urlsafe(32)))
        s.add(user)
        s.commit()
        s.refresh(user)

    exp = dt.datetime.utcnow() + dt.timedelta(hours=JWT_HOURS)
    app_token = jwt.encode({"sub": str(user.id), "exp": exp}, JWT_SECRET, algorithm="HS256")

    payload_json = json.dumps({
        "type": "elevatex_google_auth",
        "access_token": app_token,
        "name": user.name,
        "email": user.email,
    })
    frag = urlencode({"google_token": app_token, "name": user.name, "email": user.email})
    return HTMLResponse(
        f"""<!DOCTYPE html><html><body><script>
        (function(){{
          var data = {payload_json};
          if (window.opener) {{
            window.opener.postMessage(data, '*');
            window.close();
          }} else {{
            window.location.replace({json.dumps(frontend_redirect)} + '#' + {json.dumps(frag)});
          }}
        }})();
        </script><p>Signed in as {user.name}. You can close this window.</p></body></html>"""
    )


class ProfileUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    avatar_data: str | None = Field(default=None, max_length=2_100_000)


@app.get("/api/me")
def me(user: User = Depends(current_user), s: Session = Depends(db)):
    profile = s.scalar(select(UserProfile).where(UserProfile.user_id == user.id))
    return {"id": user.id, "name": user.name, "email": user.email, "avatar_data": profile.avatar_data if profile else None}


@app.delete("/api/me")
def delete_me(user: User = Depends(current_user), s: Session = Depends(db)):
    # Remove every user-owned record before deleting the account row.
    s.execute(delete(PasswordResetToken).where(PasswordResetToken.user_id == user.id))
    s.execute(delete(ChatMessage).where(ChatMessage.user_id == user.id))
    s.execute(delete(UserProfile).where(UserProfile.user_id == user.id))
    s.execute(delete(UserCareerState).where(UserCareerState.user_id == user.id))
    s.delete(user)
    s.commit()
    return {"message": "Your account and associated data have been permanently deleted."}


@app.put("/api/me")
def update_me(body: ProfileUpdate, user: User = Depends(current_user), s: Session = Depends(db)):
    name = body.name.strip()
    email = str(body.email).lower().strip()
    if not name:
        raise HTTPException(422, "Name cannot be empty.")
    existing = s.scalar(select(User).where(User.email == email, User.id != user.id))
    if existing:
        raise HTTPException(409, "That email address is already linked to another account.")
    if body.avatar_data and not body.avatar_data.startswith(("data:image/png;base64,", "data:image/jpeg;base64,", "data:image/webp;base64,")):
        raise HTTPException(422, "Profile photo must be a PNG, JPG or WebP image.")
    profile = s.scalar(select(UserProfile).where(UserProfile.user_id == user.id))
    if not profile:
        profile = UserProfile(user_id=user.id)
        s.add(profile)
    user.name = name
    user.email = email
    if body.avatar_data is not None:
        profile.avatar_data = body.avatar_data or None
    profile.updated_at = dt.datetime.utcnow()
    s.commit()
    return {"id": user.id, "name": user.name, "email": user.email, "avatar_data": profile.avatar_data}


class CareerStateIn(BaseModel):
    target_role: str | None = Field(default=None, max_length=120)
    hours_per_week: int = Field(default=6, ge=1, le=60)
    skills: dict[str, Any] = Field(default_factory=dict)
    assessments: list[dict[str, Any]] = Field(default_factory=list)
    roadmap_done: dict[str, bool] = Field(default_factory=dict)
    projects: list[dict[str, Any]] = Field(default_factory=list)
    certs: list[dict[str, Any]] = Field(default_factory=list)
    activity: list[int] = Field(default_factory=lambda: [0, 0, 0, 0, 0, 0, 0])


def _state_dict(row: UserCareerState | None) -> dict[str, Any]:
    if not row:
        return {
            "target_role": None,
            "hours_per_week": 6,
            "skills": {},
            "assessments": [],
            "roadmap_done": {},
            "projects": [],
            "certs": [],
            "activity": [0, 0, 0, 0, 0, 0, 0],
        }
    return {
        "target_role": row.target_role,
        "hours_per_week": row.hours_per_week,
        "skills": json.loads(row.skills_json or "{}"),
        "assessments": json.loads(row.assessments_json or "[]"),
        "roadmap_done": json.loads(row.roadmap_done_json or "{}"),
        "projects": json.loads(row.projects_json or "[]"),
        "certs": json.loads(row.certs_json or "[]"),
        "activity": json.loads(row.activity_json or "[0,0,0,0,0,0,0]"),
    }


@app.get("/api/profile/state")
def get_profile_state(user: User = Depends(current_user), s: Session = Depends(db)):
    row = s.scalar(select(UserCareerState).where(UserCareerState.user_id == user.id))
    return _state_dict(row)


@app.put("/api/profile/state")
def put_profile_state(body: CareerStateIn, user: User = Depends(current_user), s: Session = Depends(db)):
    row = s.scalar(select(UserCareerState).where(UserCareerState.user_id == user.id))
    if not row:
        row = UserCareerState(user_id=user.id)
        s.add(row)
    row.target_role = body.target_role
    row.hours_per_week = body.hours_per_week
    row.skills_json = json.dumps(body.skills)
    row.assessments_json = json.dumps(body.assessments[:50])
    row.roadmap_done_json = json.dumps(body.roadmap_done)
    row.projects_json = json.dumps(body.projects[:40])
    row.certs_json = json.dumps(body.certs[:40])
    act = [max(0, int(x)) for x in (body.activity or [0] * 7)[:7]]
    while len(act) < 7:
        act.append(0)
    row.activity_json = json.dumps(act)
    row.updated_at = dt.datetime.utcnow()
    s.commit()
    return _state_dict(row)


def optional_user(cred: HTTPAuthorizationCredentials | None = Depends(bearer), s: Session = Depends(db)) -> User | None:
    if not cred:
        return None
    try:
        uid = int(jwt.decode(cred.credentials, JWT_SECRET, algorithms=["HS256"])["sub"])
        return s.get(User, uid)
    except Exception:
        return None


class AIChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[dict[str, str]] = Field(default_factory=list)
    profile_context: dict[str, Any] = Field(default_factory=dict)


@app.get("/api/ai/status")
def ai_status():
    return get_llm_config()


@app.get("/api/ai/history")
def ai_history(user: User = Depends(current_user), s: Session = Depends(db)):
    rows = s.scalars(
        select(ChatMessage).where(ChatMessage.user_id == user.id).order_by(ChatMessage.id.asc()).limit(50)
    ).all()
    return [
        {
            "role": r.role,
            "content": r.content,
            "tools_used": json.loads(r.tools_json or "[]"),
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]


@app.delete("/api/ai/history")
def clear_ai_history(user: User = Depends(current_user), s: Session = Depends(db)):
    s.execute(delete(ChatMessage).where(ChatMessage.user_id == user.id))
    s.commit()
    return {"cleared": True}


@app.post("/api/ai/chat")
async def ai_chat(
    body: AIChatIn,
    user: User | None = Depends(optional_user),
    s: Session = Depends(db),
):
    history = body.history
    if user and not history:
        rows = s.scalars(
            select(ChatMessage).where(ChatMessage.user_id == user.id).order_by(ChatMessage.id.desc()).limit(12)
        ).all()
        history = [{"role": r.role, "content": r.content} for r in reversed(rows)]

    profile = dict(body.profile_context)
    if user and not profile.get("name"):
        profile["name"] = user.name

    try:
        result = await run_agent(body.message, history=history, profile_context=profile)
    except httpx.HTTPStatusError as exc:
        detail = f"LLM provider error ({exc.response.status_code}): {exc.response.text[:300]}"
        raise HTTPException(502, detail)
    except httpx.RequestError as exc:
        raise HTTPException(502, f"Could not reach LLM provider: {exc}")

    if user and result.get("configured"):
        s.add(ChatMessage(user_id=user.id, role="user", content=body.message))
        s.add(
            ChatMessage(
                user_id=user.id,
                role="assistant",
                content=result["reply"],
                tools_json=json.dumps(result.get("tools_used", [])),
            )
        )
        s.commit()

    return result


_FRONTEND_DIR = _BASE_DIR.parent / "frontend"
if _FRONTEND_DIR.is_dir():
    app.mount("/", StaticFiles(directory=str(_FRONTEND_DIR), html=True), name="frontend")
