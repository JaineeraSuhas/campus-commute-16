import { useState } from "react";
import { formatPrice } from "@/lib/format";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  MapPin, 
  Calendar, 
  Clock, 
  IndianRupee, 
  Users, 
  Instagram,
  ArrowRight,
  Map
} from "lucide-react";
import { DriverRatings } from "@/components/ratings/DriverRatings";
import { lazy, Suspense } from "react";

// The map engine is large, so it is only downloaded when someone opens a map.
const RideMap = lazy(() => import("@/components/map/RideMap"));

interface RideCardProps {
  ride: {
    id: string;
    origin: string;
    destination: string;
    origin_college?: string;
    destination_college?: string;
    departure_time: string;
    price_per_seat: number;
    available_seats: number;
    total_seats: number;
    details?: string;
    driver_id?: string;
    driver?: {
      full_name?: string;
      instagram_handle?: string;
    };
  };
  onBook?: () => void;
  onView?: () => void;
  showBookButton?: boolean;
  showDriverInfo?: boolean;
}

const RideCard = ({ 
  ride, 
  onBook, 
  onView,
  showBookButton = true,
  showDriverInfo = true 
}: RideCardProps) => {
  const [showMap, setShowMap] = useState(false);
  const departureDate = new Date(ride.departure_time);
  
  return (
    <Card className="glass-strong card-hover overflow-hidden">
      <CardContent className="p-0">
        {/* Map View */}
        {showMap && (
          <div className="h-48 border-b border-border">
            <Suspense fallback={<div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading map…</div>}>
              <RideMap origin={ride.origin} destination={ride.destination} />
            </Suspense>
          </div>
        )}
        {/* Route Header */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <MapPin className="w-4 h-4 text-primary" />
                <span>{ride.origin_college || ride.origin}</span>
              </div>
              <p className="font-display font-semibold">{ride.origin}</p>
            </div>
            
            <ArrowRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
            
            <div className="flex-1 text-right">
              <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground mb-1">
                <span>{ride.destination_college || ride.destination}</span>
                <MapPin className="w-4 h-4 text-primary" />
              </div>
              <p className="font-display font-semibold">{ride.destination}</p>
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Calendar className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Date</p>
              <p className="text-sm font-medium">{format(departureDate, "MMM d")}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Clock className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Time</p>
              <p className="text-sm font-medium">{format(departureDate, "h:mm a")}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <IndianRupee className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Per Seat</p>
              <p className="text-sm font-medium">{formatPrice(ride.price_per_seat)}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Users className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Seats</p>
              <p className="text-sm font-medium">{ride.available_seats}/{ride.total_seats}</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        {(showDriverInfo || showBookButton) && (
          <div className="p-4 border-t border-border flex items-center justify-between gap-4">
            {showDriverInfo && ride.driver && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                  <Users className="w-5 h-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium">{ride.driver.full_name || "Driver"}</p>
                  {ride.driver_id && (
                    <DriverRatings driverId={ride.driver_id} />
                  )}
                  {ride.driver.instagram_handle && (
                    <a 
                      href={`https://instagram.com/${ride.driver.instagram_handle}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      <Instagram className="w-3 h-3" />
                      @{ride.driver.instagram_handle}
                    </a>
                  )}
                </div>
              </div>
            )}
            
            <div className="flex gap-2 ml-auto">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setShowMap(!showMap)}
                className="gap-1"
              >
                <Map className="w-4 h-4" />
                {showMap ? "Hide" : "Map"}
              </Button>
              {onView && (
                <Button variant="ghost" size="sm" onClick={onView}>
                  View Details
                </Button>
              )}
              {showBookButton && onBook && ride.available_seats > 0 && (
                <Button size="sm" onClick={onBook}>
                  Book Seat
                </Button>
              )}
              {ride.available_seats === 0 && (
                <span className="text-sm text-muted-foreground">Full</span>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RideCard;
