import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import {
  MapPin,
  Clock,
  Users,
  DollarSign,
  Car,
  Edit,
  Trash2,
  MessageCircle,
  User,
  Loader2,
  CheckCircle,
} from 'lucide-react';

interface Booking {
  id: string;
  seats_booked: number;
  status: string;
  passenger: {
    full_name: string;
    instagram_handle: string;
    email: string;
  };
}

interface Ride {
  id: string;
  origin: string;
  destination: string;
  departure_time: string;
  price_per_seat: number;
  total_seats: number;
  available_seats: number;
  status: string;
  vehicle_info: string | null;
  details: string | null;
  bookings: Booking[];
}

export default function DriverMyRides() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingRide, setEditingRide] = useState<Ride | null>(null);
  const [deletingRideId, setDeletingRideId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    price_per_seat: '',
    available_seats: '',
    details: '',
  });

  useEffect(() => {
    if (user) {
      fetchMyRides();
    }
  }, [user]);

  const fetchMyRides = async () => {
    if (!user) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('rides')
      .select(`
        *,
        bookings (
          id,
          seats_booked,
          status,
          passenger_id
        )
      `)
      .eq('driver_id', user.id)
      .order('departure_time', { ascending: false });

    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch your rides',
        variant: 'destructive',
      });
    } else if (data) {
      // Fetch passenger profiles separately
      const ridesWithPassengers = await Promise.all(
        data.map(async (ride) => {
          const bookingsWithPassengers = await Promise.all(
            (ride.bookings || []).map(async (booking: any) => {
              const { data: profile } = await supabase
                .from('profiles')
                .select('full_name, instagram_handle, email')
                .eq('id', booking.passenger_id)
                .single();
              return {
                ...booking,
                passenger: profile || { full_name: 'Unknown', instagram_handle: null, email: null },
              };
            })
          );
          return { ...ride, bookings: bookingsWithPassengers };
        })
      );
      setRides(ridesWithPassengers);
    }
    setLoading(false);
  };

  const openEditDialog = (ride: Ride) => {
    setEditingRide(ride);
    setEditForm({
      price_per_seat: ride.price_per_seat.toString(),
      available_seats: ride.available_seats.toString(),
      details: ride.details || '',
    });
  };

  const handleUpdateRide = async () => {
    if (!editingRide) return;

    const { error } = await supabase
      .from('rides')
      .update({
        price_per_seat: parseFloat(editForm.price_per_seat),
        available_seats: parseInt(editForm.available_seats),
        details: editForm.details || null,
      })
      .eq('id', editingRide.id);

    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to update ride',
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Success',
        description: 'Ride updated successfully',
      });
      setEditingRide(null);
      fetchMyRides();
    }
  };

  const handleCancelRide = async () => {
    if (!deletingRideId) return;

    const { error } = await supabase
      .from('rides')
      .update({ status: 'cancelled' })
      .eq('id', deletingRideId);

    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to cancel ride',
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Ride Cancelled',
        description: 'Your ride has been cancelled',
      });
      setDeletingRideId(null);
      fetchMyRides();
    }
  };

  const handleCompleteRide = async (rideId: string) => {
    const { error } = await supabase
      .from('rides')
      .update({ status: 'completed' })
      .eq('id', rideId);

    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to complete ride',
        variant: 'destructive',
      });
    } else {
      // Create notifications for passengers to rate the ride
      const ride = rides.find(r => r.id === rideId);
      if (ride && ride.bookings) {
        const confirmedBookings = ride.bookings.filter(b => b.status === 'confirmed');
        for (const booking of confirmedBookings) {
          await supabase.from('notifications').insert({
            user_id: (booking as any).passenger_id || booking.passenger?.email,
            title: 'Rate Your Ride',
            message: `Your ride from ${ride.origin} to ${ride.destination} is complete! Please rate your experience.`,
            type: 'rating',
            related_ride_id: rideId,
          });
        }
      }

      toast({
        title: 'Ride Completed',
        description: 'Passengers have been notified to rate their experience',
      });
      fetchMyRides();
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; label: string }> = {
      scheduled: { variant: 'default', label: 'Scheduled' },
      in_progress: { variant: 'secondary', label: 'In Progress' },
      completed: { variant: 'outline', label: 'Completed' },
      cancelled: { variant: 'destructive', label: 'Cancelled' },
    };
    const config = variants[status] || variants.scheduled;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <DashboardLayout type="driver">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">My Rides</h1>
            <p className="text-muted-foreground">Manage your posted rides and view bookings</p>
          </div>
          <Button onClick={() => navigate('/driver/create-ride')}>
            <Car className="w-4 h-4 mr-2" />
            Post New Ride
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : rides.length === 0 ? (
          <Card className="glass border-border/50">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Car className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No rides yet</h3>
              <p className="text-muted-foreground mb-4">Start by posting your first ride</p>
              <Button onClick={() => navigate('/driver/create-ride')}>Post a Ride</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {rides.map((ride, index) => (
              <motion.div
                key={ride.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="glass border-border/50">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 text-lg font-semibold">
                          <MapPin className="w-5 h-5 text-primary" />
                          {ride.origin}
                          <span className="text-muted-foreground">→</span>
                          {ride.destination}
                        </div>
                        {getStatusBadge(ride.status)}
                      </div>
                      {ride.status === 'scheduled' && (
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleCompleteRide(ride.id)}
                            className="text-green-600 hover:text-green-700"
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Complete
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(ride)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setDeletingRideId(ride.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        <span>{format(new Date(ride.departure_time), 'MMM d, h:mm a')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                        <span>${ride.price_per_seat}/seat</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-muted-foreground" />
                        <span>{ride.available_seats}/{ride.total_seats} available</span>
                      </div>
                      {ride.vehicle_info && (
                        <div className="flex items-center gap-2">
                          <Car className="w-4 h-4 text-muted-foreground" />
                          <span>{ride.vehicle_info}</span>
                        </div>
                      )}
                    </div>

                    {ride.bookings && ride.bookings.length > 0 && (
                      <div className="pt-4 border-t border-border">
                        <h4 className="font-semibold mb-3 flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          Passengers ({ride.bookings.filter(b => b.status !== 'cancelled').length})
                        </h4>
                        <div className="space-y-2">
                          {ride.bookings
                            .filter(booking => booking.status !== 'cancelled')
                            .map((booking) => (
                              <div
                                key={booking.id}
                                className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                                    <User className="w-4 h-4 text-primary" />
                                  </div>
                                  <div>
                                    <p className="font-medium">
                                      {booking.passenger?.full_name || 'Unknown'}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                      {booking.seats_booked} seat(s)
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  {booking.passenger?.instagram_handle && (
                                    <a
                                      href={`https://instagram.com/${booking.passenger.instagram_handle}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-sm text-primary hover:underline"
                                    >
                                      @{booking.passenger.instagram_handle}
                                    </a>
                                  )}
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => navigate(`/chat/${ride.id}`)}
                                  >
                                    <MessageCircle className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        {/* Edit Dialog */}
        <Dialog open={!!editingRide} onOpenChange={() => setEditingRide(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Ride</DialogTitle>
              <DialogDescription>
                Update your ride details
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label htmlFor="price">Price per Seat ($)</Label>
                <Input
                  id="price"
                  type="number"
                  value={editForm.price_per_seat}
                  onChange={(e) => setEditForm({ ...editForm, price_per_seat: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="seats">Available Seats</Label>
                <Input
                  id="seats"
                  type="number"
                  value={editForm.available_seats}
                  onChange={(e) => setEditForm({ ...editForm, available_seats: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="details">Additional Details</Label>
                <Input
                  id="details"
                  value={editForm.details}
                  onChange={(e) => setEditForm({ ...editForm, details: e.target.value })}
                  placeholder="Any additional info..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingRide(null)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateRide}>Save Changes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Cancel Confirmation */}
        <AlertDialog open={!!deletingRideId} onOpenChange={() => setDeletingRideId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel this ride?</AlertDialogTitle>
              <AlertDialogDescription>
                This will cancel the ride and notify all passengers. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep Ride</AlertDialogCancel>
              <AlertDialogAction onClick={handleCancelRide} className="bg-destructive text-destructive-foreground">
                Cancel Ride
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
