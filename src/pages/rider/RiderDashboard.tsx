import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import RideCard from "@/components/rides/RideCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Bell, 
  History, 
  TrendingUp,
  Car,
  MapPin,
  Loader2
} from "lucide-react";
import { toast } from "sonner";

const RiderDashboard = () => {
  const { user } = useAuth();
  const [upcomingRides, setUpcomingRides] = useState<any[]>([]);
  const [myBookings, setMyBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalRides: 0,
    activeAlerts: 0,
    upcomingBookings: 0
  });

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      // Fetch available rides
      const { data: rides } = await supabase
        .from('rides')
        .select(`
          *,
          driver:profiles!rides_driver_id_fkey(full_name, instagram_handle)
        `)
        .eq('status', 'scheduled')
        .gt('available_seats', 0)
        .gte('departure_time', new Date().toISOString())
        .order('departure_time', { ascending: true })
        .limit(5);

      setUpcomingRides(rides || []);

      // Fetch my bookings
      const { data: bookings } = await supabase
        .from('bookings')
        .select(`
          *,
          ride:rides(
            *,
            driver:profiles!rides_driver_id_fkey(full_name, instagram_handle)
          )
        `)
        .eq('passenger_id', user?.id)
        .eq('status', 'confirmed')
        .order('created_at', { ascending: false })
        .limit(3);

      setMyBookings(bookings || []);

      // Fetch stats
      const { count: alertCount } = await supabase
        .from('ride_alerts')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user?.id)
        .eq('is_active', true);

      const { count: bookingCount } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .eq('passenger_id', user?.id);

      setStats({
        totalRides: bookingCount || 0,
        activeAlerts: alertCount || 0,
        upcomingBookings: bookings?.length || 0
      });

    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleBookRide = async (rideId: string, pricePerSeat: number) => {
    try {
      const { error } = await supabase
        .from('bookings')
        .insert({
          ride_id: rideId,
          passenger_id: user?.id,
          seats_booked: 1,
          total_price: pricePerSeat,
          status: 'confirmed'
        });

      if (error) throw error;
      
      toast.success('Ride booked successfully!');
      fetchData();
    } catch (error: any) {
      if (error.code === '23505') {
        toast.error('You already booked this ride');
      } else {
        toast.error('Failed to book ride');
      }
    }
  };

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
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-display font-bold mb-2">
            Welcome back! 👋
          </h1>
          <p className="text-muted-foreground">
            Find rides, track your bookings, and manage alerts.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link to="/rider/search">
            <Card className="glass card-hover cursor-pointer group">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                  <Search className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="font-display font-semibold">Find a Ride</p>
                  <p className="text-sm text-muted-foreground">Search available rides</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/rider/alerts">
            <Card className="glass card-hover cursor-pointer group">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                  <Bell className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="font-display font-semibold">Create Alert</p>
                  <p className="text-sm text-muted-foreground">Get notified of new rides</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/rider/bookings">
            <Card className="glass card-hover cursor-pointer group">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                  <History className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="font-display font-semibold">My Bookings</p>
                  <p className="text-sm text-muted-foreground">View ride history</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="glass">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Rides</p>
                  <p className="text-3xl font-display font-bold">{stats.totalRides}</p>
                </div>
                <Car className="w-8 h-8 text-primary opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Alerts</p>
                  <p className="text-3xl font-display font-bold">{stats.activeAlerts}</p>
                </div>
                <Bell className="w-8 h-8 text-primary opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Upcoming</p>
                  <p className="text-3xl font-display font-bold">{stats.upcomingBookings}</p>
                </div>
                <TrendingUp className="w-8 h-8 text-primary opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Available Rides */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-display font-semibold">Available Rides</h2>
            <Link to="/rider/search">
              <Button variant="ghost" size="sm">View All</Button>
            </Link>
          </div>
          
          {upcomingRides.length === 0 ? (
            <Card className="glass">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <MapPin className="w-12 h-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No rides available right now</p>
                <Link to="/rider/alerts">
                  <Button variant="outline">Create an Alert</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {upcomingRides.map((ride) => (
                <RideCard 
                  key={ride.id} 
                  ride={ride}
                  onBook={() => handleBookRide(ride.id, ride.price_per_seat)}
                />
              ))}
            </div>
          )}
        </div>

        {/* My Upcoming Bookings */}
        {myBookings.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-display font-semibold">Your Upcoming Rides</h2>
              <Link to="/rider/bookings">
                <Button variant="ghost" size="sm">View All</Button>
              </Link>
            </div>
            
            <div className="space-y-4">
              {myBookings.map((booking) => (
                <RideCard 
                  key={booking.id} 
                  ride={booking.ride}
                  showBookButton={false}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default RiderDashboard;
