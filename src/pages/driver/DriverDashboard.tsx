import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { PlusCircle, Car, DollarSign, Users, Loader2, MapPin, ArrowRight } from "lucide-react";
import { toast } from "sonner";

const DriverDashboard = () => {
  const { user } = useAuth();
  const [rides, setRides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalRides: 0, earnings: 0, passengers: 0 });

  useEffect(() => {
    if (user) fetchData();
  }, [user]);

  const fetchData = async () => {
    try {
      const { data: ridesData } = await supabase
        .from('rides')
        .select('*, bookings(id, seats_booked, total_price)')
        .eq('driver_id', user?.id)
        .order('departure_time', { ascending: false })
        .limit(5);

      setRides(ridesData || []);

      const { count } = await supabase
        .from('rides')
        .select('*', { count: 'exact', head: true })
        .eq('driver_id', user?.id);

      const { data: bookingsData } = await supabase
        .from('bookings')
        .select('total_price, seats_booked, ride:rides!inner(driver_id)')
        .eq('ride.driver_id', user?.id)
        .eq('status', 'confirmed');

      const earnings = bookingsData?.reduce((sum, b) => sum + Number(b.total_price), 0) || 0;
      const passengers = bookingsData?.reduce((sum, b) => sum + b.seats_booked, 0) || 0;

      setStats({ totalRides: count || 0, earnings, passengers });
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout type="driver">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout type="driver">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold mb-2">Driver Dashboard</h1>
            <p className="text-muted-foreground">Manage your rides and track earnings.</p>
          </div>
          <Link to="/driver/create">
            <Button size="lg">
              <PlusCircle className="w-5 h-5 mr-2" />
              Post a Ride
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="glass">
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Rides</p>
                <p className="text-3xl font-display font-bold">{stats.totalRides}</p>
              </div>
              <Car className="w-8 h-8 text-primary opacity-50" />
            </CardContent>
          </Card>
          <Card className="glass">
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Earnings</p>
                <p className="text-3xl font-display font-bold">${stats.earnings}</p>
              </div>
              <DollarSign className="w-8 h-8 text-primary opacity-50" />
            </CardContent>
          </Card>
          <Card className="glass">
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Passengers</p>
                <p className="text-3xl font-display font-bold">{stats.passengers}</p>
              </div>
              <Users className="w-8 h-8 text-primary opacity-50" />
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="text-xl font-display font-semibold mb-4">Recent Rides</h2>
          {rides.length === 0 ? (
            <Card className="glass">
              <CardContent className="flex flex-col items-center py-12">
                <Car className="w-12 h-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No rides posted yet</p>
                <Link to="/driver/create">
                  <Button>Post Your First Ride</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {rides.map((ride) => (
                <Card key={ride.id} className="glass">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-primary" />
                        <span className="font-medium">{ride.origin}</span>
                        <ArrowRight className="w-4 h-4 text-muted-foreground" />
                        <span className="font-medium">{ride.destination}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{format(new Date(ride.departure_time), "MMM d, h:mm a")}</span>
                      <span>{ride.bookings?.length || 0} bookings</span>
                      <span className="capitalize">{ride.status}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default DriverDashboard;
