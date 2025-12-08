-- Change rides.driver_id foreign key to reference profiles.id instead of auth.users.id
-- This allows PostgREST to properly join rides with profiles for driver information

ALTER TABLE public.rides DROP CONSTRAINT rides_driver_id_fkey;
ALTER TABLE public.rides ADD CONSTRAINT rides_driver_id_fkey FOREIGN KEY (driver_id) REFERENCES public.profiles(id) ON DELETE CASCADE;