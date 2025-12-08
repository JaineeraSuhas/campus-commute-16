-- Create messages table for ride chat
CREATE TABLE public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ride_id UUID NOT NULL REFERENCES public.rides(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Users can view messages for rides they're involved in
CREATE POLICY "Users can view messages for their rides"
ON public.messages
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM rides WHERE rides.id = messages.ride_id AND rides.driver_id = auth.uid()
  )
  OR
  EXISTS (
    SELECT 1 FROM bookings WHERE bookings.ride_id = messages.ride_id AND bookings.passenger_id = auth.uid()
  )
);

-- Users can send messages for rides they're involved in
CREATE POLICY "Users can send messages for their rides"
ON public.messages
FOR INSERT
WITH CHECK (
  auth.uid() = sender_id
  AND (
    EXISTS (
      SELECT 1 FROM rides WHERE rides.id = messages.ride_id AND rides.driver_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM bookings WHERE bookings.ride_id = messages.ride_id AND bookings.passenger_id = auth.uid()
    )
  )
);