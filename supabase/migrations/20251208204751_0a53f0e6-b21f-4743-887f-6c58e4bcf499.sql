-- Update functions to use extensions.net instead of net
CREATE OR REPLACE FUNCTION public.notify_driver_on_booking()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ride_record RECORD;
  passenger_name TEXT;
  notification_title TEXT;
  notification_message TEXT;
BEGIN
  SELECT origin, destination, departure_time, driver_id INTO ride_record
  FROM public.rides WHERE id = NEW.ride_id;
  
  SELECT full_name INTO passenger_name
  FROM public.profiles WHERE id = NEW.passenger_id;
  
  notification_title := 'New Booking Request';
  notification_message := COALESCE(passenger_name, 'A rider') || ' booked ' || NEW.seats_booked || ' seat(s) for your ride from ' || ride_record.origin || ' to ' || ride_record.destination;
  
  INSERT INTO public.notifications (user_id, title, message, type, related_ride_id)
  VALUES (ride_record.driver_id, notification_title, notification_message, 'booking', NEW.ride_id);
  
  PERFORM extensions.http_post(
    url := 'https://iftyftprljaddhwfmyrl.supabase.co/functions/v1/send-notification-email',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object(
      'user_id', ride_record.driver_id,
      'title', notification_title,
      'message', notification_message,
      'type', 'booking'
    )
  );
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_passenger_on_booking_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ride_record RECORD;
  notification_title TEXT;
  notification_message TEXT;
  notification_type TEXT;
BEGIN
  IF OLD.status = NEW.status THEN
    RETURN NEW;
  END IF;
  
  SELECT origin, destination INTO ride_record
  FROM public.rides WHERE id = NEW.ride_id;
  
  IF NEW.status = 'confirmed' THEN
    notification_title := 'Booking Confirmed!';
    notification_message := 'Your booking from ' || ride_record.origin || ' to ' || ride_record.destination || ' has been confirmed.';
    notification_type := 'booking';
  ELSIF NEW.status = 'cancelled' THEN
    notification_title := 'Booking Cancelled';
    notification_message := 'Your booking from ' || ride_record.origin || ' to ' || ride_record.destination || ' has been cancelled.';
    notification_type := 'cancellation';
  ELSE
    RETURN NEW;
  END IF;
  
  INSERT INTO public.notifications (user_id, title, message, type, related_ride_id)
  VALUES (NEW.passenger_id, notification_title, notification_message, notification_type, NEW.ride_id);
  
  PERFORM extensions.http_post(
    url := 'https://iftyftprljaddhwfmyrl.supabase.co/functions/v1/send-notification-email',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object(
      'user_id', NEW.passenger_id,
      'title', notification_title,
      'message', notification_message,
      'type', notification_type
    )
  );
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_passengers_on_ride_complete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  booking_record RECORD;
  notification_title TEXT;
  notification_message TEXT;
BEGIN
  IF OLD.status = NEW.status OR NEW.status != 'completed' THEN
    RETURN NEW;
  END IF;
  
  notification_title := 'Ride Completed - Rate Your Driver!';
  notification_message := 'Your ride from ' || NEW.origin || ' to ' || NEW.destination || ' is complete. Please rate your experience!';
  
  FOR booking_record IN 
    SELECT passenger_id FROM public.bookings 
    WHERE ride_id = NEW.id AND status = 'confirmed'
  LOOP
    INSERT INTO public.notifications (user_id, title, message, type, related_ride_id)
    VALUES (booking_record.passenger_id, notification_title, notification_message, 'ride_match', NEW.id);
    
    PERFORM extensions.http_post(
      url := 'https://iftyftprljaddhwfmyrl.supabase.co/functions/v1/send-notification-email',
      headers := jsonb_build_object('Content-Type', 'application/json'),
      body := jsonb_build_object(
        'user_id', booking_record.passenger_id,
        'title', notification_title,
        'message', notification_message,
        'type', 'ride_match'
      )
    );
  END LOOP;
  
  RETURN NEW;
END;
$$;