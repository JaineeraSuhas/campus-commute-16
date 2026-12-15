import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
import "maplibre-gl/dist/maplibre-gl.css";
import { DEFAULT_CENTER, getRoute, summarise, type LatLng, type RouteEstimation } from "@/lib/geocoding";

// Basemap: OpenFreeMap vector tiles. Free for production use, no API key, crisp at every zoom and
// on every screen density. Satellite imagery is Esri World Imagery. If a device has no WebGL,
// the map falls back to standard OpenStreetMap tiles.
const OPENFREEMAP = "https://tiles.openfreemap.org/styles";
const VECTOR_ATTR =
  '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
const DARK_FILTER = "invert(1) hue-rotate(180deg) brightness(0.92) contrast(1.05) saturate(0.85)";

const hasWebGL = () => {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
};

/**
 * Creates a map with sharp, high-resolution base layers: Dark, Streets and Satellite.
 */
export function createMap(el: HTMLElement, options: L.MapOptions = {}): L.Map {
  const map = L.map(el, {
    center: DEFAULT_CENTER,
    zoom: 11,
    minZoom: 3,
    maxBounds: [[-85, -Infinity], [85, Infinity]], // keeps the vector layer's projection happy
    maxBoundsViscosity: 1,
    zoomControl: true,
    attributionControl: true,
    zoomSnap: 0.5,
    ...options,
  });

  const imagery = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    { attribution: "Imagery &copy; Esri, Maxar, Earthstar Geographics", maxZoom: 19, detectRetina: true }
  );
  const placeNames = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 19, detectRetina: true, pane: "shadowPane" }
  );
  const satellite = L.layerGroup([imagery, placeNames]);

  const bases: Record<string, L.Layer> = {};
  let initial: L.Layer;

  if (hasWebGL()) {
    const dark = maplibreGL({ style: `${OPENFREEMAP}/positron`, attribution: VECTOR_ATTR } as any);
    // A light vector style, inverted in the browser, gives a clean dark map that matches the app.
    dark.on("add", () => {
      const box = (dark as any).getContainer?.() ?? (dark as any)._container;
      if (box) box.style.filter = DARK_FILTER;
    });
    const streets = maplibreGL({ style: `${OPENFREEMAP}/liberty`, attribution: VECTOR_ATTR } as any);
    bases.Dark = dark;
    bases.Streets = streets;
    initial = dark;
  } else {
    const osm = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
      detectRetina: true,
    });
    bases.Streets = osm;
    initial = osm;
  }
  bases.Satellite = satellite;

  initial.addTo(map);
  L.control.layers(bases, {}, { position: "topright", collapsed: true }).addTo(map);
  L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);
  return map;
}

/** Keeps the map correct when its box changes size (tabs, dialogs, window resize). */
export function watchSize(map: L.Map, el: HTMLElement): () => void {
  const ro = new ResizeObserver(() => map.invalidateSize());
  ro.observe(el);
  return () => ro.disconnect();
}

export const pickupIcon = () =>
  L.divIcon({ className: "map-pin-wrap", html: '<div class="map-pin map-pin-pickup"></div>', iconSize: [26, 26], iconAnchor: [13, 13] });

export const dropoffIcon = () =>
  L.divIcon({ className: "map-pin-wrap", html: '<div class="map-pin map-pin-dropoff"></div>', iconSize: [26, 26], iconAnchor: [13, 13] });

export const priceIcon = (label: string, active = false) =>
  L.divIcon({
    className: "map-pin-wrap",
    html: `<div class="ride-pin${active ? " ride-pin-active" : ""}"><span>${label}</span></div>`,
    iconSize: [68, 40],
    iconAnchor: [34, 40],
  });

/** Current role colour as a real colour value (SVG strokes cannot use CSS variables). */
export const primaryColour = () => {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim();
  return v ? `hsl(${v})` : "#3b82f6";
};

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/**
 * Draws pickup, dropoff and the road between them on a layer group, then zooms to fit.
 * Returns the trip summary, or null if the layer was cleared before the route arrived.
 */
export async function drawTrip(
  map: L.Map,
  layer: L.LayerGroup,
  trip: { from: LatLng; to: LatLng; fromName: string; toName: string },
  isStale: () => boolean,
  padding: [number, number] = [60, 60]
): Promise<RouteEstimation | null> {
  const route = await getRoute(trip.from, trip.to);
  if (isStale()) return null;

  layer.clearLayers();
  // A soft casing under the line keeps it readable on every base layer.
  L.polyline(route.coords, { color: "#000", weight: 8, opacity: 0.35, lineCap: "round", lineJoin: "round" }).addTo(layer);
  L.polyline(route.coords, {
    color: primaryColour(),
    weight: 5,
    opacity: 0.95,
    lineCap: "round",
    lineJoin: "round",
    dashArray: route.approximate ? "10 10" : undefined,
  }).addTo(layer);
  L.marker(trip.from, { icon: pickupIcon() }).addTo(layer).bindPopup(`<strong>Pickup</strong><br>${escapeHtml(trip.fromName)}`);
  L.marker(trip.to, { icon: dropoffIcon() }).addTo(layer).bindPopup(`<strong>Dropoff</strong><br>${escapeHtml(trip.toName)}`);

  map.fitBounds(L.latLngBounds(route.coords), { padding, maxZoom: 15, animate: true });
  return summarise(route);
}
