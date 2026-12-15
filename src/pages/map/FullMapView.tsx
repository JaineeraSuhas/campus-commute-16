import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { geocodeLocation, type LatLng, type RouteEstimation } from "@/lib/geocoding";
import { createMap, drawTrip, priceIcon, watchSize } from "@/lib/leafletSetup";
import { formatPrice } from "@/lib/format";
import { Clock, Loader2, MapPin, MapPinOff, Navigation, Users, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Ride {
  id: string;
  origin: string;
  destination: string;
  departure_time: string;
  price_per_seat: number;
  available_seats: number;
  driver_id: string;
}

interface Located {
  from: LatLng;
  to: LatLng | null;
}

const MAX_RIDES_ON_MAP = 40;

/** Rides that start at the same place get tags fanned out around it, so none hides another. */
const fanOut = (at: LatLng, index: number): LatLng => {
  if (index === 0) return at;
  const ring = Math.ceil(index / 6);
  const angle = (index - 1) * (Math.PI / 3) + ring * 0.5;
  const radius = 0.0011 * ring; // about 120 m per ring
  return [at[0] + radius * Math.sin(angle), at[1] + (radius * Math.cos(angle)) / Math.cos((at[0] * Math.PI) / 180)];
};

const FullMapView = () => {
  const { user } = useAuth();
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pinsRef = useRef<L.LayerGroup | null>(null);
  const tripRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const selectToken = useRef(0);

  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [located, setLocated] = useState<Record<string, Located | "missing">>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [trip, setTrip] = useState<RouteEstimation | null>(null);
  const [tripLoading, setTripLoading] = useState(false);
  const [booking, setBooking] = useState(false);

  const selected = useMemo(() => rides.find((r) => r.id === selectedId) ?? null, [rides, selectedId]);

  // 1. The map is created once, as soon as the page mounts. The map box is always in the page,
  //    so it never has to wait for the rides to load.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const map = createMap(box, { center: [20.59, 78.96], zoom: 5 }); // all of India until rides are placed
    mapRef.current = map;
    pinsRef.current = L.layerGroup().addTo(map);
    tripRef.current = L.layerGroup().addTo(map);
    const stopWatching = watchSize(map, box);
    const markers = markersRef.current;
    return () => {
      stopWatching();
      map.remove();
      mapRef.current = null;
      pinsRef.current = null;
      tripRef.current = null;
      markers.clear();
    };
  }, []);

  // 2. Load the open rides.
  const fetchRides = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("rides")
        .select("id, origin, destination, departure_time, price_per_seat, available_seats, driver_id")
        .eq("status", "scheduled")
        .gt("available_seats", 0)
        .gte("departure_time", new Date().toISOString())
        .order("departure_time", { ascending: true })
        .limit(MAX_RIDES_ON_MAP);
      if (error) throw error;
      setRides((data as Ride[]) || []);
    } catch (error) {
      console.error("Error fetching rides:", error);
      toast.error("Failed to load rides");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRides();
  }, [fetchRides]);

  const select = useCallback(
    async (ride: Ride, place: Located | "missing" | undefined) => {
      setSelectedId(ride.id);
      setTrip(null);
      const token = ++selectToken.current;
      const map = mapRef.current;
      const layer = tripRef.current;
      if (!map || !layer) return;
      layer.clearLayers();

      if (!place || place === "missing") {
        toast.message("This ride's pickup could not be found on the map.");
        return;
      }
      if (!place.to) {
        map.flyTo(place.from, 13);
        return;
      }
      setTripLoading(true);
      const summary = await drawTrip(
        map,
        layer,
        { from: place.from, to: place.to, fromName: ride.origin, toName: ride.destination },
        () => token !== selectToken.current,
        [70, 70]
      );
      if (token === selectToken.current) {
        setTrip(summary);
        setTripLoading(false);
      }
    },
    []
  );

  // 3. Put each ride on the map. Places are looked up one by one (politely), and every ride appears
  //    the moment its pickup is found. Results are cached, so the next visit is instant.
  useEffect(() => {
    const pins = pinsRef.current;
    const map = mapRef.current;
    if (!pins || !map) return;
    let cancelled = false;
    pins.clearLayers();
    markersRef.current.clear();
    setLocated({});

    const stacked = new Map<string, number>();

    (async () => {
      const found: LatLng[] = [];
      for (const ride of rides) {
        if (cancelled) return;
        const from = await geocodeLocation(ride.origin);
        if (cancelled) return;
        if (!from) {
          setLocated((prev) => ({ ...prev, [ride.id]: "missing" }));
          continue;
        }
        const to = await geocodeLocation(ride.destination);
        if (cancelled) return;
        const place: Located = { from, to };
        setLocated((prev) => ({ ...prev, [ride.id]: place }));

        const spot = `${from[0].toFixed(3)},${from[1].toFixed(3)}`;
        const nth = stacked.get(spot) ?? 0;
        stacked.set(spot, nth + 1);
        const marker = L.marker(fanOut(from, nth), { icon: priceIcon(formatPrice(ride.price_per_seat)) });
        marker.on("click", () => select(ride, place));
        pins.addLayer(marker);
        markersRef.current.set(ride.id, marker);
        found.push(from);

        // Keep the view in step with what has been found so far.
        if (found.length === 1) map.setView(from, 11);
        else map.fitBounds(L.latLngBounds(found), { padding: [60, 60], maxZoom: 12 });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [rides, select]);

  // Highlight the selected pin.
  useEffect(() => {
    markersRef.current.forEach((marker, id) => {
      const ride = rides.find((r) => r.id === id);
      if (ride) marker.setIcon(priceIcon(formatPrice(ride.price_per_seat), id === selectedId));
      marker.setZIndexOffset(id === selectedId ? 1000 : 0);
    });
  }, [selectedId, rides, located]);

  const clearSelection = () => {
    selectToken.current++;
    setSelectedId(null);
    setTrip(null);
    setTripLoading(false);
    tripRef.current?.clearLayers();
  };

  const handleBook = async () => {
    if (!selected || !user) return;
    setBooking(true);
    try {
      const { error } = await supabase.rpc("book_ride", { p_ride_id: selected.id, p_seats: 1 });
      if (error) throw error;
      toast.success("Ride booked successfully!");
      clearSelection();
      fetchRides();
    } catch (error: any) {
      toast.error(error?.message || "Could not book this ride. Please try again.");
      fetchRides();
    } finally {
      setBooking(false);
    }
  };

  const placed = Object.values(located).filter((v) => v !== "missing").length;
  const working = rides.length > 0 && Object.keys(located).length < rides.length;

  return (
    <DashboardLayout type="rider">
      <div className="mb-5">
        <h1 className="text-2xl md:text-3xl font-display font-bold">Rides on the map</h1>
        <p className="text-muted-foreground">Tap a price to see the route, distance and time.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        {/* Ride list */}
        <aside className="order-2 lg:order-1 flex flex-col overflow-hidden rounded-xl border border-border bg-card lg:h-[calc(100vh-14rem)]">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">{loading ? "Loading rides" : `${rides.length} open ride${rides.length === 1 ? "" : "s"}`}</h2>
            {working && (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" />
                Placing {placed}/{rides.length}
              </span>
            )}
          </div>

          <ul className="flex-1 overflow-y-auto divide-y divide-border max-h-[420px] lg:max-h-none">
            {!loading && rides.length === 0 && (
              <li className="px-4 py-10 text-center text-sm text-muted-foreground">No open rides right now. Check back soon.</li>
            )}
            {rides.map((ride) => {
              const place = located[ride.id];
              return (
                <li key={ride.id}>
                  <button
                    type="button"
                    onClick={() => select(ride, place)}
                    className={cn(
                      "w-full px-4 py-3 text-left transition-colors hover:bg-secondary/60",
                      ride.id === selectedId && "bg-primary/10"
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{ride.origin}</p>
                        <p className="truncate text-xs text-muted-foreground">to {ride.destination}</p>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-primary">{formatPrice(ride.price_per_seat)}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{format(new Date(ride.departure_time), "MMM d, h:mm a")}</span>
                      <span>{ride.available_seats} seat{ride.available_seats === 1 ? "" : "s"}</span>
                      {place === "missing" && (
                        <span className="flex items-center gap-1">
                          <MapPinOff className="h-3 w-3" /> not on map
                        </span>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Map */}
        <section className="order-1 lg:order-2 relative h-[58vh] overflow-hidden rounded-xl border border-border lg:h-[calc(100vh-14rem)]">
          <div ref={boxRef} className="absolute inset-0" />

          {selected && (
            <div className="absolute inset-x-3 bottom-3 z-[1100] rounded-xl border border-border bg-card p-4 shadow-xl md:left-auto md:w-80">
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="space-y-2 text-sm">
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span className="font-medium">{selected.origin}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                    <span className="font-medium">{selected.destination}</span>
                  </div>
                </div>
                <button onClick={clearSelection} aria-label="Close" className="rounded-full p-1 hover:bg-secondary">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mb-3 flex min-h-[2rem] items-center gap-4 rounded-lg bg-secondary/60 px-3 py-2 text-sm">
                {tripLoading ? (
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Finding the route
                  </span>
                ) : trip ? (
                  <>
                    <span className="flex items-center gap-1.5 font-medium">
                      <Navigation className="h-4 w-4 text-primary" />
                      {trip.approximate ? "about " : ""}
                      {trip.distance}
                    </span>
                    <span className="flex items-center gap-1.5 font-medium">
                      <Clock className="h-4 w-4 text-primary" />
                      {trip.approximate ? "about " : ""}
                      {trip.duration}
                    </span>
                  </>
                ) : (
                  <span className="text-muted-foreground">Route not available</span>
                )}
              </div>

              <div className="mb-3 flex items-center justify-between text-sm text-muted-foreground">
                <span>{format(new Date(selected.departure_time), "MMM d, h:mm a")}</span>
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4" />
                  {selected.available_seats} left
                </span>
                <span className="text-base font-bold text-primary">{formatPrice(selected.price_per_seat)}</span>
              </div>

              <Button className="w-full" onClick={handleBook} disabled={booking || selected.driver_id === user?.id}>
                {booking ? <Loader2 className="h-4 w-4 animate-spin" /> : selected.driver_id === user?.id ? "Your ride" : "Book this ride"}
              </Button>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
};

export default FullMapView;
