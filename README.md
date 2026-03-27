# sports-club-onboarding

> Self-serve onboarding flow for creating and managing sports clubs — built with Next.js, Clerk, Supabase, and Prisma.

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat&logo=next.js&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=flat&logo=supabase&logoColor=white)
![Clerk](https://img.shields.io/badge/Clerk-6C47FF?style=flat&logo=clerk&logoColor=white)

## Overview

This project provides a complete, production-ready self-serve club creation flow that lets any authenticated user set up a new sports club in under two minutes. It is designed as a drop-in module — integrate it into any existing Next.js (App Router) codebase by merging the Prisma schema and dropping in the components.

The core design principle: **athlete identity is global, membership is contextual.** An athlete's profile, race history, and personal bests belong to them — not to whichever club they joined first.

## Features

- **Club Identity** — Set club name and auto-generated URL handle (slug), with manual override
- **Sport Selection** — Choose one or more sports: Running, Swimming, Cycling, Triathlon, Hyrox, Functional Fitness
- **Location** — City, country, and optional founded date
- **Branding** — Upload club logo and cover image (PNG/JPG/WEBP, max 4 MB each) to Supabase Storage
- **Discoverability Toggle** — Make the club public or private
- **Role Assignment** — Creating user is automatically set as club `ADMIN`
- **Success State** — Confirmation card with a direct link to the new club page and dashboard
- **Auth-gated** — Unauthenticated visitors are redirected to `/sign-in` automatically

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Auth | Clerk (`@clerk/nextjs`) |
| Database ORM | Prisma |
| Data Fetching | TanStack Query (`@tanstack/react-query`) |
| Storage | Supabase (image uploads) |
| UI Components | Radix UI primitives |
| Notifications | Sonner (toast) |
| Icons | Lucide React |

## Project Structure

```
app/
  clubs/
    new/
      page.tsx               # Entry page — auth guard + layout
      _components/
        club-setup-form.tsx  # Main multi-step form component
lib/
  actions/
    club-creation.ts         # Server action: validates slug, creates club + membership
  supabase/
    client.ts                # Supabase client initialisation
prisma/
  schema.prisma              # Full data model — start here
```

## Data Model

Key models introduced by this module:

- **`AthleteProfile`** — portable sports identity, decoupled from `User` (auth)
- **`RaceResult`** — athlete-owned, source-tracked, with a `verificationConfidence` score (0.0–1.0)
- **`PersonalBest`** — derived and stored for query performance
- **`Club`** — extended with a `sports` field (String array)
- **`ClubMembership`** — composite unique constraint on `(userId, clubId)`; roles: `ADMIN`, `COACH`, `MEMBER`

> Race results use a float confidence score rather than a binary verified/unverified flag. This supports multiple source types (timing platforms, Strava, email parsing, manual entry) with different reliability levels.

## Getting Started

### Prerequisites

- Node.js 18+
- A [Clerk](https://clerk.com) project with the `supabase` JWT template configured
- A [Supabase](https://supabase.com) project with a `club-images` storage bucket
- A PostgreSQL database accessible via Prisma

### Setup

```bash
npm install
```

Copy `.env.local.example` to `.env.local` and populate your credentials:

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
DATABASE_URL=
```

Run the Prisma migration:

```bash
npx prisma migrate dev --name add-multi-club-framework
npx prisma generate
```

Start the dev server:

```bash
npm run dev
```

The club creation flow is available at `/clubs/new`.

## Integration Guide

This is designed as a **drop-in module** for an existing Next.js codebase:

1. **Merge** `prisma/schema.prisma` models into your existing schema — do not replace.
2. **Drop** `lib/actions/club-creation.ts` into the same path in your project.
3. **Drop** `app/clubs/new/` into your app directory.
4. **Verify** your Supabase `club-images` bucket RLS policy allows authenticated uploads.
5. **Add** a "Create club" link to `/clubs/new` in your nav or dashboard.

See [`INTEGRATION.md`](./HANDOFF.md) for detailed step-by-step instructions.

## Usage

1. Sign in via Clerk.
2. Navigate to `/clubs/new`.
3. Fill in club name, URL handle, sport(s), and optional location and branding.
4. Click **Create club** — you are automatically set as the club admin.
5. View your new club page or go straight to the dashboard.

## Architecture Decisions

**Why is `AthleteProfile` separate from `User`?**
`User` handles auth (Clerk). `AthleteProfile` handles sports identity. Keeping concerns separate makes athlete profiles portable across clubs without touching auth logic.

**Why is `RaceResult` athlete-owned, not club-owned?**
Results are stored at the `userId` level. Clubs surface them via membership joins. If an athlete leaves a club, their results stay with them.

**Why a confidence float on race results?**
Results can come from timing platforms, Strava, email parsing, or manual entry — each with different reliability. A `verificationConfidence` score (0.0–1.0) lets the UI decide what threshold to display rather than enforcing a hard binary.

## License

MIT
