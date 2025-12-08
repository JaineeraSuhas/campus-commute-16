import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Star, 
  Instagram, 
  GraduationCap, 
  ShieldCheck,
  Car,
  Calendar,
  ArrowLeft,
  Loader2,
  MessageSquare
} from "lucide-react";
import { format } from "date-fns";

const PublicDriverProfile = () => {
  const { driverId } = useParams();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [ratings, setRatings] = useState<any[]>([]);
  const [verification, setVerification] = useState<any>(null);
  const [stats, setStats] = useState({ totalRides: 0, avgRating: 0 });

  useEffect(() => {
    if (driverId) {
      fetchDriverData();
    }
  }, [driverId]);

  const fetchDriverData = async () => {
    try {
      // Fetch profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', driverId)
        .single();

      setProfile(profileData);

      // Fetch ratings
      const { data: ratingsData } = await supabase
        .from('ride_ratings')
        .select(`
          *,
          passenger:profiles!ride_ratings_passenger_id_fkey(full_name, avatar_url),
          ride:rides(origin, destination)
        `)
        .eq('driver_id', driverId)
        .order('created_at', { ascending: false });

      setRatings(ratingsData || []);

      // Fetch verification status
      const { data: verificationData } = await supabase
        .from('driver_verifications')
        .select('status, vehicle_make, vehicle_model, vehicle_color')
        .eq('user_id', driverId)
        .single();

      setVerification(verificationData);

      // Calculate stats
      const { count } = await supabase
        .from('rides')
        .select('id', { count: 'exact' })
        .eq('driver_id', driverId)
        .eq('status', 'completed');

      const avgRating = ratingsData && ratingsData.length > 0
        ? ratingsData.reduce((acc, r) => acc + r.rating, 0) / ratingsData.length
        : 0;

      setStats({
        totalRides: count || 0,
        avgRating: Math.round(avgRating * 10) / 10
      });

    } catch (error) {
      console.error('Error fetching driver data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">Driver not found</p>
        <Link to="/">
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Home
          </Button>
        </Link>
      </div>
    );
  }

  const initials = profile.full_name?.split(' ').map((n: string) => n[0]).join('').toUpperCase() || 'D';

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <Link to="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Link>

        {/* Driver Header */}
        <Card className="glass-strong">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <Avatar className="w-24 h-24 border-4 border-primary/20">
                <AvatarImage src={profile.avatar_url} alt={profile.full_name} />
                <AvatarFallback className="bg-primary/10 text-primary text-2xl">
                  {initials}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 text-center md:text-left">
                <div className="flex items-center gap-2 justify-center md:justify-start">
                  <h1 className="text-2xl font-display font-bold">{profile.full_name || 'Driver'}</h1>
                  {verification?.status === 'approved' && (
                    <Badge className="bg-green-500 gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      Verified
                    </Badge>
                  )}
                </div>
                
                {profile.college && (
                  <p className="text-muted-foreground flex items-center gap-1 justify-center md:justify-start mt-1">
                    <GraduationCap className="w-4 h-4" />
                    {profile.college}
                  </p>
                )}

                {profile.instagram_handle && (
                  <a 
                    href={`https://instagram.com/${profile.instagram_handle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline mt-2"
                  >
                    <Instagram className="w-4 h-4" />
                    @{profile.instagram_handle}
                  </a>
                )}

                {profile.bio && (
                  <p className="text-sm text-muted-foreground mt-3">{profile.bio}</p>
                )}
              </div>

              {/* Stats */}
              <div className="flex gap-6 md:gap-8">
                <div className="text-center">
                  <div className="flex items-center gap-1 justify-center text-2xl font-bold text-yellow-500">
                    <Star className="w-5 h-5 fill-yellow-500" />
                    {stats.avgRating || 'N/A'}
                  </div>
                  <p className="text-xs text-muted-foreground">{ratings.length} reviews</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">{stats.totalRides}</p>
                  <p className="text-xs text-muted-foreground">rides</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Vehicle Info */}
        {verification?.status === 'approved' && (
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Car className="w-5 h-5" />
                Vehicle
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg">
                {verification.vehicle_color} {verification.vehicle_make} {verification.vehicle_model}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Reviews */}
        <Card className="glass">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <MessageSquare className="w-5 h-5" />
              Reviews ({ratings.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {ratings.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No reviews yet</p>
            ) : (
              <div className="space-y-4">
                {ratings.map((rating) => (
                  <div key={rating.id} className="p-4 rounded-lg bg-secondary/50">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-10 h-10">
                          <AvatarImage src={rating.passenger?.avatar_url} />
                          <AvatarFallback>
                            {rating.passenger?.full_name?.[0] || 'R'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{rating.passenger?.full_name || 'Rider'}</p>
                          <p className="text-xs text-muted-foreground">
                            {rating.ride?.origin} → {rating.ride?.destination}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${i < rating.rating ? 'fill-yellow-500 text-yellow-500' : 'text-muted'}`}
                          />
                        ))}
                      </div>
                    </div>
                    {rating.review && (
                      <p className="mt-3 text-sm">{rating.review}</p>
                    )}
                    <p className="mt-2 text-xs text-muted-foreground">
                      {format(new Date(rating.created_at), 'MMM d, yyyy')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PublicDriverProfile;
