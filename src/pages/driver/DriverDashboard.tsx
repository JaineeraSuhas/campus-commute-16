import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/format";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { 
  PlusCircle, 
  Car, 
  IndianRupee, 
  Users, 
  Loader2, 
  MapPin, 
  ArrowRight, 
  Calendar,
  TrendingUp,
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'in_progress': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'completed': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'cancelled': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  if (loading) {
    return (
      <DashboardLayout type="driver">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout type="driver">
      <div className="space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl font-display font-bold mb-2 flex items-center gap-3">
              <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                Driver Dashboard
              </span>
              <Sparkles className="w-6 h-6 text-emerald-400" />
            </h1>
            <p className="text-muted-foreground">
              Manage your rides and track your earnings.
            </p>
          </div>
          <Link to="/driver/create">
            <Button className="bg-emerald-500 hover:bg-emerald-600 shadow-lg shadow-emerald-500/25">
              <PlusCircle className="w-4 h-4 mr-2" />
              Post a Ride
            </Button>
          </Link>
        </motion.div>

        {/* Stats */}
        <motion.div 
          variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <motion.div variants={fadeIn} custom={0}>
            <Card className="glass border-emerald-500/20 overflow-hidden relative">
              <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl" />
              <CardContent className="p-6 relative">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Rides</p>
                    <p className="text-3xl font-display font-bold text-emerald-400">{stats.totalRides}</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center">
                    <Car className="w-6 h-6 text-emerald-400" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={fadeIn} custom={1}>
            <Card className="glass border-teal-500/20 overflow-hidden relative">
              <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/10 rounded-full blur-2xl" />
              <CardContent className="p-6 relative">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Expected Earnings</p>
                    <p className="text-3xl font-display font-bold text-teal-400">{formatPrice(stats.earnings)}</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-teal-500/10 flex items-center justify-center">
                    <IndianRupee className="w-6 h-6 text-teal-400" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={fadeIn} custom={2}>
            <Card className="glass border-cyan-500/20 overflow-hidden relative">
              <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/10 rounded-full blur-2xl" />
              <CardContent className="p-6 relative">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Passengers</p>
                    <p className="text-3xl font-display font-bold text-cyan-400">{stats.passengers}</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-cyan-500/10 flex items-center justify-center">
                    <Users className="w-6 h-6 text-cyan-400" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>

        {/* Quick Actions */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <Link to="/driver/create">
            <Card className="glass card-hover cursor-pointer group border-emerald-500/20 hover:border-emerald-500/40">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="w-14 h-14 rounded-xl bg-emerald-500/10 flex items-center justify-center group-hover:bg-emerald-500/20 transition-colors">
                  <PlusCircle className="w-7 h-7 text-emerald-400" />
                </div>
                <div className="flex-1">
                  <p className="font-display font-semibold text-lg">Post a New Ride</p>
                  <p className="text-sm text-muted-foreground">Share your journey and earn money</p>
                </div>
                <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />
              </CardContent>
            </Card>
          </Link>

          <Link to="/driver/rides">
            <Card className="glass card-hover cursor-pointer group border-teal-500/20 hover:border-teal-500/40">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="w-14 h-14 rounded-xl bg-teal-500/10 flex items-center justify-center group-hover:bg-teal-500/20 transition-colors">
                  <TrendingUp className="w-7 h-7 text-teal-400" />
                </div>
                <div className="flex-1">
                  <p className="font-display font-semibold text-lg">Manage My Rides</p>
                  <p className="text-sm text-muted-foreground">View, edit, or cancel your rides</p>
                </div>
                <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-teal-400 group-hover:translate-x-1 transition-all" />
              </CardContent>
            </Card>
          </Link>
        </motion.div>

        {/* Recent Rides */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-display font-semibold">Recent Rides</h2>
            <Link to="/driver/rides">
              <Button variant="ghost" size="sm" className="text-emerald-400 hover:text-emerald-300">
                View All
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>

          {rides.length === 0 ? (
            <Card className="glass border-emerald-500/20">
              <CardContent className="flex flex-col items-center py-12">
                <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mb-4">
                  <Car className="w-8 h-8 text-emerald-400" />
                </div>
                <p className="text-muted-foreground mb-4">No rides posted yet</p>
                <Link to="/driver/create">
                  <Button className="bg-emerald-500 hover:bg-emerald-600">
                    Post Your First Ride
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {rides.map((ride, i) => (
                <motion.div
                  key={ride.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card className="glass border-emerald-500/10 hover:border-emerald-500/30 transition-colors">
                    <CardContent className="p-4">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                            <MapPin className="w-5 h-5 text-emerald-400" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 font-medium">
                              <span>{ride.origin}</span>
                              <ArrowRight className="w-4 h-4 text-muted-foreground" />
                              <span>{ride.destination}</span>
                            </div>
                            <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {format(new Date(ride.departure_time), "MMM d, h:mm a")}
                              </span>
                              <span>{formatPrice(ride.price_per_seat)}/seat</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <div className="text-sm text-muted-foreground">
                            <span className="text-emerald-400 font-medium">{ride.bookings?.length || 0}</span> bookings
                          </div>
                          <Badge className={getStatusColor(ride.status)}>
                            {ride.status.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </DashboardLayout>
  );
};

export default DriverDashboard;
