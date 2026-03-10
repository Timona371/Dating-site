# Lumiere — Dating App Frontend

Next.js 14 · TypeScript · Tailwind CSS

## Pages

| Route | Page | Description |
|-------|------|-------------|
| `/` | Landing | Marketing page with hero, features, CTA |
| `/auth/signup` | Sign up | Email, password, DOB (18+ enforced) |
| `/auth/login` | Login | Email + password, token stored to localStorage |
| `/discover` | Discovery feed | Card stack with like/pass/super, photo gallery |
| `/matches` | Matches + Chat | Match list, real-time chat with Pusher |
| `/profile` | Profile editor | 3-step wizard: photos, about, preferences |
| `/admin` | Admin dashboard | Stats, reports queue, user management |

## Quick Start

```bash
cd frontend
npm install
cp .env.local.example .env.local
# Set NEXT_PUBLIC_API_URL to your backend URL
npm run dev
# → http://localhost:3000
```

## Design System

- Font: Cormorant Garamond (display) + DM Sans (body) + DM Mono (code/labels)
- Primary colour: Rose `#c94f6a`
- Background: Warm cream `#fdfaf6`
- Aesthetic: Refined, editorial, warm — not generic dating app purple

## Project Structure

```
src/
├── app/
│   ├── page.tsx              ← Landing page
│   ├── auth/
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   ├── discover/page.tsx
│   ├── matches/page.tsx
│   ├── profile/page.tsx
│   └── admin/page.tsx
├── components/
│   ├── layout/AppLayout.tsx
│   └── features/AuthForms.tsx
└── lib/
    └── api.ts
```
