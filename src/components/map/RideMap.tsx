import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { geocodeLocation, type RouteEstimation } from "@/lib/geocoding";
import { createMap, drawTrip, pickupIcon, watchSize } from "@/lib/leafletSetup";
import { Navigation, Clock, Loader2, MapPinOff } from "lucide-react";

interface RideMapProps {
  origin?: string;
  destination?: string;
  className?: string;
  showEstimation?: boolean;
}

type Status = "loading" | "ready" | "notfound";

const RideMap = ({ origin, destination, className = "", showEstimation = true }: RideMapProps) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [estimation, setEstimation] = useState<RouteEstimation | null>(null);

  // 1. Create the map once for this component's lifetime.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    const map = createMap(box, { scrollWheelZoom: false });
    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);

    // Scroll-zoom only after the map has been clicked, so scrolling the page never gets stuck on it.
    map.on("click focus", () => map.scrollWheelZoom.enable());
    map.on("mouseout blur", () => map.scrollWheelZoom.disable());

    const stopWatching = watchSize(map, box);
    return () => {
      stopWatching();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // 2. Show the trip whenever the places change.
  useEffect(() => {
    let stale = false;
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    (async () => {
      setStatus("loading");
      setEstimation(null);
      layer.clearLayers();

      const [from, to] = await Promise.all([
        origin ? geocodeLocation(origin) : Promise.resolve(null),
        destination ? geocodeLocation(destination) : Promise.resolve(null),
      ]);
      if (stale) return;

      if (from && to) {
        const summary = await drawTrip(map, layer, { from, to, fromName: origin!, toName: destination! }, () => stale);
        if (stale) return;
        if (showEstimation) setEstimation(summary);
        setStatus("ready");
      } else if (from || to) {
        // Only one end could be found: still show it.
        const at = (from || to)!;
        L.marker(at, { icon: pickupIcon() }).addTo(layer).bindPopup(`<strong>${(from ? origin : destination)!}</strong>`);
        map.setView(at, 13);
        setStatus("ready");
      } else {
        setStatus("notfound");
      }
    })();

    return () => {
      stale = true;
    };
  }, [origin, destination, showEstimation]);

  return (
    <div className="relative h-full min-h-[200px] w-full overflow-hidden rounded-lg">
      <div ref={boxRef} className={`absolute inset-0 ${className}`} />

      {status === "loading" && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center bg-card/70 pointer-events-none">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      )}

      {status === "notfound" && (
        <div className="absolute inset-0 z-[500] flex flex-col items-center justify-center gap-2 bg-card/90 px-4 text-center text-sm text-muted-foreground">
          <MapPinOff className="w-5 h-5" />
          We could not find these places on the map.
        </div>
      )}

      {showEstimation && estimation && status === "ready" && (
        <div className="absolute bottom-2 left-2 right-2 z-[500] flex items-center justify-center gap-4 rounded-lg border border-border bg-card/95 p-2 text-xs pointer-events-none">
          <span className="flex items-center gap-1.5 font-medium">
            <Navigation className="w-3.5 h-3.5 text-primary" />
            {estimation.approximate ? "about " : ""}
            {estimation.distance}
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <Clock className="w-3.5 h-3.5 text-primary" />
            {estimation.approximate ? "about " : ""}
            {estimation.duration}
          </span>
        </div>
      )}
    </div>
  );
};

export default RideMap;
