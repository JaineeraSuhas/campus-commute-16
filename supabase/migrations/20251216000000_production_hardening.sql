-- Production hardening for Humsafar.
--
-- What this migration does
--   1. Splits private contact details (email, phone, emergency contact) out of the
--      publicly readable profiles table into profile_private.
--   2. Moves booking and cancelling into server-side functions that check seats,
--      price, departure time and ownership, and keep available_seats correct.
--   3. Guards ride creation (approved drivers only, sane seats and price).
--   4. Closes a hole that let users approve their own driver verification.
--   5. Replaces the broken email triggers with a safe helper that never blocks a booking.
--   6. Makes SOS alerts notify admins and the ride's driver.
--   7. Adds an optional allow-list of college email domains for signup.
--   8. Adds indexes, upload limits and a per-user AI usage log.

-- ---------------------------------------------------------------------------
-- 0. Private schema for secrets (never exposed through the API)
-- ---------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS app_private;
REVOKE ALL ON SCHEMA app_private FROM PUBLIC;
REVOKE ALL ON SCHEMA app_private FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS app_private.config (
  key   text PRIMARY KEY,
  value text NOT NULL
);
ALTER TABLE app_private.config ENABLE ROW LEVEL SECURITY; -- no policies: nobody but the owner

-- ---------------------------------------------------------------------------
-- 1. Public, admin-editable settings
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.app_settings (
  key        text PRIMARY KEY,
  value      jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read app settings" ON public.app_settings
  FOR SELECT USING (true);
CREATE POLICY "Admins can insert app settings" ON public.app_settings
  FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update app settings" ON public.app_settings
  FOR UPDATE USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete app settings" ON public.app_settings
  FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.app_settings (key, value) VALUES
  ('allowed_email_domains', '[]'::jsonb),
  ('support_email', '""'::jsonb),
  ('email_notifications', 'true'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 2. Profiles: keep contact details private
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profile_private (
  user_id                 uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  email                   text,
  phone                   text,
  emergency_contact_name  text,
  emergency_contact_phone text,
  updated_at              timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.profile_private (user_id, email, phone, emergency_contact_name, emergency_contact_phone)
SELECT id, email, phone, emergency_contact_name, emergency_contact_phone
FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;

ALTER TABLE public.profiles DROP COLUMN IF EXISTS email;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS phone;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS emergency_contact_name;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS emergency_contact_phone;

ALTER TABLE public.profile_private ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own private profile" ON public.profile_private
  FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can create own private profile" ON public.profile_private
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own private profile" ON public.profile_private
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_profile_private_updated_at
  BEFORE UPDATE ON public.profile_private
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Profiles (name, photo, college, bio) are visible to signed-in users only.
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
CREATE POLICY "Signed-in users can view profiles" ON public.profiles
  FOR SELECT TO authenticated USING (true);

-- A profile must always keep its own id.
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_bio_length,
  ADD CONSTRAINT profiles_bio_length CHECK (bio IS NULL OR char_length(bio) <= 500);

-- ---------------------------------------------------------------------------
-- 3. New-user trigger (was missing from the migrations) + signup domain guard
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 100))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profile_private (user_id, email)
  VALUES (new.id, new.email)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, 'user')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN new;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_signup_domain()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  allowed jsonb;
  mail_domain text;
  ok boolean := false;
  d text;
BEGIN
  SELECT value INTO allowed FROM public.app_settings WHERE key = 'allowed_email_domains';
  IF allowed IS NULL OR jsonb_typeof(allowed) <> 'array' OR jsonb_array_length(allowed) = 0 THEN
    RETURN new;          -- no allow-list configured: open signup
  END IF;

  mail_domain := lower(split_part(coalesce(new.email, ''), '@', 2));
  FOR d IN SELECT lower(jsonb_array_elements_text(allowed)) LOOP
    IF mail_domain = d OR mail_domain LIKE '%.' || d THEN
      ok := true;
    END IF;
  END LOOP;

  IF NOT ok THEN
    RAISE EXCEPTION 'Sign up is limited to approved college email addresses';
  END IF;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS enforce_signup_domain_trigger ON auth.users;
CREATE TRIGGER enforce_signup_domain_trigger
  BEFORE INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.enforce_signup_domain();

-- ---------------------------------------------------------------------------
-- 4. Rides: only approved drivers, sane values, seats managed by the server
-- ---------------------------------------------------------------------------
-- Helper that bypasses RLS so the rides policy does not recurse through bookings.
CREATE OR REPLACE FUNCTION public.is_ride_passenger(p_ride_id uuid, p_user uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.bookings WHERE ride_id = p_ride_id AND passenger_id = p_user)
$$;

DROP POLICY IF EXISTS "Anyone can view scheduled rides" ON public.rides;
CREATE POLICY "Signed-in users can view open rides" ON public.rides
  FOR SELECT TO authenticated
  USING (status = 'scheduled' OR driver_id = auth.uid()
         OR public.has_role(auth.uid(), 'admin')
         OR public.is_ride_passenger(id, auth.uid()));

DROP POLICY IF EXISTS "Anyone can view ratings" ON public.ride_ratings;
CREATE POLICY "Signed-in users can view ratings" ON public.ride_ratings
  FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.guard_rides()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  uid uuid := auth.uid();
  booked integer;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF uid IS NOT NULL AND NOT public.has_role(uid, 'admin') THEN
      IF NOT EXISTS (SELECT 1 FROM public.driver_verifications v
                     WHERE v.user_id = uid AND v.status = 'approved') THEN
        RAISE EXCEPTION 'Your driver verification must be approved before you can post rides';
      END IF;
    END IF;
    IF new.departure_time <= now() THEN
      RAISE EXCEPTION 'Departure time must be in the future';
    END IF;
    IF new.price_per_seat < 0 OR new.price_per_seat > 100000 THEN
      RAISE EXCEPTION 'Price per seat is out of range';
    END IF;
    new.available_seats := new.total_seats;
    new.status := 'scheduled';
    RETURN new;
  END IF;

  -- UPDATE
  IF new.driver_id <> old.driver_id THEN
    RAISE EXCEPTION 'The driver of a ride cannot be changed';
  END IF;
  IF new.price_per_seat < 0 OR new.price_per_seat > 100000 THEN
    RAISE EXCEPTION 'Price per seat is out of range';
  END IF;

  IF coalesce(current_setting('app.seat_rpc', true), '') <> '1' THEN
    booked := old.total_seats - old.available_seats;
    IF new.total_seats < booked THEN
      RAISE EXCEPTION 'You already have % seat(s) booked, so total seats cannot go below that', booked;
    END IF;
    new.available_seats := new.total_seats - booked;   -- clients cannot set this directly
  END IF;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS guard_rides_trigger ON public.rides;
CREATE TRIGGER guard_rides_trigger
  BEFORE INSERT OR UPDATE ON public.rides
  FOR EACH ROW EXECUTE FUNCTION public.guard_rides();

-- When a driver cancels a ride, cancel every open booking on it (passengers are notified by trigger).
CREATE OR REPLACE FUNCTION public.cancel_bookings_on_ride_cancel()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF new.status = 'cancelled' AND old.status IS DISTINCT FROM 'cancelled' THEN
    UPDATE public.bookings
       SET status = 'cancelled', cancelled_at = now(),
           cancellation_reason = 'The driver cancelled this ride'
     WHERE ride_id = new.id AND status IN ('pending', 'confirmed');
  END IF;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS cancel_bookings_on_ride_cancel_trigger ON public.rides;
CREATE TRIGGER cancel_bookings_on_ride_cancel_trigger
  AFTER UPDATE OF status ON public.rides
  FOR EACH ROW EXECUTE FUNCTION public.cancel_bookings_on_ride_cancel();

-- ---------------------------------------------------------------------------
-- 5. Bookings: only through server functions
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated users can create bookings" ON public.bookings;
DROP POLICY IF EXISTS "Users can update own bookings" ON public.bookings;
REVOKE INSERT, UPDATE, DELETE ON public.bookings FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.book_ride(p_ride_id uuid, p_seats integer DEFAULT 1)
RETURNS public.bookings
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  uid uuid := auth.uid();
  r   public.rides;
  b   public.bookings;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Sign in to book a ride' USING ERRCODE = '28000';
  END IF;
  IF p_seats IS NULL OR p_seats < 1 OR p_seats > 8 THEN
    RAISE EXCEPTION 'Choose between 1 and 8 seats';
  END IF;

  SELECT * INTO r FROM public.rides WHERE id = p_ride_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ride not found';
  END IF;
  IF r.status <> 'scheduled' THEN
    RAISE EXCEPTION 'This ride is no longer open for booking';
  END IF;
  IF r.departure_time <= now() THEN
    RAISE EXCEPTION 'This ride has already departed';
  END IF;
  IF r.driver_id = uid THEN
    RAISE EXCEPTION 'You cannot book your own ride';
  END IF;
  IF r.available_seats < p_seats THEN
    RAISE EXCEPTION 'Not enough seats left on this ride';
  END IF;

  PERFORM set_config('app.seat_rpc', '1', true);
  UPDATE public.rides SET available_seats = available_seats - p_seats WHERE id = p_ride_id;

  INSERT INTO public.bookings (ride_id, passenger_id, seats_booked, total_price, status)
  VALUES (p_ride_id, uid, p_seats, r.price_per_seat * p_seats, 'confirmed')
  ON CONFLICT (ride_id, passenger_id) DO UPDATE
    SET seats_booked = excluded.seats_booked,
        total_price = excluded.total_price,
        status = 'confirmed',
        cancelled_at = NULL,
        cancellation_reason = NULL
    WHERE public.bookings.status = 'cancelled'
  RETURNING * INTO b;

  IF b.id IS NULL THEN
    RAISE EXCEPTION 'You already booked this ride' USING ERRCODE = '23505';
  END IF;
  RETURN b;
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_booking(p_booking_id uuid, p_reason text DEFAULT NULL)
RETURNS public.bookings
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  uid uuid := auth.uid();
  b   public.bookings;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Sign in to cancel a booking' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO b FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND OR b.passenger_id <> uid THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;
  IF b.status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'This booking can no longer be cancelled';
  END IF;

  PERFORM set_config('app.seat_rpc', '1', true);
  UPDATE public.rides
     SET available_seats = least(total_seats, available_seats + b.seats_booked)
   WHERE id = b.ride_id;

  UPDATE public.bookings
     SET status = 'cancelled', cancelled_at = now(),
         cancellation_reason = left(p_reason, 300)
   WHERE id = p_booking_id
   RETURNING * INTO b;
  RETURN b;
END;
$$;

REVOKE ALL ON FUNCTION public.book_ride(uuid, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.cancel_booking(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.book_ride(uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_booking(uuid, text) TO authenticated;

-- ---------------------------------------------------------------------------
-- 6. Driver verification: a user must not be able to approve themselves
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can update own pending verification" ON public.driver_verifications;
CREATE POLICY "Users can update own pending verification" ON public.driver_verifications
  FOR UPDATE
  USING (auth.uid() = user_id AND status IN ('pending', 'rejected'))
  WITH CHECK (auth.uid() = user_id AND status = 'pending'
              AND reviewed_by IS NULL AND reviewed_at IS NULL AND rejection_reason IS NULL);

DROP POLICY IF EXISTS "Users can submit verification" ON public.driver_verifications;
CREATE POLICY "Users can submit verification" ON public.driver_verifications
  FOR INSERT WITH CHECK (auth.uid() = user_id AND status = 'pending');

-- ---------------------------------------------------------------------------
-- 7. Email helper that can never break a booking, and corrected triggers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION app_private.send_email(p_user uuid, p_title text, p_message text, p_type text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  base_url text;
  secret   text;
  enabled  jsonb;
BEGIN
  SELECT value INTO enabled FROM public.app_settings WHERE key = 'email_notifications';
  IF enabled IS NOT NULL AND enabled = 'false'::jsonb THEN
    RETURN;
  END IF;

  SELECT value INTO base_url FROM app_private.config WHERE key = 'functions_url';
  SELECT value INTO secret   FROM app_private.config WHERE key = 'webhook_secret';
  IF base_url IS NULL OR secret IS NULL THEN
    RETURN;            -- email not configured yet: in-app notifications still work
  END IF;

  BEGIN
    PERFORM net.http_post(
      url := rtrim(base_url, '/') || '/send-notification-email',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-webhook-secret', secret),
      body := jsonb_build_object('user_id', p_user, 'title', p_title, 'message', p_message, 'type', p_type)
    );
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Email dispatch failed: %', SQLERRM;
  END;
END;
$$;
REVOKE ALL ON FUNCTION app_private.send_email(uuid, text, text, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.notify_driver_on_booking()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  ride_record RECORD;
  passenger_name text;
  t text := 'New Booking';
  m text;
BEGIN
  SELECT origin, destination, driver_id INTO ride_record FROM public.rides WHERE id = new.ride_id;
  SELECT full_name INTO passenger_name FROM public.profiles WHERE id = new.passenger_id;
  m := coalesce(nullif(passenger_name, ''), 'A rider') || ' booked ' || new.seats_booked
       || ' seat(s) on your ride from ' || ride_record.origin || ' to ' || ride_record.destination;

  INSERT INTO public.notifications (user_id, title, message, type, related_ride_id)
  VALUES (ride_record.driver_id, t, m, 'booking', new.ride_id);
  PERFORM app_private.send_email(ride_record.driver_id, t, m, 'booking');
  RETURN new;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_passenger_on_booking_update()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  ride_record RECORD;
  t text;
  m text;
  k text;
BEGIN
  IF old.status = new.status THEN RETURN new; END IF;
  SELECT origin, destination INTO ride_record FROM public.rides WHERE id = new.ride_id;

  IF new.status = 'confirmed' THEN
    t := 'Booking confirmed';
    m := 'Your booking from ' || ride_record.origin || ' to ' || ride_record.destination || ' is confirmed.';
    k := 'booking';
  ELSIF new.status = 'cancelled' THEN
    t := 'Booking cancelled';
    m := 'Your booking from ' || ride_record.origin || ' to ' || ride_record.destination || ' was cancelled.';
    k := 'cancellation';
  ELSE
    RETURN new;
  END IF;

  INSERT INTO public.notifications (user_id, title, message, type, related_ride_id)
  VALUES (new.passenger_id, t, m, k, new.ride_id);
  PERFORM app_private.send_email(new.passenger_id, t, m, k);
  RETURN new;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_passengers_on_ride_complete()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  rec RECORD;
  t text := 'Ride completed: rate your driver';
  m text;
BEGIN
  IF old.status = new.status OR new.status <> 'completed' THEN RETURN new; END IF;
  m := 'Your ride from ' || new.origin || ' to ' || new.destination || ' is complete. Please rate your experience.';
  FOR rec IN SELECT passenger_id FROM public.bookings WHERE ride_id = new.id AND status = 'confirmed' LOOP
    INSERT INTO public.notifications (user_id, title, message, type, related_ride_id)
    VALUES (rec.passenger_id, t, m, 'ride_match', new.id);
    PERFORM app_private.send_email(rec.passenger_id, t, m, 'ride_match');
  END LOOP;
  RETURN new;
END;
$$;

-- ---------------------------------------------------------------------------
-- 8. SOS alerts reach people who can act on them
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_on_sos()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  who text;
  where_ text;
  t text := 'SOS alert';
  m text;
  rec RECORD;
  drv uuid;
BEGIN
  SELECT coalesce(nullif(full_name, ''), 'A user') INTO who FROM public.profiles WHERE id = new.user_id;
  IF new.latitude IS NOT NULL AND new.longitude IS NOT NULL THEN
    where_ := ' Location: https://www.google.com/maps?q=' || new.latitude || ',' || new.longitude;
  ELSE
    where_ := ' Location was not available.';
  END IF;
  m := who || ' pressed the SOS button.' || where_;

  FOR rec IN SELECT DISTINCT user_id FROM public.user_roles WHERE role = 'admin' LOOP
    INSERT INTO public.notifications (user_id, title, message, type, related_ride_id)
    VALUES (rec.user_id, t, m, 'sos', new.ride_id);
    PERFORM app_private.send_email(rec.user_id, t, m, 'sos');
  END LOOP;

  IF new.ride_id IS NOT NULL THEN
    SELECT driver_id INTO drv FROM public.rides WHERE id = new.ride_id;
    IF drv IS NOT NULL AND drv <> new.user_id THEN
      INSERT INTO public.notifications (user_id, title, message, type, related_ride_id)
      VALUES (drv, t, m, 'sos', new.ride_id);
      PERFORM app_private.send_email(drv, t, m, 'sos');
    END IF;
  END IF;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_sos_created ON public.sos_alerts;
CREATE TRIGGER on_sos_created
  AFTER INSERT ON public.sos_alerts
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_sos();

-- Users may only resolve their own alert, nothing else.
DROP POLICY IF EXISTS "Users can update own SOS alerts" ON public.sos_alerts;
CREATE POLICY "Users can update own SOS alerts" ON public.sos_alerts
  FOR UPDATE USING (auth.uid() = user_id AND status = 'active')
  WITH CHECK (auth.uid() = user_id AND status IN ('active', 'resolved'));

-- Notifications: users may only mark their own as read.
REVOKE UPDATE ON public.notifications FROM anon, authenticated;
GRANT UPDATE (is_read) ON public.notifications TO authenticated;

-- ---------------------------------------------------------------------------
-- 9. AI usage log (rate limiting is done in the edge function)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_usage (
  id         bigserial PRIMARY KEY,
  user_id    uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;   -- no policies: service role only
CREATE INDEX IF NOT EXISTS ai_usage_user_time_idx ON public.ai_usage (user_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- 10. Indexes for the queries the app actually runs
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS rides_status_departure_idx ON public.rides (status, departure_time);
CREATE INDEX IF NOT EXISTS rides_driver_idx           ON public.rides (driver_id);
CREATE INDEX IF NOT EXISTS bookings_ride_idx          ON public.bookings (ride_id);
CREATE INDEX IF NOT EXISTS bookings_passenger_idx     ON public.bookings (passenger_id);
CREATE INDEX IF NOT EXISTS notifications_user_idx     ON public.notifications (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS messages_ride_idx          ON public.messages (ride_id, created_at);
CREATE INDEX IF NOT EXISTS sos_alerts_status_idx      ON public.sos_alerts (status, created_at DESC);

-- ---------------------------------------------------------------------------
-- 11. Storage limits (avatars: small images; verification docs: image or PDF)
-- ---------------------------------------------------------------------------
UPDATE storage.buckets
   SET file_size_limit = 2 * 1024 * 1024,
       allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
 WHERE id = 'avatars';

UPDATE storage.buckets
   SET file_size_limit = 8 * 1024 * 1024,
       allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
 WHERE id = 'verification-docs';

-- ---------------------------------------------------------------------------
-- 12. Realtime publication for chat and notifications (idempotent)
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
