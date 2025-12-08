-- Drop existing triggers first
DROP TRIGGER IF EXISTS on_booking_created ON public.bookings;
DROP TRIGGER IF EXISTS on_booking_status_changed ON public.bookings;
DROP TRIGGER IF EXISTS on_ride_completed ON public.rides;

-- Drop existing functions if any
DROP FUNCTION IF EXISTS public.notify_driver_on_booking();
DROP FUNCTION IF EXISTS public.notify_passenger_on_booking_update();
DROP FUNCTION IF EXISTS public.notify_passengers_on_ride_complete();

-- Create function to notify driver when ride is booked
CREATE FUNCTION public.notify_driver_on_booking()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ride_record RECORD;
  passenger_name TEXT;
BEGIN
  SELECT origin, destination, departure_time, driver_id INTO ride_record
  FROM public.rides WHERE id = NEW.ride_id;
  
  SELECT full_name INTO passenger_name
  FROM public.profiles WHERE id = NEW.passenger_id;
  
  INSERT INTO public.notifications (user_id, title, message, type, related_ride_id)
  VALUES (
    ride_record.driver_id,
    'New Booking Request',
    COALESCE(passenger_name, 'A rider') || ' booked ' || NEW.seats_booked || ' seat(s) for your ride from ' || ride_record.origin || ' to ' || ride_record.destination,
    'booking',
    NEW.ride_id
  );
  
  RETURN NEW;
END;
$$;

-- Create function to notify passenger on booking status change
CREATE FUNCTION public.notify_passenger_on_booking_update()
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
  
  RETURN NEW;
END;
$$;

-- Create function to notify passengers when ride is completed
CREATE FUNCTION public.notify_passengers_on_ride_complete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  booking_record RECORD;
BEGIN
  IF OLD.status = NEW.status OR NEW.status != 'completed' THEN
    RETURN NEW;
  END IF;
  
  FOR booking_record IN 
    SELECT passenger_id FROM public.bookings 
    WHERE ride_id = NEW.id AND status = 'confirmed'
  LOOP
    INSERT INTO public.notifications (user_id, title, message, type, related_ride_id)
    VALUES (
      booking_record.passenger_id,
      'Ride Completed - Rate Your Driver!',
      'Your ride from ' || NEW.origin || ' to ' || NEW.destination || ' is complete. Please rate your experience!',
      'ride_match',
      NEW.id
    );
  END LOOP;
  
  RETURN NEW;
END;
$$;

-- Create triggers
CREATE TRIGGER on_booking_created
  AFTER INSERT ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_driver_on_booking();

CREATE TRIGGER on_booking_status_changed
  AFTER UPDATE ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_passenger_on_booking_update();

CREATE TRIGGER on_ride_completed
  AFTER UPDATE ON public.rides
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_passengers_on_ride_complete();