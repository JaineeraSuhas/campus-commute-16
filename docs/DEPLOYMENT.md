# Deploying Humsafar

You need free accounts at **Supabase**, **Vercel** and **Resend**, and (optional) an **Anthropic** API key
for the AI helper. Total time: about 30 minutes.

## 1. Supabase project

1. Create a project at supabase.com. Note the **Project URL**, the **anon/publishable key** and the
   **project ref** (Project Settings, API).
2. Install the CLI (`npm i -g supabase` or use `npx supabase`) and log in:
   ```sh
   npx supabase login
   npx supabase link --project-ref YOUR-PROJECT-REF
   npx supabase db push        # applies every file in supabase/migrations in order
   ```
3. In **Database, Extensions**, make sure `pg_net` is enabled (used to call the email function).
4. In **Authentication, Providers, Email**: turn **Confirm email** ON.
5. In **Authentication, URL Configuration**: set **Site URL** to your final website address and add it
   (and `http://localhost:8080`) to **Redirect URLs**.
6. In **Authentication, Rate limits** and **Attack protection**, keep the defaults or tighten them;
   enable CAPTCHA if you see bot signups.

## 2. Email (Resend)

1. Create a Resend account and **verify your own domain** (without this Resend only delivers to your own
   address). Create an API key.
2. Pick a long random string for `WEBHOOK_SECRET` (for example `openssl rand -hex 32`).
3. Set the function secrets:
   ```sh
   npx supabase secrets set \
     RESEND_API_KEY=re_xxx \
     EMAIL_FROM="Humsafar <notify@yourdomain.com>" \
     WEBHOOK_SECRET=the-long-random-string
   npx supabase functions deploy send-notification-email
   ```
4. Tell the database where the function is and what the secret is. Run this once in the Supabase
   **SQL editor** (use your own project ref and the same secret as above):
   ```sql
   insert into app_private.config (key, value) values
     ('functions_url', 'https://YOUR-PROJECT-REF.supabase.co/functions/v1'),
     ('webhook_secret', 'the-long-random-string')
   on conflict (key) do update set value = excluded.value;
   ```
   Until you do this, the app still works; users just get in-app notifications without email.

## 3. AI helper (optional)

```sh
npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-xxx
# optional: AI_MODEL=claude-haiku-5-5   AI_HOURLY_LIMIT=30   ALLOWED_ORIGINS=https://your-site.com
npx supabase functions deploy ai-autofill
```
Each user gets 30 AI requests an hour by default. Without the key, the "AI" boxes show a friendly error
and everything else works.

## 4. Website (Vercel)

1. Import the GitHub repo in Vercel (framework: Vite is detected from `vercel.json`).
2. Add environment variables (Production and Preview):
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`.
3. Deploy. Add your domain under Settings, Domains, then put the same address in Supabase's Site URL.

## 5. First admin and college-only signup

1. Open the site and sign up with your own email, then confirm it.
2. In the SQL editor, make yourself admin:
   ```sql
   update user_roles set role = 'admin' where user_id = (select id from auth.users where email = 'you@college.edu');
   ```
3. Sign in, open **Admin, Settings**, and enter your college domains (for example `college.edu`).
   From then on only those addresses can create accounts.

## 6. Before you invite students

- [ ] Sign up as a rider and a driver in two browsers and book a ride end to end.
- [ ] Submit driver verification, approve it from the admin console, post a ride.
- [ ] Press SOS on a test ride and check the admin account gets the notification (and the email).
- [ ] Add a privacy policy and terms page (you hold phone numbers and live locations).
- [ ] Turn on Supabase **daily backups** (Pro plan) or schedule an export, since free projects have none.
- [ ] Decide who answers the support email shown in Admin, Settings.

## Things to know

- **Free plan limits:** Supabase free projects pause after a week of no activity; upgrade before launch.
- **Geocoding** uses the free OpenStreetMap Nominatim service. It is fine for a campus pilot; for heavy
  use switch to a paid geocoder or host your own.
- **Payments** are not part of the app. Prices are shown in rupees and settled between rider and driver.
- **SOS** alerts admins and the driver; it cannot call or SMS anyone. Add an SMS provider (for example
  Twilio) if you need that.
