import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface RideMapProps {
  origin?: string;
  destination?: string;
  className?: string;
}

// Default coordinates for demo (can be replaced with geocoding)
const locationCoordinates: Record<string, [number, number]> = {
  "MIT": [42.3601, -71.0942],
  "Harvard": [42.3770, -71.1167],
  "Stanford": [37.4275, -122.1697],
  "UCLA": [34.0689, -118.4452],
  "Berkeley": [37.8719, -122.2585],
  "NYU": [40.7291, -73.9965],
  "Boston": [42.3601, -71.0589],
  "New York": [40.7128, -74.0060],
  "Los Angeles": [34.0522, -118.2437],
  "San Francisco": [37.7749, -122.4194],
  "Cambridge": [42.3736, -71.1097],
  "Palo Alto": [37.4419, -122.1430],
};

const getCoordinates = (location: string): [number, number] => {
  // Check for exact match
  if (locationCoordinates[location]) {
    return locationCoordinates[location];
  }
  
  // Check for partial match
  const lowerLocation = location.toLowerCase();
  for (const [key, coords] of Object.entries(locationCoordinates)) {
    if (lowerLocation.includes(key.toLowerCase()) || key.toLowerCase().includes(lowerLocation)) {
      return coords;
    }
  }
  
  // Default to Boston area
  return [42.3601, -71.0589];
};

// Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const RideMap = ({ origin, destination, className = "" }: RideMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const originCoords = origin ? getCoordinates(origin) : [42.3601, -71.0589] as [number, number];
    const destCoords = destination ? getCoordinates(destination) : null;

    // Initialize map
    const map = L.map(mapRef.current, {
      center: originCoords,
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
        background: hsl(217, 91%, 60%); 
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
        background: hsl(142, 76%, 36%); 
        border-radius: 50%; 
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      "></div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    // Add origin marker
    if (origin) {
      L.marker(originCoords, { icon: originIcon })
        .addTo(map)
        .bindPopup(`<strong>Pickup:</strong> ${origin}`);
    }

    // Add destination marker and route line
    if (destination && destCoords) {
      L.marker(destCoords, { icon: destIcon })
        .addTo(map)
        .bindPopup(`<strong>Dropoff:</strong> ${destination}`);

      // Draw route line
      const routeLine = L.polyline([originCoords, destCoords], {
        color: "hsl(217, 91%, 60%)",
        weight: 3,
        opacity: 0.8,
        dashArray: "10, 10",
      }).addTo(map);

      // Fit map to show both markers
      const bounds = L.latLngBounds([originCoords, destCoords]);
      map.fitBounds(bounds, { padding: [50, 50] });
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [origin, destination]);

  return (
    <div 
      ref={mapRef} 
      className={`w-full h-full min-h-[200px] rounded-lg overflow-hidden ${className}`}
      style={{ background: "hsl(var(--card))" }}
    />
  );
};

export default RideMap;
