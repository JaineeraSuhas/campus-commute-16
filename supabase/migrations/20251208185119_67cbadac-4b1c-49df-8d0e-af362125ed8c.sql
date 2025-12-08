-- Create a table for ride ratings
CREATE TABLE public.ride_ratings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ride_id UUID NOT NULL REFERENCES public.rides(id) ON DELETE CASCADE,
  passenger_id UUID NOT NULL,
  driver_id UUID NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add unique constraint to prevent duplicate ratings
ALTER TABLE public.ride_ratings ADD CONSTRAINT unique_passenger_ride_rating UNIQUE (ride_id, passenger_id);

-- Enable Row Level Security
ALTER TABLE public.ride_ratings ENABLE ROW LEVEL SECURITY;

-- Passengers can create ratings for rides they booked
CREATE POLICY "Passengers can create ratings for their bookings"
ON public.ride_ratings
FOR INSERT
WITH CHECK (
  auth.uid() = passenger_id AND
  EXISTS (
    SELECT 1 FROM public.bookings
    WHERE bookings.ride_id = ride_ratings.ride_id
    AND bookings.passenger_id = auth.uid()
    AND bookings.status = 'confirmed'
  )
);

-- Anyone can view ratings
CREATE POLICY "Anyone can view ratings"
ON public.ride_ratings
FOR SELECT
USING (true);

-- Passengers can update their own ratings
CREATE POLICY "Passengers can update own ratings"
ON public.ride_ratings
FOR UPDATE
USING (auth.uid() = passenger_id);