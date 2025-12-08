import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import RideCard from "@/components/rides/RideCard";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Bell, 
  History, 
  TrendingUp,
  Car,
  MapPin,
  Loader2,
  ArrowRight,
  Sparkles
} from "lucide-react";
import { toast } from "sonner";

const fadeIn = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.4 }
  })
};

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
      const { data: rides } = await supabase
        .from('rides')
        .select('*')
        .eq('status', 'scheduled')
        .gt('available_seats', 0)
        .gte('departure_time', new Date().toISOString())
        .order('departure_time', { ascending: true })
        .limit(5);

      setUpcomingRides(rides || []);

      const { data: bookings } = await supabase
        .from('bookings')
        .select('*, ride:rides(*)')
        .eq('passenger_id', user?.id)
        .eq('status', 'confirmed')
        .order('created_at', { ascending: false })
        .limit(3);

      setMyBookings(bookings || []);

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
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout type="rider">
      <div className="space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl font-display font-bold mb-2 flex items-center gap-3">
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                Rider Dashboard
              </span>
              <Sparkles className="w-6 h-6 text-blue-400" />
            </h1>
            <p className="text-muted-foreground">
              Find rides, track your bookings, and manage alerts.
            </p>
          </div>
          <Link to="/rider/search">
            <Button className="bg-blue-500 hover:bg-blue-600 shadow-lg shadow-blue-500/25">
              <Search className="w-4 h-4 mr-2" />
              Find a Ride
            </Button>
          </Link>
        </motion.div>

        {/* Quick Actions */}
        <motion.div 
          variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {[
            { href: "/rider/search", icon: Search, title: "Find a Ride", desc: "Search available rides", color: "blue" },
            { href: "/rider/alerts", icon: Bell, title: "Create Alert", desc: "Get notified of new rides", color: "cyan" },
            { href: "/rider/bookings", icon: History, title: "My Bookings", desc: "View ride history", color: "indigo" }
          ].map((action, i) => (
            <motion.div key={action.href} variants={fadeIn} custom={i}>
              <Link to={action.href}>
                <Card className={`glass card-hover cursor-pointer group border-${action.color}-500/20 hover:border-${action.color}-500/40`}>
                  <CardContent className="flex items-center gap-4 p-6">
                    <div className={`w-12 h-12 rounded-xl bg-${action.color}-500/10 flex items-center justify-center group-hover:bg-${action.color}-500/20 transition-colors`}>
                      <action.icon className={`w-6 h-6 text-${action.color}-400`} />
                    </div>
                    <div className="flex-1">
                      <p className="font-display font-semibold">{action.title}</p>
                      <p className="text-sm text-muted-foreground">{action.desc}</p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-blue-400 group-hover:translate-x-1 transition-all" />
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </motion.div>

        {/* Stats */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <Card className="glass border-blue-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Rides</p>
                  <p className="text-3xl font-display font-bold text-blue-400">{stats.totalRides}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center">
                  <Car className="w-6 h-6 text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass border-cyan-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Alerts</p>
                  <p className="text-3xl font-display font-bold text-cyan-400">{stats.activeAlerts}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-cyan-500/10 flex items-center justify-center">
                  <Bell className="w-6 h-6 text-cyan-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass border-indigo-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Upcoming</p>
                  <p className="text-3xl font-display font-bold text-indigo-400">{stats.upcomingBookings}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-indigo-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Available Rides */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-display font-semibold">Available Rides</h2>
            <Link to="/rider/search">
              <Button variant="ghost" size="sm" className="text-blue-400 hover:text-blue-300">
                View All
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>
          
          {upcomingRides.length === 0 ? (
            <Card className="glass border-blue-500/20">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center mb-4">
                  <MapPin className="w-8 h-8 text-blue-400" />
                </div>
                <p className="text-muted-foreground mb-4">No rides available right now</p>
                <Link to="/rider/alerts">
                  <Button variant="outline" className="border-blue-500/30 hover:bg-blue-500/10">
                    Create an Alert
                  </Button>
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
        </motion.div>

        {/* My Upcoming Bookings */}
        {myBookings.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-display font-semibold">Your Upcoming Rides</h2>
              <Link to="/rider/bookings">
                <Button variant="ghost" size="sm" className="text-blue-400 hover:text-blue-300">
                  View All
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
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
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default RiderDashboard;
