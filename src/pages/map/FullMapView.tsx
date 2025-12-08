import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ShaderAnimation } from "@/components/ShaderAnimation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, 
  MapPin, 
  Clock, 
  DollarSign, 
  Users,
  Navigation,
  Loader2,
  X
} from "lucide-react";
import { toast } from "sonner";
import { geocodeLocation, calculateRouteEstimation } from "@/lib/geocoding";
import { format } from "date-fns";

interface Ride {
  id: string;
  origin: string;
  destination: string;
  departure_time: string;
  price_per_seat: number;
  available_seats: number;
  driver_id: string;
}

// Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const FullMapView = () => {
  const { user } = useAuth();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const routesRef = useRef<L.LayerGroup | null>(null);
  
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRide, setSelectedRide] = useState<Ride | null>(null);
  const [routeEstimation, setRouteEstimation] = useState<{distance: string; duration: string} | null>(null);
  const [estimating, setEstimating] = useState(false);

  useEffect(() => {
    fetchRides();
  }, []);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    // Initialize map centered on US
    const map = L.map(mapRef.current, {
      center: [39.8283, -98.5795],
      zoom: 4,
      zoomControl: true,
    });

    mapInstanceRef.current = map;

    // Add dark theme tiles
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      subdomains: "abcd",
      maxZoom: 19,
    }).addTo(map);

    // Create layer groups
    markersRef.current = L.layerGroup().addTo(map);
    routesRef.current = L.layerGroup().addTo(map);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current || !markersRef.current || !routesRef.current) return;
    
    // Clear existing markers and routes
    markersRef.current.clearLayers();
    routesRef.current.clearLayers();
    
    // Add markers for each ride
    rides.forEach(async (ride) => {
      const originCoords = await geocodeLocation(ride.origin);
      const destCoords = await geocodeLocation(ride.destination);

      if (!originCoords) return;

      // Create custom marker
      const markerIcon = L.divIcon({
        className: "custom-marker",
        html: `<div style="
          width: 32px; 
          height: 32px; 
          background: linear-gradient(135deg, hsl(160, 84%, 39%), hsl(180, 70%, 35%)); 
          border-radius: 50%; 
          border: 3px solid white;
          box-shadow: 0 2px 12px rgba(0,0,0,0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        "><span style="color: white; font-weight: bold; font-size: 12px;">$${ride.price_per_seat}</span></div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker(originCoords, { icon: markerIcon });
      
      marker.on('click', () => {
        setSelectedRide(ride);
        handleSelectRide(ride, originCoords, destCoords);
      });

      markersRef.current?.addLayer(marker);
    });
  }, [rides]);

  const fetchRides = async () => {
    try {
      const { data, error } = await supabase
        .from('rides')
        .select('*')
        .eq('status', 'scheduled')
        .gt('available_seats', 0)
        .gte('departure_time', new Date().toISOString())
        .order('departure_time', { ascending: true });

      if (error) throw error;
      setRides(data || []);
    } catch (error) {
      console.error('Error fetching rides:', error);
      toast.error('Failed to load rides');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectRide = async (
    ride: Ride, 
    originCoords: [number, number], 
    destCoords: [number, number] | null
  ) => {
    if (!routesRef.current || !mapInstanceRef.current) return;
    
    routesRef.current.clearLayers();
    setEstimating(true);
    setRouteEstimation(null);

    if (destCoords) {
      // Draw route line
      const routeLine = L.polyline([originCoords, destCoords], {
        color: "hsl(160, 84%, 50%)",
        weight: 4,
        opacity: 0.9,
        dashArray: "10, 10",
      });
      routesRef.current.addLayer(routeLine);

      // Add destination marker
      const destIcon = L.divIcon({
        className: "custom-marker",
        html: `<div style="
          width: 24px; 
          height: 24px; 
          background: hsl(0, 84%, 60%); 
          border-radius: 50%; 
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        "></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });
      
      const destMarker = L.marker(destCoords, { icon: destIcon });
      routesRef.current.addLayer(destMarker);

      // Fit bounds
      const bounds = L.latLngBounds([originCoords, destCoords]);
      mapInstanceRef.current.fitBounds(bounds, { padding: [100, 100] });

      // Calculate route estimation
      const estimation = await calculateRouteEstimation(ride.origin, ride.destination);
      setRouteEstimation(estimation);
    }
    
    setEstimating(false);
  };

  const handleBookRide = async () => {
    if (!selectedRide || !user) return;

    try {
      const { error } = await supabase
        .from('bookings')
        .insert({
          ride_id: selectedRide.id,
          passenger_id: user.id,
          seats_booked: 1,
          total_price: selectedRide.price_per_seat,
          status: 'confirmed'
        });

      if (error) throw error;
      
      toast.success('Ride booked successfully!');
      setSelectedRide(null);
      fetchRides();
    } catch (error: any) {
      if (error.code === '23505') {
        toast.error('You already booked this ride');
      } else {
        toast.error('Failed to book ride');
      }
    }
  };

  return (
    <div className="min-h-screen relative">
      <ShaderAnimation />
      
      {/* Glass Header */}
      <header className="fixed top-0 left-0 right-0 z-50 glass-strong">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/rider" className="flex items-center gap-2 text-foreground hover:text-primary transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span className="font-display font-semibold">Back to Dashboard</span>
          </Link>
          <div className="flex items-center gap-2">
            <Navigation className="w-5 h-5 text-primary" />
            <h1 className="font-display font-bold text-lg">All Available Rides</h1>
          </div>
          <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
            {rides.length} rides
          </Badge>
        </div>
      </header>

      {/* Full screen map */}
      <div className="fixed inset-0 pt-16 z-10">
        {loading ? (
          <div className="flex items-center justify-center h-full glass">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div ref={mapRef} className="w-full h-full" />
        )}
      </div>

      {/* Selected Ride Card */}
      {selectedRide && (
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 100 }}
          className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50"
        >
          <Card className="glass-strong border-primary/20 overflow-hidden">
            <CardContent className="p-0">
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-border/50">
                <h3 className="font-display font-semibold">Ride Details</h3>
                <button 
                  onClick={() => {
                    setSelectedRide(null);
                    routesRef.current?.clearLayers();
                  }}
                  className="p-1 hover:bg-secondary rounded-full transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Route */}
              <div className="p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 rounded-full bg-primary" />
                    <div className="w-0.5 h-8 bg-border" />
                    <div className="w-3 h-3 rounded-full bg-destructive" />
                  </div>
                  <div className="flex-1 space-y-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Pickup</p>
                      <p className="font-medium">{selectedRide.origin}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Dropoff</p>
                      <p className="font-medium">{selectedRide.destination}</p>
                    </div>
                  </div>
                </div>

                {/* Route Estimation */}
                {estimating ? (
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-secondary/50">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    <span className="text-sm text-muted-foreground">Calculating route...</span>
                  </div>
                ) : routeEstimation && (
                  <div className="flex items-center gap-4 p-3 rounded-lg bg-primary/10 border border-primary/20">
                    <div className="flex items-center gap-1.5">
                      <Navigation className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium">{routeEstimation.distance}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium">{routeEstimation.duration}</span>
                    </div>
                  </div>
                )}

                {/* Details */}
                <div className="grid grid-cols-3 gap-2 pt-2">
                  <div className="flex items-center gap-1.5 text-sm">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <span>{format(new Date(selectedRide.departure_time), 'MMM d, h:mm a')}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm">
                    <DollarSign className="w-4 h-4 text-primary" />
                    <span className="font-semibold text-primary">${selectedRide.price_per_seat}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm">
                    <Users className="w-4 h-4 text-muted-foreground" />
                    <span>{selectedRide.available_seats} seats</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="p-4 pt-0">
                <Button 
                  className="w-full bg-primary hover:bg-primary/90"
                  onClick={handleBookRide}
                  disabled={selectedRide.driver_id === user?.id}
                >
                  {selectedRide.driver_id === user?.id ? "Your Ride" : "Book This Ride"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Legend */}
      <div className="fixed bottom-4 left-4 z-40 hidden md:block">
        <Card className="glass border-border/50 p-3">
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-primary" />
              <span>Pickup</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-destructive" />
              <span>Dropoff</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default FullMapView;
