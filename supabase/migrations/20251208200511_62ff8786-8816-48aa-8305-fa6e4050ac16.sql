-- Create storage bucket for avatars
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);

-- Create storage bucket for verification documents
INSERT INTO storage.buckets (id, name, public) VALUES ('verification-docs', 'verification-docs', false);

-- Storage policies for avatars
CREATE POLICY "Avatar images are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Users can upload their own avatar" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can update their own avatar" ON storage.objects FOR UPDATE USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete their own avatar" ON storage.objects FOR DELETE USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Storage policies for verification documents
CREATE POLICY "Users can upload their own verification docs" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'verification-docs' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can view their own verification docs" ON storage.objects FOR SELECT USING (bucket_id = 'verification-docs' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Admins can view all verification docs" ON storage.objects FOR SELECT USING (bucket_id = 'verification-docs' AND public.has_role(auth.uid(), 'admin'));

-- Create driver verification table
CREATE TABLE public.driver_verifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  license_url TEXT,
  vehicle_photo_url TEXT,
  vehicle_make TEXT,
  vehicle_model TEXT,
  vehicle_year INTEGER,
  vehicle_color TEXT,
  license_plate TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT,
  submitted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  reviewed_by UUID
);

ALTER TABLE public.driver_verifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own verification" ON public.driver_verifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can submit verification" ON public.driver_verifications FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own pending verification" ON public.driver_verifications FOR UPDATE USING (auth.uid() = user_id AND status = 'pending');
CREATE POLICY "Admins can view all verifications" ON public.driver_verifications FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update verifications" ON public.driver_verifications FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

-- Add recurring ride fields to rides table
ALTER TABLE public.rides ADD COLUMN is_recurring BOOLEAN DEFAULT false;
ALTER TABLE public.rides ADD COLUMN recurrence_pattern TEXT CHECK (recurrence_pattern IN ('daily', 'weekdays', 'weekly'));
ALTER TABLE public.rides ADD COLUMN recurrence_end_date DATE;
ALTER TABLE public.rides ADD COLUMN parent_ride_id UUID REFERENCES public.rides(id);

-- Add vehicle and amenities to rides
ALTER TABLE public.rides ADD COLUMN vehicle_type TEXT CHECK (vehicle_type IN ('sedan', 'suv', 'van', 'truck', 'other'));
ALTER TABLE public.rides ADD COLUMN amenities TEXT[];
ALTER TABLE public.rides ADD COLUMN gender_preference TEXT CHECK (gender_preference IN ('any', 'male_only', 'female_only'));

-- Add cancellation fields
ALTER TABLE public.bookings ADD COLUMN cancelled_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.bookings ADD COLUMN cancellation_reason TEXT;
ALTER TABLE public.bookings ADD COLUMN cancellation_fee NUMERIC DEFAULT 0;

-- Add emergency contact to profiles
ALTER TABLE public.profiles ADD COLUMN emergency_contact_name TEXT;
ALTER TABLE public.profiles ADD COLUMN emergency_contact_phone TEXT;

-- Create SOS alerts table
CREATE TABLE public.sos_alerts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  ride_id UUID REFERENCES public.rides(id),
  latitude NUMERIC,
  longitude NUMERIC,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'resolved')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  resolved_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE public.sos_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create SOS alerts" ON public.sos_alerts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own SOS alerts" ON public.sos_alerts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own SOS alerts" ON public.sos_alerts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all SOS alerts" ON public.sos_alerts FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update SOS alerts" ON public.sos_alerts FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));