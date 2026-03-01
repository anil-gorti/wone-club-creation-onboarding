# wone-club-creation-onboarding

Self-serve onboarding flow for creating and setting up sports clubs on [WONE](https://wone.app).

## Overview

This feature allows any authenticated user to create a new sports club on WONE in under two minutes. After the club is created, the WONE team schedules a 30-minute onboarding session to help load the athlete roster.

## Tech Stack

- **Framework:** Next.js (App Router)
- **Language:** TypeScript
- **Auth:** Clerk (`@clerk/nextjs`)
- **Data Fetching:** TanStack Query (`@tanstack/react-query`)
- **Storage:** Supabase (image uploads via `club-images` bucket)
- **UI Components:** Radix UI primitives (Input, Textarea, Label, Button, Switch, Badge)
- **Notifications:** Sonner (toast)
- **Icons:** Lucide React

## Project Structure

```
app/
  clubs/
    new/
      page.tsx                  # Entry page — auth guard + layout
      _components/
        club-setup-form.tsx     # Main multi-step form component
lib/
  actions/
    club-creation.ts            # Server action to create club
  supabase/
    client.ts                   # Supabase client initialisation
```

## Features

- **Club Identity** — Set club name and auto-generated URL handle (slug), with manual override
- **Sport Selection** — Choose one or more sports: Running, Swimming, Cycling, Triathlon, Hyrox, Functional Fitness
- **Location** — City, country, and optional founded date
- **Branding** — Upload club logo and cover image (PNG/JPG/WEBP, max 4 MB each) to Supabase Storage
- **Discoverability Toggle** — Make the club public or private
- **Success State** — Confirmation card with a direct link to the new club page and dashboard

## Getting Started

### Prerequisites

- Node.js 18+
- A Clerk project with the `supabase` JWT template configured
- A Supabase project with a `club-images` storage bucket

### Setup

```bash
npm install
```

Copy `.env.local.example` to `.env.local` and fill in your environment variables:

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

```bash
npm run dev
```

The club creation flow is available at `/clubs/new`.

## Usage

1. Sign in via Clerk.
2. Navigate to `/clubs/new`.
3. Fill in club name, URL handle, sport(s), and optional location and branding.
4. Click **Create club** — you will be set as the club admin automatically.
5. After creation, view your club at `wone.app/clubs/<your-slug>` or go to the dashboard.

## Notes

- Only authenticated users can access the club creation page; unauthenticated visitors are redirected to `/sign-in`.
- Image uploads require a valid Supabase JWT obtained via Clerk's `getToken({ template: 'supabase' })`.
- The slug is auto-derived from the club name but can be manually edited.
