// Place lookup and routing for the maps.
//
// - Places are looked up with Photon (OpenStreetMap data, biased to India), then Nominatim as a
//   backup. Both are free and keyless; calls are queued about one per second to respect their
//   fair-use limits, and every answer is cached in the browser so each place is looked up once.
// - Routes come from the public OSRM server (real roads, real distance and time). If it is down,
//   a straight line with an estimated distance is used instead, and marked as approximate.
//
// For heavy traffic, store coordinates on each ride when it is posted and/or use a paid geocoder
// and your own routing server.

export type LatLng = [number, number];

export interface RouteInfo {
  /** Points along the road, ready for a Leaflet polyline. */
  coords: LatLng[];
  distanceKm: number;
  durationMinutes: number;
  /** True when this is a straight-line estimate, not a road route. */
  approximate: boolean;
}

export interface RouteEstimation {
  distance: string;
  duration: string;
  distanceKm: number;
  durationMinutes: number;
  approximate: boolean;
}

// Where the maps open when nothing is known yet.
export const DEFAULT_CENTER: LatLng = [12.9716, 77.5946]; // Bengaluru

// ---------------------------------------------------------------------------
// Well-known places: answered instantly, no network. Matched as whole words only.
// ---------------------------------------------------------------------------
const KNOWN: { names: string[]; at: LatLng }[] = [
  // Karnataka
  { names: ["bengaluru", "bangalore", "blr"], at: [12.9716, 77.5946] },
  { names: ["majestic", "kempegowda bus station", "kbs"], at: [12.9774, 77.5726] },
  { names: ["kempegowda airport", "kempegowda international airport", "blr airport", "bangalore airport", "bengaluru airport"], at: [13.1986, 77.7066] },
  { names: ["electronic city"], at: [12.8456, 77.6603] },
  { names: ["whitefield"], at: [12.9698, 77.75] },
  { names: ["koramangala"], at: [12.9352, 77.6245] },
  { names: ["indiranagar"], at: [12.9784, 77.6408] },
  { names: ["jayanagar"], at: [12.925, 77.5938] },
  { names: ["basavanagudi"], at: [12.9423, 77.5738] },
  { names: ["banashankari", "bsk"], at: [12.9255, 77.5468] },
  { names: ["silk board"], at: [12.9177, 77.6233] },
  { names: ["hebbal"], at: [13.0358, 77.597] },
  { names: ["yelahanka"], at: [13.1007, 77.5963] },
  { names: ["marathahalli"], at: [12.9591, 77.6974] },
  { names: ["mysore road"], at: [12.9467, 77.5191] },
  { names: ["rvce", "rv college of engineering", "r v college of engineering"], at: [12.9237, 77.4989] },
  { names: ["bmsce", "bms college of engineering"], at: [12.9413, 77.5655] },
  { names: ["pes university", "pesu"], at: [12.9345, 77.5345] },
  { names: ["iisc", "indian institute of science"], at: [13.0219, 77.5671] },
  { names: ["msrit", "ramaiah institute of technology"], at: [13.0307, 77.5645] },
  { names: ["christ university"], at: [12.9344, 77.6061] },
  { names: ["mysuru", "mysore"], at: [12.2958, 76.6394] },
  { names: ["mangaluru", "mangalore"], at: [12.9141, 74.856] },
  { names: ["mangalore airport", "mangaluru airport"], at: [12.9613, 74.8901] },
  { names: ["manipal", "manipal institute", "mit manipal"], at: [13.3525, 74.7928] },
  { names: ["udupi"], at: [13.3409, 74.7421] },
  { names: ["nitk", "surathkal"], at: [13.0108, 74.7942] },
  { names: ["hubballi", "hubli"], at: [15.3647, 75.124] },
  { names: ["dharwad"], at: [15.4589, 75.0078] },
  { names: ["belagavi", "belgaum"], at: [15.8497, 74.4977] },
  { names: ["davangere", "davanagere"], at: [14.4644, 75.9218] },
  { names: ["shivamogga", "shimoga"], at: [13.9299, 75.5681] },
  { names: ["tumakuru", "tumkur"], at: [13.3379, 77.1173] },
  { names: ["hassan"], at: [13.0068, 76.0996] },
  // South India
  { names: ["chennai"], at: [13.0827, 80.2707] },
  { names: ["coimbatore"], at: [11.0168, 76.9558] },
  { names: ["madurai"], at: [9.9252, 78.1198] },
  { names: ["hyderabad"], at: [17.385, 78.4867] },
  { names: ["vijayawada"], at: [16.5062, 80.648] },
  { names: ["visakhapatnam", "vizag"], at: [17.6868, 83.2185] },
  { names: ["kochi", "cochin"], at: [9.9312, 76.2673] },
  { names: ["thiruvananthapuram", "trivandrum"], at: [8.5241, 76.9366] },
  // Rest of India
  { names: ["pune"], at: [18.5204, 73.8567] },
  { names: ["mumbai", "bombay"], at: [19.076, 72.8777] },
  { names: ["nashik"], at: [19.9975, 73.7898] },
  { names: ["nagpur"], at: [21.1458, 79.0882] },
  { names: ["ahmedabad"], at: [23.0225, 72.5714] },
  { names: ["goa", "panaji", "panjim"], at: [15.4909, 73.8278] },
  { names: ["delhi", "new delhi"], at: [28.6139, 77.209] },
  { names: ["gurugram", "gurgaon"], at: [28.4595, 77.0266] },
  { names: ["noida"], at: [28.5355, 77.391] },
  { names: ["jaipur"], at: [26.9124, 75.7873] },
  { names: ["chandigarh"], at: [30.7333, 76.7794] },
  { names: ["lucknow"], at: [26.8467, 80.9462] },
  { names: ["kolkata", "calcutta"], at: [22.5726, 88.3639] },
  { names: ["bhubaneswar"], at: [20.2961, 85.8245] },
  { names: ["patna"], at: [25.5941, 85.1376] },
];

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const KNOWN_MATCHERS = KNOWN.flatMap((k) =>
  k.names.map((name) => ({ name, at: k.at, rx: new RegExp(`(^|[^a-z0-9])${escapeRegExp(name)}($|[^a-z0-9])`) }))
).sort((a, b) => b.name.length - a.name.length); // longest (most specific) first

const normalise = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** Instant answer for a famous place, or null. Whole words only, so "mit" never matches "Smith". */
export function getKnownCoordinates(location: string): LatLng | null {
  const q = normalise(location);
  if (!q) return null;
  const hit = KNOWN_MATCHERS.find((m) => m.rx.test(q));
  return hit ? hit.at : null;
}

// ---------------------------------------------------------------------------
// Cache that survives page reloads
// ---------------------------------------------------------------------------
const STORAGE_KEY = "humsafar.geocode.v2";
const memory = new Map<string, LatLng>();
const misses = new Map<string, number>(); // not persisted: a failed lookup is retried after a while
const pending = new Map<string, Promise<LatLng | null>>();
const MISS_TTL = 10 * 60 * 1000;

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") as Record<string, LatLng>;
  Object.entries(saved).forEach(([k, v]) => {
    if (Array.isArray(v) && v.length === 2) memory.set(k, v);
  });
} catch {
  /* private mode or corrupt value: start empty */
}

let saveTimer: number | undefined;
const persist = () => {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    try {
      const entries = [...memory.entries()].slice(-500); // keep it small
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
    } catch {
      /* storage full: ignore */
    }
  }, 400);
};

// ---------------------------------------------------------------------------
// Polite network access: one remote call at a time, about one per second
// ---------------------------------------------------------------------------
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let chain: Promise<unknown> = Promise.resolve();
let lastCall = 0;

function throttled<T>(task: () => Promise<T>): Promise<T> {
  const run = chain.then(async () => {
    const wait = Math.max(0, lastCall + 1100 - Date.now());
    if (wait) await sleep(wait);
    lastCall = Date.now();
    return task();
  });
  chain = run.catch(() => undefined);
  return run;
}

async function getJson<T>(url: string, timeoutMs = 9000): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

const INDIA_BIAS = { lat: 20.59, lon: 78.96 };

async function lookupPhoton(q: string): Promise<LatLng | null> {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=1&lang=en&lat=${INDIA_BIAS.lat}&lon=${INDIA_BIAS.lon}`;
  const data = await getJson<{ features?: { geometry: { coordinates: [number, number] } }[] }>(url);
  const c = data.features?.[0]?.geometry?.coordinates;
  return c ? [c[1], c[0]] : null;
}

async function lookupNominatim(q: string): Promise<LatLng | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=in&q=${encodeURIComponent(q)}`;
  const data = await getJson<{ lat: string; lon: string }[]>(url);
  return data[0] ? [parseFloat(data[0].lat), parseFloat(data[0].lon)] : null;
}

/** Turns a place name into coordinates. Returns null when it cannot be found. */
export function geocodeLocation(location: string): Promise<LatLng | null> {
  const key = normalise(location);
  if (!key) return Promise.resolve(null);

  const cached = memory.get(key);
  if (cached) return Promise.resolve(cached);

  const known = getKnownCoordinates(key);
  if (known) {
    memory.set(key, known);
    return Promise.resolve(known);
  }

  const missedAt = misses.get(key);
  if (missedAt && Date.now() - missedAt < MISS_TTL) return Promise.resolve(null);

  const inflight = pending.get(key);
  if (inflight) return inflight;

  const job = throttled(async () => {
    for (const lookup of [lookupPhoton, lookupNominatim]) {
      try {
        const found = await lookup(location.trim());
        if (found) return found;
      } catch {
        /* try the next service */
      }
    }
    return null;
  }).then((found) => {
    pending.delete(key);
    if (found) {
      memory.set(key, found);
      persist();
    } else {
      misses.set(key, Date.now());
    }
    return found;
  });

  pending.set(key, job);
  return job;
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

const routeCache = new Map<string, RouteInfo>();

/** Road route between two points. Falls back to a straight line, flagged approximate. */
export async function getRoute(from: LatLng, to: LatLng): Promise<RouteInfo> {
  const key = `${from.join(",")}|${to.join(",")}`;
  const hit = routeCache.get(key);
  if (hit) return hit;

  let route: RouteInfo;
  try {
    const url =
      `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}` +
      `?overview=full&geometries=geojson`;
    const data = await getJson<{
      routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[];
    }>(url, 10000);
    const r = data.routes?.[0];
    if (!r) throw new Error("no route");
    route = {
      coords: r.geometry.coordinates.map(([lon, lat]) => [lat, lon] as LatLng),
      distanceKm: r.distance / 1000,
      durationMinutes: Math.max(1, Math.round(r.duration / 60)),
      approximate: false,
    };
  } catch {
    const straight = haversineKm(from, to);
    const road = straight * 1.3; // roads are longer than straight lines
    route = {
      coords: [from, to],
      distanceKm: road,
      durationMinutes: Math.max(1, Math.round((road / 50) * 60)), // about 50 km/h average
      approximate: true,
    };
  }
  routeCache.set(key, route);
  return route;
}

export const formatDistance = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m` : km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`);

export const formatDuration = (minutes: number) =>
  minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;

export function summarise(route: RouteInfo): RouteEstimation {
  return {
    distance: formatDistance(route.distanceKm),
    duration: formatDuration(route.durationMinutes),
    distanceKm: route.distanceKm,
    durationMinutes: route.durationMinutes,
    approximate: route.approximate,
  };
}

export async function calculateRouteEstimation(origin: string, destination: string): Promise<RouteEstimation | null> {
  const [from, to] = await Promise.all([geocodeLocation(origin), geocodeLocation(destination)]);
  if (!from || !to) return null;
  return summarise(await getRoute(from, to));
}
