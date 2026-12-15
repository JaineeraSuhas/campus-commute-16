# Humsafar

Carpooling for college students. Drivers post a ride, riders search and book a seat, and everyone
chats, gets notified and rates each other afterwards. Built for a closed campus community:
verified drivers, college-email signup, an SOS button and an admin console.

**Stack:** React 18 + TypeScript + Vite, Tailwind + shadcn/ui, Leaflet maps, Supabase
(Postgres with row-level security, Auth, Storage, Edge Functions), Resend for email, Anthropic for
the optional AI helper.

## What it does

| Role | Can do |
|---|---|
| **Rider** | Search rides (plain-English search with the AI helper), book and cancel seats, ride alerts, chat with the driver, rate drivers, see rides on a map |
| **Driver** | Submit licence and vehicle for approval, post and edit rides (plain-English autofill), see bookings, mark rides complete |
| **Admin** | Approve or reject driver verifications, manage users and rides, receive SOS alerts, set which college email domains may sign up |
| **Everyone** | In-app and email notifications, public driver profile, SOS button |

## How it is kept safe

Everything that matters is enforced by the database, not by the browser:

- **Booking is one server function** (`book_ride`). It locks the ride, checks seats, price, departure
  time and ownership, and takes the seat in the same step. Overbooking and self-set prices are impossible.
- **Contact details are private.** Email, phone and emergency contact live in `profile_private`
  and can only be read by the owner and admins. Names and photos are visible to signed-in users only.
- **Only approved drivers can post rides**, and nobody can approve their own verification.
- **Email is not an open relay.** The mail function accepts calls only from the database with a shared
  secret, and escapes everything it puts into an email.
- **SOS** notifies all admins and the ride's driver (in the app and by email) with a map link.
  It does not call or text anyone, so the app tells the user to call 112 as well.
- **Signup can be limited** to your college's email domains from Admin, Settings.

Details of every rule are in [`supabase/migrations/20251216000000_production_hardening.sql`](supabase/migrations/20251216000000_production_hardening.sql).

## Run it locally

```sh
npm install
cp .env.example .env.local     # then fill in your Supabase URL and key
npm run dev                    # http://localhost:8080
```

Other commands: `npm test` (database rules + unit tests), `npm run lint`, `npm run typecheck`, `npm run build`.

## Go live

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for the step-by-step: Supabase project, migrations,
function secrets, Resend domain, Vercel, and the first admin account.

## Tests

`npm test` starts an in-memory Postgres (PGlite), runs every migration, and then attacks the rules as
a signed-in rider, a driver, an admin and a signed-out visitor: overbooking, double booking, direct
writes to the bookings table, reading someone else's phone number, self-approving a driver, forged
email calls, SOS fan-out, and more.

## Project layout

```
src/pages/        screens (rider, driver, admin, chat, map)
src/components/   shared UI
src/lib/          geocoding, exports, formatting
supabase/migrations/   database schema and rules, in order
supabase/functions/    ai-autofill, send-notification-email
tests/db/         database rule tests
docs/             deployment guide
```

## Licence

MIT. See [LICENSE](LICENSE).
