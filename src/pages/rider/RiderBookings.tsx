import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import RideCard from "@/components/rides/RideCard";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  History,
  Loader2,
  Calendar,
  Star
} from "lucide-react";
import { toast } from "sonner";
import { RideRatingPopup } from "@/components/ratings/RideRatingPopup";

const RiderBookings = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [ratedRides, setRatedRides] = useState<Set<string>>(new Set());
  const [ratingPopup, setRatingPopup] = useState<{
    isOpen: boolean;
    rideId: string;
    driverId: string;
    driverName: string;
    origin: string;
    destination: string;
  } | null>(null);

  useEffect(() => {
    if (user) {
      fetchBookings();
      fetchRatedRides();
    }
  }, [user]);

  const fetchRatedRides = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("ride_ratings")
      .select("ride_id")
      .eq("passenger_id", user.id);
    
    if (data) {
      setRatedRides(new Set(data.map(r => r.ride_id)));
    }
  };

  const fetchBookings = async () => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          ride:rides(
            *,
            driver:profiles!rides_driver_id_fkey(full_name, instagram_handle)
          )
        `)
        .eq('passenger_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBookings(data || []);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: 'cancelled' })
        .eq('id', bookingId);

      if (error) throw error;
      
      toast.success('Booking cancelled');
      fetchBookings();
    } catch (error) {
      console.error('Error cancelling booking:', error);
      toast.error('Failed to cancel booking');
    }
  };

  const handleOpenRating = (booking: any) => {
    setRatingPopup({
      isOpen: true,
      rideId: booking.ride.id,
      driverId: booking.ride.driver_id,
      driverName: booking.ride.driver?.full_name || "the driver",
      origin: booking.ride.origin,
      destination: booking.ride.destination,
    });
  };

  const handleCloseRating = () => {
    setRatingPopup(null);
    fetchRatedRides();
  };

  const upcomingBookings = bookings.filter(
    b => b.status === 'confirmed' && new Date(b.ride?.departure_time) > new Date()
  );
  const pastBookings = bookings.filter(
    b => b.status !== 'confirmed' || new Date(b.ride?.departure_time) <= new Date()
  );

  // Filter completed rides that haven't been rated yet
  const completedUnratedBookings = pastBookings.filter(
    b => b.status === 'confirmed' && 
    new Date(b.ride?.departure_time) <= new Date() && 
    !ratedRides.has(b.ride?.id)
  );

  if (loading) {
    return (
      <DashboardLayout type="rider">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout type="rider">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold mb-2">My Bookings</h1>
          <p className="text-muted-foreground">
            View and manage your ride bookings.
          </p>
        </div>

        <Tabs defaultValue="upcoming" className="w-full">
          <TabsList className="glass mb-6">
            <TabsTrigger value="upcoming" className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Upcoming ({upcomingBookings.length})
            </TabsTrigger>
            <TabsTrigger value="past" className="flex items-center gap-2">
              <History className="w-4 h-4" />
              Past ({pastBookings.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming">
            {upcomingBookings.length === 0 ? (
              <Card className="glass">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Calendar className="w-12 h-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No upcoming rides</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {upcomingBookings.map((booking) => (
                  <div key={booking.id} className="space-y-2">
                    <RideCard 
                      ride={booking.ride}
                      showBookButton={false}
                    />
                    <div className="flex justify-end">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => handleCancelBooking(booking.id)}
                      >
                        Cancel Booking
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="past">
            {pastBookings.length === 0 ? (
              <Card className="glass">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <History className="w-12 h-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No past rides</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {pastBookings.map((booking) => {
                  const isCompleted = booking.status === 'confirmed' && new Date(booking.ride?.departure_time) <= new Date();
                  const hasRated = ratedRides.has(booking.ride?.id);
                  
                  return (
                    <div key={booking.id} className="space-y-2">
                      <RideCard 
                        ride={booking.ride}
                        showBookButton={false}
                      />
                      <div className="flex items-center justify-between">
                        {booking.status === 'cancelled' && (
                          <p className="text-sm text-destructive">Cancelled</p>
                        )}
                        {isCompleted && !hasRated && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            className="ml-auto flex items-center gap-2"
                            onClick={() => handleOpenRating(booking)}
                          >
                            <Star className="w-4 h-4" />
                            Rate this ride
                          </Button>
                        )}
                        {isCompleted && hasRated && (
                          <p className="text-sm text-muted-foreground ml-auto flex items-center gap-1">
                            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                            Rated
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {ratingPopup && (
        <RideRatingPopup
          isOpen={ratingPopup.isOpen}
          onClose={handleCloseRating}
          rideId={ratingPopup.rideId}
          driverId={ratingPopup.driverId}
          driverName={ratingPopup.driverName}
          origin={ratingPopup.origin}
          destination={ratingPopup.destination}
        />
      )}
    </DashboardLayout>
  );
};

export default RiderBookings;