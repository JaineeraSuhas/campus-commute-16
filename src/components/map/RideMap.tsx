import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { geocodeLocation, calculateRouteEstimation } from "@/lib/geocoding";
import { Navigation, Clock, Loader2 } from "lucide-react";

interface RideMapProps {
  origin?: string;
  destination?: string;
  className?: string;
  showEstimation?: boolean;
}

// Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const RideMap = ({ origin, destination, className = "", showEstimation = true }: RideMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const [loading, setLoading] = useState(true);
  const [estimation, setEstimation] = useState<{distance: string; duration: string} | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    // Cleanup previous map
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const initMap = async () => {
      setLoading(true);
      
      // Geocode locations
      const originCoords = origin ? await geocodeLocation(origin) : null;
      const destCoords = destination ? await geocodeLocation(destination) : null;

      const defaultCoords: [number, number] = [12.9716, 77.5946]; // Bengaluru
      const mapCenter = originCoords || defaultCoords;

      // Initialize map
      const map = L.map(mapRef.current!, {
        center: mapCenter,
        zoom: destCoords ? 6 : 10,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      mapInstanceRef.current = map;

      // Add dark theme tiles
      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        subdomains: "abcd",
        maxZoom: 19,
      }).addTo(map);

      // Create custom icons
      const originIcon = L.divIcon({
        className: "custom-marker",
        html: `<div style="
          width: 24px; 
          height: 24px; 
          background: hsl(160, 84%, 39%); 
          border-radius: 50%; 
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        "></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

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

      // Add origin marker
      if (originCoords) {
        L.marker(originCoords, { icon: originIcon })
          .addTo(map)
          .bindPopup(`<strong>Pickup:</strong> ${origin}`);
      }

      // Add destination marker and route line
      if (destCoords && originCoords) {
        L.marker(destCoords, { icon: destIcon })
          .addTo(map)
          .bindPopup(`<strong>Dropoff:</strong> ${destination}`);

        // Draw route line
        L.polyline([originCoords, destCoords], {
          color: "hsl(160, 84%, 50%)",
          weight: 3,
          opacity: 0.8,
          dashArray: "10, 10",
        }).addTo(map);

        // Fit map to show both markers
        const bounds = L.latLngBounds([originCoords, destCoords]);
        map.fitBounds(bounds, { padding: [50, 50] });

        // Calculate route estimation
        if (showEstimation && origin && destination) {
          const est = await calculateRouteEstimation(origin, destination);
          setEstimation(est);
        }
      }

      setLoading(false);
    };

    initMap();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [origin, destination, showEstimation]);

  return (
    <div className="relative">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-card/80 backdrop-blur-sm z-10 rounded-lg">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      )}
      <div 
        ref={mapRef} 
        className={`w-full h-full min-h-[200px] rounded-lg overflow-hidden ${className}`}
        style={{ background: "hsl(var(--card))" }}
      />
      {/* Route Estimation Overlay */}
      {showEstimation && estimation && !loading && (
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-center gap-4 p-2 rounded-lg glass-strong text-xs">
          <div className="flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5 text-primary" />
            <span className="font-medium">{estimation.distance}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-primary" />
            <span className="font-medium">{estimation.duration}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default RideMap;
