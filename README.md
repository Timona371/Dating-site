# Dating App — FastAPI Backend

## Project Structure

```
app/
├── main.py                  ← FastAPI app, middleware, routers
├── core/
│   ├── config.py            ← Settings from .env
│   ├── database.py          ← Async SQLAlchemy engine + session
│   └── security.py          ← JWT, password hashing, auth dependencies
├── models/
│   └── user.py              ← All SQLAlchemy models (User, Profile, Like, Match, Chat, Message, Block, Report)
├── schemas/
│   └── schemas.py           ← All Pydantic request/response schemas
├── routers/
│   ├── auth.py              ← POST /api/auth/signup|login|refresh|verify-email, DELETE /api/auth/account
│   ├── profiles.py          ← GET/POST/PATCH /api/profiles, photo upload/delete
│   ├── matching.py          ← GET /api/discovery, POST /api/likes, GET /api/matches, POST /api/block
│   ├── chat.py              ← GET/POST /api/chats, messages, read receipts, Pusher auth
│   └── admin.py             ← Admin panel: reports queue, ban/unban, user list, stats
└── services/
    ├── email_service.py     ← SendGrid: verification, match & message notifications
    ├── upload_service.py    ← Cloudinary: photo upload with content moderation
    └── pusher_service.py    ← Pusher: real-time message & match events
```

## Quick Start

```bash
# 1. Clone and install
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt

# 2. Configure environment
cp .env.example .env
# Fill in your DATABASE_URL, SECRET_KEY, Cloudinary, Pusher, SendGrid keys

# 3. Run database migrations
alembic init alembic
alembic revision --autogenerate -m "init"
alembic upgrade head

# 4. Start the server
uvicorn app.main:app --reload

# API docs available at:
# http://localhost:8000/docs
```

## API Endpoints Summary

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/signup | Register (18+ enforced) |
| POST | /api/auth/verify-email | Confirm email address |
| POST | /api/auth/login | Get access + refresh tokens |
| POST | /api/auth/refresh | Refresh access token |
| DELETE | /api/auth/account | Delete account (GDPR) |

### Profiles
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/profiles | Create profile |
| GET | /api/profiles/me | Get own profile |
| PATCH | /api/profiles/me | Update profile |
| GET | /api/profiles/{id} | View another user's profile |
| POST | /api/profiles/me/photos | Upload photo (with moderation) |
| DELETE | /api/profiles/me/photos/{index} | Delete photo |

### Discovery & Matching
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/discovery | Paginated discovery feed |
| POST | /api/likes | Send like / super like |
| GET | /api/matches | List all matches |
| POST | /api/block/{user_id} | Block a user |

### Chat
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/chats | List chats with unread counts |
| GET | /api/chats/{id}/messages | Paginated message history |
| POST | /api/chats/{id}/messages | Send a message |
| POST | /api/chats/{id}/messages/{mid}/read | Mark message as read |
| POST | /api/chats/pusher/auth | Authenticate Pusher channel |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/reports | Report a user |
| GET | /api/admin/reports | Reports queue |
| PATCH | /api/admin/reports/{id} | Review a report |
| POST | /api/admin/users/{id}/ban | Ban a user |
| POST | /api/admin/users/{id}/unban | Unban a user |
| GET | /api/admin/users | List all users |
| GET | /api/admin/stats | Platform statistics |

## Security Features

- **bcrypt** password hashing
- **JWT** access tokens (60 min) + refresh tokens (30 days)
- **18+ age gate** enforced at signup via date of birth
- **Rate limiting** via slowapi
- **CORS** restricted to frontend URL
- **Content moderation** on photo uploads via Cloudinary + AWS Rekognition
- **Admin-only routes** protected by is_admin flag
- **Account deletion** (GDPR Article 17)
- **Auto-block** on report submission

## Deploy to Railway

```bash
# railway.toml
[build]
builder = "nixpacks"

[deploy]
startCommand = "uvicorn app.main:app --host 0.0.0.0 --port $PORT"
```

Set all .env variables in Railway's environment variables panel.
