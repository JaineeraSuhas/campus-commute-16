import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import RideCard from "@/components/rides/RideCard";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Search, 
  Sparkles, 
  MapPin,
  Loader2,
  Filter,
  SlidersHorizontal,
  X
} from "lucide-react";
import { toast } from "sonner";
import { RideFilters } from "@/components/rides/RideFilters";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const SearchRides = () => {
  const { user } = useAuth();
  const [rides, setRides] = useState<any[]>([]);
  const [filteredRides, setFilteredRides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  
  const [filters, setFilters] = useState({
    vehicleType: 'any',
    genderPreference: 'any',
    maxPrice: 200,
    amenities: [] as string[]
  });

  useEffect(() => {
    fetchRides();
  }, []);

  // Apply filters whenever rides or filters change
  useEffect(() => {
    applyFilters();
  }, [rides, filters]);

  const applyFilters = () => {
    let result = [...rides];
    
    // Filter by vehicle type
    if (filters.vehicleType !== 'any') {
      result = result.filter(r => r.vehicle_type === filters.vehicleType);
    }
    
    // Filter by gender preference
    if (filters.genderPreference !== 'any') {
      result = result.filter(r => !r.gender_preference || r.gender_preference === 'any' || r.gender_preference === filters.genderPreference);
    }
    
    // Filter by max price
    result = result.filter(r => r.price_per_seat <= filters.maxPrice);
    
    // Filter by amenities
    if (filters.amenities.length > 0) {
      result = result.filter(r => {
        if (!r.amenities) return false;
        return filters.amenities.every(a => r.amenities.includes(a));
      });
    }
    
    setFilteredRides(result);
  };

  const fetchRides = async (searchOrigin?: string, searchDest?: string) => {
    setSearching(true);
    try {
      let query = supabase
        .from('rides')
<<<<<<< Updated upstream
        .select('*')
=======
        .select(`
          *
        `)
>>>>>>> Stashed changes
        .eq('status', 'scheduled')
        .gt('available_seats', 0)
        .gte('departure_time', new Date().toISOString())
        .order('departure_time', { ascending: true });

      if (searchOrigin) {
        query = query.ilike('origin', `%${searchOrigin}%`);
      }
      if (searchDest) {
        query = query.ilike('destination', `%${searchDest}%`);
      }

<<<<<<< Updated upstream
      const { data: ridesData, error: ridesError } = await query;
      
      if (ridesError) throw ridesError;

      // Fetch driver profiles separately
      if (ridesData && ridesData.length > 0) {
        const driverIds = [...new Set(ridesData.map(r => r.driver_id))];
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('id, full_name, instagram_handle, avatar_url')
          .in('id', driverIds);

        if (profilesError) throw profilesError;

        // Map profiles to rides
        const profilesMap = new Map(profilesData?.map(p => [p.id, p]) || []);
        const ridesWithDrivers = ridesData.map(ride => ({
          ...ride,
          driver: profilesMap.get(ride.driver_id) || null
        }));
        
        setRides(ridesWithDrivers);
      } else {
        setRides([]);
      }
=======
      const { data: ridesData, error } = await query;

      if (error) throw error;

      // Fetch driver profiles
      const driverIds = [...new Set(ridesData?.map(ride => ride.driver_id) || [])];
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, instagram_handle, avatar_url')
        .in('id', driverIds);

      if (profilesError) throw profilesError;

      // Map profiles to rides
      const ridesWithDrivers = ridesData?.map(ride => ({
        ...ride,
        driver: profilesData?.find(profile => profile.id === ride.driver_id) || null
      })) || [];

      setRides(ridesWithDrivers);
>>>>>>> Stashed changes
    } catch (error) {
      console.error('Error fetching rides:', error);
      toast.error('Failed to fetch rides');
    } finally {
      setLoading(false);
      setSearching(false);
    }
  };

  const hasActiveFilters = filters.vehicleType !== 'any' || 
    filters.genderPreference !== 'any' || 
    filters.maxPrice < 200 || 
    filters.amenities.length > 0;

  const clearFilters = () => {
    setFilters({
      vehicleType: 'any',
      genderPreference: 'any',
      maxPrice: 200,
      amenities: []
    });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRides(origin, destination);
  };

  const handleAISearch = async () => {
    if (!aiPrompt.trim()) return;
    
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-autofill', {
        body: { prompt: aiPrompt, type: 'ride_search' }
      });

      if (error) throw error;

      if (data.success && data.data) {
        const { origin: aiOrigin, destination: aiDest } = data.data;
        setOrigin(aiOrigin || "");
        setDestination(aiDest || "");
        fetchRides(aiOrigin, aiDest);
        toast.success('Search criteria extracted!');
      } else {
        toast.error('Could not understand the search query');
      }
    } catch (error) {
      console.error('AI search error:', error);
      toast.error('AI search failed. Try manual search.');
    } finally {
      setAiLoading(false);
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
      fetchRides(origin, destination);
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
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold mb-2">Find a Ride</h1>
          <p className="text-muted-foreground">
            Search for available rides or use AI to find what you need.
          </p>
        </div>

        {/* AI Search */}
        <Card className="glass-strong animated-border">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-primary" />
              <Label className="text-base font-display font-semibold">AI-Powered Search</Label>
            </div>
            <div className="flex gap-3">
              <Input
                placeholder='Try "I need a ride from Boston to NYC this weekend"'
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                className="flex-1"
              />
              <Button onClick={handleAISearch} disabled={aiLoading || !aiPrompt.trim()}>
                {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                Search
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Manual Search */}
        <Card className="glass">
          <CardContent className="p-6">
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Filter className="w-5 h-5 text-muted-foreground" />
                <Label className="text-base font-display font-semibold">Manual Search</Label>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="origin">From</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="origin"
                      placeholder="Starting location"
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="destination">To</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="destination"
                      placeholder="Destination"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>
              <div className="flex gap-3">
                <Button type="submit" disabled={searching}>
                  {searching ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Search className="w-4 h-4 mr-2" />}
                  Search Rides
                </Button>
                
                {/* Filters Button */}
                <Sheet open={showFilters} onOpenChange={setShowFilters}>
                  <SheetTrigger asChild>
                    <Button type="button" variant="outline" className="gap-2">
                      <SlidersHorizontal className="w-4 h-4" />
                      Filters
                      {hasActiveFilters && (
                        <span className="w-2 h-2 rounded-full bg-primary" />
                      )}
                    </Button>
                  </SheetTrigger>
                  <SheetContent>
                    <SheetHeader>
                      <SheetTitle className="flex items-center justify-between">
                        Ride Filters
                        {hasActiveFilters && (
                          <Button variant="ghost" size="sm" onClick={clearFilters}>
                            <X className="w-4 h-4 mr-1" />
                            Clear
                          </Button>
                        )}
                      </SheetTitle>
                    </SheetHeader>
                    <div className="mt-6">
                      <RideFilters filters={filters} onFiltersChange={setFilters} />
                    </div>
                  </SheetContent>
                </Sheet>

                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => {
                    setOrigin("");
                    setDestination("");
                    clearFilters();
                    fetchRides();
                  }}
                >
                  Clear All
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Results */}
        <div>
          <h2 className="text-xl font-display font-semibold mb-4">
            {filteredRides.length} Ride{filteredRides.length !== 1 ? 's' : ''} Available
            {hasActiveFilters && <span className="text-sm text-muted-foreground ml-2">(filtered)</span>}
          </h2>
          
          {filteredRides.length === 0 ? (
            <Card className="glass">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <MapPin className="w-12 h-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-2">No rides found</p>
                <p className="text-sm text-muted-foreground">
                  Try adjusting your search or create an alert
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredRides.map((ride) => (
                <RideCard 
                  key={ride.id} 
                  ride={ride}
                  onBook={() => handleBookRide(ride.id, ride.price_per_seat)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SearchRides;
