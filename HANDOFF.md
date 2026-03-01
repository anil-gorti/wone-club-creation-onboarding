# WONE Club Creation & Multi-Club Framework — Handoff

## What this repo is

This is the schema foundation and self-serve club onboarding flow for WONE's multi-club architecture. It is **not a working Next.js app** — it is a structured handoff package to be integrated into the main `WONE-Dec-Sprint` codebase.

Everything here was designed with one principle: **athlete identity is global, membership is contextual.** An athlete's profile, race history, and personal bests belong to them — not to the club that onboarded them.

---

## Repo structure

```
prisma/
  schema.prisma              ← Full data model. Start here.

app/
  clubs/
    new/
      page.tsx               ← Self-serve club creation page (auth-gated, not admin-gated)
      _components/
        club-setup-form.tsx  ← Form component. Current user auto-assigned as ADMIN.

lib/
  actions/
    club-creation.ts         ← Server action. Validates slug, creates club + membership in a transaction.
```

---

## Integration steps

### 1. Prisma schema

Copy the models from `prisma/schema.prisma` into the main codebase schema. Do not replace your existing schema — **merge** the new models in.

Models being added:
- `AthleteProfile` — portable sports identity, separate from `User`
- `RaceResult` — athlete-owned, source-tracked, confidence-scored
- `PersonalBest` — derived but stored for query performance
- Updates to `Club` — adds `sports` field (String array)
- Updates to `ClubMembership` — adds composite unique constraint on `(userId, clubId)`

Run migration after merging:
```bash
npx prisma migrate dev --name add-multi-club-framework
npx prisma generate
```

### 2. Club creation action

Drop `lib/actions/club-creation.ts` into the main codebase at the same path.

It imports from:
- `@/lib/db` — your Prisma client
- `@clerk/nextjs/server` — for `auth()`

No other dependencies. Should work without modification.

### 3. Self-serve club page

Drop `app/clubs/new/page.tsx` and `app/clubs/new/_components/club-setup-form.tsx` into the main codebase.

The form imports:
- `createClubAction` from `@/lib/actions/club-creation`
- `getSupabaseClient` from `@/lib/supabase/client` (for image uploads)
- Standard shadcn/ui components: Input, Textarea, Label, Button, Switch, Badge
- `sonner` for toasts

Check that the `club-images` Supabase storage bucket exists and has the correct RLS policy for authenticated uploads.

### 4. Add a nav entry

Add a "Create club" link pointing to `/clubs/new` wherever appropriate — dashboard, sidebar, or a top-level CTA. This is now a user-facing flow, not an admin tool.

---

## Key architectural decisions

### AthleteProfile is separate from User
`User` handles auth (Clerk). `AthleteProfile` handles sports identity. This keeps concerns clean and makes the profile portable across clubs without touching auth logic.

### RaceResult belongs to the athlete, not the club
Results are stored at the `userId` level. Clubs surface them via membership joins. This means if an athlete leaves a club, their results stay with them.

### ClubMembership has a composite unique constraint
`(userId, clubId)` is unique. An athlete can be in multiple clubs but only once per club. Roles are: `ADMIN`, `COACH`, `MEMBER`.

### Verification confidence is a float, not a boolean
Race results come from timing platforms, Strava, Gmail parsing, and manual entry. Instead of binary verified/unverified, each result carries a `verificationConfidence` score (0.0–1.0). Display thresholds are a UI decision.

### Sports is an array on both Club and AthleteProfile
WONE covers running, swimming, cycling, triathlon, Hyrox, and functional fitness. Both clubs and athletes declare their sports. This enables cross-club discovery by sport without a separate join table.

---

## What is NOT in this handoff

- Coach/athlete assignment at club creation — intentionally excluded. This happens in the 30-minute onboarding session, not the signup flow.
- Club switcher UI — needed when a user is admin of multiple clubs. Not built yet.
- Cross-club athlete discovery — needs the schema in place first. Build after migration is stable.
- Gmail / Strava integration hooks — those connect to `RaceResult` via the existing agent pipeline. Schema is ready to receive them.

---

## Questions for the engineer

1. Does `User` already have a `clerkId` field? The action assumes `db.user.findUnique({ where: { clerkId } })`.
2. Does a `ClubMembership` table already exist? If so, check for field conflicts before merging.
3. What is the current RLS policy on the `club-images` Supabase bucket? The form uploads directly from the client using a Supabase token from Clerk.

---

## Contact

Anil Gorti — CPO, PRFM Technologies
